"""图片处理、存储和清理。

这里集中放置：
- 静态图片压缩和缩略图生成
- 上传图片的保存和地址校验
- 删除帖子后对不再被引用的文件做清理
- 过期孤立图片的扫描清理
"""

from dataclasses import dataclass
from io import BytesIO
from pathlib import Path, PurePosixPath
import time
from uuid import uuid4

from PIL import Image, ImageOps
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import PostImage,User

# Pillow 识别出的格式；MPO 是部分相机生成的多图 JPEG，按静态 JPEG 处理
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP", "GIF", "MPO"}
ANIMATED_EXTENSIONS = {"GIF": "gif", "WEBP": "webp", "PNG": "png"}

# 防止超大尺寸图片占用过多内存
MAX_IMAGE_PIXELS = 40_000_000

FULL_MAX_SIZE = 1600
THUMB_MAX_SIZE = 960
FULL_QUALITY = 82
THUMB_QUALITY = 80


class ImageError(ValueError):
    """图片处理或校验失败，消息可以直接展示给用户。"""


@dataclass(frozen=True)
class ProcessedImage:
    full_bytes: bytes
    extension: str
    thumbnail_bytes: bytes


@dataclass(frozen=True)
class CleanupResult:
    scanned_files: int
    referenced_files: int
    recent_files: int
    candidate_files: int
    deleted_files: int
    freed_bytes: int
    dry_run: bool = False


def image_upload_root() -> Path:
    return Path(settings.upload_dir).resolve()


def image_url_to_path(image_url: str) -> Path:
    """把 /uploads/... 地址转换成服务器上的绝对路径，并阻止路径穿越。"""
    if not image_url.startswith("/uploads/"):
        raise ImageError("图片地址无效")

    root = image_upload_root()
    relative_path = image_url.removeprefix("/uploads/")
    file_path = (root / relative_path).resolve()
    if not file_path.is_relative_to(root):
        raise ImageError("图片地址无效")
    return file_path


def thumbnail_url_for(image_url: str) -> str:
    """按内部命名约定计算缩略图地址。

    上传接口把原图保存为 <uuid>.<ext>，缩略图保存为
    <uuid>_thumb.webp。这里只做字符串推导，是否真实存在由调用方检查。
    """
    if not image_url.startswith("/uploads/images/"):
        raise ImageError("图片地址无效")

    path = PurePosixPath(image_url)
    return str(path.with_name(f"{path.stem}_thumb.webp"))


def _prepare_image(image: Image.Image) -> Image.Image:
    """处理 EXIF 方向，统一转换成 WebP 可接受的 RGB / RGBA 模式。"""
    image.seek(0)
    prepared = ImageOps.exif_transpose(image)
    has_alpha = (
        prepared.mode in ("RGBA", "LA", "PA")
        or "transparency" in prepared.info
    )
    target_mode = "RGBA" if has_alpha else "RGB"
    if prepared.mode != target_mode:
        prepared = prepared.convert(target_mode)
    return prepared


def _encode_webp(image: Image.Image, *, quality: int) -> bytes:
    buffer = BytesIO()
    image.save(buffer, format="WEBP", quality=quality, method=4)
    return buffer.getvalue()


def _encode_static(image: Image.Image) -> tuple[bytes, bytes]:
    prepared = _prepare_image(image)

    full = prepared.copy()
    full.thumbnail(
        (FULL_MAX_SIZE, FULL_MAX_SIZE),
        Image.Resampling.LANCZOS,
    )
    full_bytes = _encode_webp(full, quality=FULL_QUALITY)

    thumbnail = prepared.copy()
    thumbnail.thumbnail(
        (THUMB_MAX_SIZE, THUMB_MAX_SIZE),
        Image.Resampling.LANCZOS,
    )
    thumbnail_bytes = _encode_webp(
        thumbnail,
        quality=THUMB_QUALITY,
    )

    return full_bytes, thumbnail_bytes


def _encode_thumbnail(image: Image.Image) -> bytes:
    thumbnail = _prepare_image(image)
    thumbnail.thumbnail(
        (THUMB_MAX_SIZE, THUMB_MAX_SIZE),
        Image.Resampling.LANCZOS,
    )
    return _encode_webp(thumbnail, quality=THUMB_QUALITY)


def process_image(content: bytes) -> ProcessedImage:
    """校验图片并生成压缩后的原图和缩略图。

    静态图片统一转成 WebP；动图保留原始动画文件，只另外生成第一帧缩略图。
    """
    try:
        with Image.open(BytesIO(content)) as verification_image:
            verification_image.verify()
    except Exception as exc:
        raise ImageError("图片文件无效") from exc

    try:
        with Image.open(BytesIO(content)) as image:
            image_format = (image.format or "").upper()
            if image_format not in ALLOWED_FORMATS:
                raise ImageError("只支持 JPG、PNG、WebP 或 GIF 图片")

            width, height = image.size
            if width <= 0 or height <= 0 or width * height > MAX_IMAGE_PIXELS:
                raise ImageError("图片尺寸过大，请压缩后再上传")

            is_animated = bool(getattr(image, "is_animated", False))
            if is_animated:
                extension = ANIMATED_EXTENSIONS.get(image_format)
                if extension is None:
                    raise ImageError("不支持的动图格式")

                image.seek(0)
                thumbnail_bytes = _encode_thumbnail(image)
                return ProcessedImage(
                    full_bytes=content,
                    extension=extension,
                    thumbnail_bytes=thumbnail_bytes,
                )

            image.seek(0)
            full_bytes, thumbnail_bytes = _encode_static(image)
            return ProcessedImage(
                full_bytes=full_bytes,
                extension="webp",
                thumbnail_bytes=thumbnail_bytes,
            )
    except ImageError:
        raise
    except Exception as exc:
        raise ImageError("图片文件无效") from exc


def save_processed_image(
    user_id: int,
    processed: ProcessedImage,
) -> tuple[str, str]:
    """把处理后的原图和缩略图写入上传目录，返回两个站内地址。"""
    user_dir = image_upload_root() / "images" / str(user_id)
    user_dir.mkdir(parents=True, exist_ok=True)

    base_name = uuid4().hex
    full_filename = f"{base_name}.{processed.extension}"
    thumbnail_filename = f"{base_name}_thumb.webp"

    full_path = user_dir / full_filename
    thumbnail_path = user_dir / thumbnail_filename
    written_files: list[Path] = []

    try:
        full_path.write_bytes(processed.full_bytes)
        written_files.append(full_path)
        thumbnail_path.write_bytes(processed.thumbnail_bytes)
        written_files.append(thumbnail_path)
    except OSError:
        for file_path in written_files:
            file_path.unlink(missing_ok=True)
        raise

    return (
        f"/uploads/images/{user_id}/{full_filename}",
        f"/uploads/images/{user_id}/{thumbnail_filename}",
    )


def resolve_post_image(user_id: int, image_url: str) -> str | None:
    """校验用户引用的图片并返回缩略图地址。

    只允许引用当前用户自己上传、且真实存在的图片。老图片可能没有缩略图，
    此时返回 None，前端会退回到原图。
    """
    user_image_path(user_id, image_url)
    user_root = (image_upload_root() / "images" / str(user_id)).resolve()

    thumbnail_url = thumbnail_url_for(image_url)
    thumbnail_path = image_url_to_path(thumbnail_url)
    if not thumbnail_path.is_relative_to(user_root) or not thumbnail_path.is_file():
        return None

    return thumbnail_url


def user_image_path(user_id: int, image_url: str) -> Path:
    """校验头像 / 背景图地址属于当前用户且文件真实存在，返回文件路径。"""
    user_prefix = f"/uploads/images/{user_id}/"
    if not image_url.startswith(user_prefix):
        raise ImageError("图片地址无效")

    user_root = (image_upload_root() / "images" / str(user_id)).resolve()
    image_path = image_url_to_path(image_url)
    if not image_path.is_relative_to(user_root) or not image_path.is_file():
        raise ImageError("图片不存在或已失效")
    return image_path


def _referenced_image_urls(
    db: Session,
    *,
    only_urls: set[str] | None = None,
) -> set[str]:
    """返回仍被帖子图片或用户头像 / 背景图引用的地址。"""
    post_query = select(PostImage.image_url, PostImage.thumbnail_url)
    user_query = select(User.avatar_url, User.cover_url)

    if only_urls is not None:
        if not only_urls:
            return set()
        post_query = post_query.where(
            or_(
                PostImage.image_url.in_(only_urls),
                PostImage.thumbnail_url.in_(only_urls),
            )
        )
        user_query = user_query.where(
            or_(
                User.avatar_url.in_(only_urls),
                User.cover_url.in_(only_urls),
            )
        )

    rows = list(db.execute(post_query).all())
    rows.extend(db.execute(user_query).all())
    return {url for row in rows for url in row if url}


def delete_unreferenced_image_files(
    db: Session,
    image_urls: list[str],
) -> None:
    """立即清掉已经没有任何帖子或用户资料引用的图片文件。"""
    urls = {url for url in image_urls if url}
    if not urls:
        return

    still_referenced = _referenced_image_urls(db, only_urls=urls)

    for image_url in urls - still_referenced:
        try:
            file_path = image_url_to_path(image_url)
            file_path.unlink(missing_ok=True)
            file_path.parent.rmdir()
        except (ImageError, OSError):
            continue


def cleanup_orphan_images(
    db: Session,
    *,
    min_age_hours: float = 24.0,
    dry_run: bool = False,
    upload_dir: Path | None = None,
) -> CleanupResult:
    """清理不再被任何帖子或用户资料引用、且超过指定时间的图片文件。"""
    root = (upload_dir or image_upload_root()).resolve()
    images_root = (root / "images").resolve()
    if not images_root.is_dir():
        return CleanupResult(
            scanned_files=0,
            referenced_files=0,
            recent_files=0,
            candidate_files=0,
            deleted_files=0,
            freed_bytes=0,
            dry_run=dry_run,
        )

    referenced = _referenced_image_urls(db)

    cutoff = time.time() - max(0.0, min_age_hours) * 3600
    scanned_files = 0
    referenced_files = 0
    recent_files = 0
    candidate_files = 0
    deleted_files = 0
    freed_bytes = 0

    for file_path in images_root.rglob("*"):
        if not file_path.is_file():
            continue

        scanned_files += 1
        try:
            relative_path = file_path.relative_to(root).as_posix()
            image_url = f"/uploads/{relative_path}"
            stat = file_path.stat()
        except OSError:
            continue

        if image_url in referenced:
            referenced_files += 1
            continue

        if stat.st_mtime > cutoff:
            recent_files += 1
            continue

        candidate_files += 1
        if dry_run:
            continue

        try:
            file_path.unlink()
            deleted_files += 1
            freed_bytes += stat.st_size
        except OSError:
            continue

    if not dry_run:
        directories = sorted(
            (
                directory
                for directory in images_root.rglob("*")
                if directory.is_dir()
            ),
            key=lambda directory: len(directory.parts),
            reverse=True,
        )
        for directory in directories:
            try:
                directory.rmdir()
            except OSError:
                continue

    return CleanupResult(
        scanned_files=scanned_files,
        referenced_files=referenced_files,
        recent_files=recent_files,
        candidate_files=candidate_files,
        deleted_files=deleted_files,
        freed_bytes=freed_bytes,
        dry_run=dry_run,
    )

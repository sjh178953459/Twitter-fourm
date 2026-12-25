# 图片上传接口
from pathlib import Path
from uuid import uuid4

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile,
    status,
)

from app.core.config import settings
from app.deps import get_current_user
from app.models import User
from app.schemas.media import ImageUploadResponse

router = APIRouter(
    prefix="/media",
    tags=["媒体"],
)


def detect_image_extension(header: bytes) -> str | None:
    """根据文件头的魔数判断图片格式，不信任客户端传来的文件名和 MIME。"""
    if header.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if header.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if header.startswith((b"GIF87a", b"GIF89a")):
        return "gif"
    if (
        len(header) >= 12
        and header[:4] == b"RIFF"
        and header[8:12] == b"WEBP"
    ):
        return "webp"
    return None


# 上传图片：必须登录，成功返回站内相对地址
@router.post(
    "/images",
    response_model=ImageUploadResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
) -> ImageUploadResponse:
    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    content = bytearray()

    while chunk := await file.read(1024 * 1024):
        content.extend(chunk)
        if len(content) > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                detail=(
                    f"图片不能超过 {settings.max_upload_size_mb}MB"
                ),
            )

    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="图片文件为空",
        )

    extension = detect_image_extension(bytes(content[:16]))
    if extension is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="只支持 JPG、PNG、WebP 或 GIF 图片",
        )

    user_dir = (
        Path(settings.upload_dir) / "images" / str(current_user.id)
    )
    user_dir.mkdir(parents=True, exist_ok=True)

    filename = f"{uuid4().hex}.{extension}"
    (user_dir / filename).write_bytes(content)

    return ImageUploadResponse(
        url=f"/uploads/images/{current_user.id}/{filename}"
    )

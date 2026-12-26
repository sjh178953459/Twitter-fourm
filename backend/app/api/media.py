# 图片上传接口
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
from app.services.image_storage import (
    ImageError,
    process_image,
    save_processed_image,
)

router = APIRouter(
    prefix="/media",
    tags=["媒体"],
)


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

    try:
        processed = process_image(bytes(content))
    except ImageError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    try:
        url, thumbnail_url = save_processed_image(
            current_user.id,
            processed,
        )
    except OSError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="图片保存失败，请稍后重试",
        ) from exc

    return ImageUploadResponse(
        url=url,
        thumbnail_url=thumbnail_url,
    )

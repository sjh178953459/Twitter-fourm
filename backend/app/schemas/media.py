from pydantic import BaseModel


class ImageUploadResponse(BaseModel):
    # 站内相对地址，例如 /uploads/images/3/xxxx.webp
    url: str
    # 缩略图地址，例如 /uploads/images/3/xxxx_thumb.webp
    thumbnail_url: str

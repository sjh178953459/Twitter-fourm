from datetime import datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)


# 发帖 / 改帖的公共校验逻辑
class PostContent(BaseModel):
    content: str = Field(default="", max_length=500)

    @field_validator("content")
    @classmethod
    def strip_content(cls, value: str) -> str:
        # 去掉首尾空白；是否允许为空由下面的发帖 / 改帖校验决定
        return value.strip()


# 发帖请求体
class PostCreate(PostContent):
    # 最多 4 张图片，地址来自上传接口 /media/images
    image_urls: list[str] = Field(default_factory=list, max_length=4)

    @model_validator(mode="after")
    def require_content_or_images(self) -> "PostCreate":
        if not self.content and not self.image_urls:
            raise ValueError("帖子内容和图片不能同时为空")
        return self


# 修改帖子请求体：目前只允许修改正文，图片保持不变
# 正文可以为空，但帖子必须至少还有正文或图片，这个约束在接口里根据帖子现状判断
class PostUpdate(BaseModel):
    content: str = Field(max_length=500)

    @field_validator("content")
    @classmethod
    def strip_update_content(cls, value: str) -> str:
        return value.strip()


# 帖子中展示的作者信息
# 不复用 UserResponse，避免把邮箱等隐私字段暴露给所有人
class PostAuthor(BaseModel):
    id: int
    username: str
    display_name: str
    avatar_url: str | None

    model_config = ConfigDict(from_attributes=True)


# 帖子响应体
class PostResponse(BaseModel):
    id: int
    content: str
    created_at: datetime
    updated_at: datetime
    author: PostAuthor
    image_urls: list[str] = Field(default_factory=list)
    image_thumbnail_urls: list[str] = Field(default_factory=list)
    like_count: int = 0
    comment_count: int = 0
    liked_by_me: bool = False

    model_config = ConfigDict(from_attributes=True)

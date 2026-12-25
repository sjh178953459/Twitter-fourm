from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


# 发帖 / 改帖的公共校验逻辑
class PostContent(BaseModel):
    content: str = Field(min_length=1, max_length=500)

    @field_validator("content")
    @classmethod
    def strip_content(cls, value: str) -> str:
        # 去掉首尾空白后再检查一次，避免只发空格也能通过
        value = value.strip()
        if not value:
            raise ValueError("帖子内容不能为空")
        return value


# 发帖请求体
class PostCreate(PostContent):
    pass


# 修改帖子请求体：目前和发帖一样，单独定义方便以后扩展字段
class PostUpdate(PostContent):
    pass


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

    model_config = ConfigDict(from_attributes=True)

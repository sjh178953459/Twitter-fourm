from datetime import datetime

from pydantic import BaseModel,ConfigDict,Field

# 返回给前端的用户信息;不传password——hash
class UserResponse(BaseModel):
    id : int
    username : str
    email : str
    display_name : str
    bio : str | None
    avatar_url : str | None
    cover_url : str | None
    created_at : datetime

    model_config = ConfigDict(from_attributes=True)


# 修改当前用户资料的请求体。
# 只有请求里出现的字段才会被更新；把字段显式传成 null 表示清除。
class UserUpdate(BaseModel):
    avatar_url : str | None = Field(default=None,max_length=500)
    cover_url : str | None = Field(default=None,max_length=500)

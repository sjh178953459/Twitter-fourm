from datetime import datetime

from pydantic import BaseModel,ConfigDict

# 返回给前端的用户信息;不传password——hash
class UserResponse(BaseModel):
    id : int
    username : str
    email : str
    display_name : str
    bio : str | None
    avatar_url : str | None
    created_at : datetime

    model_config = ConfigDict(from_attributes=True)
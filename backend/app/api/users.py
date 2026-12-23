# 用户相关接口
from fastapi import APIRouter,Depends

from app.deps import get_current_user
from app.models import User
from app.schemas.user import UserResponse

router = APIRouter(
    prefix="/users",
    tags=["用户"]
)

# 查询用户
@router.get("/me",response_model=UserResponse)
def read_current_user(
    current_user:User = Depends(get_current_user)
) -> User:
    # 返回当前登录用户的信息，调用接口请求头会携带 Bearer token
    return current_user
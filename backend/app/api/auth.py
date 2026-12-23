# 认证接口
# 不带/api前缀
# 前端调用 /api/auth/register，Vite 代理去掉 /api 后，后端收到的就是 /auth/register。
from fastapi import APIRouter,Depends,HTTPException,status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import (
    create_access_token,
    hash_password,
    verify_password
)
from app.deps import get_db
from app.models import User
from app.schemas.auth import LoginRequest,RegisterRequest,TokenResponse
from app.schemas.user import UserResponse

# 实例化路由
router = APIRouter(
    prefix="/auth",
    tags=["认证"]
)

# 注册新用户
@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register(
    payload : RegisterRequest,
    db : Session = Depends(get_db)
) -> User:
    # 检查用户是否被占用
    existing_username = db.scalar(
        select(User).where(User.username == payload.username)
    )
    if existing_username is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="用户已存在"
        )
    # 验证邮箱是否已注册
    existing_email = db.scalar(
        select(User).where(User.email == payload.email)
    )
    if existing_email is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="邮箱已存在"
        )
    # 创建用户对象
    user = User(
        username=payload.username,
        email=payload.email,
        password_hash=hash_password(payload.password),
        display_name=payload.display_name or payload.username
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


# 登录接口
@router.post("/login",response_model=TokenResponse)
def login(
    payload:LoginRequest,
    db:Session = Depends(get_db)
) -> TokenResponse:
    user = db.scalar(select(User).where(User.username == payload.username))
    # 统一返回错误信息
    if user is None or not verify_password(payload.password,user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="用户名或密码错误"
        )

    token = create_access_token(user.id)
    return TokenResponse(access_token=token)

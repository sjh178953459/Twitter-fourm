# 存放 FastAPI 接口反复用到的公共依赖
# 获取数据库会话
# 从请求头读取token并找到当前登录用户

from collections.abc import Generator

from fastapi import Depends,HTTPException,status
from fastapi.security import HTTPAuthorizationCredentials,HTTPBearer
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.security import decode_access_token
from app.models import User

# 读取请求头
bearer_scheme = HTTPBearer()
# 读取接口用：没有 token 或 token 无效时返回 None，而不是直接拒绝请求
bearer_scheme_optional = HTTPBearer(auto_error=False)

def get_db() -> Generator[Session,None,None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# 验证token
def get_current_user(
        credentials:HTTPAuthorizationCredentials = Depends(bearer_scheme),
        db:Session = Depends(get_db)
) -> User:
    # 解析用户字符串
    user_id = decode_access_token(credentials.credentials)

    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="登录凭证无效或已过期"
        )

    user = db.get(User,user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="用户不存在"
        )

    return user


def get_current_user_optional(
        credentials: HTTPAuthorizationCredentials | None = Depends(
            bearer_scheme_optional
        ),
        db: Session = Depends(get_db)
) -> User | None:
    if credentials is None:
        return None

    user_id = decode_access_token(credentials.credentials)
    if user_id is None:
        return None

    return db.get(User, user_id)

# 用户相关接口
from fastapi import APIRouter,Depends,HTTPException,status
from sqlalchemy.orm import Session

from app.deps import get_current_user,get_db
from app.models import User
from app.schemas.user import UserResponse,UserUpdate
from app.services.image_storage import (
    ImageError,
    delete_unreferenced_image_files,
    user_image_path,
)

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


# 修改当前用户的头像和个人主页背景图。
# 图片地址只能引用当前用户自己上传、且真实存在的文件；
# 把某个字段显式传成 null 可以清除对应的图片。
@router.patch("/me",response_model=UserResponse)
def update_current_user(
    payload:UserUpdate,
    current_user:User = Depends(get_current_user),
    db:Session = Depends(get_db),
) -> User:
    # exclude_unset 用来区分“没传这个字段”和“显式传了 null”
    changes = payload.model_dump(exclude_unset=True)

    # 先全部校验，再统一写入，避免校验失败时留下了改到一半的对象
    for value in changes.values():
        if value is not None:
            try:
                user_image_path(current_user.id,value)
            except ImageError as exc:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=str(exc),
                ) from exc

    old_urls:list[str] = []
    for field in changes:
        old_value = getattr(current_user,field)
        if old_value:
            old_urls.append(old_value)

    for field,value in changes.items():
        setattr(current_user,field,value)

    db.commit()
    db.refresh(current_user)

    # 换下来的旧图如果已经没有任何帖子或用户资料引用，立即清理
    delete_unreferenced_image_files(db,old_urls)
    return current_user

# 帖子相关接口
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.deps import get_current_user, get_db
from app.models import Post, User
from app.schemas.post import PostCreate, PostResponse, PostUpdate

router = APIRouter(
    prefix="/posts",
    tags=["帖子"],
)


def get_post_or_404(db: Session, post_id: int) -> Post:
    # selectinload 提前把 author 查出来，序列化响应时不用再逐条查用户
    post = db.scalar(
        select(Post)
        .options(selectinload(Post.author))
        .where(Post.id == post_id)
    )
    if post is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="帖子不存在",
        )
    return post


def get_own_post(db: Session, post_id: int, current_user: User) -> Post:
    post = get_post_or_404(db, post_id)
    if post.author_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="只能修改或删除自己的帖子",
        )
    return post


# 发帖：必须登录
@router.post(
    "",
    response_model=PostResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_post(
    payload: PostCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Post:
    post = Post(
        author_id=current_user.id,
        content=payload.content,
    )

    db.add(post)
    db.commit()

    # 重新查询一次，确保 author 和数据库生成的时间都拿全
    return get_post_or_404(db, post.id)


# 动态流：按发布时间倒序，支持 limit/offset 分页
# 读取接口不要求登录，方便以后做公开的 Explore 页
@router.get("", response_model=list[PostResponse])
def list_posts(
    limit: int = Query(20, ge=1, le=50),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
) -> list[Post]:
    posts = db.scalars(
        select(Post)
        .options(selectinload(Post.author))
        .order_by(Post.id.desc())
        .offset(offset)
        .limit(limit)
    )
    return list(posts)


# 帖子详情
@router.get("/{post_id}", response_model=PostResponse)
def read_post(
    post_id: int,
    db: Session = Depends(get_db),
) -> Post:
    return get_post_or_404(db, post_id)


# 修改帖子：只有作者本人可以改
@router.patch("/{post_id}", response_model=PostResponse)
def update_post(
    post_id: int,
    payload: PostUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Post:
    post = get_own_post(db, post_id, current_user)
    post.content = payload.content

    db.commit()
    return get_post_or_404(db, post.id)


# 删除帖子：只有作者本人可以删，成功返回 204 没有响应体
@router.delete(
    "/{post_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_post(
    post_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    post = get_own_post(db, post_id, current_user)
    db.delete(post)
    db.commit()

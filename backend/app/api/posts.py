# 帖子相关接口
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.deps import (
    get_current_user,
    get_current_user_optional,
    get_db,
)
from app.models import Post, PostImage, PostLike, User
from app.schemas.post import PostCreate, PostResponse, PostUpdate
from app.services.image_storage import (
    ImageError,
    delete_unreferenced_image_files,
    resolve_post_image,
)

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


def mark_liked_by(posts: list[Post], current_user: User | None) -> None:
    """根据当前登录用户给帖子打上 liked_by_me 标记，供响应模型使用。"""
    for post in posts:
        post.liked_by_me = bool(
            current_user
            and any(like.user_id == current_user.id for like in post.likes)
        )


def build_post_images(
    current_user: User,
    image_urls: list[str],
) -> list[PostImage]:
    """校验图片引用并构建 PostImage 对象。"""
    images: list[PostImage] = []
    seen: set[str] = set()
    for image_url in image_urls:
        if image_url in seen:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="图片地址无效",
            )
        seen.add(image_url)

        try:
            thumbnail_url = resolve_post_image(
                current_user.id,
                image_url,
            )
        except ImageError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(exc),
            ) from exc

        images.append(
            PostImage(
                image_url=image_url,
                thumbnail_url=thumbnail_url,
                position=len(images),
            )
        )
    return images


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
    images = build_post_images(current_user, payload.image_urls)

    post = Post(
        author_id=current_user.id,
        content=payload.content,
        images=images,
    )

    db.add(post)
    db.commit()

    # 重新查询一次，确保 author、图片和数据库生成的时间都拿全
    created_post = get_post_or_404(db, post.id)
    mark_liked_by([created_post], current_user)
    return created_post


# 动态流：按发布时间倒序，支持 limit/offset 分页
# 读取接口不要求登录，方便以后做公开的 Explore 页
@router.get("", response_model=list[PostResponse])
def list_posts(
    limit: int = Query(20, ge=1, le=50),
    offset: int = Query(0, ge=0),
    current_user: User | None = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
) -> list[Post]:
    posts = list(
        db.scalars(
            select(Post)
            .options(selectinload(Post.author))
            .order_by(Post.id.desc())
            .offset(offset)
            .limit(limit)
        )
    )
    mark_liked_by(posts, current_user)
    return posts


# 帖子详情
@router.get("/{post_id}", response_model=PostResponse)
def read_post(
    post_id: int,
    current_user: User | None = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
) -> Post:
    post = get_post_or_404(db, post_id)
    mark_liked_by([post], current_user)
    return post


# 修改帖子：只有作者本人可以改
@router.patch("/{post_id}", response_model=PostResponse)
def update_post(
    post_id: int,
    payload: PostUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Post:
    post = get_own_post(db, post_id, current_user)
    if not payload.content and not post.images:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="帖子内容不能为空",
        )

    post.content = payload.content

    db.commit()
    updated_post = get_post_or_404(db, post.id)
    mark_liked_by([updated_post], current_user)
    return updated_post


# 点赞：重复点赞不会重复插入，接口保持幂等
@router.post("/{post_id}/like", response_model=PostResponse)
def like_post(
    post_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Post:
    post = get_post_or_404(db, post_id)

    already_liked = any(
        like.user_id == current_user.id for like in post.likes
    )
    if not already_liked:
        post.likes.append(PostLike(user_id=current_user.id))
        db.commit()

    mark_liked_by([post], current_user)
    return post


# 取消点赞：同样保持幂等
@router.delete("/{post_id}/like", response_model=PostResponse)
def unlike_post(
    post_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Post:
    post = get_post_or_404(db, post_id)

    existing_like = next(
        (
            like
            for like in post.likes
            if like.user_id == current_user.id
        ),
        None,
    )
    if existing_like is not None:
        post.likes.remove(existing_like)
        db.commit()

    mark_liked_by([post], current_user)
    return post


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
    image_urls = [
        url
        for image in post.images
        for url in (image.image_url, image.thumbnail_url)
        if url
    ]
    db.delete(post)
    db.commit()
    delete_unreferenced_image_files(db, image_urls)

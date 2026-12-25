# 评论相关接口
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.deps import get_current_user, get_db
from app.models import Comment, Post, User
from app.schemas.comment import CommentCreate, CommentResponse

router = APIRouter(
    prefix="/posts",
    tags=["评论"],
)


def ensure_post_exists(db: Session, post_id: int) -> None:
    post_id_in_db = db.scalar(select(Post.id).where(Post.id == post_id))
    if post_id_in_db is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="帖子不存在",
        )


def get_comment_or_404(db: Session, comment_id: int) -> Comment:
    comment = db.scalar(
        select(Comment)
        .options(selectinload(Comment.author))
        .where(Comment.id == comment_id)
    )
    if comment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="评论不存在",
        )
    return comment


# 评论列表：按时间正序，最早的评论在上方
@router.get(
    "/{post_id}/comments",
    response_model=list[CommentResponse],
)
def list_comments(
    post_id: int,
    db: Session = Depends(get_db),
) -> list[Comment]:
    ensure_post_exists(db, post_id)

    comments = db.scalars(
        select(Comment)
        .options(selectinload(Comment.author))
        .where(Comment.post_id == post_id)
        .order_by(Comment.id.asc())
    )
    return list(comments)


# 发评论：必须登录，评论内容只允许纯文本
@router.post(
    "/{post_id}/comments",
    response_model=CommentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_comment(
    post_id: int,
    payload: CommentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Comment:
    ensure_post_exists(db, post_id)

    comment = Comment(
        post_id=post_id,
        author_id=current_user.id,
        content=payload.content,
    )
    db.add(comment)
    db.commit()

    return get_comment_or_404(db, comment.id)


# 删除评论：只有评论作者本人可以删
@router.delete(
    "/{post_id}/comments/{comment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_comment(
    post_id: int,
    comment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    ensure_post_exists(db, post_id)

    comment = db.scalar(
        select(Comment).where(
            Comment.id == comment_id,
            Comment.post_id == post_id,
        )
    )
    if comment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="评论不存在",
        )

    if comment.author_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="只能删除自己的评论",
        )

    db.delete(comment)
    db.commit()

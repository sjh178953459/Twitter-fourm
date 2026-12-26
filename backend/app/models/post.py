from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.user import User

if TYPE_CHECKING:
    from app.models.comment import Comment
    from app.models.post_image import PostImage
    from app.models.post_like import PostLike


class Post(Base):
    __tablename__ = "posts"

    # 主键
    id: Mapped[int] = mapped_column(primary_key=True)

    # 作者 id：外键指向 users.id
    # ondelete="CASCADE" 表示用户被删除时，他发的帖子一起删除
    author_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # 帖子正文
    content: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    # 发布时间：插入时由数据库自动填当前时间
    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=func.now(),
    )

    # 最后编辑时间：插入时自动填，之后每次 update 自动刷新
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    # ORM 关系：post.author 可以直接取到 User 对象
    # 数据库里真正保存的仍然是 author_id 这个外键
    author: Mapped[User] = relationship()

    # 帖子图片按 position 排序；selectin 让列表查询时一次性把图片查出来
    images: Mapped[list["PostImage"]] = relationship(
        back_populates="post",
        cascade="all, delete-orphan",
        order_by="PostImage.position",
        lazy="selectin",
    )

    # 评论和点赞也用 selectin 批量加载，方便直接统计数量
    comments: Mapped[list["Comment"]] = relationship(
        back_populates="post",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    likes: Mapped[list["PostLike"]] = relationship(
        back_populates="post",
        cascade="all, delete-orphan",
        lazy="selectin",
    )

    @property
    def image_urls(self) -> list[str]:
        return [image.image_url for image in self.images]

    @property
    def image_thumbnail_urls(self) -> list[str]:
        return [
            image.thumbnail_url or image.image_url
            for image in self.images
        ]

    @property
    def like_count(self) -> int:
        return len(self.likes)

    @property
    def comment_count(self) -> int:
        return len(self.comments)

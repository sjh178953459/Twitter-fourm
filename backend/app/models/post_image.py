from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.post import Post


class PostImage(Base):
    __tablename__ = "post_images"

    id: Mapped[int] = mapped_column(primary_key=True)

    post_id: Mapped[int] = mapped_column(
        ForeignKey("posts.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # 保存 /uploads/images/... 这样的站内路径，不保存服务器绝对路径
    image_url: Mapped[str] = mapped_column(String(500), nullable=False)

    # 缩略图地址；老图片可能没有缩略图，留空时前端退回原图
    thumbnail_url: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True,
    )

    # 一张帖子最多 4 张图片，position 决定展示顺序
    position: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default="0",
    )

    post: Mapped["Post"] = relationship(back_populates="images")

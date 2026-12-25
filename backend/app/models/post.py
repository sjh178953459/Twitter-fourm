from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.user import User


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

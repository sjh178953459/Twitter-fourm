from datetime import datetime

from sqlalchemy import DateTime,String,Text,func
from sqlalchemy.orm import Mapped,mapped_column

from app.core.database import Base

class User(Base):
    __tablename__ = "users"

    # 主键
    id : Mapped[int] = mapped_column(primary_key=True)
    # 用户名
    username : Mapped[str] = mapped_column(
        String(50),
        unique=True,
        nullable=False
    )
    # 邮箱
    email : Mapped[str] = mapped_column(
        String(255),
        unique=True,
        nullable=False
    )
    # 密码哈希:保存加密后的密码
    password_hash:Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )
    # 显示昵称,不传默认空字符串
    display_name: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default=""
    )
    # 个人简介,允许为空
    bio : Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )
    # 头像连接：允许为空
    avatar_url : Mapped[str | None] = mapped_column(
        String(500),
        nullable=True
    )
    # 个人主页背景图地址：允许为空
    cover_url : Mapped[str | None] = mapped_column(
        String(500),
        nullable=True
    )
    # 注册时间：存入时自动记录
    created_at : Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=func.now()
    )

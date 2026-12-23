# Alembic 每次执行命令时都会运行这个文件。
# 它负责：读取 .env 中的数据库地址，并把项目的模型交给 Alembic 做比较。
from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool

# 导入项目配置、模型基类以及所有模型。
# 这里的 models 看起来没有被使用，但导入它会执行 models/__init__.py，
# 从而把 User 注册到 Base.metadata 中。
# 如果不导入它，Alembic 就无法发现 users 表。
from app import models  # noqa: F401
from app.core.config import settings
from app.core.database import Base

# Alembic 提供的配置对象，对应当前目录的 alembic.ini
config = context.config

# 按照 alembic.ini 中的配置初始化日志
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# 把 .env 里的 DATABASE_URL 设置给 Alembic
# 这样 alembic.ini 中就不需要重复写数据库账号和密码
config.set_main_option("sqlalchemy.url", settings.database_url)

# 告诉 Alembic：目标表结构来自 Base.metadata
# User 类的表信息会在导入 models 时被注册进 Base.metadata
target_metadata = Base.metadata


def run_migrations_offline() -> None:
    """离线模式：只生成 SQL 文本，不连接数据库。"""
    # 从配置中读取数据库地址
    url = config.get_main_option("sqlalchemy.url")

    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """在线模式：连接数据库并真正执行迁移。"""
    # 根据数据库配置创建 SQLAlchemy 引擎
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    # 打开数据库连接，并在连接上执行迁移
    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
        )

        with context.begin_transaction():
            context.run_migrations()


# 如果使用离线模式，就调用离线函数，否则调用在线函数
if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
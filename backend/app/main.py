from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app.api import auth, comments, media, posts, users
from app.core.config import settings

app = FastAPI(
    title= "Forum API",
)

# 注册接口路由
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(posts.router)
app.include_router(comments.router)
app.include_router(media.router)


@app.get("/health")
def health() -> dict[str,str]:
    return {
        "status" : "ok"
    }


# 上传的文件通过 /uploads/... 直接访问
uploads_dir = Path(settings.upload_dir)
uploads_dir.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")

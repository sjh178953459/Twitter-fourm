from fastapi import FastAPI

from app.api import auth, posts, users

app = FastAPI(
    title= "Forum API",
)

# 注册接口路由
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(posts.router)


@app.get("/health")
def health() -> dict[str,str]:
    return {
        "status" : "ok"
    }

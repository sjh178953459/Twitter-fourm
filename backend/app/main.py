from fastapi import FastAPI

from app.api import auth,users

app = FastAPI(
    title= "Forum API",
)

# 注册印证路由
app.include_router(auth.router)
app.include_router(users.router)


@app.get("/health")
def health() -> dict[str,str]:
    return {
        "status" : "ok"
    }
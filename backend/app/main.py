from fastapi import FastAPI

app = FastAPI(
    title= "Forum API",
)

@app.get("/health")
def health() -> dict[str,str]:
    return {
        "status" : "ok"
    }
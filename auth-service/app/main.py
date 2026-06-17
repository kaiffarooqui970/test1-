from fastapi import FastAPI

from app.routers.auth import router as auth_router

app = FastAPI(
    title="PFIMS Auth Service",
    version="1.0.0",
    description="Authentication microservice — JWT issuance and user management.",
)

app.include_router(auth_router)


@app.get("/health", tags=["ops"])
async def health() -> dict:
    return {"status": "ok", "service": "auth"}

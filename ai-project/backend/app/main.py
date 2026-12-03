
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings

from app.routes.auth import router as auth_router
from app.routes.health import router as health_router
from app.routes.documents import router as documents_router
from app.routes.search import router as search_router
from app.routes.rag import router as rag_router
from app.routes.conversations import router as conversations_router
from app.routes.agent_executions import router as agent_executions_router
from app.routes.evaluation import router as evaluation_router
from app.routes.team import router as team_router
from app.routes.company import router as company_router


app = FastAPI(
    title="NEXUS AI API",
    description="Enterprise AI Knowledge Platform API",
)

PRODUCTION_FRONTEND_ORIGINS = (
    "https://nexus-rag-platform.vercel.app",
)
allowed_origins = {
    origin.strip()
    for origin in settings.frontend_origin.split(",")
    if origin.strip()
}
allowed_origins.update(PRODUCTION_FRONTEND_ORIGINS)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(health_router, prefix="/api/v1")
app.include_router(auth_router, prefix="/api/v1")
app.include_router(documents_router, prefix="/api/v1")
app.include_router(search_router, prefix="/api/v1")
app.include_router(rag_router, prefix="/api/v1")
app.include_router(conversations_router, prefix="/api/v1")
app.include_router(agent_executions_router, prefix="/api/v1")
app.include_router(evaluation_router, prefix="/api/v1")
app.include_router(team_router, prefix="/api/v1")
app.include_router(company_router, prefix="/api/v1")


@app.get("/", tags=["health"])
def root() -> dict[str, str]:
    return {
        "application": "NEXUS AI",
        "message": "Enterprise AI Knowledge Platform API is running",
        "status": "success",
    }


@app.get("/health", tags=["health"])
def health() -> dict[str, str]:
    return {
        "application": "NEXUS AI",
        "status": "healthy",
    }

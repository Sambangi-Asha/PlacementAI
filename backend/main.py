import os
from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware

from security import current_user

from rate_limiter import (
    ai_limit,
    orchestrator_limit,
    compiler_limit
)

from database import Base, engine

from routers.auth import router as auth_router
from routers.resume import router as resume_router
from routers.coding import router as coding_router
from routers.interview import router as interview_router
from routers.orchestrator import router as orchestrator_router
from routers.compiler import router as compiler_router

from routers import (
    dashboard,
    learning,
    company,
    aptitude,
    evaluator
)


Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Placement Assistant API"
)


# ==================================================
# CORS CONFIGURATION
# ==================================================

# Local development origins
allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]

# Additional trusted frontend origins for deployment
cloud_origins = os.getenv("CORS_ORIGINS", "")

for origin in cloud_origins.split(","):
    origin = origin.strip().rstrip("/")

    if origin and origin not in allowed_origins:
        if not origin.startswith("https://") or "*" in origin:
            raise RuntimeError("Invalid production CORS origin.")

        allowed_origins.append(origin)


app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# ==================================================
# AUTHENTICATION
# ==================================================

app.include_router(auth_router)


# ==================================================
# PROTECTED AI AGENTS
# ==================================================

ai_dependencies = [
    Depends(current_user),
    Depends(ai_limit)
]

app.include_router(
    coding_router,
    dependencies=ai_dependencies
)

app.include_router(
    interview_router,
    dependencies=ai_dependencies
)

app.include_router(
    learning.router,
    dependencies=ai_dependencies
)

app.include_router(
    company.router,
    dependencies=ai_dependencies
)

app.include_router(
    aptitude.router,
    dependencies=ai_dependencies
)

app.include_router(
    evaluator.router,
    dependencies=ai_dependencies
)


# ==================================================
# RESUME AGENT
# ==================================================

app.include_router(
    resume_router,
    dependencies=[Depends(current_user)]
)


# ==================================================
# ORCHESTRATOR
# ==================================================

app.include_router(
    orchestrator_router,
    dependencies=[
        Depends(current_user),
        Depends(orchestrator_limit)
    ]
)


# ==================================================
# DOCKER COMPILER
# ==================================================

app.include_router(
    compiler_router,
    dependencies=[
        Depends(current_user),
        Depends(compiler_limit)
    ]
)


# ==================================================
# DASHBOARD
# ==================================================

app.include_router(
    dashboard.router,
    dependencies=[Depends(current_user)]
)


# ==================================================
# HOME ENDPOINT
# ==================================================

@app.get("/")
def home():

    return {
        "message": (
            "Welcome to the AI Multi-Agent "
            "Placement Assistant"
        )
    }
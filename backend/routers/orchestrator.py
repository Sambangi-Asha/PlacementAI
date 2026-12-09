
from typing import Optional

from fastapi import APIRouter
from pydantic import BaseModel, Field

from orchestrator import run_all_agents


router = APIRouter(
    prefix="/orchestrator",
    tags=["AI Orchestrator"]
)


class OrchestratorRequest(BaseModel):

    resume_text: Optional[str] = Field(
        default="",
        max_length=30000
    )

    language: str = Field(
        min_length=1,
        max_length=50
    )

    difficulty: str = Field(
        min_length=1,
        max_length=30
    )

    role: str = Field(
        min_length=1,
        max_length=150
    )

    experience: str = Field(
        min_length=1,
        max_length=100
    )

    skills: str = Field(
        default="",
        max_length=1500
    )

    goal: str = Field(
        min_length=1,
        max_length=300
    )

    level: Optional[str] = Field(
        default="Beginner",
        max_length=50
    )

    days: Optional[int] = Field(
        default=None,
        ge=1,
        le=365,
        strict=True
    )

    company: str = Field(
        min_length=1,
        max_length=150
    )

    topic: str = Field(
        min_length=1,
        max_length=200
    )


@router.post("/run")
def run(request: OrchestratorRequest):

    return run_all_agents(
        request.model_dump()
    )

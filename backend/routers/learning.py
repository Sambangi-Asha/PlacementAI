
from typing import Optional

from fastapi import APIRouter
from pydantic import BaseModel, Field
from agents.learning_agent import generate_learning_plan


router = APIRouter(
    prefix="/learning",
    tags=["Learning"]
)


class LearningRequest(BaseModel):

    skill: str

    level: str

    days: Optional[int] = Field(
        default=None,
        ge=1,
        le=365,
        strict=True
    )


@router.post("/roadmap")
def roadmap(data: LearningRequest):

    result = generate_learning_plan(
        data.skill,
        data.level,
        data.days
    )

    return {
        "roadmap": result
    }

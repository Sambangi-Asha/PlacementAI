from fastapi import APIRouter
from pydantic import BaseModel
from agents.aptitude_agent import aptitude_questions

router = APIRouter(
    prefix="/aptitude",
    tags=["Aptitude"]
)

class AptitudeRequest(BaseModel):
    topic: str
    difficulty: str

@router.post("/questions")
def questions(data: AptitudeRequest):

    result = aptitude_questions(
        data.topic,
        data.difficulty
    )

    return {
        "questions": result
    }
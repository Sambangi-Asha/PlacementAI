from fastapi import APIRouter
from pydantic import BaseModel
from agents.coding_agent import generate_questions

router = APIRouter(
    prefix="/coding",
    tags=["Coding Agent"]
)

class CodingRequest(BaseModel):
    language: str
    difficulty: str

@router.post("/questions")
def coding_questions(data: CodingRequest):

    result = generate_questions(
        data.language,
        data.difficulty
    )

    return {
        "questions": result
    }
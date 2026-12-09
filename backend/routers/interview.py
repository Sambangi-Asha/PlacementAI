from fastapi import APIRouter
from pydantic import BaseModel
from agents.interview_agent import interview_questions

router = APIRouter(
    prefix="/interview",
    tags=["Interview Agent"]
)

class InterviewRequest(BaseModel):
    role: str
    experience: str
    skills: str

@router.post("/questions")
def generate(data: InterviewRequest):

    result = interview_questions(
        data.role,
        data.experience,
        data.skills
    )

    return {
        "questions": result
    }
from fastapi import APIRouter
from pydantic import BaseModel

from agents.code_evaluator import evaluate_code

router = APIRouter(
    prefix="/evaluate",
    tags=["Code Evaluation"]
)


class EvaluationRequest(BaseModel):
    question: str
    answer: str


@router.post("")
def evaluate(request: EvaluationRequest):

    result = evaluate_code(
        request.question,
        request.answer
    )

    return {
        "evaluation": result
    }
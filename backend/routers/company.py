from fastapi import APIRouter
from pydantic import BaseModel
from agents.company_agent import company_preparation

router = APIRouter(
    prefix="/company",
    tags=["Company"]
)

class CompanyRequest(BaseModel):
    company: str
    role: str

@router.post("/prepare")
def prepare(data: CompanyRequest):

    result = company_preparation(
        data.company,
        data.role
    )

    return {
        "preparation": result
    }

from pydantic import BaseModel, Field


class RAGQuestionRequest(BaseModel):
    question: str = Field(
        min_length=3,
        max_length=2000,
        description="Question about company documents",
    )

    top_k: int = Field(
        default=5,
        ge=1,
        le=20,
        description="Number of relevant document chunks to retrieve",
    )


class RAGSourceResponse(BaseModel):
    document_id: str
    filename: str
    chunk_id: str
    chunk_index: int
    page_number: int | None
    similarity_score: float


class RAGAnswerResponse(BaseModel):
    question: str
    answer: str
    sources: list[RAGSourceResponse]

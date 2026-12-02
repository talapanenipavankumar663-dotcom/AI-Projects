from pydantic import BaseModel, Field


class SemanticSearchRequest(BaseModel):
    question: str = Field(
        min_length=3,
        max_length=2000,
    )
    top_k: int = Field(
        default=5,
        ge=1,
        le=20,
    )


class SearchResult(BaseModel):
    chunk_id: str
    document_id: str
    filename: str
    chunk_index: int
    page_number: int | None
    content: str
    similarity_score: float


class SemanticSearchResponse(BaseModel):
    question: str
    results: list[SearchResult]
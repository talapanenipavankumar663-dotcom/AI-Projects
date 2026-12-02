
from pydantic import BaseModel, Field


class EvaluationChunk(BaseModel):
    similarity_score: float = Field(ge=0.0, le=1.0)


class EvaluationRequest(BaseModel):
    question: str = Field(min_length=3, max_length=2000)
    answer: str = Field(min_length=1)
    context: str = Field(min_length=1)
    retrieved_chunks: list[EvaluationChunk] = Field(default_factory=list)


class MetricEvaluationResponse(BaseModel):
    score: float
    status: str
    feedback: str | None = None


class FaithfulnessClaimResponse(BaseModel):
    claim: str
    verdict: str
    evidence: list[str] = Field(default_factory=list)
    explanation: str = ""


class FaithfulnessClaimSummary(BaseModel):
    total: int
    supported: int
    partially_supported: int
    unsupported: int


class FaithfulnessEvaluationResponse(MetricEvaluationResponse):
    faithfulness: bool
    claims: list[FaithfulnessClaimResponse] = Field(default_factory=list)
    claim_summary: FaithfulnessClaimSummary | None = None


class RAGEvaluationResponse(BaseModel):
    overall_score: float | None
    overall_status: str
    retrieval_relevance: MetricEvaluationResponse
    answer_relevance: MetricEvaluationResponse
    faithfulness: FaithfulnessEvaluationResponse


class EvaluationReportResponse(BaseModel):
    total_evaluations: int
    average_score: float
    faithful_count: int
    unfaithful_count: int
    faithfulness_rate: float
    status_distribution: dict[str, int]

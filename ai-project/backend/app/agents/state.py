
from typing import Any, TypedDict
from uuid import UUID


class NexusAgentState(TypedDict, total=False):
    # Authenticated user and company
    company_id: UUID
    user_id: UUID

    # User question and conversation context
    question: str
    conversation_history: list[dict[str, str]]
    top_k: int

    # Query router output
    query_type: str
    routing_reason: str

    # Document retrieval output
    retrieved_chunks: list[dict[str, Any]]
    sources: list[dict[str, Any]]

    # Generated answer and evaluation context
    answer: str
    context: str

    # Answer validation
    is_valid: bool
    validation_feedback: str

    # Workflow tracking
    error: str | None
    execution_steps: list[str]

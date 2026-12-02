
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ConversationCreateRequest(BaseModel):
    title: str = Field(
        default="New Conversation",
        min_length=1,
        max_length=255,
    )


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    role: str
    content: str
    created_at: datetime


class ConversationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    created_at: datetime


class ConversationDetailResponse(ConversationResponse):
    messages: list[MessageResponse] = Field(default_factory=list)


class ChatMessageRequest(BaseModel):
    question: str = Field(min_length=3, max_length=2000)
    top_k: int = Field(default=5, ge=1, le=20)


class ChatMessageResponse(BaseModel):
    conversation_id: UUID
    question: str
    answer: str
    context: str = ""
    sources: list["RAGSourceResponse"] = Field(default_factory=list)
    user_message: MessageResponse
    assistant_message: MessageResponse


class RAGSourceResponse(BaseModel):
    document_id: UUID
    filename: str
    chunk_id: UUID
    chunk_index: int
    page_number: int | None
    similarity_score: float


import logging
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User
from app.schemas.conversation import (
    ConversationCreateRequest,
    ConversationResponse,
    ConversationDetailResponse,
    ChatMessageRequest,
    ChatMessageResponse,
)
from app.security.dependencies import get_current_user
from app.services.conversation_service import (
    create_conversation,
    list_conversations,
    get_conversation,
    delete_conversation,
    get_recent_messages,
    save_chat_exchange,
)
from app.agents.graph import nexus_graph


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/conversations",
    tags=["Conversation Management"],
)


@router.post(
    "/",
    response_model=ConversationResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_new_conversation(
    data: ConversationCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return create_conversation(
        db=db,
        user_id=current_user.id,
        company_id=current_user.company_id,
        title=data.title,
    )


@router.get(
    "/",
    response_model=list[ConversationResponse],
)
def get_all_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return list_conversations(
        db=db,
        user_id=current_user.id,
        company_id=current_user.company_id,
    )


@router.get(
    "/{conversation_id}",
    response_model=ConversationDetailResponse,
)
def get_conversation_details(
    conversation_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conversation = get_conversation(
        db=db,
        conversation_id=conversation_id,
        user_id=current_user.id,
        company_id=current_user.company_id,
    )

    if conversation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )

    return conversation


@router.delete(
    "/{conversation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def remove_conversation(
    conversation_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    deleted = delete_conversation(
        db=db,
        conversation_id=conversation_id,
        user_id=current_user.id,
        company_id=current_user.company_id,
    )

    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )

    return None


@router.post(
    "/{conversation_id}/chat",
    response_model=ChatMessageResponse,
    status_code=status.HTTP_200_OK,
)
def send_chat_message(
    conversation_id: UUID,
    data: ChatMessageRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Process a conversation message using the NEXUS
    multi-agent LangGraph workflow.
    """

    # 1. Verify conversation ownership
    conversation = get_conversation(
        db=db,
        conversation_id=conversation_id,
        user_id=current_user.id,
        company_id=current_user.company_id,
    )

    if conversation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )

    try:
        # 2. Retrieve previous conversation messages
        recent_messages = get_recent_messages(
            db=db,
            conversation_id=conversation_id,
            limit=10,
        )

        history = [
            {
                "role": message.role,
                "content": message.content,
            }
            for message in recent_messages
        ]

        # 3. Execute the complete LangGraph workflow
        result = nexus_graph.invoke(
            {
                "company_id": current_user.company_id,
                "user_id": current_user.id,
                "question": data.question,
                "top_k": data.top_k,
                "conversation_history": history,
                "execution_steps": [],
            }
        )

        # 4. Check workflow errors
        if result.get("error"):
            logger.error(
                "NEXUS agent workflow error: %s",
                result.get("error"),
            )

            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="NEXUS AI could not complete the request.",
            )

        # 5. Check answer validation
        if not result.get("is_valid", False):
            logger.warning(
                "NEXUS answer validation failed: %s",
                result.get("validation_feedback"),
            )

            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Generated answer failed validation.",
            )

        answer = result.get("answer", "").strip()

        if not answer:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="NEXUS AI generated an empty answer.",
            )

        # 6. Save user question and assistant answer
        user_message, assistant_message = save_chat_exchange(
            db=db,
            conversation_id=conversation_id,
            question=data.question,
            answer=answer,
        )

        # 7. Return answer, context, and source information
        return {
            "conversation_id": conversation_id,
            "question": data.question,
            "answer": answer,
            "context": result.get("context", ""),
            "sources": result.get("sources", []),
            "user_message": user_message,
            "assistant_message": assistant_message,
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()

        logger.exception(
            "NEXUS multi-agent chat request failed"
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Chat processing failed. Check backend logs.",
        )


import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User
from app.schemas.rag import (
    RAGQuestionRequest,
    RAGAnswerResponse,
)
from app.security.dependencies import get_current_user
from app.services.rag_service import generate_rag_answer


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/rag",
    tags=["RAG Question Answering"],
)


@router.post(
    "/ask",
    response_model=RAGAnswerResponse,
    status_code=status.HTTP_200_OK,
)
def ask_question(
    data: RAGQuestionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        result = generate_rag_answer(
            db=db,
            company_id=current_user.company_id,
            question=data.question,
            top_k=data.top_k,
        )

        return result

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        )

    except Exception:
        logger.exception("RAG question answering failed")

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="RAG answer generation failed. Check backend logs.",
        )

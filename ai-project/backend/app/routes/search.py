
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User
from app.schemas.search import (
    SemanticSearchRequest,
    SemanticSearchResponse,
)
from app.security.dependencies import get_current_user
from app.services.embedding_service import generate_question_embedding
from app.services.semantic_search import search_similar_chunks


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/search",
    tags=["Semantic Search"],
)


@router.post(
    "/semantic",
    response_model=SemanticSearchResponse,
    status_code=status.HTTP_200_OK,
)
def semantic_search(
    data: SemanticSearchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        # Step 1: Convert the user's question into an embedding
        query_embedding = generate_question_embedding(data.question)

        # Step 2: Search only the authenticated user's company documents
        results = search_similar_chunks(
            db=db,
            company_id=current_user.company_id,
            query_embedding=query_embedding,
            top_k=data.top_k,
        )

        # Step 3: Return the matching document chunks
        return {
            "question": data.question,
            "results": results,
        }

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        )

    except Exception:
        logger.exception("Semantic search failed")

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Semantic search failed. Check backend logs.",
        )


import logging
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User
from app.schemas.evaluation import EvaluationRequest, RAGEvaluationResponse
from app.security.dependencies import get_current_user
from app.services.evaluation_history_service import (
    get_evaluation_by_id,
    get_evaluation_history,
    save_evaluation,
)
from app.services.evaluation_service import evaluate_rag_response
from app.schemas.evaluation import EvaluationReportResponse
from app.services.evaluation_report_service import generate_evaluation_report

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/evaluation", tags=["RAG Evaluation"])


@router.post("/evaluate", response_model=RAGEvaluationResponse)
def evaluate_response(
    request: EvaluationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        retrieved_chunks = [
            chunk.model_dump() for chunk in request.retrieved_chunks
        ]

        result = evaluate_rag_response(
            question=request.question,
            answer=request.answer,
            context=request.context,
            retrieved_chunks=retrieved_chunks,
        )

        save_evaluation(
            db=db,
            company_id=current_user.company_id,
            user_id=current_user.id,
            question=request.question,
            answer=request.answer,
            result=result,
        )

        return result

    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    except Exception as exc:
        logger.exception("RAG evaluation failed")
        raise HTTPException(
            status_code=500,
            detail="RAG evaluation failed. Please try again.",
        ) from exc


@router.get("/history")
def read_evaluation_history(
    limit: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    evaluations = get_evaluation_history(
        db=db,
        company_id=current_user.company_id,
        user_id=current_user.id,
        limit=limit,
    )

    return {
        "total": len(evaluations),
        "evaluations": evaluations,
    }


@router.get("/history/{evaluation_id}")
def read_evaluation(
    evaluation_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    evaluation = get_evaluation_by_id(
        db=db,
        evaluation_id=evaluation_id,
        company_id=current_user.company_id,
        user_id=current_user.id,
    )

    if evaluation is None:
        raise HTTPException(
            status_code=404,
            detail="Evaluation not found.",
        )

    return evaluation
@router.get(
    "/report",
    response_model=EvaluationReportResponse,
)
def read_evaluation_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return generate_evaluation_report(
            db=db,
            company_id=current_user.company_id,
        )
    except Exception as exc:
        logger.exception("Failed to generate evaluation report")
        raise HTTPException(
            status_code=500,
            detail="Failed to generate evaluation report.",
        ) from exc

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.evaluation import RAGEvaluation


def save_evaluation(
    db: Session,
    company_id: UUID,
    user_id: UUID,
    question: str,
    answer: str,
    result: dict,
) -> RAGEvaluation:
    if result.get("overall_score") is None:
        raise ValueError("Cannot save an incomplete evaluation.")

    faithfulness_result = result["faithfulness"]

    evaluation = RAGEvaluation(
        company_id=company_id,
        user_id=user_id,
        question=question,
        answer=answer,
        overall_score=result["overall_score"],
        overall_status=result["overall_status"],
        faithfulness=faithfulness_result["faithfulness"],
        evaluation_details=result,
    )

    try:
        db.add(evaluation)
        db.commit()
        db.refresh(evaluation)
        return evaluation
    except Exception:
        db.rollback()
        raise


def get_evaluation_history(
    db: Session,
    company_id: UUID,
    user_id: UUID,
    limit: int = 20,
) -> list[RAGEvaluation]:
    statement = (
        select(RAGEvaluation)
        .where(
            RAGEvaluation.company_id == company_id,
            RAGEvaluation.user_id == user_id,
        )
        .order_by(RAGEvaluation.created_at.desc())
        .limit(limit)
    )

    return list(db.scalars(statement).all())


def get_evaluation_by_id(
    db: Session,
    evaluation_id: UUID,
    company_id: UUID,
    user_id: UUID,
) -> RAGEvaluation | None:
    statement = select(RAGEvaluation).where(
        RAGEvaluation.id == evaluation_id,
        RAGEvaluation.company_id == company_id,
        RAGEvaluation.user_id == user_id,
    )

    return db.scalar(statement)

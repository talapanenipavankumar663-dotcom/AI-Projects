from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.evaluation import RAGEvaluation


def generate_evaluation_report(
    db: Session,
    company_id: UUID,
) -> dict:

    statement = select(RAGEvaluation).where(
        RAGEvaluation.company_id == company_id
    )

    evaluations = list(db.scalars(statement).all())

    total = len(evaluations)

    if total == 0:
        return {
            "total_evaluations": 0,
            "average_score": 0.0,
            "faithful_count": 0,
            "unfaithful_count": 0,
            "faithfulness_rate": 0.0,
            "status_distribution": {
                "excellent": 0,
                "good": 0,
                "moderate": 0,
                "poor": 0,
            },
        }

    average_score = sum(
        evaluation.overall_score for evaluation in evaluations
    ) / total

    faithful_count = sum(
        1 for evaluation in evaluations
        if evaluation.faithfulness
    )

    unfaithful_count = total - faithful_count

    status_distribution = {
        "excellent": 0,
        "good": 0,
        "moderate": 0,
        "poor": 0,
    }

    for evaluation in evaluations:
        status = evaluation.overall_status.lower()

        if status in status_distribution:
            status_distribution[status] += 1

    faithfulness_rate = (faithful_count / total) * 100

    return {
        "total_evaluations": total,
        "average_score": round(average_score, 2),
        "faithful_count": faithful_count,
        "unfaithful_count": unfaithful_count,
        "faithfulness_rate": round(faithfulness_rate, 2),
        "status_distribution": status_distribution,
    }

import logging
from datetime import datetime, timezone
from uuid import UUID
from typing import Any

from app.core.database import SessionLocal
from app.models.agent_execution import AgentExecution

logger = logging.getLogger(__name__)


def make_json_safe(value: Any) -> Any:
    """Convert values into types supported by JSON storage."""
    if isinstance(value, (UUID, datetime)):
        return str(value)

    if isinstance(value, dict):
        return {
            str(key): make_json_safe(item)
            for key, item in value.items()
        }

    if isinstance(value, (list, tuple)):
        return [make_json_safe(item) for item in value]

    if value is None or isinstance(value, (str, int, float, bool)):
        return value

    return str(value)


def record_agent_execution(
    company_id: UUID,
    user_id: UUID | None,
    agent_name: str,
    status: str,
    input_data: dict | None = None,
    output_data: dict | None = None,
    error_message: str | None = None,
    started_at: datetime | None = None,
) -> None:
    """Persist one completed or failed agent execution."""

    db = SessionLocal()

    try:
        execution = AgentExecution(
            company_id=company_id,
            user_id=user_id,
            agent_name=agent_name,
            status=status,
            input_data=make_json_safe(input_data),
            output_data=make_json_safe(output_data),
            error_message=error_message,
            started_at=started_at or datetime.now(timezone.utc),
            completed_at=datetime.now(timezone.utc),
        )

        db.add(execution)
        db.commit()

    except Exception:
        db.rollback()
        logger.exception(
            "Could not save execution record for agent: %s",
            agent_name,
        )

    finally:
        db.close()

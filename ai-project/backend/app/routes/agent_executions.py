
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User
from app.models.agent_execution import AgentExecution
from app.security.dependencies import get_current_user

router = APIRouter(
    prefix="/agent-executions",
    tags=["Agent Execution Tracking"],
)


@router.get("/")
def get_agent_executions(
    agent_name: str | None = Query(default=None),
    execution_status: str | None = Query(default=None, alias="status"),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    statement = select(AgentExecution).where(
        AgentExecution.company_id == current_user.company_id
    )

    if agent_name:
        statement = statement.where(
            AgentExecution.agent_name == agent_name
        )

    if execution_status:
        statement = statement.where(
            AgentExecution.status == execution_status
        )

    statement = statement.order_by(
        AgentExecution.started_at.desc()
    ).limit(limit)

    executions = db.scalars(statement).all()

    return {
        "total": len(executions),
        "executions": [
            {
                "id": str(item.id),
                "agent_name": item.agent_name,
                "status": item.status,
                "input_data": item.input_data,
                "output_data": item.output_data,
                "error_message": item.error_message,
                "started_at": item.started_at,
                "completed_at": item.completed_at,
            }
            for item in executions
        ],
    }


@router.get("/{execution_id}")
def get_agent_execution_details(
    execution_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    execution = db.scalar(
        select(AgentExecution).where(
            AgentExecution.id == execution_id,
            AgentExecution.company_id == current_user.company_id,
        )
    )

    if execution is None:
        from fastapi import HTTPException
        raise HTTPException(
            status_code=404,
            detail="Agent execution not found",
        )

    return {
        "id": str(execution.id),
        "agent_name": execution.agent_name,
        "status": execution.status,
        "input_data": execution.input_data,
        "output_data": execution.output_data,
        "error_message": execution.error_message,
        "started_at": execution.started_at,
        "completed_at": execution.completed_at,
    }

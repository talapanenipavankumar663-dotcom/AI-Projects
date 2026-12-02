
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User
from app.schemas.team import (
    TeamMemberCreate,
    TeamMemberStatusUpdate,
    TeamMemberResponse,
)
from app.security.dependencies import require_roles
from app.security.password import hash_password


router = APIRouter(
    prefix="/team",
    tags=["Team Members"],
)


@router.get(
    "/",
    response_model=list[TeamMemberResponse],
)
def list_team_members(
    current_user: User = Depends(
        require_roles("company_admin")
    ),
    db: Session = Depends(get_db),
):
    members = db.scalars(
        select(User)
        .where(User.company_id == current_user.company_id)
        .order_by(User.created_at.desc())
    ).all()

    return members


@router.post(
    "/",
    response_model=TeamMemberResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_team_member(
    data: TeamMemberCreate,
    current_user: User = Depends(
        require_roles("company_admin")
    ),
    db: Session = Depends(get_db),
):
    normalized_email = str(data.email).lower()

    existing_user = db.scalar(
        select(User).where(
            User.email == normalized_email
        )
    )

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered",
        )

    member = User(
        company_id=current_user.company_id,
        full_name=data.full_name.strip(),
        email=normalized_email,
        password_hash=hash_password(data.password),
        role="employee",
        is_active=True,
    )

    try:
        db.add(member)
        db.commit()
        db.refresh(member)
        return member

    except Exception:
        db.rollback()
        raise


@router.patch(
    "/{member_id}/status",
    response_model=TeamMemberResponse,
)
def update_member_status(
    member_id: UUID,
    data: TeamMemberStatusUpdate,
    current_user: User = Depends(
        require_roles("company_admin")
    ),
    db: Session = Depends(get_db),
):
    member = db.scalar(
        select(User).where(
            User.id == member_id,
            User.company_id == current_user.company_id,
        )
    )

    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team member not found",
        )

    if member.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot change your own account status here",
        )

    if member.role == "company_admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot modify another administrator's status",
        )

    member.is_active = data.is_active

    db.commit()
    db.refresh(member)

    return member

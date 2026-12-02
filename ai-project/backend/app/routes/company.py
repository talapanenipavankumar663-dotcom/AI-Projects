
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.company import Company
from app.models.user import User
from app.schemas.company import (
    CompanySettingsResponse,
    CompanySettingsUpdate,
)
from app.security.dependencies import get_current_user, require_roles


router = APIRouter(prefix="/company", tags=["Company Settings"])


@router.get(
    "/settings",
    response_model=CompanySettingsResponse,
)
def get_company_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    company = db.scalar(
        select(Company).where(
            Company.id == current_user.company_id
        )
    )

    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found",
        )

    return company


@router.patch(
    "/settings",
    response_model=CompanySettingsResponse,
)
def update_company_settings(
    data: CompanySettingsUpdate,
    current_user: User = Depends(
        require_roles("company_admin")
    ),
    db: Session = Depends(get_db),
):
    company = db.scalar(
        select(Company).where(
            Company.id == current_user.company_id
        )
    )

    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found",
        )

    existing_company = db.scalar(
        select(Company).where(
            Company.name == data.name,
            Company.id != current_user.company_id,
        )
    )

    if existing_company:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This company name is already registered",
        )

    company.name = data.name.strip()

    try:
        db.commit()
        db.refresh(company)
        return company
    except Exception:
        db.rollback()
        raise


import logging
from pathlib import Path
from uuid import uuid4

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile,
    status,
)
from fastapi.responses import FileResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.company import Company
from app.models.user import User
from app.schemas.auth import RegisterRequest, UserResponse
from app.security.password import hash_password
from fastapi.security import OAuth2PasswordRequestForm
from app.schemas.auth import TokenResponse
from app.security.password import verify_password
from app.security.tokens import create_access_token
from app.security.dependencies import get_current_user, require_roles


router = APIRouter(prefix="/auth", tags=["Authentication"])

logger = logging.getLogger(__name__)

PROFILE_PHOTO_ROOT = (
    Path(__file__).resolve().parents[2]
    / "storage"
    / "profile_photos"
)

MAX_PROFILE_PHOTO_SIZE = 5 * 1024 * 1024


def get_profile_photo_type(content: bytes) -> tuple[str, str] | None:
    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png", "image/png"

    if content.startswith(b"\xff\xd8\xff"):
        return ".jpg", "image/jpeg"

    if content.startswith(b"RIFF") and content[8:12] == b"WEBP":
        return ".webp", "image/webp"

    return None


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(
    data: RegisterRequest,
    db: Session = Depends(get_db),
):
    normalized_email = str(data.email).strip().lower()
    existing_user = db.scalar(
        select(User).where(func.lower(func.trim(User.email)) == normalized_email)
    )

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered",
        )

    company = Company(name=data.company_name)

    try:
        db.add(company)
        db.flush()

        user = User(
            company_id=company.id,
            full_name=data.full_name,
            email=normalized_email,
            password_hash=hash_password(data.password),
            role="company_admin",
            is_active=True,
        )

        db.add(user)
        db.commit()
        db.refresh(user)

        return user

    except Exception:
        db.rollback()
        raise

@router.post("/login", response_model=TokenResponse)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    normalized_email = form_data.username.strip().lower()
    user = db.scalar(
        select(User).where(func.lower(func.trim(User.email)) == normalized_email)
    )

    if not user or not verify_password(
        form_data.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive",
        )

    access_token = create_access_token(str(user.id))

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user,
    }

@router.get("/me", response_model=UserResponse)
def get_my_profile(
    current_user: User = Depends(get_current_user),
):
    return current_user


@router.post(
    "/me/profile-photo",
    response_model=UserResponse,
)
async def upload_profile_photo(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    content = await file.read(MAX_PROFILE_PHOTO_SIZE + 1)

    if not content:
        raise HTTPException(
            status_code=400,
            detail="Profile photo cannot be empty",
        )

    if len(content) > MAX_PROFILE_PHOTO_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Profile photo must not exceed 5 MB",
        )

    photo_type = get_profile_photo_type(content)

    if photo_type is None:
        raise HTTPException(
            status_code=400,
            detail="Upload a valid PNG, JPEG, or WEBP image",
        )

    extension, _ = photo_type
    user_directory = (PROFILE_PHOTO_ROOT / str(current_user.id)).resolve()
    user_directory.mkdir(parents=True, exist_ok=True)

    new_path = user_directory / f"{uuid4().hex}{extension}"
    old_path = (
        Path(current_user.profile_photo_path).resolve()
        if current_user.profile_photo_path
        else None
    )

    try:
        new_path.write_bytes(content)
        current_user.profile_photo_path = str(new_path)
        db.commit()
        db.refresh(current_user)
    except Exception:
        db.rollback()
        if new_path.exists():
            new_path.unlink()
        raise

    if (
        old_path
        and old_path != new_path
        and old_path.is_relative_to(user_directory)
        and old_path.is_file()
    ):
        try:
            old_path.unlink()
        except OSError:
            logger.exception("Could not remove the previous profile photo.")

    return current_user


@router.get(
    "/me/profile-photo",
)
def get_my_profile_photo(
    current_user: User = Depends(get_current_user),
):
    if not current_user.profile_photo_path:
        raise HTTPException(
            status_code=404,
            detail="Profile photo not found",
        )

    user_directory = (PROFILE_PHOTO_ROOT / str(current_user.id)).resolve()
    file_path = Path(current_user.profile_photo_path).resolve()

    if not file_path.is_relative_to(user_directory):
        raise HTTPException(
            status_code=400,
            detail="Invalid profile photo path",
        )

    if not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Profile photo file does not exist",
        )

    photo_types = {
        ".jpg": "image/jpeg",
        ".png": "image/png",
        ".webp": "image/webp",
    }

    return FileResponse(
        file_path,
        media_type=photo_types.get(file_path.suffix.lower(), "application/octet-stream"),
        headers={
            "Content-Disposition": "inline",
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.get("/admin-test")
def admin_test(
    current_user: User = Depends(
        require_roles("company_admin")
    ),
):
    return {
        "message": "Admin access granted",
        "user": current_user.full_name,
        "role": current_user.role,
    }

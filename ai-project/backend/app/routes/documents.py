

from io import BytesIO
import mimetypes
from pathlib import Path
import zipfile
from urllib.parse import quote
from uuid import UUID, uuid4

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    Response,
    UploadFile,
    status,
)
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.document import Document
from app.models.user import User
from app.schemas.document import DocumentResponse
from app.security.dependencies import get_current_user
from app.services.document_processor import process_document

router = APIRouter(
    prefix="/documents",
    tags=["Documents"],
)

STORAGE_ROOT = (
    Path(__file__).resolve().parents[2]
    / "storage"
    / "documents"
)

MAX_FILE_SIZE = 10 * 1024 * 1024

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"}


def validate_file_content(extension: str, content: bytes) -> None:
    """Validate file content instead of trusting its extension."""

    if extension == ".pdf":
        if not content.startswith(b"%PDF-"):
            raise HTTPException(
                status_code=400,
                detail="Invalid PDF file",
            )

    elif extension == ".docx":
        try:
            with zipfile.ZipFile(BytesIO(content)) as archive:
                if "word/document.xml" not in archive.namelist():
                    raise HTTPException(
                        status_code=400,
                        detail="Invalid DOCX file",
                    )
        except zipfile.BadZipFile:
            raise HTTPException(
                status_code=400,
                detail="Invalid DOCX file",
            )

    elif extension == ".txt":
        try:
            content.decode("utf-8-sig")
        except UnicodeDecodeError:
            raise HTTPException(
                status_code=400,
                detail="TXT files must use UTF-8 encoding",
            )


@router.post(
    "/upload",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_document(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="Filename is required",
        )

    # Handle both Windows and Unix-style filename separators.
    original_filename = file.filename.replace("\\", "/").split("/")[-1]

    if len(original_filename) > 255:
        raise HTTPException(
            status_code=400,
            detail="Filename must not exceed 255 characters",
        )

    extension = Path(original_filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Only PDF, DOCX and TXT files are supported",
        )

    content = await file.read(MAX_FILE_SIZE + 1)

    if not content:
        raise HTTPException(
            status_code=400,
            detail="Empty files cannot be uploaded",
        )

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File size must not exceed 10 MB",
        )

    validate_file_content(extension, content)

    # Company ID comes only from the authenticated user.
    company_directory = STORAGE_ROOT / str(current_user.company_id)
    company_directory.mkdir(parents=True, exist_ok=True)

    stored_filename = f"{uuid4().hex}{extension}"
    destination = company_directory / stored_filename

    document = Document(
        company_id=current_user.company_id,
        uploaded_by=current_user.id,
        filename=original_filename,
        storage_path=str(destination),
        file_type=extension.lstrip("."),
        file_size=len(content),
        status="uploaded",
    )

    try:
        destination.write_bytes(content)

        db.add(document)
        db.commit()
        db.refresh(document)

        return document

    except Exception:
        db.rollback()

        if destination.exists():
            destination.unlink()

        raise


@router.get(
    "/",
    response_model=list[DocumentResponse],
)
def list_documents(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    statement = (
        select(Document)
        .where(Document.company_id == current_user.company_id)
        .order_by(Document.created_at.desc())
    )

    return db.scalars(statement).all()


@router.get(
    "/{document_id}/view",
)
def view_document(
    document_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    document = db.scalar(
        select(Document).where(
            Document.id == document_id,
            Document.company_id == current_user.company_id,
        )
    )

    if document is None:
        raise HTTPException(
            status_code=404,
            detail="Document not found",
        )

    company_directory = (
        STORAGE_ROOT / str(current_user.company_id)
    ).resolve()
    file_path = Path(document.storage_path).resolve()

    if not file_path.is_relative_to(company_directory):
        raise HTTPException(
            status_code=400,
            detail="Invalid document storage path",
        )

    if not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Document file does not exist",
        )

    media_type = (
        mimetypes.guess_type(document.filename)[0]
        or "application/octet-stream"
    )

    return FileResponse(
        file_path,
        media_type=media_type,
        headers={
            "Content-Disposition": (
                f"inline; filename*=UTF-8''{quote(document.filename)}"
            ),
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.delete(
    "/{document_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_document(
    document_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    document = db.scalar(
        select(Document).where(
            Document.id == document_id,
            Document.company_id == current_user.company_id,
        )
    )

    if document is None:
        raise HTTPException(
            status_code=404,
            detail="Document not found",
        )

    company_directory = (
        STORAGE_ROOT / str(current_user.company_id)
    ).resolve()

    file_path = Path(document.storage_path).resolve()

    # Prevent deletion outside this company's storage directory.
    if not file_path.is_relative_to(company_directory):
        raise HTTPException(
            status_code=400,
            detail="Invalid document storage path",
        )

    # Temporarily move the file before committing the deletion.
    quarantine_path = None

    if file_path.exists():
        quarantine_path = file_path.with_name(
            f".deleting-{uuid4().hex}"
        )

        file_path.replace(quarantine_path)

    try:
        db.delete(document)
        db.commit()

    except Exception:
        db.rollback()

        if quarantine_path and quarantine_path.exists():
            quarantine_path.replace(file_path)

        raise

    # Remove the quarantined file after the database commit.
    if quarantine_path and quarantine_path.exists():
        quarantine_path.unlink()

    return Response(status_code=204)



@router.post(
    "/{document_id}/process",
    status_code=status.HTTP_200_OK,
)
def process_uploaded_document(
    document_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        result = process_document(
            db=db,
            document_id=document_id,
            company_id=current_user.company_id,
        )

        return result

    except ValueError as error:
        raise HTTPException(
            status_code=404,
            detail=str(error),
        )

    except FileNotFoundError as error:
        raise HTTPException(
            status_code=404,
            detail=str(error),
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Document processing failed. Check backend logs.",
        )




from io import BytesIO
import logging
import mimetypes
from pathlib import Path
import zipfile
from urllib.parse import quote
from uuid import UUID

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    Response,
    UploadFile,
    status,
)
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.document import Document
from app.models.user import User
from app.schemas.document import DocumentResponse
from app.security.dependencies import get_current_user
from app.services.document_processor import process_document
from app.services.document_storage import (
    delete_document_file,
    download_document_file,
    restore_document_file,
    upload_document_file,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/documents",
    tags=["Documents"],
)

MAX_FILE_SIZE = 30 * 1024 * 1024

ALLOWED_EXTENSIONS = {
    ".pdf", ".doc", ".docx", ".txt", ".csv", ".xls", ".xlsx",
    ".ppt", ".pptx", ".json",
}

EXTRACTABLE_EXTENSIONS = {
    ".pdf", ".docx", ".txt", ".csv", ".xlsx", ".json",
}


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
            detail="Unsupported file type",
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
            detail="File size must not exceed 30 MB",
        )

    validate_file_content(extension, content)

    storage_path = upload_document_file(
        company_id=str(current_user.company_id),
        filename=original_filename,
        content=content,
    )

    document = Document(
        company_id=current_user.company_id,
        uploaded_by=current_user.id,
        filename=original_filename,
        storage_path=storage_path,
        file_type=extension.lstrip("."),
        mime_type=file.content_type or mimetypes.guess_type(original_filename)[0],
        file_size=len(content),
        status="uploaded" if extension in EXTRACTABLE_EXTENSIONS else "unsupported",
        processing_error=(
            None
            if extension in EXTRACTABLE_EXTENSIONS
            else "Stored successfully, but automatic text extraction is not available for this format."
        ),
    )

    try:
        db.add(document)
        db.commit()
        db.refresh(document)

        if extension in EXTRACTABLE_EXTENSIONS:
            try:
                process_document(
                    db=db,
                    document_id=document.id,
                    company_id=current_user.company_id,
                )
                db.refresh(document)
            except Exception:
                db.rollback()
                logger.exception(
                    "Document uploaded but automatic processing failed",
                    extra={"document_id": str(document.id)},
                )
                failed_document = db.get(Document, document.id)
                if failed_document is not None:
                    failed_document.status = "failed"
                    failed_document.processing_error = (
                        "Automatic processing failed. Use the Process action to retry."
                    )
                    db.commit()
                    db.refresh(document)

        return document

    except Exception:
        db.rollback()

        try:
            delete_document_file(storage_path)
        except Exception:
            logger.exception(
                "Could not remove uploaded file after database failure"
            )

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

    content = download_document_file(document.storage_path)

    media_type = (
        mimetypes.guess_type(document.filename)[0]
        or "application/octet-stream"
    )

    return Response(
        content=content,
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

    content = download_document_file(document.storage_path)

    try:
        delete_document_file(document.storage_path)
        db.delete(document)
        db.commit()

    except Exception:
        db.rollback()

        try:
            restore_document_file(document.storage_path, content)
        except Exception:
            logger.exception(
                "Could not restore document after database deletion failure"
            )

        raise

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
        logger.exception("Document processing failed")
        raise HTTPException(
            status_code=500,
            detail="Document processing failed. Check backend logs.",
        )


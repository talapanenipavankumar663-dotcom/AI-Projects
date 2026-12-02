
from pathlib import Path
from uuid import UUID

from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.models.document import Document
from app.models.document_chunk import DocumentChunk

from app.services.document_extractor import extract_document_pages
from app.services.text_chunker import chunk_document_pages
from app.services.embedding_service import generate_embeddings
from app.services.chunk_storage import store_document_chunks


def process_document(
    db: Session,
    document_id: UUID,
    company_id: UUID,
) -> dict:
    """
    Extract, chunk, embed and store a company's document.
    """

    document = db.get(Document, document_id)

    if document is None or document.company_id != company_id:
        raise ValueError("Document not found")

    file_path = Path(document.storage_path)

    if not file_path.is_file():
        raise FileNotFoundError("Document file does not exist")

    # Mark processing before starting the pipeline.
    document.status = "processing"
    db.commit()

    try:
        # 1. Extract text while preserving available page numbers.
        pages = extract_document_pages(str(file_path))

        # 2. Split extracted text into overlapping chunks.
        chunks = chunk_document_pages(pages)

        if not chunks:
            raise ValueError("No text chunks generated")

        # 3. Generate 384-dimensional embeddings.
        texts = [chunk["content"] for chunk in chunks]
        embeddings = generate_embeddings(texts)

        # 4. Remove previous chunks if this document is reprocessed.
        db.execute(
            delete(DocumentChunk).where(
                DocumentChunk.document_id == document.id,
                DocumentChunk.company_id == company_id,
            )
        )

        # 5. Store new chunks and embeddings.
        stored_count = store_document_chunks(
            db=db,
            document_id=document.id,
            company_id=company_id,
            chunks=chunks,
            embeddings=embeddings,
        )

        # 6. Mark the document as successfully processed.
        document.status = "processed"
        db.commit()

        return {
            "document_id": str(document.id),
            "filename": document.filename,
            "status": document.status,
            "pages_extracted": len(pages),
            "chunks_created": stored_count,
            "embedding_dimensions": 384,
        }

    except Exception:
        db.rollback()

        # Record failure without leaving the document stuck
        # in the processing state.
        failed_document = db.get(Document, document_id)

        if failed_document is not None:
            failed_document.status = "failed"
            db.commit()

        raise

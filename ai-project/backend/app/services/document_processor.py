
from uuid import UUID
from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.models.document import Document
from app.models.document_chunk import DocumentChunk

from app.services.document_extractor import extract_document_pages
from app.services.document_storage import download_document_file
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

    # Mark processing before starting the pipeline.
    document.status = "processing"
    document.processing_error = None
    document.chunk_count = 0
    db.commit()

    try:
        # 1. Fetch the persistent file and extract available page numbers.
        content = download_document_file(document.storage_path)
        pages = extract_document_pages(content, document.file_type)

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
        document.chunk_count = stored_count
        document.processing_error = None
        db.commit()

        return {
            "document_id": str(document.id),
            "filename": document.filename,
            "status": document.status,
            "pages_extracted": len(pages),
            "chunks_created": stored_count,
            "embedding_dimensions": 384,
        }

    except Exception as error:
        db.rollback()

        # Record failure without leaving the document stuck
        # in the processing state.
        failed_document = db.get(Document, document_id)

        if failed_document is not None:
            failed_document.status = "failed"
            failed_document.processing_error = str(error)
            db.commit()

        raise


from uuid import UUID

from sqlalchemy.orm import Session

from app.models.document_chunk import DocumentChunk


def store_document_chunks(
    db: Session,
    document_id: UUID,
    company_id: UUID,
    chunks: list[dict],
    embeddings: list[list[float]],
) -> int:
    """
    Store document chunks and their embeddings in PostgreSQL.
    The caller controls the database transaction.
    """

    if len(chunks) != len(embeddings):
        raise ValueError(
            "Number of chunks and embeddings must match"
        )

    if not chunks:
        return 0

    records = []

    for chunk, embedding in zip(chunks, embeddings):
        if len(embedding) != 384:
            raise ValueError(
                "Each embedding must contain exactly 384 dimensions"
            )

        records.append(
            DocumentChunk(
                document_id=document_id,
                company_id=company_id,
                chunk_index=chunk["chunk_index"],
                content=chunk["content"],
                page_number=chunk.get("page_number"),
                embedding=embedding,
            )
        )

    db.add_all(records)
    db.flush()

    return len(records)

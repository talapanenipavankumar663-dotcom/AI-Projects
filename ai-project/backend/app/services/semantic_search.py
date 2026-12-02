
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.document import Document
from app.models.document_chunk import DocumentChunk


# Initial threshold. We will calibrate this using real test questions.
MIN_RETRIEVAL_SIMILARITY = 0.40


def search_similar_chunks(
    db: Session,
    company_id: UUID,
    query_embedding: list[float],
    top_k: int = 5,
    min_similarity: float = MIN_RETRIEVAL_SIMILARITY,
) -> list[dict]:
    """
    Retrieve relevant company document chunks using
    PostgreSQL pgvector cosine similarity.

    Only chunks meeting the minimum similarity score
    are returned.
    """

    if len(query_embedding) != 384:
        raise ValueError(
            "Query embedding must contain 384 dimensions"
        )

    if not any(query_embedding):
        raise ValueError("Query embedding cannot be zero")

    if not 1 <= top_k <= 20:
        raise ValueError("top_k must be between 1 and 20")

    if not -1.0 <= min_similarity <= 1.0:
        raise ValueError(
            "min_similarity must be between -1 and 1"
        )

    distance = DocumentChunk.embedding.cosine_distance(
        query_embedding
    )

    similarity_expression = 1 - distance

    similarity = similarity_expression.label("similarity")

    statement = (
        select(
            DocumentChunk.id,
            DocumentChunk.document_id,
            DocumentChunk.content,
            DocumentChunk.chunk_index,
            DocumentChunk.page_number,
            Document.filename,
            similarity,
        )
        .join(
            Document,
            Document.id == DocumentChunk.document_id,
        )
        .where(
            DocumentChunk.company_id == company_id,
            Document.company_id == company_id,
            Document.status == "processed",
            DocumentChunk.embedding.is_not(None),
            similarity_expression >= min_similarity,
        )
        .order_by(distance.asc())
        .limit(top_k)
    )

    results = db.execute(statement).all()

    return [
        {
            "chunk_id": str(row.id),
            "document_id": str(row.document_id),
            "filename": row.filename,
            "chunk_index": row.chunk_index,
            "page_number": row.page_number,
            "content": row.content,
            "similarity_score": float(row.similarity),
        }
        for row in results
    ]

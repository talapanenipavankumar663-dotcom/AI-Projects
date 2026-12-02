
from functools import lru_cache

MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"


@lru_cache(maxsize=1)
def get_embedding_model():
    """Load the embedding model only when first needed."""
    from sentence_transformers import SentenceTransformer

    return SentenceTransformer(MODEL_NAME)


def generate_embeddings(texts: list[str]) -> list[list[float]]:
    """Generate normalized 384-dimensional embeddings."""

    if not texts:
        return []

    model = get_embedding_model()

    embeddings = model.encode(
        texts,
        convert_to_numpy=True,
        normalize_embeddings=True,
        show_progress_bar=False,
    )

    return embeddings.tolist()


def generate_single_embedding(text: str) -> list[float]:
    """Generate an embedding for one text."""

    if not text.strip():
        raise ValueError("Text cannot be empty")

    return generate_embeddings([text])[0]


def generate_question_embedding(question: str) -> list[float]:
    """Generate a normalized 384-dimensional question embedding."""

    if not question or not question.strip():
        raise ValueError("Question cannot be empty")

    return generate_single_embedding(question.strip())

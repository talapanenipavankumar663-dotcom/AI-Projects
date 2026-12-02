
from sentence_transformers import SentenceTransformer


MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"

model = SentenceTransformer(MODEL_NAME)


def generate_embeddings(texts: list[str]) -> list[list[float]]:
    """Generate 384-dimensional embeddings for text inputs."""

    if not texts:
        return []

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
    """Convert a user's question into a normalized 384-dimensional vector."""

    if not question or not question.strip():
        raise ValueError("Question cannot be empty")

    return generate_single_embedding(question.strip())


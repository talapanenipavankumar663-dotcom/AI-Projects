
from langchain_text_splitters import RecursiveCharacterTextSplitter


def chunk_document_pages(
    pages: list[dict],
    chunk_size: int = 1000,
    chunk_overlap: int = 150,
) -> list[dict]:
    """
    Split document pages into overlapping text chunks.

    Each chunk retains its source page number.
    """

    if chunk_size <= 0:
        raise ValueError("chunk_size must be positive")

    if chunk_overlap < 0 or chunk_overlap >= chunk_size:
        raise ValueError(
            "chunk_overlap must be non-negative and smaller than chunk_size"
        )

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        separators=["\n\n", "\n", ". ", " ", ""],
        length_function=len,
    )

    chunks = []

    for page in pages:
        page_text = page.get("text", "").strip()

        if not page_text:
            continue

        page_chunks = splitter.split_text(page_text)

        for chunk_text in page_chunks:
            if chunk_text.strip():
                chunks.append({
                    "chunk_index": len(chunks),
                    "page_number": page.get("page_number"),
                    "content": chunk_text.strip(),
                })

    return chunks

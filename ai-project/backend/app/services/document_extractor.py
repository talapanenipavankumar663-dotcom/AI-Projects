
from pathlib import Path

import fitz
from docx import Document as DocxDocument


def extract_pdf_pages(file_path: str) -> list[dict]:
    """Extract text separately from each PDF page."""

    pages = []

    with fitz.open(file_path) as pdf:
        for page_number, page in enumerate(pdf, start=1):
            page_text = page.get_text("text").strip()

            if page_text:
                pages.append({
                    "page_number": page_number,
                    "text": page_text,
                })

    return pages


def extract_docx_pages(file_path: str) -> list[dict]:
    """Extract DOCX paragraphs and tables."""

    document = DocxDocument(file_path)
    extracted_text = []

    for paragraph in document.paragraphs:
        if paragraph.text.strip():
            extracted_text.append(paragraph.text.strip())

    for table in document.tables:
        for row in table.rows:
            row_text = " | ".join(
                cell.text.strip() for cell in row.cells
            )

            if row_text.strip():
                extracted_text.append(row_text)

    text = "\n".join(extracted_text).strip()

    if not text:
        return []

    # DOCX does not provide reliable physical page numbers
    # through this extraction method.
    return [{
        "page_number": None,
        "text": text,
    }]


def extract_txt_pages(file_path: str) -> list[dict]:
    """Extract UTF-8 text files."""

    text = Path(file_path).read_text(
        encoding="utf-8-sig"
    ).strip()

    if not text:
        return []

    return [{
        "page_number": None,
        "text": text,
    }]


def extract_document_pages(file_path: str) -> list[dict]:
    """Extract document text while preserving available page metadata."""

    extension = Path(file_path).suffix.lower()

    if extension == ".pdf":
        pages = extract_pdf_pages(file_path)

    elif extension == ".docx":
        pages = extract_docx_pages(file_path)

    elif extension == ".txt":
        pages = extract_txt_pages(file_path)

    else:
        raise ValueError("Unsupported document format")

    if not pages:
        raise ValueError("No extractable text found in document")

    return pages


from io import BytesIO

import fitz
from docx import Document as DocxDocument


def extract_pdf_pages(content: bytes) -> list[dict]:
    """Extract text separately from each PDF page."""

    pages = []

    with fitz.open(stream=content, filetype="pdf") as pdf:
        for page_number, page in enumerate(pdf, start=1):
            page_text = page.get_text("text").strip()

            if page_text:
                pages.append({
                    "page_number": page_number,
                    "text": page_text,
                })

    return pages


def extract_docx_pages(content: bytes) -> list[dict]:
    """Extract DOCX paragraphs and tables."""

    document = DocxDocument(BytesIO(content))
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

    return [{
        "page_number": None,
        "text": text,
    }]


def extract_txt_pages(content: bytes) -> list[dict]:
    """Extract UTF-8 text files."""

    text = content.decode("utf-8-sig").strip()

    if not text:
        return []

    return [{
        "page_number": None,
        "text": text,
    }]


def extract_document_pages(
    content: bytes,
    extension: str,
) -> list[dict]:
    """Extract document text directly from downloaded file bytes."""

    extension = extension.lower()

    if not extension.startswith("."):
        extension = f".{extension}"

    if extension == ".pdf":
        pages = extract_pdf_pages(content)

    elif extension == ".docx":
        pages = extract_docx_pages(content)

    elif extension == ".txt":
        pages = extract_txt_pages(content)

    else:
        raise ValueError("Unsupported document format")

    if not pages:
        raise ValueError("No extractable text found in document")

    return pages


from io import BytesIO
import csv
import json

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


def extract_csv_pages(content: bytes) -> list[dict]:
    text = content.decode("utf-8-sig")
    rows = list(csv.reader(text.splitlines()))
    extracted = "\n".join(" | ".join(row).strip() for row in rows if any(value.strip() for value in row))
    if not extracted:
        return []
    return [{"page_number": None, "text": extracted}]


def extract_xlsx_pages(content: bytes) -> list[dict]:
    from openpyxl import load_workbook

    workbook = load_workbook(BytesIO(content), read_only=True, data_only=True)
    extracted = []
    for worksheet in workbook.worksheets:
        extracted.append(f"Worksheet: {worksheet.title}")
        for row in worksheet.iter_rows(values_only=True):
            values = ["" if value is None else str(value).strip() for value in row]
            if any(values):
                extracted.append(" | ".join(values))
    workbook.close()
    text = "\n".join(extracted).strip()
    return [{"page_number": None, "text": text}] if text else []


def extract_json_pages(content: bytes) -> list[dict]:
    data = json.loads(content.decode("utf-8-sig"))
    text = json.dumps(data, ensure_ascii=False, indent=2)
    return [{"page_number": None, "text": text}] if text.strip() else []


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
    elif extension == ".csv":
        pages = extract_csv_pages(content)
    elif extension == ".xlsx":
        pages = extract_xlsx_pages(content)
    elif extension == ".json":
        pages = extract_json_pages(content)

    else:
        raise ValueError("Unsupported document format")

    if not pages:
        raise ValueError("No extractable text found in document")

    return pages


import mimetypes
from functools import lru_cache
from uuid import uuid4

from supabase import create_client, Client

from app.core.config import settings


BUCKET_NAME = "nexus-documents"


@lru_cache(maxsize=1)
def get_storage_client() -> Client:
    """Create and reuse the Supabase client."""

    return create_client(
        settings.supabase_url,
        settings.supabase_service_role_key,
    )


def upload_document_file(
    company_id: str,
    filename: str,
    content: bytes,
) -> str:
    """Upload a document and return its private storage path."""

    client = get_storage_client()

    extension = filename.rsplit(".", 1)[-1].lower()
    stored_filename = f"{uuid4().hex}.{extension}"

    storage_path = f"{company_id}/{stored_filename}"

    content_type = (
        mimetypes.guess_type(filename)[0]
        or "application/octet-stream"
    )

    client.storage.from_(BUCKET_NAME).upload(
        storage_path,
        content,
        file_options={
            "content-type": content_type,
            "upsert": "false",
        },
    )

    return storage_path


def download_document_file(storage_path: str) -> bytes:
    """Download a document from private Supabase Storage."""

    client = get_storage_client()

    response = client.storage.from_(BUCKET_NAME).download(
        storage_path
    )

    return bytes(response)


def delete_document_file(storage_path: str) -> None:
    """Delete a document from private Supabase Storage."""

    client = get_storage_client()

    client.storage.from_(BUCKET_NAME).remove(
        [storage_path]
    )


def restore_document_file(
    storage_path: str,
    content: bytes,
) -> None:
    """Restore a document if its database deletion fails."""

    client = get_storage_client()
    content_type = (
        mimetypes.guess_type(storage_path)[0]
        or "application/octet-stream"
    )

    client.storage.from_(BUCKET_NAME).upload(
        storage_path,
        content,
        file_options={
            "content-type": content_type,
            "upsert": "true",
        },
    )


"""add document processing metadata

Revision ID: b2c1d4e5f6a7
Revises: a7e44c9e218b
"""
from typing import Sequence, Union

from alembic import op


revision: str = "b2c1d4e5f6a7"
down_revision: Union[str, Sequence[str], None] = "a7e44c9e218b"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""
        ALTER TABLE documents
        ADD COLUMN IF NOT EXISTS mime_type VARCHAR(255)
    """)

    op.execute("""
        ALTER TABLE documents
        ADD COLUMN IF NOT EXISTS processing_error VARCHAR(1000)
    """)

    op.execute("""
        ALTER TABLE documents
        ADD COLUMN IF NOT EXISTS chunk_count INTEGER NOT NULL DEFAULT 0
    """)

    op.execute("""
        ALTER TABLE documents
        ALTER COLUMN chunk_count DROP DEFAULT
    """)


def downgrade() -> None:
    # Preserve existing document metadata columns and data.
    pass

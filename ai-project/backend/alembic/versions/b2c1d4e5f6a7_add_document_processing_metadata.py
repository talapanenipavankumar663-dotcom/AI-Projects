"""add document processing metadata

Revision ID: b2c1d4e5f6a7
Revises: a7e44c9e218b
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "b2c1d4e5f6a7"
down_revision: Union[str, Sequence[str], None] = "a7e44c9e218b"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("documents", sa.Column("mime_type", sa.String(length=255), nullable=True))
    op.add_column("documents", sa.Column("processing_error", sa.String(length=1000), nullable=True))
    op.add_column(
        "documents",
        sa.Column("chunk_count", sa.Integer(), nullable=False, server_default="0"),
    )
    op.alter_column("documents", "chunk_count", server_default=None)


def downgrade() -> None:
    op.drop_column("documents", "chunk_count")
    op.drop_column("documents", "processing_error")
    op.drop_column("documents", "mime_type")

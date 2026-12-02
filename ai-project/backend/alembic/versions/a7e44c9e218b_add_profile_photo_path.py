"""add profile photo path to users

Revision ID: a7e44c9e218b
Revises: 9a0ea82d0a27
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a7e44c9e218b"
down_revision: Union[str, Sequence[str], None] = "9a0ea82d0a27"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("profile_photo_path", sa.String(length=500), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("users", "profile_photo_path")

"""Add vehicle type and seating capacity for grounded recommendations.

Revision ID: 0003_vehicle_specs
Revises: 0002_payments
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0003_vehicle_specs"
down_revision: Union[str, Sequence[str], None] = "0002_payments"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "cars",
        sa.Column("vehicle_type", sa.String(length=30), nullable=True),
    )
    op.add_column(
        "cars",
        sa.Column("seating_capacity", sa.Integer(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("cars", "seating_capacity")
    op.drop_column("cars", "vehicle_type")

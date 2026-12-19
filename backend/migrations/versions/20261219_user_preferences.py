"""Persist user preferences and per-user security notification receipts.

Revision ID: 20261219_user_preferences
Revises: 20261218_adv
"""
from alembic import op
import sqlalchemy as sa


revision = "20261219_user_preferences"
down_revision = "20261218_adv"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "user_preferences",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("notifications_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("security_alerts", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("appearance", sa.String(length=30), nullable=False, server_default="pastel"),
        sa.Column("compact_layout", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.UniqueConstraint("user_id"),
    )
    op.create_index("ix_user_preferences_user_id", "user_preferences", ["user_id"])
    op.create_table(
        "security_event_receipts",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("event_id", sa.Integer(), sa.ForeignKey("security_events.id"), nullable=False),
        sa.Column("read_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("user_id", "event_id", name="uq_security_event_receipt"),
    )
    op.create_index("ix_security_event_receipts_user_id", "security_event_receipts", ["user_id"])
    op.create_index("ix_security_event_receipts_event_id", "security_event_receipts", ["event_id"])


def downgrade():
    op.drop_table("security_event_receipts")
    op.drop_index("ix_user_preferences_user_id", table_name="user_preferences")
    op.drop_table("user_preferences")

"""Add failover, simulation and benchmark tables.

Revision ID: 20261218_adv
Revises:
"""
from alembic import op
import sqlalchemy as sa

revision = "20261218_adv"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "failover_events",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("task_id", sa.Integer(), sa.ForeignKey("tasks.id"), nullable=False),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("previous_node_id", sa.Integer(), sa.ForeignKey("edge_nodes.id"), nullable=True),
        sa.Column("replacement_node_id", sa.Integer(), sa.ForeignKey("edge_nodes.id"), nullable=True),
        sa.Column("reason", sa.Text(), nullable=False),
        sa.Column("status", sa.String(length=30), nullable=False),
        sa.Column("recovery_duration_ms", sa.Integer(), nullable=False),
        sa.Column("execution_id", sa.String(length=64), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_table(
        "simulation_experiments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(length=150), nullable=False),
        sa.Column("scenario", sa.String(length=50), nullable=False),
        sa.Column("status", sa.String(length=30), nullable=False),
        sa.Column("config_json", sa.Text(), nullable=False),
        sa.Column("results_json", sa.Text(), nullable=True),
        sa.Column("created_by", sa.Integer(), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
    )
    op.create_table(
        "benchmark_experiments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(length=150), nullable=False),
        sa.Column("workload_json", sa.Text(), nullable=False),
        sa.Column("results_json", sa.Text(), nullable=False),
        sa.Column("seed", sa.Integer(), nullable=False),
        sa.Column("created_by", sa.Integer(), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_failover_events_task_id", "failover_events", ["task_id"])
    op.create_index("ix_failover_events_status", "failover_events", ["status"])
    op.create_index("ix_failover_events_execution_id", "failover_events", ["execution_id"], unique=True)


def downgrade():
    op.drop_table("benchmark_experiments")
    op.drop_table("simulation_experiments")
    op.drop_table("failover_events")

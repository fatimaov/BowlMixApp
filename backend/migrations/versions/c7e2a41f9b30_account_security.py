"""Add account verification, recovery and rollout records."""

from alembic import op
import sqlalchemy as sa

revision = "c7e2a41f9b30"
down_revision = "f2b4c6d8e9a1"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("users", sa.Column("email_verified", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.add_column("users", sa.Column("verification_required", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.add_column("users", sa.Column("verification_deadline", sa.DateTime(timezone=True)))
    op.add_column("users", sa.Column("deletion_reason", sa.String(40)))
    op.add_column("users", sa.Column("session_version", sa.Integer(), nullable=False, server_default="0"))
    # Historical migrations used both named and PostgreSQL-generated constraints.
    for constraint in sa.inspect(op.get_bind()).get_unique_constraints("users"):
        if constraint["column_names"] in (["username"], ["email"]):
            op.drop_constraint(constraint["name"], "users", type_="unique")
    predicate = sa.text("deletion_reason IS NULL OR deletion_reason <> 'verification_expired'")
    for column in ("username", "email"):
        op.create_index(f"uq_users_reserved_{column}", "users", [column], unique=True,
                        postgresql_where=predicate)
    op.create_table("security_rollout", sa.Column("id", sa.Integer(), primary_key=True),
                    sa.Column("launched_at", sa.DateTime(timezone=True)))
    op.execute("INSERT INTO security_rollout (id) VALUES (1)")
    op.create_table("pending_registrations",
                    sa.Column("id", sa.Integer(), primary_key=True),
                    sa.Column("email", sa.String(120), nullable=False),
                    sa.Column("management_hash", sa.String(64), nullable=False, unique=True),
                    sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
                    sa.Column("completed_at", sa.DateTime(timezone=True)))
    op.create_table("account_tokens",
                    sa.Column("id", sa.Integer(), primary_key=True),
                    sa.Column("token_hash", sa.String(64), nullable=False, unique=True),
                    sa.Column("purpose", sa.String(32), nullable=False),
                    sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id")),
                    sa.Column("registration_id", sa.Integer(), sa.ForeignKey("pending_registrations.id")),
                    sa.Column("email", sa.String(120), nullable=False),
                    sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
                    sa.Column("consumed_at", sa.DateTime(timezone=True)))
    op.create_table("email_requests",
                    sa.Column("id", sa.Integer(), primary_key=True),
                    sa.Column("destination_hash", sa.String(64), nullable=False),
                    sa.Column("ip_hash", sa.String(64), nullable=False),
                    sa.Column("created_at", sa.DateTime(timezone=True), nullable=False))
    for column in ("destination_hash", "ip_hash", "created_at"):
        op.create_index(f"ix_email_requests_{column}", "email_requests", [column])


def downgrade():
    # Reinstating global uniqueness may fail if released identifiers were reused.
    for column in ("username", "email"):
        op.create_unique_constraint(f"uq_users_{column}", "users", [column])
        op.drop_index(f"uq_users_reserved_{column}", table_name="users")
    for table in ("email_requests", "account_tokens", "pending_registrations", "security_rollout"):
        op.drop_table(table)
    for column in ("session_version", "deletion_reason", "verification_deadline",
                   "verification_required", "email_verified"):
        op.drop_column("users", column)

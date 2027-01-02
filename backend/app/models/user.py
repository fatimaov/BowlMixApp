from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Integer, String, Index, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.config import db


class User(db.Model):
    __tablename__ = "users"
    __table_args__ = (
        Index("uq_users_reserved_username", "username", unique=True,
              postgresql_where=text("deletion_reason IS NULL OR deletion_reason <> 'verification_expired'"),
              sqlite_where=text("deletion_reason IS NULL OR deletion_reason <> 'verification_expired'")),
        Index("uq_users_reserved_email", "email", unique=True,
              postgresql_where=text("deletion_reason IS NULL OR deletion_reason <> 'verification_expired'"),
              sqlite_where=text("deletion_reason IS NULL OR deletion_reason <> 'verification_expired'")),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    username: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(120), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    deleted_at: Mapped[datetime | None] = mapped_column(
        DateTime,
        nullable=True,
        default=None,
    )
    email_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    verification_required: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    verification_deadline: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    deletion_reason: Mapped[str | None] = mapped_column(String(40))
    session_version: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    user_ingredients: Mapped[list["UserIngredient"]] = relationship(
        "UserIngredient",
        back_populates="user",
    )

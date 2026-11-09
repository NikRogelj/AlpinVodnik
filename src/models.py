import enum

from datetime import datetime

from sqlalchemy import Boolean,Enum, DateTime, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from src.database import Base


class Mountain(Base):
    """Preslikava tabele `mountains` iz SQL sheme."""

    __tablename__ = "mountains"

    id: Mapped[str] = mapped_column(String(255), primary_key=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    elevation_m: Mapped[int] = mapped_column(Integer, nullable=False)
    mountain_group: Mapped[str | None] = mapped_column(String(150))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.current_timestamp()
    )

class UserRole(str, enum.Enum):
    uporabnik = "uporabnik"
    admin = "admin"
    moderator = "moderator"

class User(Base):
    """Tabela users"""

    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(255), primary_key=True)
    username: Mapped[str] = mapped_column(String(50), nullable=False, unique=True)
    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        Enum(UserRole, name="user_role"),
        server_default="uporabnik",
        nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.current_timestamp()
    )
import enum
from datetime import datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from src.database import Base


class Mountain(Base):
    """Preslikava tabele `mountains` iz SQL sheme."""

    __tablename__ = "mountains"

    id: Mapped[str] = mapped_column(String(255), primary_key=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    elevation_m: Mapped[int] = mapped_column(Integer, nullable=False)
    mountain_group: Mapped[str | None] = mapped_column(String(150))
    image_url: Mapped[str | None] = mapped_column(Text)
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
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.current_timestamp()
    )


class RouteType(str, enum.Enum):
    summer_climbing = "summer_climbing"
    winter_climbing = "winter_climbing"
    ice_climbing = "ice_climbing"
    ski_mountainering = "ski_mountainering"


class Route(Base):
    """Tabela routes"""

    __tablename__ = "routes"

    id: Mapped[str] = mapped_column(String(255), primary_key=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    mountain_id: Mapped[str] = mapped_column(
        String(255), ForeignKey("mountains.id", ondelete="CASCADE"), nullable=False
    )

    route_type: Mapped[RouteType] = mapped_column(
        Enum(RouteType, name="route_season_type"),
        server_default="summer_climbing",
        nullable=False,
    )

    climbing_difficulty: Mapped[str | None] = mapped_column(String(50))
    winter_grade: Mapped[str | None] = mapped_column(String(50))
    ice_climbing_grade: Mapped[str | None] = mapped_column(String(50))
    # Imena stolpcev sledijo SQL shemi (vključno s tipkarsko napako "avarge").
    avarge_slope: Mapped[str | None] = mapped_column(String(50))
    max_slope: Mapped[str | None] = mapped_column(String(50))
    ski_grade: Mapped[str | None] = mapped_column(String(50))

    requires_winter_gear: Mapped[bool] = mapped_column(
        Boolean, server_default="false"
    )

    verified: Mapped[bool] = mapped_column(
        Boolean, server_default="false", nullable=False
    )

    route_elevation_gain_m: Mapped[int] = mapped_column(Integer, nullable=False)
    estimated_time_min: Mapped[int] = mapped_column(Integer, nullable=False)
    route_description_url: Mapped[str] = mapped_column(String(255), nullable=False)

    parking_approach: Mapped[str | None] = mapped_column(String(255))
    parking_latitude: Mapped[float | None] = mapped_column(Float)
    parking_longitude: Mapped[float | None] = mapped_column(Float)
    approach_elevation_gain_m: Mapped[int | None] = mapped_column(Integer)
    approach_estimated_time: Mapped[int | None] = mapped_column(Integer)
    approach_length_km: Mapped[float | None] = mapped_column(Float)
    approach_description: Mapped[str] = mapped_column(Text, nullable=False)

    created_by: Mapped[str | None] = mapped_column(
        String(255), ForeignKey("users.id", ondelete="SET NULL")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.current_timestamp()
    )

    __table_args__ = (
        CheckConstraint(
            "(route_type = 'summer_climbing' AND climbing_difficulty IS NOT NULL) OR "
            "(route_type = 'winter_climbing' AND winter_grade IS NOT NULL) OR "
            "(route_type = 'ice_climbing' AND ice_climbing_grade IS NOT NULL) OR "
            "(route_type = 'ski_mountainering' AND ski_grade IS NOT NULL "
            "AND avarge_slope IS NOT NULL AND max_slope IS NOT NULL)",
            name="chk_season_grades",
        ),
        Index("idx_routes_mountain", "mountain_id"),
        Index("idx_routes_created_by", "created_by"),
    )


class RouteImage(Base):
    __tablename__ = "route_images"

    id: Mapped[str] = mapped_column(String(255), primary_key=True)
    route_id: Mapped[str] = mapped_column(
        String(255), ForeignKey("routes.id", ondelete="CASCADE"), nullable=False
    )
    image_url: Mapped[str] = mapped_column(Text, nullable=False)
    caption: Mapped[str | None] = mapped_column(String(255))
    order_number: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.current_timestamp()
    )

    __table_args__ = (
        Index("idx_route_images_route_order", "route_id", "order_number"),
    )


class RouteEquipment(Base):
    __tablename__ = "route_equipment"

    id: Mapped[str] = mapped_column(String(255), primary_key=True)
    route_id: Mapped[str] = mapped_column(
        String(255), ForeignKey("routes.id", ondelete="CASCADE"), nullable=False
    )
    equipment_name: Mapped[str] = mapped_column(String(100), nullable=False)
    is_mandatory: Mapped[bool] = mapped_column(Boolean, server_default="true")

    __table_args__ = (Index("idx_route_equipment_route", "route_id"),)


class ConditionReport(Base):
    __tablename__ = "condition_reports"

    id: Mapped[str] = mapped_column(String(255), primary_key=True)
    route_id: Mapped[str] = mapped_column(
        String(255), ForeignKey("routes.id", ondelete="CASCADE"), nullable=False
    )
    user_id: Mapped[str] = mapped_column(
        String(255), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    report_text: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.current_timestamp()
    )

    __table_args__ = (
        Index("idx_condition_reports_route", "route_id", "created_at"),
        Index("idx_condition_reports_user", "user_id"),
    )


class UserFavorite(Base):
    __tablename__ = "user_favorites"

    user_id: Mapped[str] = mapped_column(
        String(255), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    route_id: Mapped[str] = mapped_column(
        String(255), ForeignKey("routes.id", ondelete="CASCADE"), primary_key=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.current_timestamp()
    )

    __table_args__ = (Index("idx_user_favorites_route", "route_id"),)
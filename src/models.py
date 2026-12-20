import enum
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Index,
    Integer,
    Numeric,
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


class RouteProtection(str, enum.Enum):
    bolted = "bolted"
    partial = "partial"
    unprotected = "unprotected"


class RouteGear(Base):
    """
    Oprema, potrebna za smer (največ ena vrstica na smer): dolžina vrvi in katera
    oprema za varovanje. rope_length_m: NULL = ni vneseno, 0 = vrv ni potrebna.
    Katera polja so dovoljena pri kateri vrsti smeri, določa routes_service.
    """

    __tablename__ = "route_gear"

    route_id: Mapped[str] = mapped_column(
        String(255), ForeignKey("routes.id", ondelete="CASCADE"), primary_key=True
    )
    rope_length_m: Mapped[int | None] = mapped_column(Integer)
    needs_quickdraws: Mapped[bool] = mapped_column(Boolean, server_default="false", nullable=False)
    needs_cams: Mapped[bool] = mapped_column(Boolean, server_default="false", nullable=False)
    needs_nuts: Mapped[bool] = mapped_column(Boolean, server_default="false", nullable=False)
    needs_slings: Mapped[bool] = mapped_column(Boolean, server_default="false", nullable=False)
    needs_pitons: Mapped[bool] = mapped_column(Boolean, server_default="false", nullable=False)
    needs_ice_screws: Mapped[bool] = mapped_column(Boolean, server_default="false", nullable=False)
    needs_crampons_axe: Mapped[bool] = mapped_column(Boolean, server_default="false", nullable=False)
    protection: Mapped[RouteProtection | None] = mapped_column(
        Enum(RouteProtection, name="route_protection")
    )
    note: Mapped[str | None] = mapped_column(String(500))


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


class Hut(Base):
    """Planinska koča, v kateri je mogoče rezervirati ležišča."""

    __tablename__ = "huts"

    id: Mapped[str] = mapped_column(String(255), primary_key=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    mountain_group: Mapped[str | None] = mapped_column(String(150))
    mountain_id: Mapped[str | None] = mapped_column(
        String(255), ForeignKey("mountains.id", ondelete="SET NULL")
    )
    elevation_m: Mapped[int] = mapped_column(Integer, nullable=False)
    latitude: Mapped[float | None] = mapped_column(Float)
    longitude: Mapped[float | None] = mapped_column(Float)
    access_description: Mapped[str | None] = mapped_column(Text)

    capacity: Mapped[int] = mapped_column(Integer, nullable=False)  # število ležišč
    price_per_night: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False)  # EUR na osebo
    # Sezona po mesecih (1-12). Oboje NULL = odprta vse leto; od > do pomeni
    # sezono čez novo leto (npr. 12-4).
    open_from_month: Mapped[int | None] = mapped_column(Integer)
    open_to_month: Mapped[int | None] = mapped_column(Integer)

    has_food: Mapped[bool] = mapped_column(Boolean, server_default="false", nullable=False)
    has_water: Mapped[bool] = mapped_column(Boolean, server_default="false", nullable=False)
    has_shower: Mapped[bool] = mapped_column(Boolean, server_default="false", nullable=False)
    has_electricity: Mapped[bool] = mapped_column(Boolean, server_default="false", nullable=False)
    has_wifi: Mapped[bool] = mapped_column(Boolean, server_default="false", nullable=False)
    has_winter_room: Mapped[bool] = mapped_column(Boolean, server_default="false", nullable=False)
    accepts_cards: Mapped[bool] = mapped_column(Boolean, server_default="false", nullable=False)
    dogs_allowed: Mapped[bool] = mapped_column(Boolean, server_default="false", nullable=False)

    phone: Mapped[str | None] = mapped_column(String(50))
    email: Mapped[str | None] = mapped_column(String(255))
    website: Mapped[str | None] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.current_timestamp(), nullable=False
    )

    __table_args__ = (
        CheckConstraint("capacity > 0", name="chk_huts_capacity"),
        CheckConstraint("price_per_night >= 0", name="chk_huts_price"),
        CheckConstraint(
            "(open_from_month IS NULL AND open_to_month IS NULL) OR "
            "(open_from_month IS NOT NULL AND open_to_month IS NOT NULL "
            "AND open_from_month BETWEEN 1 AND 12 AND open_to_month BETWEEN 1 AND 12)",
            name="chk_huts_season",
        ),
        Index("idx_huts_mountain", "mountain_id"),
    )


class ReservationStatus(str, enum.Enum):
    confirmed = "confirmed"
    cancelled = "cancelled"


class Reservation(Base):
    """Rezervacija ležišč v koči. Dan odhoda (check_out) ni zaseden."""

    __tablename__ = "reservations"

    id: Mapped[str] = mapped_column(String(255), primary_key=True)
    code: Mapped[str] = mapped_column(String(16), nullable=False, unique=True)
    # RESTRICT: koče z rezervacijami ni mogoče izbrisati (potrdila ne smejo izginiti).
    hut_id: Mapped[str] = mapped_column(
        String(255), ForeignKey("huts.id", ondelete="RESTRICT"), nullable=False
    )
    user_id: Mapped[str] = mapped_column(
        String(255), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    check_in: Mapped[date] = mapped_column(Date, nullable=False)
    check_out: Mapped[date] = mapped_column(Date, nullable=False)
    guests: Mapped[int] = mapped_column(Integer, nullable=False)
    # Ceni ob rezervaciji: poznejša sprememba cene koče potrdila ne spremeni.
    price_per_night: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False)
    total_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    status: Mapped[ReservationStatus] = mapped_column(
        Enum(ReservationStatus, name="reservation_status"),
        server_default="confirmed",
        nullable=False,
    )
    note: Mapped[str | None] = mapped_column(String(500))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.current_timestamp(), nullable=False
    )
    cancelled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    __table_args__ = (
        CheckConstraint("check_out > check_in", name="chk_reservations_dates"),
        CheckConstraint("guests > 0", name="chk_reservations_guests"),
        Index("idx_reservations_hut_dates", "hut_id", "check_in", "check_out"),
        Index("idx_reservations_user", "user_id", "check_in"),
    )
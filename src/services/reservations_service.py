"""
Poslovna logika rezervacij ležišč v kočah.

Noč z datumom d je zasedena, če je check_in <= d < check_out (dan odhoda ni zaseden).
Prosta ležišča = kapaciteta koče - vsota oseb potrjenih rezervacij za to noč.
"""

import secrets
import uuid
from collections import Counter
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from src.models import Hut, Reservation, ReservationStatus, User
from src.schemas import (
    DayAvailability,
    HutAvailability,
    ReservationCreate,
    ReservationOut,
)

APP_TIMEZONE = ZoneInfo("Europe/Ljubljana")
MAX_NIGHTS = 14
MAX_GUESTS = 10
MAX_ADVANCE_DAYS = 365
MAX_AVAILABILITY_DAYS = 400

# Brez znakov, ki jih je lahko zamenjati (0/O, 1/I).
CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def today_local() -> date:
    return datetime.now(APP_TIMEZONE).date()


def is_open(hut: Hut, day: date) -> bool:
    start, end = hut.open_from_month, hut.open_to_month
    if start is None or end is None:
        return True
    if start <= end:
        return start <= day.month <= end
    return day.month >= start or day.month <= end  # sezona čez novo leto


def _days(start: date, end: date):
    """Datumi od start (vključno) do end (brez)."""
    day = start
    while day < end:
        yield day
        day += timedelta(days=1)


def _booked_per_night(db: Session, hut_id: str, start: date, end: date) -> Counter:
    """Število zasedenih ležišč po nočeh v intervalu [start, end)."""
    reservations = db.scalars(
        select(Reservation).where(
            Reservation.hut_id == hut_id,
            Reservation.status == ReservationStatus.confirmed,
            Reservation.check_in < end,
            Reservation.check_out > start,
        )
    ).all()
    booked: Counter = Counter()
    for reservation in reservations:
        for day in _days(max(reservation.check_in, start), min(reservation.check_out, end)):
            booked[day] += reservation.guests
    return booked


def max_booked_from_today(db: Session, hut_id: str) -> int:
    today = today_local()
    booked = _booked_per_night(db, hut_id, today, date.max)
    return max(booked.values(), default=0)


def lock_hut(db: Session, hut_id: str) -> Hut:
    """
    Vrne kočo in zaklene njeno vrstico do konca transakcije (SELECT ... FOR UPDATE).
    Tako se rezervacije iste koče izvajajo ena za drugo in zadnjih ležišč ne moreta
    dobiti dva.
    """
    hut = db.scalars(
        select(Hut).where(Hut.id == hut_id).with_for_update().execution_options(populate_existing=True)
    ).first()
    if hut is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Koča ne obstaja.")
    return hut


def get_availability(
    db: Session, hut_id: str, date_from: date | None, date_to: date | None
) -> HutAvailability:
    hut = db.get(Hut, hut_id)
    if hut is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Koča ne obstaja.")

    today = today_local()
    last_check_in = today + timedelta(days=MAX_ADVANCE_DAYS)
    date_from = date_from or today
    if date_to is None:
        # Vse do zadnjega možnega odhoda, da koledar potrebuje en sam klic.
        date_to = max(date_from, last_check_in + timedelta(days=MAX_NIGHTS))
    if date_to < date_from:
        raise _invalid("Končni datum je pred začetnim.")
    if (date_to - date_from).days >= MAX_AVAILABILITY_DAYS:
        raise _invalid(f"Obdobje je predolgo (največ {MAX_AVAILABILITY_DAYS} dni).")

    end = date_to + timedelta(days=1)
    booked = _booked_per_night(db, hut_id, date_from, end)
    return HutAvailability(
        hut_id=hut.id,
        capacity=hut.capacity,
        today=today,
        last_check_in=last_check_in,
        max_nights=MAX_NIGHTS,
        max_guests=min(MAX_GUESTS, hut.capacity),
        days=[
            DayAvailability(date=day, open=is_open(hut, day), free_beds=max(hut.capacity - booked[day], 0))
            for day in _days(date_from, end)
        ],
    )


def _invalid(detail: str) -> HTTPException:
    return HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=detail)


def _conflict(detail: str) -> HTTPException:
    return HTTPException(status_code=status.HTTP_409_CONFLICT, detail=detail)


def _new_code(db: Session) -> str:
    while True:
        code = "AV-" + "".join(secrets.choice(CODE_ALPHABET) for _ in range(6))
        if db.scalar(select(Reservation.id).where(Reservation.code == code)) is None:
            return code


def create_reservation(db: Session, hut_id: str, user: User, data: ReservationCreate) -> Reservation:
    hut = lock_hut(db, hut_id)
    today = today_local()

    if data.check_in < today:
        raise _invalid("Datum prihoda ne sme biti v preteklosti.")
    if data.check_out <= data.check_in:
        raise _invalid("Datum odhoda mora biti po datumu prihoda.")
    nights = (data.check_out - data.check_in).days
    if nights > MAX_NIGHTS:
        raise _invalid(f"Rezervirati je mogoče največ {MAX_NIGHTS} noči.")
    if data.check_in > today + timedelta(days=MAX_ADVANCE_DAYS):
        raise _invalid("Rezervacija je možna največ eno leto vnaprej.")
    max_guests = min(MAX_GUESTS, hut.capacity)
    if data.guests > max_guests:
        raise _invalid(f"V tej koči je mogoče naenkrat rezervirati največ {max_guests} ležišč.")
    stay = list(_days(data.check_in, data.check_out))
    if not all(is_open(hut, day) for day in stay):
        raise _invalid("Koča v izbranem terminu ni odprta.")

    # Prepreči podvojeno rezervacijo (npr. dvojni klik ali ponoven poskus po izgubljenem odgovoru).
    own = db.scalar(
        select(Reservation.id).where(
            Reservation.hut_id == hut_id,
            Reservation.user_id == user.id,
            Reservation.status == ReservationStatus.confirmed,
            Reservation.check_in < data.check_out,
            Reservation.check_out > data.check_in,
        )
    )
    if own is not None:
        raise _conflict("Za ta termin v tej koči že imaš rezervacijo.")

    booked = _booked_per_night(db, hut_id, data.check_in, data.check_out)
    if any(booked[day] + data.guests > hut.capacity for day in stay):
        raise _conflict("Za izbrani termin ni dovolj prostih ležišč.")

    reservation = Reservation(
        id=str(uuid.uuid4()),
        code=_new_code(db),
        hut_id=hut.id,
        user_id=user.id,
        check_in=data.check_in,
        check_out=data.check_out,
        guests=data.guests,
        price_per_night=hut.price_per_night,
        total_price=hut.price_per_night * nights * data.guests,
        status=ReservationStatus.confirmed,
        note=(data.note or "").strip() or None,
    )
    db.add(reservation)
    db.commit()
    db.refresh(reservation)
    return reservation


def _require_owner_or_admin(reservation: Reservation, user: User) -> None:
    if user.role != "admin" and reservation.user_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Dovoljeno samo nad lastno rezervacijo.",
        )


def get_reservation(db: Session, reservation_id: str, user: User) -> Reservation:
    reservation = db.get(Reservation, reservation_id)
    if reservation is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Rezervacija ne obstaja.")
    _require_owner_or_admin(reservation, user)
    return reservation


def _can_cancel(reservation: Reservation, user: User) -> bool:
    if reservation.status != ReservationStatus.confirmed:
        return False
    today = today_local()
    if user.role == "admin":
        return reservation.check_out > today  # admin do odhoda (npr. gost ne pride)
    return reservation.user_id == user.id and reservation.check_in > today


def cancel_reservation(db: Session, reservation_id: str, user: User) -> Reservation:
    reservation = get_reservation(db, reservation_id, user)
    lock_hut(db, reservation.hut_id)
    db.refresh(reservation)

    if reservation.status == ReservationStatus.cancelled:
        raise _conflict("Rezervacija je že preklicana.")
    if not _can_cancel(reservation, user):
        raise _conflict("Rezervacijo je mogoče preklicati najkasneje dan pred prihodom.")

    reservation.status = ReservationStatus.cancelled
    reservation.cancelled_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(reservation)
    return reservation


def list_user_reservations(db: Session, user_id: str) -> list[Reservation]:
    stmt = (
        select(Reservation)
        .where(Reservation.user_id == user_id)
        .order_by(Reservation.check_in, Reservation.created_at)
    )
    return list(db.scalars(stmt).all())


def list_hut_reservations(db: Session, hut_id: str) -> list[Reservation]:
    if db.get(Hut, hut_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Koča ne obstaja.")
    stmt = (
        select(Reservation)
        .where(Reservation.hut_id == hut_id)
        .order_by(Reservation.check_in, Reservation.created_at)
    )
    return list(db.scalars(stmt).all())


def to_out(db: Session, reservations: list[Reservation], viewer: User) -> list[ReservationOut]:
    """Rezervacije dopolni z imenom koče in uporabnika (za prikaz in potrdilo)."""
    huts = {
        hut.id: hut
        for hut in db.scalars(select(Hut).where(Hut.id.in_({r.hut_id for r in reservations}))).all()
    }
    usernames = dict(
        db.execute(
            select(User.id, User.username).where(User.id.in_({r.user_id for r in reservations}))
        ).all()
    )
    return [
        ReservationOut(
            id=r.id,
            code=r.code,
            hut_id=r.hut_id,
            hut_name=huts[r.hut_id].name,
            hut_elevation_m=huts[r.hut_id].elevation_m,
            user_id=r.user_id,
            username=usernames[r.user_id],
            check_in=r.check_in,
            check_out=r.check_out,
            nights=(r.check_out - r.check_in).days,
            guests=r.guests,
            price_per_night=r.price_per_night,
            total_price=r.total_price,
            status=r.status,
            note=r.note,
            created_at=r.created_at,
            cancelled_at=r.cancelled_at,
            can_cancel=_can_cancel(r, viewer),
        )
        for r in reservations
    ]

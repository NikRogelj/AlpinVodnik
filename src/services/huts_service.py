import uuid

from fastapi import HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from src.models import Hut, Mountain, Reservation
from src.schemas import HutCreate, HutUpdate
from src.services import reservations_service


def list_huts(db: Session, q: str | None = None, mountain_id: str | None = None) -> list[Hut]:
    stmt = select(Hut).order_by(Hut.name)
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(or_(Hut.name.ilike(pattern), Hut.mountain_group.ilike(pattern)))
    if mountain_id:
        stmt = stmt.where(Hut.mountain_id == mountain_id)
    return list(db.scalars(stmt).all())


def get_hut(db: Session, hut_id: str) -> Hut:
    hut = db.get(Hut, hut_id)
    if hut is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Koča ne obstaja.")
    return hut


def _require_mountain(db: Session, mountain_id: str | None) -> None:
    if mountain_id and db.get(Mountain, mountain_id) is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Izbrana gora ne obstaja.",
        )


def _values(data: HutCreate) -> dict:
    values = data.model_dump()
    # Prazni nizi iz obrazca pomenijo "ni podatka".
    for key in ("mountain_group", "mountain_id", "access_description", "phone", "email", "website"):
        values[key] = (values[key] or "").strip() or None
    return values


def create_hut(db: Session, data: HutCreate) -> Hut:
    values = _values(data)
    _require_mountain(db, values["mountain_id"])
    hut = Hut(id=str(uuid.uuid4()), **values)
    db.add(hut)
    db.commit()
    db.refresh(hut)
    return hut


def update_hut(db: Session, hut_id: str, data: HutUpdate) -> Hut:
    # Zaklep koče: kapacitete ne smemo zmanjšati, medtem ko nekdo rezervira.
    hut = reservations_service.lock_hut(db, hut_id)
    values = _values(data)
    _require_mountain(db, values["mountain_id"])

    booked = reservations_service.max_booked_from_today(db, hut_id)
    if values["capacity"] < booked:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"V prihodnjih terminih je že rezerviranih {booked} ležišč - manj jih ne more biti.",
        )

    for key, value in values.items():
        setattr(hut, key, value)
    db.commit()
    db.refresh(hut)
    return hut


def delete_hut(db: Session, hut_id: str) -> None:
    hut = reservations_service.lock_hut(db, hut_id)
    has_reservations = db.scalar(select(Reservation.id).where(Reservation.hut_id == hut_id).limit(1))
    if has_reservations is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Koče z rezervacijami ni mogoče izbrisati.",
        )
    db.delete(hut)
    db.commit()

from datetime import date

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from src.auth import get_current_user, require_role
from src.database import get_db
from src.models import User
from src.schemas import (
    HutAvailability,
    HutCreate,
    HutOut,
    HutUpdate,
    ReservationCreate,
    ReservationOut,
)
from src.services import huts_service, reservations_service

router = APIRouter(prefix="/huts", tags=["huts"])


@router.get("", response_model=list[HutOut])
def list_huts(
    q: str | None = Query(default=None, description="Iskanje po imenu koče ali gorski skupini"),
    mountain_id: str | None = None,
    db: Session = Depends(get_db),
):
    return huts_service.list_huts(db, q=q, mountain_id=mountain_id)


@router.post("", response_model=HutOut, status_code=status.HTTP_201_CREATED)
def create_hut(
    data: HutCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_role("admin")),
):
    """Doda novo kočo. Dovoljeno samo adminu."""
    return huts_service.create_hut(db, data)


@router.get("/{hut_id}", response_model=HutOut)
def get_hut(hut_id: str, db: Session = Depends(get_db)):
    return huts_service.get_hut(db, hut_id)


@router.put("/{hut_id}", response_model=HutOut)
def update_hut(
    hut_id: str,
    data: HutUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_role("admin")),
):
    """Posodobi kočo (polna zamenjava polj). Dovoljeno samo adminu."""
    return huts_service.update_hut(db, hut_id, data)


@router.delete("/{hut_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_hut(
    hut_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(require_role("admin")),
):
    """Izbriše kočo. Dovoljeno samo adminu in samo, če koča nima rezervacij (sicer 409)."""
    huts_service.delete_hut(db, hut_id)


@router.get("/{hut_id}/availability", response_model=HutAvailability)
def get_availability(
    hut_id: str,
    date_from: date | None = Query(default=None, alias="from", description="Privzeto danes"),
    date_to: date | None = Query(default=None, alias="to", description="Privzeto do konca obdobja rezervacij"),
    db: Session = Depends(get_db),
):
    """Prosta ležišča po dnevih (za koledar)."""
    return reservations_service.get_availability(db, hut_id, date_from, date_to)


@router.post(
    "/{hut_id}/reservations",
    response_model=ReservationOut,
    status_code=status.HTTP_201_CREATED,
)
def create_reservation(
    hut_id: str,
    data: ReservationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Rezervira ležišča za prijavljenega uporabnika. Ceno izračuna strežnik."""
    reservation = reservations_service.create_reservation(db, hut_id, current_user, data)
    return reservations_service.to_out(db, [reservation], current_user)[0]


@router.get("/{hut_id}/reservations", response_model=list[ReservationOut])
def list_hut_reservations(
    hut_id: str,
    db: Session = Depends(get_db),
    admin: User = Depends(require_role("admin")),
):
    """Vse rezervacije izbrane koče. Dovoljeno samo adminu."""
    reservations = reservations_service.list_hut_reservations(db, hut_id)
    return reservations_service.to_out(db, reservations, admin)

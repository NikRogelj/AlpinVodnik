from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from src.auth import get_current_user
from src.database import get_db
from src.models import User
from src.schemas import ReservationOut
from src.services import reservations_service

router = APIRouter(prefix="/reservations", tags=["reservations"])


@router.get("/mine", response_model=list[ReservationOut])
def list_my_reservations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Rezervacije prijavljenega uporabnika (tudi pretekle in preklicane)."""
    reservations = reservations_service.list_user_reservations(db, current_user.id)
    return reservations_service.to_out(db, reservations, current_user)


@router.get("/{reservation_id}", response_model=ReservationOut)
def get_reservation(
    reservation_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Ena rezervacija (potrdilo). Dovoljeno lastniku ali adminu."""
    reservation = reservations_service.get_reservation(db, reservation_id, current_user)
    return reservations_service.to_out(db, [reservation], current_user)[0]


@router.put("/{reservation_id}/cancel", response_model=ReservationOut)
def cancel_reservation(
    reservation_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Prekliče rezervacijo. Lastnik do dneva pred prihodom, admin do odhoda."""
    reservation = reservations_service.cancel_reservation(db, reservation_id, current_user)
    return reservations_service.to_out(db, [reservation], current_user)[0]

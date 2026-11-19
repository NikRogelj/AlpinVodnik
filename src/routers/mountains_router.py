from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from src.auth import require_role
from src.database import get_db
from src.models import Mountain, User
from src.schemas import MountainCreate, MountainOut, MountainUpdate

from src.services import mountains_service

router = APIRouter(prefix="/mountains", tags=["mountains"])


@router.get("", response_model=list[MountainOut])
def list_mountains(db: Session = Depends(get_db)):
    return mountains_service.get_all_mountains(db)


@router.post("", response_model=MountainOut, status_code=status.HTTP_201_CREATED)
def create_mountain(
    data: MountainCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_role("admin")),
):
    """Doda novo goro. Dovoljeno samo adminu."""
    return mountains_service.create_mountain(db, data)


@router.get("/{mountain_id}", response_model=MountainOut)
def get_mountain(mountain_id: str, db: Session = Depends(get_db)):
    mountain = mountains_service.get_mountain_by_id(db,mountain_id)
    if mountain is None:
        raise HTTPException(status_code=404, detail="Gora ne obstaja")
    return mountain


@router.put("/{mountain_id}", response_model=MountainOut)
def update_mountain(
    mountain_id: str,
    data: MountainUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_role("admin")),
):
    """Posodobi goro (polna zamenjava polj). Dovoljeno samo adminu."""
    return mountains_service.update_mountain(db, mountain_id, data)


@router.delete("/{mountain_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_mountain(
    mountain_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(require_role("admin")),
):
    """
    Izbriše goro. Dovoljeno samo adminu. POZOR: zaradi ON DELETE CASCADE na
    routes.mountain_id se ob tem izbrišejo tudi VSE smeri na tej gori.
    """
    mountains_service.delete_mountain(db, mountain_id)

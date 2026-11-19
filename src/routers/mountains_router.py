from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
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


@router.put("/{mountain_id}/image", response_model=MountainOut)
def set_mountain_image(
    mountain_id: str,
    file: UploadFile = File(..., description="Slika gore (JPEG/PNG/WEBP)"),
    db: Session = Depends(get_db),
    _: User = Depends(require_role("admin")),
):
    """Nastavi ali zamenja sliko gore. Dovoljeno samo adminu."""
    return mountains_service.set_mountain_image(db, mountain_id, file)


@router.delete("/{mountain_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_mountain(
    mountain_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(require_role("admin")),
):
    """
    Izbriše goro. Dovoljeno samo adminu, in samo če na gori ni nobene smeri
    (sicer 409 - najprej je treba smeri odstraniti ali premakniti).
    """
    mountains_service.delete_mountain(db, mountain_id)

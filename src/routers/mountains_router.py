from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from src.database import get_db
from src.models import Mountain
from src.schemas import MountainOut

from src.services import mountains_service

router = APIRouter(prefix="/mountains", tags=["mountains"])


@router.get("", response_model=list[MountainOut])
def list_mountains(db: Session = Depends(get_db)):
    return mountains_service.get_all_mountains(db)


@router.get("/{mountain_id}", response_model=MountainOut)
def get_mountain(mountain_id: str, db: Session = Depends(get_db)):
    mountain = mountains_service.get_mountain_by_id(db,mountain_id)
    if mountain is None:
        raise HTTPException(status_code=404, detail="Gora ne obstaja")
    return mountain

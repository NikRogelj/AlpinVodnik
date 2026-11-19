import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from src.models import Mountain
from src.schemas import MountainCreate, MountainUpdate


def get_all_mountains(db: Session):
    stmt = select(Mountain).order_by(Mountain.elevation_m.desc())
    return db.scalars(stmt).all()


def get_mountain_by_id(db: Session, mountain_id: str):
    return db.get(Mountain, mountain_id)


def create_mountain(db: Session, data: MountainCreate) -> Mountain:
    mountain = Mountain(
        id=str(uuid.uuid4()),
        name=data.name,
        elevation_m=data.elevation_m,
        mountain_group=data.mountain_group,
        image_url=data.image_url,
    )
    db.add(mountain)
    db.commit()
    db.refresh(mountain)
    return mountain


def update_mountain(db: Session, mountain_id: str, data: MountainUpdate) -> Mountain:
    mountain = db.get(Mountain, mountain_id)
    if mountain is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Gora ne obstaja.")

    mountain.name = data.name
    mountain.elevation_m = data.elevation_m
    mountain.mountain_group = data.mountain_group
    mountain.image_url = data.image_url

    db.commit()
    db.refresh(mountain)
    return mountain


def delete_mountain(db: Session, mountain_id: str) -> None:
    """
    Izbriše goro. POZOR: routes.mountain_id ima ON DELETE CASCADE, zato se ob
    brisanju gore izbrišejo tudi vse smeri na tej gori (in posledično njihova
    oprema/slike/poročila/priljubljene, prav tako preko CASCADE).
    """
    mountain = db.get(Mountain, mountain_id)
    if mountain is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Gora ne obstaja.")

    db.delete(mountain)
    db.commit()

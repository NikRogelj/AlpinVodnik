import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from src.models import Mountain, Route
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
    Izbriše goro. Dovoljeno samo, če na njej ni nobene smeri (preprečuje
    nenamerno verižno brisanje smeri preko ON DELETE CASCADE na
    routes.mountain_id) - najprej je treba odstraniti/premakniti vse smeri.
    """
    mountain = db.get(Mountain, mountain_id)
    if mountain is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Gora ne obstaja.")

    has_routes = db.scalar(
        select(Route.id).where(Route.mountain_id == mountain_id).limit(1)
    )
    if has_routes is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Gore ni mogoče izbrisati, dokler ima nanjo vezane smeri.",
        )

    db.delete(mountain)
    db.commit()

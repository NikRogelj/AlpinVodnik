import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from src.config import settings
from src.models import Mountain, Route
from src.schemas import MountainCreate, MountainUpdate

# Slika gore se shrani na disk (static/images/mountains/) in pot do nje
# (MEDIA_BASE_URL) v mountains.image_url - enak vzorec kot pri slikah smeri
# (glej routes_service.py).
STATIC_DIR = Path(__file__).resolve().parent.parent.parent / "static"
MOUNTAIN_IMAGES_DIR = STATIC_DIR / "images" / "mountains"

ALLOWED_IMAGE_CONTENT_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}
MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB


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

    db.commit()
    db.refresh(mountain)
    return mountain


def _delete_image_file(image_url: str | None) -> None:
    """Izbriše lokalno datoteko slike gore, glede na njen image_url (če obstaja)."""
    if not image_url:
        return
    path = MOUNTAIN_IMAGES_DIR / Path(image_url).name
    path.unlink(missing_ok=True)


def set_mountain_image(db: Session, mountain_id: str, file: UploadFile) -> Mountain:
    """Nastavi ali zamenja sliko gore. Dovoljeno samo adminu (preveri router)."""
    mountain = db.get(Mountain, mountain_id)
    if mountain is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Gora ne obstaja.")

    ext = ALLOWED_IMAGE_CONTENT_TYPES.get(file.content_type)
    if ext is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Nepodprt tip slike '{file.content_type}'. Dovoljeno: JPEG, PNG, WEBP.",
        )
    contents = file.file.read()
    if len(contents) > MAX_IMAGE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Slika je prevelika (največ 10 MB).",
        )

    # Ime datoteke mora biti ob vsakem uploadu edinstveno (ne samo {mountain_id}{ext}),
    # sicer se image_url ne spremeni in brskalnik prikaže staro (predpomnjeno) sliko.
    MOUNTAIN_IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"{mountain_id}-{uuid.uuid4().hex[:8]}{ext}"
    (MOUNTAIN_IMAGES_DIR / filename).write_bytes(contents)

    old_image_url = mountain.image_url
    mountain.image_url = f"{settings.MEDIA_BASE_URL}/images/mountains/{filename}"
    db.commit()
    db.refresh(mountain)

    _delete_image_file(old_image_url)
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

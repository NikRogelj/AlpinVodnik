"""
ZAČASNI razvojni endpointi. Aktivni samo, če je ENV=dev.

Seed podatke zamenjaš tako, da urediš seznam MOUNTAINS_SEED spodaj
(ali pa ta datoteko in njen include v main.py enostavno izbrišeš).
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from src.database import get_db
from src.models import Mountain

router = APIRouter(prefix="/dev", tags=["dev (začasno)"])

# (id, ime, višina v m, gorska skupina)
# Stabilni id-ji omogočajo, da je seed varno pognati večkrat.
MOUNTAINS_SEED = [
    ("triglav", "Triglav", 2864, "Julijske Alpe"),
    ("skrlatica", "Škrlatica", 2740, "Julijske Alpe"),
    ("mangart", "Mangart", 2679, "Julijske Alpe"),
    ("jalovec", "Jalovec", 2645, "Julijske Alpe"),
    ("razor", "Razor", 2601, "Julijske Alpe"),
    ("kanin", "Kanin", 2587, "Julijske Alpe"),
    ("prisojnik", "Prisojnik", 2547, "Julijske Alpe"),
    ("stenar", "Stenar", 2501, "Julijske Alpe"),
    ("spik", "Špik", 2472, "Julijske Alpe"),
    ("krn", "Krn", 2244, "Julijske Alpe"),
    ("grintovec", "Grintovec", 2558, "Kamniško-Savinjske Alpe"),
    ("skuta", "Skuta", 2532, "Kamniško-Savinjske Alpe"),
    ("kocna", "Kočna", 2540, "Kamniško-Savinjske Alpe"),
    ("planjava", "Planjava", 2394, "Kamniško-Savinjske Alpe"),
    ("ojstrica", "Ojstrica", 2350, "Kamniško-Savinjske Alpe"),
    ("stol", "Stol", 2236, "Karavanke"),
    ("storzic", "Storžič", 2132, "Karavanke"),
    ("begunjscica", "Begunjščica", 2060, "Karavanke"),
    ("sneznik", "Snežnik", 1796, "Notranjska"),
]


@router.post("/seed/mountains")
def seed_mountains(db: Session = Depends(get_db)):
    """Vstavi/posodobi testne gore. Idempotentno (upsert po id)."""
    created, updated = 0, 0
    for id_, name, elevation, group in MOUNTAINS_SEED:
        mountain = db.get(Mountain, id_)
        if mountain is None:
            db.add(
                Mountain(
                    id=id_, name=name, elevation_m=elevation, mountain_group=group
                )
            )
            created += 1
        else:
            mountain.name = name
            mountain.elevation_m = elevation
            mountain.mountain_group = group
            updated += 1
    db.commit()
    return {"created": created, "updated": updated, "total": len(MOUNTAINS_SEED)}


@router.delete("/seed/mountains")
def clear_seeded_mountains(db: Session = Depends(get_db)):
    """Izbriše samo gore, ki jih je vstavil seed (po id-jih iz seznama)."""
    deleted = 0
    for id_, *_ in MOUNTAINS_SEED:
        mountain = db.get(Mountain, id_)
        if mountain is not None:
            db.delete(mountain)
            deleted += 1
    db.commit()
    return {"deleted": deleted}

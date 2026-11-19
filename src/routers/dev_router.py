"""
ZAČASNI razvojni endpointi. Aktivni samo, če je ENV=dev.

POMEMBNO: podatki za smeri so TESTNI (okvirne vrednosti, ocene in koordinate
parkirišč so približne). Za produkcijo jih zamenjaj z resnimi.

Seed zapolni: users, mountains, routes, route_equipment, route_images.
Slike za route_images so lokalni placeholderji (glej
scripts/generate_dev_route_images.py); poti do njih sestavimo iz
MEDIA_BASE_URL. Ostale tabele (condition_reports, user_favorites) ostanejo
prazne.

Vrste smeri (route_type) in obvezne ocene (glej chk_season_grades v SQL):
  summer_climbing   -> climbing_difficulty
  winter_climbing   -> winter_grade
  ice_climbing      -> ice_climbing_grade
  ski_mountainering -> ski_grade + avarge_slope + max_slope
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from src.config import settings
from src.database import get_db
from src.models import Mountain, Route, RouteEquipment, RouteImage, User

router = APIRouter(prefix="/dev", tags=["dev (začasno)"])

# (id, ime, višina v m, gorska skupina)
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

# Testni uporabnik (za created_by). Hash NI pravi geslo-hash,
# s tem uporabnikom se ni mogoče prijaviti.
SEED_USERS = [
    {
        "id": "seed-user",
        "username": "seed_user",
        "email": "seed@example.com",
        "password_hash": "!seed-user-no-login",
        "role": "uporabnik",
    },
    {
        "id": "seed-user-2",
        "username": "seed_plezalec",
        "email": "plezalec@example.com",
        "password_hash": "!seed-user-no-login",
        "role": "uporabnik",
    },
]
DEFAULT_CREATOR_ID = "seed-user"


def _route(
    id_,
    name,
    mountain_id,
    route_type,
    gain,
    time_min,
    parking,
    lat,
    lon,
    app_gain,
    app_time,
    app_km,
    app_desc,
    *,
    climbing_difficulty=None,
    winter_grade=None,
    ice_climbing_grade=None,
    avarge_slope=None,
    max_slope=None,
    ski_grade=None,
    requires_winter_gear=False,
    created_by=DEFAULT_CREATOR_ID,
    verified=True,
):
    return {
        "id": id_,
        "name": name,
        "mountain_id": mountain_id,
        "route_type": route_type,
        "climbing_difficulty": climbing_difficulty,
        "winter_grade": winter_grade,
        "ice_climbing_grade": ice_climbing_grade,
        "avarge_slope": avarge_slope,
        "max_slope": max_slope,
        "ski_grade": ski_grade,
        "requires_winter_gear": requires_winter_gear,
        "verified": verified,
        "route_elevation_gain_m": gain,
        "estimated_time_min": time_min,
        # Prej kazalo na neobstoječ https://example.com/smeri/..., zdaj na
        # lokalno generirano besedilo (glej scripts/generate_dev_route_descriptions.py).
        "route_description_url": f"{settings.MEDIA_BASE_URL}/routes/{id_}.txt",
        "parking_approach": parking,
        "parking_latitude": lat,
        "parking_longitude": lon,
        "approach_elevation_gain_m": app_gain,
        "approach_estimated_time": app_time,
        "approach_length_km": app_km,
        "approach_description": app_desc,
        "created_by": created_by,
    }


VRATA = ("Parkirišče Vrata", 46.4296, 13.8453)
KAMNISKA = ("Parkirišče Kamniška Bistrica", 46.3150, 14.6050)

ROUTES_SEED = [
    # --- Poletno plezanje (climbing_difficulty, francoska ocena) ---
    _route(
        "triglav-bamberg", "Bambergova smer", "triglav", "summer_climbing",
        1850, 420, *VRATA, 150, 30, 1.5,
        "Od parkirišča v Vratih po makadamu do Aljaževega doma, nato po markirani poti do vstopa v smer.",
        climbing_difficulty="4a",
    ),
    _route(
        "triglav-slovenska", "Slovenska smer", "triglav", "summer_climbing",
        1100, 540, *VRATA, 350, 75, 3.0,
        "Iz Vrat po poti proti Aljaževemu domu in naprej pod severno steno do vstopa v smer.",
        climbing_difficulty="5c",
    ),
    _route(
        "skuta-jugozahodna", "Jugozahodna smer na Skuto", "skuta", "summer_climbing",
        1300, 480, *KAMNISKA, 500, 120, 5.5,
        "Po dolini do Kamniškega sedla in nato po melišču do vstopa v steno.",
        climbing_difficulty="5a",
    ),
    _route(
        "prisojnik-okno", "Pot skozi Okno", "prisojnik", "summer_climbing",
        1250, 360, "Parkirišče na Vršiču", 46.4333, 13.7450, 200, 45, 2.0,
        "S prelaza Vršič po markirani poti pod južno steno Prisojnika do vstopa.",
        climbing_difficulty="3c",
    ),
    # --- Zimsko / mešano plezanje (winter_grade) ---
    _route(
        "kocna-severni-raz", "Severni raz Kočne (zimsko)", "kocna", "winter_climbing",
        1200, 510, "Parkirišče Makekova kočna", 46.3720, 14.5380, 600, 150, 6.5,
        "Po dolini Ravenske Kočne proti Kamniškemu sedlu, nato desno do vstopa v raz.",
        winter_grade="M4", requires_winter_gear=True,
    ),
    _route(
        "grintovec-zimski-greben", "Zimski pristop čez Dolgi hrbet", "grintovec",
        "winter_climbing", 1600, 420, *KAMNISKA, 150, 60, 4.0,
        "Pozimi daljši dostop po zasneženi dolini; potrebna ocena plazovne nevarnosti.",
        winter_grade="II", requires_winter_gear=True,
    ),
    _route(
        "jalovec-hudicev-zleb", "Hudičev žleb (zimsko)", "jalovec", "winter_climbing",
        1100, 420, "Parkirišče Log pod Mangartom", 46.4219, 13.5864, 500, 120, 5.0,
        "Iz Loga po dolini Koritnice in naprej po poti proti Mali Mojstrovki do vstopa v žleb.",
        winter_grade="III", requires_winter_gear=True,
    ),
    # --- Ledno plezanje (ice_climbing_grade) ---
    _route(
        "triglav-ledni-zleb", "Ledni žleb v severni steni", "triglav", "ice_climbing",
        900, 480, "Parkirišče Vrata (pozimi zaprta cesta, dostop peš)", 46.4296, 13.8453,
        400, 120, 4.5,
        "Pozimi je dostop iz doline daljši. Do vstopa po dolini in nato strmo pod steno; pozor na plazove.",
        ice_climbing_grade="WI3", requires_winter_gear=True,
    ),
    _route(
        "mangart-ledni-slap", "Ledni slap pod Mangartom", "mangart", "ice_climbing",
        350, 240, "Parkirišče Mangartsko sedlo (cesta pozimi zaprta)", 46.4380, 13.6500,
        150, 60, 2.5,
        "Po zasneženi cesti in nato po kratki poti do vznožja ledenega slapa.",
        ice_climbing_grade="WI4", requires_winter_gear=True,
    ),
    # --- Turno smučanje (ski_grade + avarge_slope + max_slope) ---
    _route(
        "stol-zelenica-smuk", "Smučarski vzpon na Stol z Zelenice", "stol",
        "ski_mountainering", 1000, 300, "Parkirišče Zelenica", 46.4400, 14.2800,
        100, 30, 2.0,
        "Od parkirišča po zasneženi cesti in poti proti Prešernovi koči.",
        ski_grade="S2", avarge_slope="25°", max_slope="32°", requires_winter_gear=True,
    ),
    _route(
        "krn-smuk", "Smučarski vzpon na Krn", "krn", "ski_mountainering",
        1100, 330, "Parkirišče Krn (Planina Zadnji Lašt)", 46.2300, 13.6500, 200, 45, 2.0,
        "Po zasneženi cesti do izhodišča, nato po odprtih pobočjih proti vrhu.",
        ski_grade="S3", avarge_slope="28°", max_slope="36°", requires_winter_gear=True,
    ),
    _route(
        "storzic-smuk", "Smučarski vzpon na Storžič", "storzic", "ski_mountainering",
        1100, 300, "Parkirišče Kriška planina", 46.3500, 14.3600, 50, 15, 0.8,
        "Od parkirišča kratko po gozdni poti, nato po zasneženih pobočjih proti Storžiču.",
        ski_grade="S2", avarge_slope="27°", max_slope="35°", requires_winter_gear=True,
    ),
]

# Oprema po vrsti smeri: (ime, obvezna?)
EQUIPMENT_BY_TYPE = {
    "summer_climbing": [
        ("Čelada", True),
        ("Plezalni pas", True),
        ("Vrv 50 m", True),
        ("Set varovalnih pripomočkov", False),
        ("Čelna svetilka", False),
    ],
    "winter_climbing": [
        ("Čelada", True),
        ("Cepin", True),
        ("Dereze", True),
        ("Plezalni pas", True),
        ("Vrv 60 m", True),
        ("Ledni vijaki", False),
    ],
    "ice_climbing": [
        ("Čelada", True),
        ("Ledna cepina", True),
        ("Dereze", True),
        ("Plezalni pas", True),
        ("Vrv 60 m", True),
        ("Ledni vijaki", True),
        ("Zaščitna očala", False),
    ],
    "ski_mountainering": [
        ("Turne smuči s kožami", True),
        ("Plazovna žolna (LVS)", True),
        ("Plazovna sonda", True),
        ("Plazovna lopata", True),
        ("Čelada", False),
        ("Dereze", False),
        ("Cepin", False),
    ],
}


# Začasni opisi slik po vrstnem redu (order_number). 0 = naslovna slika.
# Slikovne datoteke generira scripts/generate_dev_route_images.py.
ROUTE_IMAGE_CAPTIONS = [
    "Pogled na smer",
    "Vstop v smer",
    "Ključno mesto smeri",
]


def _upsert(db: Session, model, id_: str, **fields) -> bool:
    """Vrne True, če je bil zapis ustvarjen, False če posodobljen."""
    obj = db.get(model, id_)
    if obj is None:
        db.add(model(id=id_, **fields))
        return True
    for key, value in fields.items():
        setattr(obj, key, value)
    return False


@router.post("/seed/all")
def seed_all(db: Session = Depends(get_db)):
    """
    Vstavi testne podatke v users, mountains, routes, route_equipment in
    route_images. Idempotentno (upsert po id).
    """
    # 1. Gore (image_url = lokalna placeholder slika, glej
    # scripts/generate_dev_mountain_images.py)
    for id_, name, elevation, group in MOUNTAINS_SEED:
        _upsert(
            db,
            Mountain,
            id_,
            name=name,
            elevation_m=elevation,
            mountain_group=group,
            image_url=f"{settings.MEDIA_BASE_URL}/images/mountains/{id_}.jpg",
        )

    # 2. Uporabniki
    for user in SEED_USERS:
        _upsert(db, User, user["id"], **{k: v for k, v in user.items() if k != "id"})
    db.flush()  # gore in uporabniki morajo obstajati pred smermi (FK)

    # 3. Smeri + oprema + slike
    equipment_n = 0
    image_n = 0
    for route in ROUTES_SEED:
        _upsert(db, Route, route["id"], **{k: v for k, v in route.items() if k != "id"})
        db.flush()

        # Najprej pobrišemo staro opremo te smeri, da seed ostane skladen
        # tudi, če spremenimo seznam opreme.
        for old in db.query(RouteEquipment).filter(RouteEquipment.route_id == route["id"]):
            db.delete(old)
        db.flush()

        for i, (eq_name, mandatory) in enumerate(
            EQUIPMENT_BY_TYPE[route["route_type"]], start=1
        ):
            db.add(
                RouteEquipment(
                    id=f"{route['id']}-eq-{i}",
                    route_id=route["id"],
                    equipment_name=eq_name,
                    is_mandatory=mandatory,
                )
            )
            equipment_n += 1

        # Najprej pobrišemo stare slike te smeri (enak razlog kot pri opremi).
        for old in db.query(RouteImage).filter(RouteImage.route_id == route["id"]):
            db.delete(old)
        db.flush()

        for order_number, caption in enumerate(ROUTE_IMAGE_CAPTIONS):
            db.add(
                RouteImage(
                    id=f"{route['id']}-img-{order_number}",
                    route_id=route["id"],
                    image_url=f"{settings.MEDIA_BASE_URL}/images/routes/{route['id']}-{order_number}.jpg",
                    caption=f"{caption} – {route['name']}",
                    order_number=order_number,
                )
            )
            image_n += 1

    db.commit()
    return {
        "users": len(SEED_USERS),
        "mountains": len(MOUNTAINS_SEED),
        "routes": len(ROUTES_SEED),
        "route_equipment": equipment_n,
        "route_images": image_n,
    }


@router.delete("/seed/all")
def clear_seeded_all(db: Session = Depends(get_db)):
    """
    Izbriše vse, kar je vstavil seed. Oprema, slike, poročila in priljubljene
    na teh smereh se izbrišejo z ON DELETE CASCADE.
    """
    deleted = {"routes": 0, "mountains": 0, "users": 0}

    for route in ROUTES_SEED:
        obj = db.get(Route, route["id"])
        if obj is not None:
            db.delete(obj)
            deleted["routes"] += 1
    db.flush()

    for user in SEED_USERS:
        obj = db.get(User, user["id"])
        if obj is not None:
            db.delete(obj)
            deleted["users"] += 1

    for id_, *_ in MOUNTAINS_SEED:
        mountain = db.get(Mountain, id_)
        if mountain is not None:
            db.delete(mountain)
            deleted["mountains"] += 1

    db.commit()
    return deleted
"""
ZAČASNI razvojni endpointi. Aktivni samo, če je ENV=dev.

POMEMBNO: podatki za smeri so TESTNI (okvirne vrednosti, ocene in koordinate
parkirišč so približne). Za produkcijo jih zamenjaj z resnimi.

Seed zapolni: users, mountains, routes, route_gear, route_images, huts in
nekaj vzorčnih rezervacij.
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

from datetime import date, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from src.config import settings
from src.database import get_db
from src.models import (
    Hut,
    Mountain,
    Reservation,
    ReservationStatus,
    Route,
    RouteGear,
    RouteImage,
    User,
)
from src.services import reservations_service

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

# Tehnična oprema po smereh. VREDNOSTI SO IZMIŠLJENE (testni podatki) in niso
# podlaga za pripravo na resnično turo.
_TEST_NOTE = "Testni podatek - ni za resnično uporabo."


_GEAR_FLAGS = (
    "quickdraws", "cams", "nuts", "slings", "pitons", "ice_screws", "crampons_axe",
)


def _gear(rope: int, needs: str = "", protection: str | None = None) -> dict:
    """needs = s presledki ločena imena iz _GEAR_FLAGS."""
    wanted = needs.split()
    return {
        "rope_length_m": rope,
        **{f"needs_{name}": name in wanted for name in _GEAR_FLAGS},
        "protection": protection,
        "note": _TEST_NOTE,
    }


_ROCK = "quickdraws cams nuts slings"

GEAR_SEED = {
    "triglav-slovenska": _gear(50, _ROCK, "partial"),
    "triglav-ledni-zleb": _gear(60, _ROCK + " pitons ice_screws", "partial"),
    "triglav-bamberg": _gear(50, _ROCK, "partial"),
    "prisojnik-okno": _gear(40, "quickdraws slings", "bolted"),
    "skuta-jugozahodna": _gear(50, _ROCK, "partial"),
    "jalovec-hudicev-zleb": _gear(60, _ROCK + " pitons ice_screws", "unprotected"),
    "grintovec-zimski-greben": _gear(40, "quickdraws slings", "unprotected"),
    "kocna-severni-raz": _gear(60, _ROCK + " pitons ice_screws", "partial"),
    "mangart-ledni-slap": _gear(60, "quickdraws slings ice_screws", "unprotected"),
    "stol-zelenica-smuk": _gear(0),
    "krn-smuk": _gear(0, "crampons_axe"),
    "storzic-smuk": _gear(0, "crampons_axe"),
}


# Začasni opisi slik po vrstnem redu (order_number). 0 = naslovna slika.
# Slikovne datoteke generira scripts/generate_dev_route_images.py.
ROUTE_IMAGE_CAPTIONS = [
    "Pogled na smer",
    "Vstop v smer",
    "Ključno mesto smeri",
]


# Testne koče. Imena so resnična, cene, kapacitete, sezone, opcije in koordinate
# pa IZMIŠLJENI oziroma približni - niso podatki za dejansko rezervacijo.
# (id, ime, id gore, gorska skupina, višina, lat, lon, ležišča, cena, sezona (od, do) ali None, opcije, opis, dostop)
_HUT_BASICS = ("has_food", "has_water")
HUTS_SEED = [
    ("triglavski-dom-kredarica", "Triglavski dom na Kredarici", "triglav", "Julijske Alpe", 2515,
     46.3792, 13.8489, 300, 34, (6, 9), _HUT_BASICS + ("has_electricity", "has_winter_room", "accepts_cards"),
     "Najvišje ležeča koča v Sloveniji, izhodišče za vzpon na vrh Triglava.",
     "Iz doline Vrata po Tominškovi ali Pragovi poti, približno 5 ur."),
    ("aljazev-dom", "Aljažev dom v Vratih", "triglav", "Julijske Alpe", 1015,
     46.4107, 13.8434, 140, 28, (5, 10),
     _HUT_BASICS + ("has_shower", "has_electricity", "accepts_cards", "dogs_allowed"),
     "Dom ob koncu doline Vrata s pogledom na severno steno Triglava.",
     "Z avtom iz Mojstrane do parkirišča, nato nekaj minut hoje."),
    ("dom-na-komni", "Dom na Komni", None, "Julijske Alpe", 1520,
     46.2913, 13.7779, 90, 30, None,
     _HUT_BASICS + ("has_shower", "has_electricity", "has_wifi", "dogs_allowed"),
     "Odprt vse leto, priljubljen tudi za turno smuko.",
     "Od Koče pri Savici po mulatjeri, približno 2 uri in pol."),
    ("erjavceva-koca", "Erjavčeva koča na Vršiču", "prisojnik", "Julijske Alpe", 1515,
     46.4353, 13.7444, 60, 29, None,
     _HUT_BASICS + ("has_shower", "has_electricity", "has_wifi", "accepts_cards", "dogs_allowed"),
     "Koča pod prelazom Vršič, dostopna tudi z avtom.",
     "Ob cesti iz Kranjske Gore na Vršič."),
    ("presernova-koca", "Prešernova koča na Stolu", "stol", "Karavanke", 2174,
     46.4342, 14.1733, 50, 27, (6, 10), _HUT_BASICS + ("has_winter_room",),
     "Koča tik pod vrhom Stola z razgledom na Gorenjsko.",
     "Iz Završnice mimo Valvasorjevega doma, približno 4 ure."),
    ("cojzova-koca", "Cojzova koča na Kokrskem sedlu", "grintovec", "Kamniško-Savinjske Alpe", 1793,
     46.3489, 14.5289, 100, 30, (6, 9),
     _HUT_BASICS + ("has_electricity", "has_winter_room", "accepts_cards"),
     "Izhodišče za Grintovec, Kalško goro in Skuto.",
     "Iz Kamniške Bistrice po markirani poti, približno 3 ure in pol."),
    ("kamniska-koca", "Kamniška koča na Kamniškem sedlu", "planjava", "Kamniško-Savinjske Alpe", 1864,
     46.3550, 14.5917, 90, 30, (6, 10), _HUT_BASICS + ("has_electricity", "has_winter_room"),
     "Koča na sedlu med Brano in Planjavo.",
     "Iz Kamniške Bistrice čez Klin ali Pastirce, približno 4 ure."),
    ("frischaufov-dom", "Frischaufov dom na Okrešlju", "ojstrica", "Kamniško-Savinjske Alpe", 1396,
     46.3625, 14.5950, 60, 28, (5, 10), _HUT_BASICS + ("has_shower", "has_electricity", "dogs_allowed"),
     "Koča v ledeniški krnici nad Logarsko dolino.",
     "Od slapa Rinka po markirani poti, približno 1 uro."),
    ("dom-kamniska-bistrica", "Dom v Kamniški Bistrici", None, "Kamniško-Savinjske Alpe", 601,
     46.3206, 14.5881, 40, 24, None,
     _HUT_BASICS + ("has_shower", "has_electricity", "has_wifi", "accepts_cards", "dogs_allowed"),
     "Dom v dolini, odprt vse leto, izhodišče za vzpone v Kamniških Alpah.",
     "Z avtom iz Kamnika do konca doline."),
    ("gomisckovo-zavetisce", "Gomiščkovo zavetišče na Krnu", "krn", "Julijske Alpe", 2182,
     46.2673, 13.6571, 30, 25, (6, 9), _HUT_BASICS,
     "Manjše zavetišče tik pod vrhom Krna.",
     "S planine Kuhinja po markirani poti, približno 3 ure."),
]

HUT_AMENITIES = (
    "has_food", "has_water", "has_shower", "has_electricity",
    "has_wifi", "has_winter_room", "accepts_cards", "dogs_allowed",
)


def _next_date(month: int, day: int, today: date) -> date:
    candidate = date(today.year, month, day)
    return candidate if candidate > today else date(today.year + 1, month, day)


def _sample_reservations(today: date) -> list[tuple]:
    """(id, koda, id koče, uporabnik, prihod, noči, oseb) - da koledar kaže tudi zasedene dni."""
    july = _next_date(7, 10, today)
    return [
        ("seed-res-1", "AV-TEST01", "dom-kamniska-bistrica", "seed-user", today + timedelta(days=6), 3, 40),
        ("seed-res-2", "AV-TEST02", "dom-kamniska-bistrica", "seed-user-2", today + timedelta(days=12), 2, 36),
        ("seed-res-3", "AV-TEST03", "erjavceva-koca", "seed-user", today + timedelta(days=4), 3, 55),
        ("seed-res-4", "AV-TEST04", "dom-na-komni", "seed-user-2", today + timedelta(days=9), 2, 90),
        ("seed-res-5", "AV-TEST05", "triglavski-dom-kredarica", "seed-user", july, 3, 300),
        ("seed-res-6", "AV-TEST06", "triglavski-dom-kredarica", "seed-user-2", july + timedelta(days=5), 2, 285),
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


def _seed_huts(db: Session) -> dict:
    """Vstavi/posodobi testne koče in vzorčne rezervacije (idempotentno)."""
    for user in SEED_USERS:
        _upsert(db, User, user["id"], **{k: v for k, v in user.items() if k != "id"})

    for (id_, name, mountain_id, group, elevation, lat, lon, capacity, price, season,
         amenities, description, access) in HUTS_SEED:
        _upsert(
            db,
            Hut,
            id_,
            name=name,
            description=description,
            mountain_group=group,
            # Gora se poveže samo, če obstaja (seed koč ne sme biti odvisen od seeda gora).
            mountain_id=mountain_id if mountain_id and db.get(Mountain, mountain_id) else None,
            elevation_m=elevation,
            latitude=lat,
            longitude=lon,
            access_description=access,
            capacity=capacity,
            price_per_night=price,
            open_from_month=season[0] if season else None,
            open_to_month=season[1] if season else None,
            **{flag: flag in amenities for flag in HUT_AMENITIES},
        )
    db.flush()  # koče in uporabniki morajo obstajati pred rezervacijami (FK)

    created = 0
    for id_, code, hut_id, user_id, check_in, nights, guests in _sample_reservations(
        reservations_service.today_local()
    ):
        price = db.get(Hut, hut_id).price_per_night
        created += _upsert(
            db,
            Reservation,
            id_,
            code=code,
            hut_id=hut_id,
            user_id=user_id,
            check_in=check_in,
            check_out=check_in + timedelta(days=nights),
            guests=guests,
            price_per_night=price,
            total_price=price * nights * guests,
            status=ReservationStatus.confirmed,
        )

    db.commit()
    return {"huts": len(HUTS_SEED), "sample_reservations_created": created}


def _clear_seeded_huts(db: Session) -> int:
    """
    Izbriše vzorčne rezervacije in testne koče brez drugih rezervacij.
    Vrne število izbrisanih koč; commit naredi klicatelj.
    """
    for id_, *_ in _sample_reservations(reservations_service.today_local()):
        reservation = db.get(Reservation, id_)
        if reservation is not None:
            db.delete(reservation)
    db.flush()

    deleted = 0
    for id_, *_ in HUTS_SEED:
        hut = db.get(Hut, id_)
        if hut is None:
            continue
        if db.query(Reservation.id).filter(Reservation.hut_id == id_).first() is None:
            db.delete(hut)
            deleted += 1
    db.flush()
    return deleted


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
    gear_n = 0
    image_n = 0
    for route in ROUTES_SEED:
        _upsert(db, Route, route["id"], **{k: v for k, v in route.items() if k != "id"})
        db.flush()

        db.merge(RouteGear(route_id=route["id"], **GEAR_SEED[route["id"]]))
        gear_n += 1

        # Najprej pobrišemo stare slike te smeri (da seed ostane skladen).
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

    # 4. Koče in vzorčne rezervacije
    hut_counts = _seed_huts(db)
    return {
        "users": len(SEED_USERS),
        "mountains": len(MOUNTAINS_SEED),
        "routes": len(ROUTES_SEED),
        "route_gear": gear_n,
        "route_images": image_n,
        **hut_counts,
    }


@router.post("/seed/gear")
def seed_gear_only(db: Session = Depends(get_db)):
    """
    Vstavi testno tehnično opremo samo pri testnih smereh, ki je še nimajo.
    Smeri, slik in že vnesene opreme ne spreminja.
    """
    created = 0
    for route in ROUTES_SEED:
        obj = db.get(Route, route["id"])
        if (
            obj is None
            or obj.route_type != route["route_type"]
            or db.get(RouteGear, route["id"]) is not None
        ):
            continue
        db.add(RouteGear(route_id=route["id"], **GEAR_SEED[route["id"]]))
        created += 1
    db.commit()
    return {"route_gear": created}


@router.post("/seed/huts")
def seed_huts_only(db: Session = Depends(get_db)):
    """
    Vstavi samo testne koče in vzorčne rezervacije. Gor, smeri in njihovih slik
    ne spreminja (uporabno, če so v bazi že tvoje spremembe).
    """
    return _seed_huts(db)


@router.delete("/seed/all")
def clear_seeded_all(db: Session = Depends(get_db)):
    """
    Izbriše vse, kar je vstavil seed. Oprema, slike, poročila in priljubljene
    na teh smereh se izbrišejo z ON DELETE CASCADE.
    """
    deleted = {"routes": 0, "mountains": 0, "users": 0, "huts": 0}

    # Koče z rezervacijami pravih uporabnikov ostanejo (potrdila ne smejo izginiti).
    deleted["huts"] = _clear_seeded_huts(db)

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
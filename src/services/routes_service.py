"""
Poslovna logika za smeri: iskanje, filtriranje in razvrščanje.

Uporabnik izbere:
  - vrste smeri (checkbox: poletne / zimske / ledne / turno smučanje; nič = vse),
  - intervale (od-do) za višinsko razliko, čas, dostop (višina, čas, dolžina),
  - interval ocene težavnosti za vsako vrsto posebej,
  - naklon za turno smučanje,
  - po čem naj se razvrsti in v kateri smeri (asc / desc).
Filter, ki ga uporabnik ne poda, se ne uporabi.
"""

import enum
import re
import uuid
from dataclasses import dataclass
from pathlib import Path

from fastapi import HTTPException, UploadFile, status
from sqlalchemy import Float, and_, case, cast, func, or_, select
from sqlalchemy.orm import Session

from src.config import settings
from src.models import Mountain, Route, RouteGear, RouteImage, RouteType, UserFavorite
from src.schemas import RouteCreate, RouteGearData, RouteOut, RouteUpdate

# Lokalne statične datoteke (opisi smeri, slike). Pot do njih sestavimo iz
# MEDIA_BASE_URL, strežemo jih preko /static (glej src/main.py).
STATIC_DIR = Path(__file__).resolve().parent.parent.parent / "static"
ROUTE_DESCRIPTIONS_DIR = STATIC_DIR / "routes"
ROUTE_IMAGES_DIR = STATIC_DIR / "images" / "routes"

# --- Lestvice ocen (od lažjega proti težjemu) --------------------------------
# Težavnosti so v bazi nizi, zato jih za primerjavo in sortiranje preslikamo
# v številčni rang po spodnjih lestvicah. Po potrebi dopolni.

FRENCH_SCALE = [
    "1", "2", "3a", "3b", "3c", "4a", "4b", "4c", "5a", "5b", "5c",
    "6a", "6a+", "6b", "6b+", "6c", "6c+", "7a", "7a+", "7b", "7b+",
    "7c", "7c+", "8a", "8a+", "8b", "8b+", "8c", "8c+", "9a", "9a+",
    "9b", "9b+", "9c",
]
WINTER_SCALE = ["I", "II", "III", "IV", "V", "VI"] + [f"M{i}" for i in range(1, 13)]
ICE_SCALE = [f"WI{i}" for i in range(1, 8)]
SKI_SCALE = [f"S{i}" for i in range(1, 7)]

# (vrsta smeri, stolpec z oceno, lestvica, ali ocene pretvorimo v male črke)
GRADE_SYSTEMS = {
    RouteType.summer_climbing: (Route.climbing_difficulty, FRENCH_SCALE, True),
    RouteType.winter_climbing: (Route.winter_grade, WINTER_SCALE, False),
    RouteType.ice_climbing: (Route.ice_climbing_grade, ICE_SCALE, False),
    RouteType.ski_mountainering: (Route.ski_grade, SKI_SCALE, False),
}


class InvalidFilter(ValueError):
    """Neveljavna vrednost filtra (npr. neznana ocena)."""


class SortBy(str, enum.Enum):
    name = "name"
    difficulty = "difficulty"
    elevation_gain = "elevation_gain"
    time = "time"
    approach_gain = "approach_gain"
    approach_time = "approach_time"
    approach_length = "approach_length"
    mountain_elevation = "mountain_elevation"
    created_at = "created_at"


class SortOrder(str, enum.Enum):
    asc = "asc"
    desc = "desc"


@dataclass
class RouteFilters:
    # Vrste smeri (checkbox). None ali prazen seznam = vse vrste.
    route_types: list[RouteType] | None = None

    # Splošno
    q: str | None = None  # iskanje po imenu smeri ali gore
    mountain_group: str | None = None
    requires_winter_gear: bool | None = None

    # Smer (od-do)
    gain_from: int | None = None
    gain_to: int | None = None
    time_from: int | None = None
    time_to: int | None = None

    # Dostop (od-do)
    approach_gain_from: int | None = None
    approach_gain_to: int | None = None
    approach_time_from: int | None = None
    approach_time_to: int | None = None
    approach_length_from: float | None = None
    approach_length_to: float | None = None

    # Ocene težavnosti (od-do), vsaka velja le za svojo vrsto smeri
    climbing_grade_from: str | None = None
    climbing_grade_to: str | None = None
    winter_grade_from: str | None = None
    winter_grade_to: str | None = None
    ice_grade_from: str | None = None
    ice_grade_to: str | None = None
    ski_grade_from: str | None = None
    ski_grade_to: str | None = None

    # Naklon (v stopinjah) samo za turno smučanje
    avg_slope_from: float | None = None
    avg_slope_to: float | None = None
    max_slope_from: float | None = None
    max_slope_to: float | None = None


# --- Pomožne funkcije --------------------------------------------------------


def _between(column, low, high) -> list:
    conds = []
    if low is not None:
        conds.append(column >= low)
    if high is not None:
        conds.append(column <= high)
    return conds


def _rank(column, scale: list[str]):
    """SQL izraz, ki oceno (niz) preslika v številčni rang po lestvici."""
    return case({grade: i for i, grade in enumerate(scale)}, value=column)


def _grade_index(value: str, scale: list[str], lower: bool) -> int:
    normalized = value.strip().lower() if lower else value.strip().upper()
    if normalized not in scale:
        raise InvalidFilter(
            f"Neznana ocena '{value}'. Dovoljene: {', '.join(scale)}"
        )
    return scale.index(normalized)


def _grade_range_condition(route_type: RouteType, grade_from, grade_to):
    """
    Pogoj za interval ocen. Velja le za smeri ustrezne vrste; smeri drugih vrst
    ta filter ne izloči (njih urejajo checkboxi za vrsto smeri).
    """
    if grade_from is None and grade_to is None:
        return None
    column, scale, lower = GRADE_SYSTEMS[route_type]
    rank = _rank(column, scale)
    inner = []
    if grade_from is not None:
        inner.append(rank >= _grade_index(grade_from, scale, lower))
    if grade_to is not None:
        inner.append(rank <= _grade_index(grade_to, scale, lower))
    return or_(Route.route_type != route_type, and_(*inner))


def _numeric(column):
    """Iz niza kot '35°' izlušči število (PostgreSQL)."""
    cleaned = func.nullif(func.regexp_replace(column, r"[^0-9.]", "", "g"), "")
    return cast(cleaned, Float)


def _slope_condition(column, low, high):
    if low is None and high is None:
        return None
    inner = _between(_numeric(column), low, high)
    return or_(Route.route_type != RouteType.ski_mountainering, and_(*inner))


def _difficulty_rank():
    """
    Rang težavnosti v lestvici lastne vrste smeri.
    Ranga različnih vrst med seboj nista primerljiva, zato je razvrščanje po
    težavnosti smiselno predvsem, ko je izbrana ena vrsta smeri.
    """
    parts = [
        _rank(column, scale) for column, scale, _ in GRADE_SYSTEMS.values()
    ]
    return func.coalesce(*parts)


def _build_conditions(f: RouteFilters) -> list:
    conds: list = []

    if f.route_types:                                            #samo ce je oznacen vsaj eden, ce ne prikazi vse!
        conds.append(Route.route_type.in_(f.route_types))        #sqlalchemy = WHERE route_type IN (f.route_types)

    if f.q:
        pattern = f"%{f.q.strip()}%"
        conds.append(or_(Route.name.ilike(pattern), Mountain.name.ilike(pattern))) #sqlyalchemy = LIKE '%pattern%'
    if f.mountain_group:
        conds.append(Mountain.mountain_group == f.mountain_group)            #podan gorksa skupina mora biti enaka izbrani gorski skupini, ceni nobene pokazi route v vseh skupinah
    if f.requires_winter_gear is not None:
        conds.append(Route.requires_winter_gear == f.requires_winter_gear)

    conds += _between(Route.route_elevation_gain_m, f.gain_from, f.gain_to)  #_between vrne seznam pogojev, ki predstavljajo between
    conds += _between(Route.estimated_time_min, f.time_from, f.time_to)
    conds += _between(
        Route.approach_elevation_gain_m, f.approach_gain_from, f.approach_gain_to
    )
    conds += _between(
        Route.approach_estimated_time, f.approach_time_from, f.approach_time_to
    )
    conds += _between(
        Route.approach_length_km, f.approach_length_from, f.approach_length_to
    )

    grade_conditions = [
        _grade_range_condition(
            RouteType.summer_climbing, f.climbing_grade_from, f.climbing_grade_to
        ),
        _grade_range_condition(
            RouteType.winter_climbing, f.winter_grade_from, f.winter_grade_to
        ),
        _grade_range_condition(
            RouteType.ice_climbing, f.ice_grade_from, f.ice_grade_to
        ),
        _grade_range_condition(
            RouteType.ski_mountainering, f.ski_grade_from, f.ski_grade_to
        ),
        _slope_condition(Route.avarge_slope, f.avg_slope_from, f.avg_slope_to),
        _slope_condition(Route.max_slope, f.max_slope_from, f.max_slope_to),
    ]
    conds += [c for c in grade_conditions if c is not None]

    return conds


def _sort_expression(sort_by: SortBy):
    return {
        SortBy.name: Route.name,
        SortBy.difficulty: _difficulty_rank(),
        SortBy.elevation_gain: Route.route_elevation_gain_m,
        SortBy.time: Route.estimated_time_min,
        SortBy.approach_gain: Route.approach_elevation_gain_m,
        SortBy.approach_time: Route.approach_estimated_time,
        SortBy.approach_length: Route.approach_length_km,
        SortBy.mountain_elevation: Mountain.elevation_m,
        SortBy.created_at: Route.created_at,
    }[sort_by]


# --- Javne funkcije servisa --------------------------------------------------


def list_routes(
    db: Session,
    filters: RouteFilters,
    sort_by: SortBy = SortBy.name, #potrebujemo provzeto ki ni None ,ekr nek vrsti red mora biti !!
    order: SortOrder = SortOrder.asc,
    limit: int = 50,
    offset: int = 0,
) -> tuple[list[Route], int]:
    """Vrne (smeri na strani, skupno število zadetkov). Prikažejo se samo preverjene smeri."""
    conds = _build_conditions(filters)
    conds.append(Route.verified.is_(True))

    total = db.execute(    #poišče število takih poti
        select(func.count(Route.id))
        .select_from(Route)
        .join(Mountain, Mountain.id == Route.mountain_id)
        .where(*conds)
    ).scalar_one()

    sort_expr = _sort_expression(sort_by)
    direction = sort_expr.asc() if order == SortOrder.asc else sort_expr.desc()

    stmt = (
        select(Route)
        .join(Mountain, Mountain.id == Route.mountain_id)
        .where(*conds)
        .order_by(direction.nulls_last(), Route.id)  # Route.id = stabilen vrstni red
        .limit(limit)
        .offset(offset)
    )
    routes = list(db.execute(stmt).scalars().all())
    return routes, total


def get_thumbnails(db: Session, route_ids: list[str]) -> dict[str, str]:
    """Vrne {route_id: image_url} za naslovno sliko (order_number = 0), kjer obstaja."""
    if not route_ids:
        return {}
    rows = db.execute(
        select(RouteImage.route_id, RouteImage.image_url).where(
            RouteImage.route_id.in_(route_ids), RouteImage.order_number == 0
        )
    ).all()
    return {route_id: image_url for route_id, image_url in rows}


def get_like_counts(db: Session, route_ids: list[str]) -> dict[str, int]:
    """Vrne {route_id: število priljubljenih}; route_id brez vnosov ni v rezultatu (štej kot 0)."""
    if not route_ids:
        return {}
    rows = db.execute(
        select(UserFavorite.route_id, func.count(UserFavorite.user_id))
        .where(UserFavorite.route_id.in_(route_ids))
        .group_by(UserFavorite.route_id)
    ).all()
    return {route_id: count for route_id, count in rows}


def get_route(
    db: Session, route_id: str
) -> tuple[Route | None, RouteGear | None, list[RouteImage]]:
    route = db.get(Route, route_id)
    if route is None:
        return None, None, []
    gear = db.get(RouteGear, route_id)
    images = list(
        db.execute(
            select(RouteImage)
            .where(RouteImage.route_id == route_id)
            .order_by(RouteImage.order_number)
        )
        .scalars()
        .all()
    )
    return route, gear, images

def list_unverified_routes(db: Session) -> list[Route]:
    """Vrne vse neprverjene smeri (verified = false), za admin pregled."""
    stmt = (
        select(Route)
        .where(Route.verified.is_(False))
        .order_by(Route.created_at.asc())
    )
    return list(db.scalars(stmt).all())


def list_my_routes(db: Session, user_id: str) -> list[Route]:
    """
    Vrne vse smeri uporabnika (created_by), ne glede na verified - izjema od
    splošnega pravila, ker avtor mora videti tudi svoje še nepotrjene smeri.
    """
    stmt = (
        select(Route)
        .where(Route.created_by == user_id)
        .order_by(Route.created_at.desc())
    )
    return list(db.scalars(stmt).all())


def like_route(db: Session, user_id: str, route_id: str) -> None:
    """Doda smer med priljubljene. Idempotentno - če je že priljubljena, se ne zgodi nič."""
    route = db.get(Route, route_id)
    if route is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Smer ne obstaja.")

    existing = db.get(UserFavorite, {"user_id": user_id, "route_id": route_id})
    if existing is not None:
        return

    db.add(UserFavorite(user_id=user_id, route_id=route_id))
    db.commit()


def unlike_route(db: Session, user_id: str, route_id: str) -> None:
    """Odstrani smer iz priljubljenih. Idempotentno - če ni priljubljena, se ne zgodi nič."""
    favorite = db.get(UserFavorite, {"user_id": user_id, "route_id": route_id})
    if favorite is None:
        return

    db.delete(favorite)
    db.commit()


def list_liked_routes(db: Session, user_id: str) -> list[Route]:
    """Vrne vse smeri, ki jih je uporabnik dodal med priljubljene."""
    stmt = (
        select(Route)
        .join(UserFavorite, UserFavorite.route_id == Route.id)
        .where(UserFavorite.user_id == user_id)
        .order_by(UserFavorite.created_at.desc())
    )
    return list(db.scalars(stmt).all())


def verify_route(db: Session, route_id: str) -> Route:
    """Označi smer kot preverjeno. Če je že verified, se ne spremeni nič (idempotentno)."""
    route = db.get(Route, route_id)
    if route is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Smer ne obstaja.")
    if not route.verified:
        route.verified = True
        db.commit()
        db.refresh(route)
    return route


def get_routes_by_mountain_id(db: Session, mountain_id: str) -> list[Route]:
    """Vrne smeri gore. Prikažejo se samo preverjene smeri."""
    if db.get(Mountain, mountain_id) is None:
        return None

    stmt = (
        select(Route)
        .where(Route.mountain_id == mountain_id, Route.verified.is_(True))
        .order_by(Route.name, Route.id)
    )
    return list(db.scalars(stmt).all())


# --- Ustvarjanje, urejanje in brisanje smeri ---------------------------------
# Avtorizacija (kdo lahko kliče te funkcije) se preveri v routerju (vloga),
# lastništvo (created_by) pa tukaj, saj je to poslovno pravilo.


def _require_route_owner(route: Route, user_id: str, is_admin: bool) -> None:
    """Dovoljeno avtorju smeri (created_by) ali uporabniku z vlogo admin."""
    if not is_admin and route.created_by != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Urejaš lahko samo smeri, ki si jih ustvaril sam.",
        )


_SLOPE_PATTERN = re.compile(r"^\d{1,2}(\.\d+)?°?$")


def _require_grade_value(field_name: str, value: str, scale: list[str], lower: bool) -> None:
    """Preveri, da je ocena znana vrednost na lestvici (ne poljuben niz)."""
    try:
        _grade_index(value, scale, lower)
    except InvalidFilter:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Neveljavna vrednost za {field_name}: '{value}'. Dovoljene: {', '.join(scale)}.",
        )


def _require_slope_value(field_name: str, value: str) -> None:
    """Preveri, da je naklon smiseln niz (npr. '25°' ali '30') med 0° in 90°."""
    match = _SLOPE_PATTERN.match(value.strip())
    if not match:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Neveljavna vrednost za {field_name}: '{value}'. Pričakovano npr. '25°'.",
        )
    degrees = float(value.strip().rstrip("°"))
    if not (0 <= degrees <= 90):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"{field_name} mora biti med 0° in 90° (dobljeno '{value}').",
        )


# Polja ocene/naklona po vrsti smeri. Za izbran route_type so polja v
# _REQUIRED_GRADE_FIELDS obvezna (in preverjena glede na lestvico); vsa
# ostala polja iz _ALL_GRADE_FIELDS morajo ostati prazna, da se ocene
# različnih vrst smeri med sabo ne mešajo (npr. climbing_difficulty poleg
# ski_grade pri ski_mountainering smeri).
_ALL_GRADE_FIELDS = (
    "climbing_difficulty",
    "winter_grade",
    "ice_climbing_grade",
    "ski_grade",
    "avarge_slope",
    "max_slope",
)

_REQUIRED_GRADE_FIELDS = {
    RouteType.summer_climbing: ("climbing_difficulty",),
    RouteType.winter_climbing: ("winter_grade",),
    RouteType.ice_climbing: ("ice_climbing_grade",),
    RouteType.ski_mountainering: ("ski_grade", "avarge_slope", "max_slope"),
}

_ROUTE_TYPE_LABELS = {
    RouteType.summer_climbing: "poletno plezanje",
    RouteType.winter_climbing: "zimsko/mešano plezanje",
    RouteType.ice_climbing: "ledno plezanje",
    RouteType.ski_mountainering: "turno smučanje",
}


def _validate_grade_field(field_name: str, value: str) -> None:
    """Preveri format posamezne ocene/naklona glede na njeno lestvico."""
    if field_name == "climbing_difficulty":
        _require_grade_value(field_name, value, FRENCH_SCALE, True)
    elif field_name == "winter_grade":
        _require_grade_value(field_name, value, WINTER_SCALE, False)
    elif field_name == "ice_climbing_grade":
        _require_grade_value(field_name, value, ICE_SCALE, False)
    elif field_name == "ski_grade":
        _require_grade_value(field_name, value, SKI_SCALE, False)
    else:  # avarge_slope, max_slope
        _require_slope_value(field_name, value)


def _require_route_grades(data: RouteCreate | RouteUpdate) -> None:
    """
    Enaka zahteva kot chk_season_grades v SQL shemi: polja ocene/naklona,
    obvezna za izbran route_type, morajo biti podana in veljavna. Polja
    drugih vrst smeri morajo ostati prazna (ne smejo biti hkrati podana).
    """
    required = _REQUIRED_GRADE_FIELDS[data.route_type]
    label = _ROUTE_TYPE_LABELS[data.route_type]

    missing = [f for f in required if not getattr(data, f)]
    if missing:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Za {label} so obvezni: {', '.join(missing)}.",
        )
    for field_name in required:
        _validate_grade_field(field_name, getattr(data, field_name))

    irrelevant = [f for f in _ALL_GRADE_FIELDS if f not in required and getattr(data, f)]
    if irrelevant:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=(
                f"Za {label} ne smeš vnesti: {', '.join(irrelevant)} "
                "(ocene drugih vrst smeri morajo ostati prazne)."
            ),
        )


def _save_route_description(route_id: str, description: str) -> str:
    """
    Zapiše besedilo opisa na disk in vrne javno dosegljiv URL do njega. Ime
    datoteke je ob vsakem shranjevanju edinstveno (enak razlog kot pri slikah -
    glej _save_image_file) - sicer se URL ob urejanju ne bi spremenil in bi
    brskalnik/odjemalec lahko prikazal staro, predpomnjeno vsebino.
    """
    ROUTE_DESCRIPTIONS_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"{route_id}-{uuid.uuid4().hex[:8]}.txt"
    (ROUTE_DESCRIPTIONS_DIR / filename).write_text(description, encoding="utf-8")
    return f"{settings.MEDIA_BASE_URL}/routes/{filename}"


def _delete_route_description_file(route_description_url: str | None) -> None:
    """Izbriše staro datoteko opisa smeri, glede na njen URL (če obstaja)."""
    if not route_description_url:
        return
    path = ROUTE_DESCRIPTIONS_DIR / Path(route_description_url).name
    path.unlink(missing_ok=True)


# Osnovna oprema je odvisna samo od vrste smeri, zato se ne shranjuje po smereh.
_BASIC_GEAR = {
    RouteType.summer_climbing: ["Čelada", "Plezalni pas", "Plezalniki", "Varovalni pripomoček"],
    RouteType.winter_climbing: ["Čelada", "Plezalni pas", "Dereze", "Dva cepina"],
    RouteType.ice_climbing: ["Čelada", "Plezalni pas", "Dereze", "Dva ledna cepina"],
    RouteType.ski_mountainering: [
        "Turne smuči s kožami", "Lavinska žolna", "Lavinska sonda", "Lavinska lopata", "Čelada",
    ],
}

_ROCK_FIELDS = {
    "rope_length_m", "needs_quickdraws", "needs_cams", "needs_nuts", "needs_slings",
    "needs_pitons", "protection", "note",
}
GEAR_FIELDS_BY_TYPE = {
    RouteType.summer_climbing: _ROCK_FIELDS,
    RouteType.winter_climbing: _ROCK_FIELDS | {"needs_ice_screws"},
    RouteType.ice_climbing: _ROCK_FIELDS | {"needs_ice_screws"},
    RouteType.ski_mountainering: {"rope_length_m", "needs_crampons_axe", "note"},
}


def basic_gear(route_type: RouteType) -> list[str]:
    return list(_BASIC_GEAR[route_type])


def _require_route_gear(data: RouteCreate | RouteUpdate) -> None:
    """Polja opreme, ki ne spadajo k izbrani vrsti smeri, se zavrnejo."""
    if data.gear is None:
        return
    entered = set(data.gear.model_dump(exclude_defaults=True))
    irrelevant = sorted(entered - GEAR_FIELDS_BY_TYPE[data.route_type])
    if irrelevant:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=(
                f"Za {_ROUTE_TYPE_LABELS[data.route_type]} ne smeš vnesti opreme: "
                f"{', '.join(irrelevant)}."
            ),
        )


def _replace_route_gear(
    db: Session, route_id: str, data: RouteGearData | None
) -> RouteGear | None:
    """Nadomesti opremo smeri (full-replace). Brez vnesenih podatkov se vrstica izbriše."""
    old = db.get(RouteGear, route_id)
    if old is not None:
        db.delete(old)
        db.flush()
    if data is None or not data.model_dump(exclude_defaults=True):
        return None
    gear = RouteGear(route_id=route_id, **data.model_dump())
    db.add(gear)
    return gear


def create_route(
    db: Session, data: RouteCreate, created_by: str
) -> tuple[Route, RouteGear | None]:
    """
    Doda novo smer. Avtor (created_by) je vedno prijavljeni uporabnik.
    Besedilo opisa (data.description) se shrani kot datoteka, route_description_url
    pa sestavi backend (uporabnik ne vnaša URL-ja sam). Oprema (data.gear)
    je neobvezna.
    """
    _require_route_grades(data)
    _require_route_gear(data)
    if db.get(Mountain, data.mountain_id) is None:
        raise HTTPException(status_code=404, detail="Gora ne obstaja")

    route_id = str(uuid.uuid4())
    fields = data.model_dump(exclude={"description", "gear"})
    route_description_url = _save_route_description(route_id, data.description)

    route = Route(
        id=route_id,
        created_by=created_by,
        route_description_url=route_description_url,
        **fields,
    )
    db.add(route)
    db.flush()  # smer mora obstajati pred FK v route_gear

    gear = _replace_route_gear(db, route_id, data.gear)

    db.commit()
    db.refresh(route)
    if gear is not None:
        db.refresh(gear)
    return route, gear


def update_route(
    db: Session, route_id: str, data: RouteUpdate, user_id: str, is_admin: bool
) -> tuple[Route, RouteGear | None, list[RouteImage]]:
    """
    Posodobi smer. Urejajo lahko: avtor smeri (created_by) ali uporabnik z
    vlogo admin (ureja katerokoli smer). Besedilo opisa se zapiše v novo
    datoteko (route_description_url se spremeni, stara datoteka se izbriše -
    glej _save_route_description). Oprema (data.gear) se v celoti zamenja;
    slik (route_images) ta operacija ne spremeni, le vrne trenutno stanje.
    Ob vsaki spremembi (avtorjevi ali adminovi) se verified nastavi nazaj na
    false, saj je treba smer ponovno preveriti.
    """
    route = db.get(Route, route_id)
    if route is None:
        raise HTTPException(status_code=404, detail="Smer ne obstaja")
    _require_route_owner(route, user_id, is_admin)

    _require_route_grades(data)
    _require_route_gear(data)
    if db.get(Mountain, data.mountain_id) is None:
        raise HTTPException(status_code=404, detail="Gora ne obstaja")

    fields = data.model_dump(exclude={"description", "gear"})
    old_description_url = route.route_description_url
    route.route_description_url = _save_route_description(route_id, data.description)

    for key, value in fields.items():
        setattr(route, key, value)
    route.verified = False

    gear = _replace_route_gear(db, route_id, data.gear)

    db.commit()
    db.refresh(route)
    if gear is not None:
        db.refresh(gear)

    _delete_route_description_file(old_description_url)

    images = list(
        db.execute(
            select(RouteImage)
            .where(RouteImage.route_id == route_id)
            .order_by(RouteImage.order_number)
        )
        .scalars()
        .all()
    )
    return route, gear, images


def delete_route(db: Session, route_id: str, user_id: str, is_admin: bool) -> None:
    """
    Izbriše smer. Admin lahko izbriše katerokoli smer, kadarkoli. Avtor smeri
    jo lahko izbriše samo dokler ni potrjena (verified = false) - ko je enkrat
    potrjena, jo lahko izbriše samo admin.
    """
    route = db.get(Route, route_id)
    if route is None:
        raise HTTPException(status_code=404, detail="Smer ne obstaja")

    _require_route_owner(route, user_id, is_admin)

    if route.verified and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Potrjeno smer lahko izbriše samo admin.",
        )

    db.delete(route)
    db.commit()


# --- Nalaganje slik smeri -----------------------------------------------------
# Slike se shranijo na disk (static/images/routes/) in pot do njih (MEDIA_BASE_URL)
# v route_images. order_number = 0 je rezerviran za naslovno sliko (thumbnail).

ALLOWED_IMAGE_CONTENT_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}
MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB


def _save_image_file(route_id: str, order_number: int, file: UploadFile) -> str:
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

    # Ime datoteke mora biti ob vsakem uploadu edinstveno - sicer se pri zamenjavi
    # naslovne slike (isti route_id + order_number = 0) image_url ne spremeni in
    # brskalnik prikaže staro (predpomnjeno) sliko, čeprav je na disku že nova.
    ROUTE_IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"{route_id}-{order_number}-{uuid.uuid4().hex[:8]}{ext}"
    (ROUTE_IMAGES_DIR / filename).write_bytes(contents)
    return f"{settings.MEDIA_BASE_URL}/images/routes/{filename}"


def _delete_route_image_file(image_url: str | None) -> None:
    """Izbriše lokalno datoteko slike smeri, glede na njen image_url (če obstaja)."""
    if not image_url:
        return
    path = ROUTE_IMAGES_DIR / Path(image_url).name
    path.unlink(missing_ok=True)


def add_route_images(
    db: Session,
    route_id: str,
    files: list[UploadFile],
    caption: str | None,
    user_id: str,
    is_admin: bool,
) -> list[RouteImage]:
    """
    Doda eno ali več slik v galerijo smeri. order_number se dodeli avtomatsko
    (začne pri 1, da ostane 0 rezerviran za naslovno sliko - glej set_route_thumbnail).
    """
    route = db.get(Route, route_id)
    if route is None:
        raise HTTPException(status_code=404, detail="Smer ne obstaja")
    _require_route_owner(route, user_id, is_admin)

    if not files:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Priloži vsaj eno sliko.",
        )

    has_thumbnail = db.execute(
        select(RouteImage.id).where(
            RouteImage.route_id == route_id, RouteImage.order_number == 0
        )
    ).first()
    if has_thumbnail is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=(
                "Najprej nastavi naslovno sliko smeri "
                "(PUT /routes/{route_id}/images/thumbnail), šele nato lahko dodajaš galerijo."
            ),
        )

    existing_max = db.execute(
        select(func.max(RouteImage.order_number)).where(RouteImage.route_id == route_id)
    ).scalar_one_or_none()
    next_order = (existing_max + 1) if existing_max is not None else 1

    created: list[RouteImage] = []
    for i, file in enumerate(files):
        order_number = next_order + i
        image_url = _save_image_file(route_id, order_number, file)
        image = RouteImage(
            id=str(uuid.uuid4()),
            route_id=route_id,
            image_url=image_url,
            caption=caption,
            order_number=order_number,
        )
        db.add(image)
        created.append(image)

    db.commit()
    for image in created:
        db.refresh(image)
    return created


def set_route_thumbnail(
    db: Session,
    route_id: str,
    file: UploadFile,
    caption: str | None,
    user_id: str,
    is_admin: bool,
) -> RouteImage:
    """Nastavi ali zamenja naslovno sliko smeri (route_images, order_number = 0)."""
    route = db.get(Route, route_id)
    if route is None:
        raise HTTPException(status_code=404, detail="Smer ne obstaja")
    _require_route_owner(route, user_id, is_admin)

    image_url = _save_image_file(route_id, 0, file)

    existing = db.execute(
        select(RouteImage).where(
            RouteImage.route_id == route_id, RouteImage.order_number == 0
        )
    ).scalar_one_or_none()
    if existing is not None:
        old_image_url = existing.image_url
        existing.image_url = image_url
        existing.caption = caption
        db.commit()
        db.refresh(existing)
        _delete_route_image_file(old_image_url)
        return existing

    image = RouteImage(
        id=str(uuid.uuid4()),
        route_id=route_id,
        image_url=image_url,
        caption=caption,
        order_number=0,
    )
    db.add(image)
    db.commit()
    db.refresh(image)
    return image
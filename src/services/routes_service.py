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
from dataclasses import dataclass

from sqlalchemy import Float, and_, case, cast, func, or_, select
from sqlalchemy.orm import Session

from src.models import Mountain, Route, RouteEquipment, RouteImage, RouteType
from src.schemas import RouteOut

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
    """Vrne (smeri na strani, skupno število zadetkov)."""
    conds = _build_conditions(filters)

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


def get_route(
    db: Session, route_id: str
) -> tuple[Route | None, list[RouteEquipment], list[RouteImage]]:
    route = db.get(Route, route_id)
    if route is None:
        return None, [], []
    equipment = list(
        db.execute(
            select(RouteEquipment)
            .where(RouteEquipment.route_id == route_id)
            .order_by(RouteEquipment.is_mandatory.desc(), RouteEquipment.equipment_name)
        )
        .scalars()
        .all()
    )
    images = list(
        db.execute(
            select(RouteImage)
            .where(RouteImage.route_id == route_id)
            .order_by(RouteImage.order_number)
        )
        .scalars()
        .all()
    )
    return route, equipment, images

def get_routes_by_mountain_id(db: Session, mountain_id: str) -> list[Route]:
    if db.get(Mountain, mountain_id) is None:
        return None
    
    stmt = select(Route).where(mountain_id == Route.mountain_id).order_by(Route.name,Route.id)
    return list(db.scalars(stmt).all())
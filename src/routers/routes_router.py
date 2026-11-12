from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from src.database import get_db
from src.models import RouteType
from src.schemas import (
    RouteDetailOut,
    RouteEquipmentOut,
    RouteImageOut,
    RouteOut,
    RoutePage,
)
from src.services import routes_service
from src.services.routes_service import RouteFilters, SortBy, SortOrder

router = APIRouter(prefix="/routes", tags=["routes"])


def get_route_filters(
    # Checkbox vrste smeri: ?route_types=summer_climbing&route_types=ice_climbing
    # Če ni nobene, se prikažejo vse vrste.
    route_types: list[RouteType] | None = Query(None),
    q: str | None = Query(None, description="Iskanje po imenu smeri ali gore"), #prvi arguemnt Query pove default vrednost, ostal iso omejitve, descripton se avtomatsko pokaze pri  dokuemntaciji
    mountain_group: str | None = None,
    requires_winter_gear: bool | None = None,
    # Smer (od-do)
    gain_from: int | None = Query(None, ge=0, description="Višinska razlika smeri [m]"),
    gain_to: int | None = Query(None, ge=0),
    time_from: int | None = Query(None, ge=0, description="Čas smeri [min]"),
    time_to: int | None = Query(None, ge=0),
    # Dostop (od-do)
    approach_gain_from: int | None = Query(None, ge=0, description="Višinska razlika dostopa [m]"),
    approach_gain_to: int | None = Query(None, ge=0),
    approach_time_from: int | None = Query(None, ge=0, description="Čas dostopa [min]"),
    approach_time_to: int | None = Query(None, ge=0),
    approach_length_from: float | None = Query(None, ge=0, description="Dolžina dostopa [km]"),
    approach_length_to: float | None = Query(None, ge=0),
    # Ocene (od-do), vsaka velja le za svojo vrsto smeri
    climbing_grade_from: str | None = Query(None, description="Francoska ocena, npr. 4a"),
    climbing_grade_to: str | None = None,
    winter_grade_from: str | None = Query(None, description="npr. II, M4"),
    winter_grade_to: str | None = None,
    ice_grade_from: str | None = Query(None, description="npr. WI2"),
    ice_grade_to: str | None = None,
    ski_grade_from: str | None = Query(None, description="npr. S2"),
    ski_grade_to: str | None = None,
    # Naklon za turno smučanje [°]
    avg_slope_from: float | None = Query(None, ge=0, le=90),
    avg_slope_to: float | None = Query(None, ge=0, le=90),
    max_slope_from: float | None = Query(None, ge=0, le=90),
    max_slope_to: float | None = Query(None, ge=0, le=90),
) -> RouteFilters:
    return RouteFilters(
        route_types=route_types,
        q=q,
        mountain_group=mountain_group,
        requires_winter_gear=requires_winter_gear,
        gain_from=gain_from,
        gain_to=gain_to,
        time_from=time_from,
        time_to=time_to,
        approach_gain_from=approach_gain_from,
        approach_gain_to=approach_gain_to,
        approach_time_from=approach_time_from,
        approach_time_to=approach_time_to,
        approach_length_from=approach_length_from,
        approach_length_to=approach_length_to,
        climbing_grade_from=climbing_grade_from,
        climbing_grade_to=climbing_grade_to,
        winter_grade_from=winter_grade_from,
        winter_grade_to=winter_grade_to,
        ice_grade_from=ice_grade_from,
        ice_grade_to=ice_grade_to,
        ski_grade_from=ski_grade_from,
        ski_grade_to=ski_grade_to,
        avg_slope_from=avg_slope_from,
        avg_slope_to=avg_slope_to,
        max_slope_from=max_slope_from,
        max_slope_to=max_slope_to,
    )


@router.get("", response_model=RoutePage)
def get_routes(
    filters: RouteFilters = Depends(get_route_filters),
    sort_by: SortBy = Query(SortBy.name, description="Po čem razvrstimo"),
    order: SortOrder = Query(SortOrder.asc, description="asc ali desc"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    """Seznam smeri s filtri in razvrščanjem."""
    try:
        routes, total = routes_service.list_routes(
            db, filters, sort_by=sort_by, order=order, limit=limit, offset=offset
        )
    except routes_service.InvalidFilter as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    thumbnails = routes_service.get_thumbnails(db, [r.id for r in routes])

    return RoutePage(
        items=[
            RouteOut.model_validate(r).model_copy(
                update={"thumbnail_url": thumbnails.get(r.id)}
            )
            for r in routes
        ],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/{route_id}", response_model=RouteDetailOut)
def get_route(route_id: str, db: Session = Depends(get_db)):
    """Podrobnosti ene smeri skupaj z opremo in slikami."""
    route, equipment, images = routes_service.get_route(db, route_id)
    if route is None:
        raise HTTPException(status_code=404, detail="Smer ne obstaja")

    data = RouteOut.model_validate(route).model_dump()
    data["thumbnail_url"] = next(
        (img.image_url for img in images if img.order_number == 0), None
    )

    return RouteDetailOut(
        **data,
        equipment=[RouteEquipmentOut.model_validate(e) for e in equipment],
        images=[RouteImageOut.model_validate(i) for i in images],
    )


@router.get("/mountain/{mountain_id}", response_model=list[RouteOut])
def get_mountain_routes(mountain_id: str, db: Session = Depends(get_db)):
    routes = routes_service.get_routes_by_mountain_id(db, mountain_id)
    if routes is None:
        raise HTTPException(status_code=404, detail="Gora ne obstaja")

    thumbnails = routes_service.get_thumbnails(db, [r.id for r in routes])

    return [
        RouteOut.model_validate(r).model_copy(
            update={"thumbnail_url": thumbnails.get(r.id)}
        )
        for r in routes
    ]
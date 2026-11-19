from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session

from src.auth import get_current_user, require_role
from src.database import get_db
from src.models import RouteType, User
from src.schemas import (
    RouteCreate,
    RouteDetailOut,
    RouteEquipmentOut,
    RouteImageOut,
    RouteOut,
    RoutePage,
    RouteUpdate,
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
    like_counts = routes_service.get_like_counts(db, [r.id for r in routes])

    return RoutePage(
        items=[
            RouteOut.model_validate(r).model_copy(
                update={
                    "thumbnail_url": thumbnails.get(r.id),
                    "like_count": like_counts.get(r.id, 0),
                }
            )
            for r in routes
        ],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.post("", response_model=RouteDetailOut, status_code=status.HTTP_201_CREATED)
def create_route(
    route_data: RouteCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Doda novo smer (z neobvezno opremo). Avtor postane prijavljeni uporabnik."""
    route, equipment = routes_service.create_route(
        db, route_data, created_by=current_user.id
    )
    return RouteDetailOut(
        **RouteOut.model_validate(route).model_dump(),
        verified=route.verified,
        equipment=[RouteEquipmentOut.model_validate(e) for e in equipment],
        images=[],
    )


@router.get("/unverified", response_model=list[RouteOut])
def get_unverified_routes(
    db: Session = Depends(get_db),
    _: User = Depends(require_role("admin")),
):
    """Seznam vseh neperverjenih smeri (verified = false). Dovoljeno samo adminu."""
    routes = routes_service.list_unverified_routes(db)
    thumbnails = routes_service.get_thumbnails(db, [r.id for r in routes])
    like_counts = routes_service.get_like_counts(db, [r.id for r in routes])
    return [
        RouteOut.model_validate(r).model_copy(
            update={
                "thumbnail_url": thumbnails.get(r.id),
                "like_count": like_counts.get(r.id, 0),
            }
        )
        for r in routes
    ]


@router.get("/mine", response_model=list[RouteOut])
def get_my_routes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Seznam vseh lastnih smeri (ne glede na verified)."""
    routes = routes_service.list_my_routes(db, current_user.id)
    thumbnails = routes_service.get_thumbnails(db, [r.id for r in routes])
    like_counts = routes_service.get_like_counts(db, [r.id for r in routes])
    return [
        RouteOut.model_validate(r).model_copy(
            update={
                "thumbnail_url": thumbnails.get(r.id),
                "like_count": like_counts.get(r.id, 0),
            }
        )
        for r in routes
    ]


@router.get("/liked", response_model=list[RouteOut])
def get_liked_routes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Seznam vseh smeri, ki jih je prijavljeni uporabnik dodal med priljubljene."""
    routes = routes_service.list_liked_routes(db, current_user.id)
    thumbnails = routes_service.get_thumbnails(db, [r.id for r in routes])
    like_counts = routes_service.get_like_counts(db, [r.id for r in routes])
    return [
        RouteOut.model_validate(r).model_copy(
            update={
                "thumbnail_url": thumbnails.get(r.id),
                "like_count": like_counts.get(r.id, 0),
            }
        )
        for r in routes
    ]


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
    data["like_count"] = routes_service.get_like_counts(db, [route.id]).get(route.id, 0)

    return RouteDetailOut(
        **data,
        verified=route.verified,
        equipment=[RouteEquipmentOut.model_validate(e) for e in equipment],
        images=[RouteImageOut.model_validate(i) for i in images],
    )


@router.put("/{route_id}", response_model=RouteDetailOut)
def update_route(
    route_id: str,
    route_data: RouteUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Posodobi smer (oprema se v celoti zamenja s podanim seznamom). Dovoljeno
    avtorju smeri (created_by) ali uporabniku z vlogo admin, ki lahko ureja
    katerokoli smer.
    """
    route, equipment, images = routes_service.update_route(
        db,
        route_id,
        route_data,
        user_id=current_user.id,
        is_admin=current_user.role == "admin",
    )
    data = RouteOut.model_validate(route).model_dump()
    data["thumbnail_url"] = next(
        (img.image_url for img in images if img.order_number == 0), None
    )
    data["like_count"] = routes_service.get_like_counts(db, [route.id]).get(route.id, 0)
    return RouteDetailOut(
        **data,
        verified=route.verified,
        equipment=[RouteEquipmentOut.model_validate(e) for e in equipment],
        images=[RouteImageOut.model_validate(i) for i in images],
    )


@router.put("/{route_id}/verify", response_model=RouteDetailOut)
def verify_route(
    route_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(require_role("admin")),
):
    """Označi smer kot preverjeno (verified = true), če še ni. Dovoljeno samo adminu."""
    routes_service.verify_route(db, route_id)
    route, equipment, images = routes_service.get_route(db, route_id)
    data = RouteOut.model_validate(route).model_dump()
    data["thumbnail_url"] = next(
        (img.image_url for img in images if img.order_number == 0), None
    )
    data["like_count"] = routes_service.get_like_counts(db, [route.id]).get(route.id, 0)
    return RouteDetailOut(
        **data,
        verified=route.verified,
        equipment=[RouteEquipmentOut.model_validate(e) for e in equipment],
        images=[RouteImageOut.model_validate(i) for i in images],
    )


@router.delete("/{route_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_route(
    route_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Izbriše smer. Dovoljeno avtorju smeri, dokler ni potrjena (verified = false),
    ali adminu kadarkoli (katerokoli smer, ne glede na verified).
    """
    routes_service.delete_route(
        db,
        route_id,
        user_id=current_user.id,
        is_admin=current_user.role == "admin",
    )


@router.post("/{route_id}/like", status_code=status.HTTP_204_NO_CONTENT)
def like_route(
    route_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Doda smer med priljubljene prijavljenega uporabnika."""
    routes_service.like_route(db, current_user.id, route_id)


@router.delete("/{route_id}/like", status_code=status.HTTP_204_NO_CONTENT)
def unlike_route(
    route_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Odstrani smer iz priljubljenih prijavljenega uporabnika."""
    routes_service.unlike_route(db, current_user.id, route_id)


@router.post(
    "/{route_id}/images",
    response_model=list[RouteImageOut],
    status_code=status.HTTP_201_CREATED,
)
def add_route_images(
    route_id: str,
    files: list[UploadFile] = File(..., description="Ena ali več slik smeri (JPEG/PNG/WEBP)"),
    caption: str | None = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Doda eno ali več slik v galerijo smeri (order_number se dodeli avtomatsko).
    Dovoljeno avtorju smeri ali adminu.
    """
    images = routes_service.add_route_images(
        db,
        route_id,
        files,
        caption,
        user_id=current_user.id,
        is_admin=current_user.role == "admin",
    )
    return [RouteImageOut.model_validate(i) for i in images]


@router.put("/{route_id}/images/thumbnail", response_model=RouteImageOut)
def set_route_thumbnail(
    route_id: str,
    file: UploadFile = File(..., description="Naslovna slika smeri (order_number = 0)"),
    caption: str | None = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Nastavi ali zamenja naslovno sliko smeri (order_number = 0).
    Dovoljeno avtorju smeri ali adminu.
    """
    image = routes_service.set_route_thumbnail(
        db,
        route_id,
        file,
        caption,
        user_id=current_user.id,
        is_admin=current_user.role == "admin",
    )
    return RouteImageOut.model_validate(image)


@router.get("/mountain/{mountain_id}", response_model=list[RouteOut])
def get_mountain_routes(mountain_id: str, db: Session = Depends(get_db)):
    routes = routes_service.get_routes_by_mountain_id(db, mountain_id)
    if routes is None:
        raise HTTPException(status_code=404, detail="Gora ne obstaja")

    thumbnails = routes_service.get_thumbnails(db, [r.id for r in routes])
    like_counts = routes_service.get_like_counts(db, [r.id for r in routes])

    return [
        RouteOut.model_validate(r).model_copy(
            update={
                "thumbnail_url": thumbnails.get(r.id),
                "like_count": like_counts.get(r.id, 0),
            }
        )
        for r in routes
    ]
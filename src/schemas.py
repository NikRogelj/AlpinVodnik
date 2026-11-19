import enum

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from src.models import RouteType



class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


#Definirane strukture podatkov ki se vracajo

class MountainOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    elevation_m: int
    mountain_group: str | None = None
    image_url: str | None = None
    created_at: datetime | None = None


class MountainCreate(BaseModel):
    # image_url ni tu - slika se naloži/zamenja izključno preko
    # PUT /mountains/{mountain_id}/image (enako kot pri route_description_url/slikah smeri).
    name: str = Field(min_length=1)
    elevation_m: int = Field(ge=0)
    mountain_group: str | None = None


class MountainUpdate(MountainCreate):
    pass


class UserRole(str, enum.Enum):
    uporabnik = "uporabnik"
    admin = "admin"
    moderator = "moderator"

class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    username: str
    email: str
    role: UserRole
    created_at: datetime | None = None



#Definirane strukture pdoatkov, k ise vnasajo

class UserCreate(BaseModel):
    username: str
    email: str
    # Surovo geslo, ki ga uporabnik pošlje ob registraciji, zato potrebujemo locen model podatkov od User razreda.
    # max_length=72: bcrypt daljšega vnosa smiselno ne upošteva.
    password: str = Field(min_length=8, max_length=72)


class UserUpdate(BaseModel):
    # Delna posodobitev profila - vsaj eno polje mora biti podano
    # (preveri se v users_service.update_profile).
    username: str | None = None
    email: str | None = None


class PasswordUpdate(BaseModel):
    # Obvezno, kadar uporabnik spreminja svoje lastno geslo (potrditev identitete).
    # Admin, ki ponastavlja geslo drugega uporabnika, tega polja ne potrebuje.
    current_password: str | None = None
    new_password: str = Field(min_length=8, max_length=72)


class RouteEquipmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    equipment_name: str
    is_mandatory: bool | None = None


class RouteEquipmentCreate(BaseModel):
    equipment_name: str = Field(min_length=1, max_length=100)
    is_mandatory: bool = True


class RouteCreate(BaseModel):
    name: str = Field(min_length=1)
    mountain_id: str = Field(min_length=1)
    route_type: RouteType

    # Vsebinska veljavnost (ali je ocena obvezna za ta route_type in ali je
    # znana vrednost na lestvici) se preveri v routes_service._require_route_grades.
    climbing_difficulty: str | None = None
    winter_grade: str | None = None
    ice_climbing_grade: str | None = None
    avarge_slope: str | None = None
    max_slope: str | None = None
    ski_grade: str | None = None

    requires_winter_gear: bool = False

    route_elevation_gain_m: int = Field(ge=0)
    estimated_time_min: int = Field(ge=0)
    description: str = Field(min_length=1)  # backend shrani besedilo in sam sestavi route_description_url

    parking_approach: str | None = None
    parking_latitude: float | None = Field(default=None, ge=-90, le=90)
    parking_longitude: float | None = Field(default=None, ge=-180, le=180)
    approach_elevation_gain_m: int | None = Field(default=None, ge=0)
    approach_estimated_time: int | None = Field(default=None, ge=0)
    approach_length_km: float | None = Field(default=None, ge=0)
    approach_description: str = Field(min_length=1)

    # Neobvezen seznam opreme; na PUT se v celoti zamenja (enako kot ostala polja).
    equipment: list[RouteEquipmentCreate] = Field(default_factory=list, max_length=50)


class RouteUpdate(RouteCreate):
    pass


class RouteImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    image_url: str
    caption: str | None = None
    order_number: int


class RouteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    mountain_id: str
    route_type: RouteType

    climbing_difficulty: str | None = None
    winter_grade: str | None = None
    ice_climbing_grade: str | None = None
    avarge_slope: str | None = None
    max_slope: str | None = None
    ski_grade: str | None = None

    requires_winter_gear: bool | None = None

    route_elevation_gain_m: int
    estimated_time_min: int
    route_description_url: str
    thumbnail_url: str | None = None  # naslovna slika (route_images, order_number = 0), če obstaja

    parking_approach: str | None = None
    parking_latitude: float | None = None
    parking_longitude: float | None = None
    approach_elevation_gain_m: int | None = None
    approach_estimated_time: int | None = None
    approach_length_km: float | None = None
    approach_description: str

    created_by: str | None = None
    created_at: datetime | None = None

    like_count: int = 0  # izračunano iz user_favorites, ni nastavljivo preko RouteCreate/RouteUpdate


class RouteDetailOut(RouteOut):
    verified: bool
    equipment: list[RouteEquipmentOut] = []
    images: list[RouteImageOut] = []


class RoutePage(BaseModel):
    items: list[RouteOut]
    total: int  # število vseh zadetkov (brez limit/offset)
    limit: int
    offset: int
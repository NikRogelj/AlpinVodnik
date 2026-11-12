import enum

from datetime import datetime

from pydantic import BaseModel, ConfigDict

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
    password: str  # Surovo geslo, ki ga uporabnik pošlje ob registraciji, zato potrebujemo locen model podatkov od User razreda


class RouteEquipmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    equipment_name: str
    is_mandatory: bool | None = None


class RouteCreate(BaseModel):
    name: str
    mountain_id: str
    route_type: RouteType

    climbing_difficulty: str | None = None
    winter_grade: str | None = None
    ice_climbing_grade: str | None = None
    avarge_slope: str | None = None
    max_slope: str | None = None
    ski_grade: str | None = None

    requires_winter_gear: bool = False

    route_elevation_gain_m: int
    estimated_time_min: int
    description: str  # besedilo opisa smeri; backend ga shrani in sam sestavi route_description_url

    parking_approach: str | None = None
    parking_latitude: float | None = None
    parking_longitude: float | None = None
    approach_elevation_gain_m: int | None = None
    approach_estimated_time: int | None = None
    approach_length_km: float | None = None
    approach_description: str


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


class RouteDetailOut(RouteOut):
    equipment: list[RouteEquipmentOut] = []
    images: list[RouteImageOut] = []


class RoutePage(BaseModel):
    items: list[RouteOut]
    total: int  # število vseh zadetkov (brez limit/offset)
    limit: int
    offset: int
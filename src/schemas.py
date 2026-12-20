import enum

from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from src.models import ReservationStatus, RouteProtection, RouteType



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


class RouteGearData(BaseModel):
    """Dolžina vrvi (None = ni vneseno, 0 = ni potrebna) in potrebna oprema za varovanje."""

    model_config = ConfigDict(from_attributes=True)

    rope_length_m: int | None = Field(default=None, ge=0, le=100)
    needs_quickdraws: bool = False
    needs_cams: bool = False
    needs_nuts: bool = False
    needs_slings: bool = False
    needs_pitons: bool = False
    needs_ice_screws: bool = False
    needs_crampons_axe: bool = False
    protection: RouteProtection | None = None
    note: str | None = Field(default=None, max_length=500)

    @field_validator("rope_length_m")
    @classmethod
    def realistic_rope_length(cls, value: int | None) -> int | None:
        if value is not None and 0 < value < 10:
            raise ValueError("Dolžina vrvi mora biti 0 (ni potrebna) ali od 10 do 100 m.")
        return value

    @field_validator("note")
    @classmethod
    def blank_note_is_none(cls, value: str | None) -> str | None:
        return (value or "").strip() or None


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

    # Neobvezna tehnična oprema; na PUT se v celoti zamenja (enako kot ostala polja).
    gear: RouteGearData | None = None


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
    gear: RouteGearData | None = None
    basic_gear: list[str] = []  # osnovna oprema, določena glede na vrsto smeri
    images: list[RouteImageOut] = []


class RoutePage(BaseModel):
    items: list[RouteOut]
    total: int  # število vseh zadetkov (brez limit/offset)
    limit: int
    offset: int


# --- Koče in rezervacije ---


class HutCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: str = Field(min_length=1, max_length=5000)
    mountain_group: str | None = Field(default=None, max_length=150)
    mountain_id: str | None = None
    elevation_m: int = Field(ge=0, le=9000)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    access_description: str | None = Field(default=None, max_length=2000)
    capacity: int = Field(ge=1, le=1000)
    price_per_night: Decimal = Field(ge=0, le=1000, decimal_places=2)
    open_from_month: int | None = Field(default=None, ge=1, le=12)
    open_to_month: int | None = Field(default=None, ge=1, le=12)
    has_food: bool = False
    has_water: bool = False
    has_shower: bool = False
    has_electricity: bool = False
    has_wifi: bool = False
    has_winter_room: bool = False
    accepts_cards: bool = False
    dogs_allowed: bool = False
    phone: str | None = Field(default=None, max_length=50)
    email: str | None = Field(default=None, max_length=255)
    website: str | None = Field(default=None, max_length=255)

    @field_validator("website")
    @classmethod
    def _website_is_http(cls, value: str | None) -> str | None:
        # Aplikacija povezavo odpre na telefonu, zato dovolimo samo spletne naslove.
        if value and not value.lower().startswith(("http://", "https://")):
            raise ValueError("Spletna stran se mora začeti s http:// ali https://.")
        return value

    @model_validator(mode="after")
    def _season_is_complete(self):
        if (self.open_from_month is None) != (self.open_to_month is None):
            raise ValueError("Za sezono podaj oba meseca ali nobenega.")
        return self


class HutUpdate(HutCreate):
    pass


class HutOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    description: str
    mountain_group: str | None = None
    mountain_id: str | None = None
    elevation_m: int
    latitude: float | None = None
    longitude: float | None = None
    access_description: str | None = None
    capacity: int
    price_per_night: float
    open_from_month: int | None = None
    open_to_month: int | None = None
    has_food: bool
    has_water: bool
    has_shower: bool
    has_electricity: bool
    has_wifi: bool
    has_winter_room: bool
    accepts_cards: bool
    dogs_allowed: bool
    phone: str | None = None
    email: str | None = None
    website: str | None = None
    created_at: datetime | None = None


class DayAvailability(BaseModel):
    date: date
    open: bool  # koča je na ta dan v sezoni
    free_beds: int


class HutAvailability(BaseModel):
    hut_id: str
    capacity: int
    today: date  # današnji datum po času strežnika (Europe/Ljubljana)
    last_check_in: date  # zadnji dan, za katerega je mogoče rezervirati prihod
    max_nights: int
    max_guests: int
    days: list[DayAvailability]


class ReservationCreate(BaseModel):
    # Cene odjemalec ne pošilja - izračuna jo strežnik.
    check_in: date
    check_out: date
    guests: int = Field(ge=1)
    note: str | None = Field(default=None, max_length=500)


class ReservationOut(BaseModel):
    id: str
    code: str
    hut_id: str
    hut_name: str
    hut_elevation_m: int
    user_id: str
    username: str
    check_in: date
    check_out: date
    nights: int
    guests: int
    price_per_night: float
    total_price: float
    status: ReservationStatus
    note: str | None = None
    created_at: datetime | None = None
    cancelled_at: datetime | None = None
    can_cancel: bool  # ali lahko uporabnik, ki sprašuje, rezervacijo prekliče
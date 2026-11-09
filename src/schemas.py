import enum

from datetime import datetime

from pydantic import BaseModel, ConfigDict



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
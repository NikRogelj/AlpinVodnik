from datetime import datetime

from pydantic import BaseModel, ConfigDict

#Definirane strukture podatkov ki se vracajo


class MountainOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    elevation_m: int
    mountain_group: str | None = None
    created_at: datetime | None = None

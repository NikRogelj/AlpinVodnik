# src/services/mountain_service.py
from sqlalchemy import select
from sqlalchemy.orm import Session
from src.models import Mountain

def get_all_mountains(db: Session):
    stmt = select(Mountain).order_by(Mountain.elevation_m.desc())
    return db.scalars(stmt).all()

def get_mountain_by_id(db: Session, mountain_id: str):
    return db.get(Mountain, mountain_id)
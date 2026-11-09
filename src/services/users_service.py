import uuid
import jwt

from sqlalchemy import select
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from passlib.context import CryptContext

from src.models import User
from src.schemas import UserCreate

from datetime import datetime, timedelta, timezone

from src.config import settings


# Nastavitev za varno hashanje gesel z bcrypt algoritmom
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def get_all_users(db: Session) -> list[User]:
    stus = select(User).order_by(User.username.desc())
    return db.scalars(stus).all()


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def create_user(db: Session, user_data: UserCreate) -> User:

    # Preveri že obstoječa uporabniška imena in emaile    
    stmt = select(User).where(
        (User.username == user_data.username) | (User.email == user_data.email)
    )
    existing_user = db.scalars(stmt).first()
    
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uporabniško ime ali e-poštni naslov je že zaseden."
        )

    # Ustvari uporabnika
    new_id = str(uuid.uuid4())
    hashed_password = get_password_hash(user_data.password)
    db_user = User(
        id=new_id,
        username=user_data.username,
        email=user_data.email,
        password_hash=hashed_password,
        role="uporabnik"
    )

    # Shrani v bazo
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    return db_user


def get_user_by_email(db: Session, email: str) -> User | None:
    return db.scalars(select(User).where(User.email == email)).first()


def authenticate_user(db: Session, email: str, password: str) -> User | None:
    user = get_user_by_email(db, email)
    if not user or not verify_password(password, user.password_hash):
        return None
    return user


def create_access_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {"sub": user_id, "exp": expire}
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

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


def get_user_by_id(db: Session, user_id: str) -> User | None:
    return db.get(User, user_id)


def ensure_bootstrap_admin(db: Session) -> None:
    """
    Ob zagonu strežnika: če je v nastavitvah (.env) podan BOOTSTRAP_ADMIN_EMAIL
    in uporabnik s tem emailom obstaja, mu dodeli vlogo admin (če je še nima).
    Uporabnika ne ustvari - če ne obstaja, se nič ne zgodi (noben admin).
    """
    email = settings.BOOTSTRAP_ADMIN_EMAIL
    if not email:
        return

    user = get_user_by_email(db, email)
    if user is None:
        return

    if user.role != "admin":
        user.role = "admin"
        db.commit()


def _require_self_or_admin(target_user_id: str, current_user_id: str, is_admin: bool) -> None:
    """Dovoljeno uporabniku samemu (lasten račun) ali uporabniku z vlogo admin."""
    if not is_admin and current_user_id != target_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Dovoljeno samo nad lastnim računom.",
        )


def update_profile(
    db: Session,
    user_id: str,
    username: str | None,
    email: str | None,
    current_user_id: str,
    is_admin: bool,
) -> User:
    """
    Posodobi username in/ali email. Dovoljeno uporabniku samemu ali adminu
    (katerikoli račun). Vsaj eno polje mora biti podano; obe polji morata
    ostati unikatni (enako kot pri registraciji).
    """
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Uporabnik ne obstaja.")
    _require_self_or_admin(user_id, current_user_id, is_admin)

    if username is None and email is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Podaj vsaj eno polje za posodobitev (username ali email).",
        )

    if username is not None and username != user.username:
        existing = db.scalars(
            select(User).where(User.username == username, User.id != user_id)
        ).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uporabniško ime je že zasedeno.",
            )
        user.username = username

    if email is not None and email != user.email:
        existing = db.scalars(
            select(User).where(User.email == email, User.id != user_id)
        ).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="E-poštni naslov je že zaseden.",
            )
        user.email = email

    db.commit()
    db.refresh(user)
    return user


def delete_user(db: Session, user_id: str, current_user_id: str, is_admin: bool) -> None:
    """Izbriše uporabnika. Dovoljeno uporabniku samemu ali adminu (katerikoli račun)."""
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Uporabnik ne obstaja.")
    _require_self_or_admin(user_id, current_user_id, is_admin)
    db.delete(user)
    db.commit()


def update_password(
    db: Session,
    user_id: str,
    current_password: str | None,
    new_password: str,
    current_user_id: str,
    is_admin: bool,
) -> User:
    """
    Posodobi geslo. Dovoljeno uporabniku samemu ali adminu (katerikoli račun).
    Kadar uporabnik spreminja svoje lastno geslo (tudi če je admin), mora
    najprej potrditi trenutno geslo; admin, ki ponastavlja geslo drugega
    uporabnika, trenutnega gesla ne pozna in ga zato ne potrebuje.
    """
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Uporabnik ne obstaja.")
    _require_self_or_admin(user_id, current_user_id, is_admin)

    if current_user_id == user_id:
        if not current_password or not verify_password(current_password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Napačno trenutno geslo.",
            )

    user.password_hash = get_password_hash(new_password)
    db.commit()
    db.refresh(user)
    return user


def authenticate_user(db: Session, email: str, password: str) -> User | None:
    user = get_user_by_email(db, email)
    if not user or not verify_password(password, user.password_hash):
        return None
    return user


def create_access_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {"sub": user_id, "exp": expire}
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

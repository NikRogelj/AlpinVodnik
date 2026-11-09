from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from src.auth import get_current_user, require_role
from src.database import get_db
from src.models import User
from src.schemas import UserOut, UserCreate, Token
from src.services import users_service

router = APIRouter(prefix="/users", tags=["users"])


@router.post("/signup", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def signup(user_data: UserCreate, db: Session = Depends(get_db)):
    return users_service.create_user(db=db, user_data=user_data)


@router.post("/login", response_model=Token)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    user = users_service.authenticate_user(db, form_data.username, form_data.password) #atribut se imenuje username, vendar je to tu email od uporabnika
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Napačno uporabniško ime ali geslo.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return Token(access_token=users_service.create_access_token(user.id))


# Zaščiten route: samo prijavljen uporabnik
@router.get("/me", response_model=UserOut)
def read_me(current_user: User = Depends(get_current_user)):
    return current_user


# Samo za določeno vlogo (prilagodi ime vloge svojim podatkom)
@router.get("", response_model=list[UserOut])
def list_users(
    db: Session = Depends(get_db),
    _: User = Depends(require_role("admin")),
):
    return users_service.get_all_users(db)
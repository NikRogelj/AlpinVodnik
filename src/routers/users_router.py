from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from src.auth import get_current_user, require_role
from src.database import get_db
from src.models import User
from src.schemas import UserOut, UserCreate, UserUpdate, PasswordUpdate, Token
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


# Samo za določeno vlogo
@router.get("", response_model=list[UserOut])
def list_users(
    db: Session = Depends(get_db),
    _: User = Depends(require_role("admin")),
):
    return users_service.get_all_users(db)


@router.get("/{user_id}", response_model=UserOut)
def get_user(
    user_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(require_role("admin")),
):
    """Podrobnosti enega uporabnika. Dovoljeno samo adminu."""
    user = users_service.get_user_by_id(db, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Uporabnik ne obstaja.")
    return user


@router.put("/{user_id}", response_model=UserOut)
def update_user(
    user_id: str,
    data: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Posodobi username in/ali email (vsaj eno polje). Dovoljeno uporabniku
    samemu (lasten račun) ali adminu (katerikoli račun).
    """
    return users_service.update_profile(
        db,
        user_id,
        username=data.username,
        email=data.email,
        current_user_id=current_user.id,
        is_admin=current_user.role == "admin",
    )


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Izbriše uporabnika. Dovoljeno uporabniku samemu (lasten račun) ali adminu (katerikoli račun)."""
    users_service.delete_user(
        db,
        user_id,
        current_user_id=current_user.id,
        is_admin=current_user.role == "admin",
    )


@router.put("/{user_id}/password", response_model=UserOut)
def update_password(
    user_id: str,
    data: PasswordUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Posodobi geslo. Dovoljeno uporabniku samemu (zahteva potrditev trenutnega
    gesla) ali adminu, ki lahko ponastavi geslo katerikoli uporabniku brez
    potrditve (saj trenutnega gesla ne pozna).
    """
    return users_service.update_password(
        db,
        user_id,
        current_password=data.current_password,
        new_password=data.new_password,
        current_user_id=current_user.id,
        is_admin=current_user.role == "admin",
    )
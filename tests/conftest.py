"""
Skupna testna infrastruktura.

Shema za teste se zgradi neposredno iz src.models (Base.metadata), ne prek
Alembic migracij - tako so testi hitri in neodvisni od zgodovine migracij;
da migracije dejansko delujejo, se preveri ločeno (glej README).

DATABASE_URL (in ostale nastavitve) morajo biti postavljene PREDEN se prvič
uvozi karkoli iz `src` - Settings() prebere okolje ob uvozu modula.
"""

import os
import uuid

TEST_DB_HOST = os.environ.get("TEST_DB_HOST", "localhost")
TEST_DB_PORT = os.environ.get("TEST_DB_PORT", "5432")
TEST_DB_USER = os.environ.get("TEST_DB_USER", "postgres")
TEST_DB_PASSWORD = os.environ.get("TEST_DB_PASSWORD", "admin")
TEST_DB_NAME = os.environ.get("TEST_DB_NAME", "projekt_center_test")

os.environ["DATABASE_URL"] = (
    f"postgresql+psycopg2://{TEST_DB_USER}:{TEST_DB_PASSWORD}"
    f"@{TEST_DB_HOST}:{TEST_DB_PORT}/{TEST_DB_NAME}"
)
os.environ.setdefault("SECRET_KEY", "test-secret-key-not-for-production")
os.environ.setdefault("CORS_ORIGINS", "http://localhost")
os.environ.setdefault("ENV", "test")
os.environ.setdefault("MEDIA_BASE_URL", "http://localhost:8000/static")

import psycopg2
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import event

from src import models  # noqa: F401 - registrira vse tabele na Base.metadata
from src.database import Base, SessionLocal, engine, get_db
from src.main import app


def _ensure_test_database_exists() -> None:
    conn = psycopg2.connect(
        host=TEST_DB_HOST,
        port=TEST_DB_PORT,
        user=TEST_DB_USER,
        password=TEST_DB_PASSWORD,
        dbname="postgres",
    )
    conn.autocommit = True
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT 1 FROM pg_database WHERE datname = %s", (TEST_DB_NAME,))
            if cur.fetchone() is None:
                cur.execute(f'CREATE DATABASE "{TEST_DB_NAME}"')
    finally:
        conn.close()


@pytest.fixture(scope="session", autouse=True)
def _test_schema():
    """Enkrat na celoten testni zagon: prazna baza -> shema iz modelov."""
    _ensure_test_database_exists()
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    engine.dispose()


@pytest.fixture()
def db_session():
    """
    Vsak test dobi svojo transakcijo, ki se na koncu zavrne (rollback) - testi
    se med sabo ne vidijo in ne puščajo podatkov. Ker servisna plast kliče
    `db.commit()`, navadna transakcija ne bi zadostovala (commit bi jo
    zaključil) - zato uporabimo SAVEPOINT, ki ga po vsakem notranjem
    commit/rollback samodejno znova odpremo (standarden SQLAlchemy vzorec
    za teste, glej "Joining a Session into an External Transaction").
    """
    connection = engine.connect()
    outer_transaction = connection.begin()
    session = SessionLocal(bind=connection)

    nested = connection.begin_nested()

    @event.listens_for(session, "after_transaction_end")
    def _restart_savepoint(sess, transaction):
        nonlocal nested
        if not nested.is_active:
            nested = connection.begin_nested()

    try:
        yield session
    finally:
        session.close()
        outer_transaction.rollback()
        connection.close()


@pytest.fixture()
def client(db_session):
    """TestClient, ki za /get_db dobi isto sejo kot testna funkcija (deli transakcijo)."""

    def _override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def _unique(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:8]}"


@pytest.fixture()
def make_user(client, db_session):
    """Factory fixture: ustvari uporabnika prek /users/signup in vrne (user_id, auth_headers)."""

    def _make(role: str = "uporabnik", password: str = "testpass123"):
        username = _unique("user")
        email = f"{username}@example.com"
        resp = client.post(
            "/users/signup",
            json={"username": username, "email": email, "password": password},
        )
        assert resp.status_code == 201, resp.text
        user_id = resp.json()["id"]

        if role != "uporabnik":
            db_user = db_session.get(models.User, user_id)
            db_user.role = role
            db_session.commit()

        login = client.post(
            "/users/login",
            data={"username": email, "password": password},
        )
        assert login.status_code == 200, login.text
        token = login.json()["access_token"]
        return user_id, {"Authorization": f"Bearer {token}"}

    return _make


@pytest.fixture()
def regular_user(make_user):
    """(user_id, auth_headers) navadnega uporabnika."""
    return make_user("uporabnik")


@pytest.fixture()
def other_user(make_user):
    """Drug navaden uporabnik, za teste lastništva (ni lastnik vira, ki ga ustvari regular_user)."""
    return make_user("uporabnik")


@pytest.fixture()
def admin_user(make_user):
    """(user_id, auth_headers) uporabnika z vlogo admin."""
    return make_user("admin")


@pytest.fixture()
def sample_mountain(db_session):
    """Ena shranjena gora, na katero se smeri v testih sklicujejo prek mountain_id."""
    mountain = models.Mountain(
        id=str(uuid.uuid4()), name=_unique("Mountain"), elevation_m=2000
    )
    db_session.add(mountain)
    db_session.commit()
    return mountain

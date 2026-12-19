from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from src.config import settings
from src.database import SessionLocal, engine
from src.routers import (
    huts_router,
    mountains_router,
    reservations_router,
    routes_router,
    users_router,
)
from src.services import users_service


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ob zagonu: če je BOOTSTRAP_ADMIN_EMAIL (.env) podan in uporabnik s tem
    # emailom obstaja, mu dodeli vlogo admin (glej users_service).
    db = SessionLocal()
    try:
        users_service.ensure_bootstrap_admin(db)
    finally:
        db.close()
    yield


app = FastAPI(title="Project Center API", lifespan=lifespan)

# Statične datoteke (slike smeri ipd.). Pot do njih sestavimo iz MEDIA_BASE_URL.
# static/images in static/routes sta v .gitignore (generirana vsebina), zato na
# svežem checkoutu (npr. v CI) mapa še ne obstaja - StaticFiles bi sicer padel.
STATIC_DIR = Path(__file__).resolve().parent.parent / "static"
STATIC_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
# Frontend (Vite dev strežnik) teče na drugem portu, zato brskalnik klice šteje
# za cross-origin in jih brez tega blokira. Dovoljeni izvori se berejo iz
# CORS_ORIGINS (.env), da jih ni treba spreminjati v kodi.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(mountains_router.router)
app.include_router(users_router.router)
app.include_router(routes_router.router)
app.include_router(huts_router.router)
app.include_router(reservations_router.router)

# Začasni seed endpointi: samo v razvojnem okolju, misljeni za polnejene in praznenej zacasnih pdoatkov v bazi
if settings.ENV == "dev":
    from src.routers import dev_router

    app.include_router(dev_router.router)


@app.get("/health", tags=["system"])
def health():
    """Preveri, ali API doseže bazo."""
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    return {"status": "ok", "env": settings.ENV}

from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from src.config import settings
from src.database import engine
from src.routers import mountains_router, users_router, routes_router

app = FastAPI(title="Project Center API")

# Statične datoteke (slike smeri ipd.). Pot do njih sestavimo iz MEDIA_BASE_URL.
STATIC_DIR = Path(__file__).resolve().parent.parent / "static"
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

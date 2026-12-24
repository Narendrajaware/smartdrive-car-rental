from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.routers import ai, bookings, users, vehicles
from seed import seed_cars

from app.database import Base, engine
from app import models

STATIC_DIR = Path(__file__).parent / "static"
PROJECT_ROOT = Path(__file__).resolve().parents[2]
FRONTEND_DIST = PROJECT_ROOT / "frontend" / "dist"


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncGenerator[None, None]:
    # Step 1: Create database tables if they do not exist
    Base.metadata.create_all(bind=engine)

    # Step 2: Insert default car data
    seed_cars()

    yield


app = FastAPI(
    title="Car Rental Management System",
    description="Car Rental API using FastAPI, JWT and PostgreSQL",
    version="1.0.0",
    lifespan=lifespan,
)

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
if (FRONTEND_DIST / "assets").is_dir():
    app.mount(
        "/assets",
        StaticFiles(directory=FRONTEND_DIST / "assets"),
        name="frontend-assets",
    )
app.include_router(users.router)
app.include_router(vehicles.router)
app.include_router(bookings.router)
app.include_router(ai.router)


@app.get("/")
def home() -> FileResponse:
    frontend_index = FRONTEND_DIST / "index.html"
    if frontend_index.is_file():
        return FileResponse(frontend_index)
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/{frontend_path:path}")
def frontend_route(frontend_path: str) -> FileResponse:
    if frontend_path.startswith(
        ("auth/", "cars/", "bookings/", "api/", "docs", "openapi.json")
    ):
        raise HTTPException(status_code=404, detail="Not found")

    frontend_index = FRONTEND_DIST / "index.html"
    if frontend_index.is_file():
        return FileResponse(frontend_index)
    raise HTTPException(status_code=404, detail="Not found")

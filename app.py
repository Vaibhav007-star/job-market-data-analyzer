"""FastAPI SQL backend for Job Market Data Analyzer."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles

from src.job_sql import query_jobs

PROJECT_ROOT = Path(__file__).resolve().parent
DB_PATH = PROJECT_ROOT / "data" / "processed" / "jobs.db"
TEMPLATES_DIR = PROJECT_ROOT / "templates"
STATIC_DIR = PROJECT_ROOT / "static"

app = FastAPI(title="Job Market Data Analyzer", version="1.0.0")
if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/", response_class=HTMLResponse)
def index() -> HTMLResponse:
    return HTMLResponse((TEMPLATES_DIR / "index.html").read_text(encoding="utf-8"))


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/market")
def market(experience: str = Query("All"), work_setting: str = Query("All")) -> dict[str, Any]:
    if not DB_PATH.exists():
        raise HTTPException(status_code=503, detail="SQLite DB not built yet.")
    return query_jobs(DB_PATH, experience=experience, work_setting=work_setting)

"""Tests for Job Market Data Analyzer."""

from __future__ import annotations

from pathlib import Path

from fastapi.testclient import TestClient

from app import app


def test_health() -> None:
    client = TestClient(app)
    assert client.get("/api/health").status_code == 200


def test_market_sql_when_built() -> None:
    db = Path(__file__).resolve().parents[1] / "data" / "processed" / "jobs.db"
    if not db.exists():
        return
    client = TestClient(app)
    r = client.get("/api/market")
    assert r.status_code == 200
    assert r.json()["kpis"]["total_roles"] == 9355

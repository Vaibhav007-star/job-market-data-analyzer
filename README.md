# Job Market Data Analyzer

> Roadmap #15 (Beginner, Priority 3/5) — SQLite-powered AI/Data Job Market Analyzer over **9,355 real compensation records** (`hummaamqaasim/jobs-in-data`), with live SQL experience/work-setting filtering and a **Three.js 3D Compensation Landscape**.

## Quickstart
```bash
pip install -r requirements.txt
python scripts/fetch_data.py
python -m src.job_sql
uvicorn app:app --host 127.0.0.1 --port 8019
```

## Run Tests
```bash
python -m pytest -v
```

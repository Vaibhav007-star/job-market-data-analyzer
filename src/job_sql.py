"""SQLite ingestion and SQL analytics for Job Market Data Analyzer."""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from typing import Any

import pandas as pd


def build_jobs_db(project_root: Path) -> dict[str, Any]:
    raw_csv = project_root / "data" / "raw" / "jobs" / "jobs_in_data.csv"
    proc_dir = project_root / "data" / "processed"
    proc_dir.mkdir(parents=True, exist_ok=True)
    db_path = proc_dir / "jobs.db"

    df = pd.read_csv(raw_csv).dropna(subset=["job_title", "salary_in_usd"]).copy()
    if db_path.exists():
        db_path.unlink()

    with sqlite3.connect(db_path) as conn:
        df.to_sql("jobs", conn, index=False, if_exists="replace")
        conn.execute("CREATE INDEX idx_exp ON jobs(experience_level)")
        conn.execute("CREATE INDEX idx_cat ON jobs(job_category)")

    res = query_jobs(db_path)
    (proc_dir / "summary_cache.json").write_text(json.dumps(res["kpis"], indent=2), encoding="utf-8")
    return res["kpis"]


def query_jobs(db_path: Path, experience: str = "All", work_setting: str = "All") -> dict[str, Any]:
    clauses = []
    params: list[Any] = []
    if experience != "All":
        clauses.append("experience_level = ?")
        params.append(experience)
    if work_setting != "All":
        clauses.append("work_setting = ?")
        params.append(work_setting)
    where = ("WHERE " + " AND ".join(clauses)) if clauses else ""

    with sqlite3.connect(db_path) as conn:
        conn.row_factory = sqlite3.Row
        kpis = dict(
            conn.execute(
                f"""
                SELECT
                    COUNT(*) AS total_roles,
                    ROUND(AVG(salary_in_usd), 0) AS avg_salary_usd,
                    MAX(salary_in_usd) AS max_salary_usd,
                    COUNT(DISTINCT company_location) AS countries
                FROM jobs {where}
                """,
                params,
            ).fetchone()
        )

        by_category = [
            dict(r)
            for r in conn.execute(
                f"""
                SELECT job_category AS category, COUNT(*) AS count, ROUND(AVG(salary_in_usd), 0) AS avg_salary
                FROM jobs {where}
                GROUP BY job_category ORDER BY avg_salary DESC
                """,
                params,
            ).fetchall()
        ]

        by_year = [
            dict(r)
            for r in conn.execute(
                f"""
                SELECT work_year AS year, COUNT(*) AS count, ROUND(AVG(salary_in_usd), 0) AS avg_salary
                FROM jobs {where}
                GROUP BY work_year ORDER BY work_year
                """,
                params,
            ).fetchall()
        ]

        top_titles = [
            dict(r)
            for r in conn.execute(
                f"""
                SELECT job_title AS title, COUNT(*) AS count, ROUND(AVG(salary_in_usd), 0) AS avg_salary
                FROM jobs {where}
                GROUP BY job_title HAVING count >= 15
                ORDER BY avg_salary DESC LIMIT 10
                """,
                params,
            ).fetchall()
        ]

        landscape = [
            dict(r)
            for r in conn.execute(
                f"""
                SELECT job_category AS category, experience_level AS exp, work_setting AS setting,
                       ROUND(AVG(salary_in_usd), 0) AS avg_salary, COUNT(*) AS count
                FROM jobs {where}
                GROUP BY job_category, experience_level, work_setting
                """,
                params,
            ).fetchall()
        ]

    return {
        "kpis": kpis,
        "by_category": by_category,
        "by_year": by_year,
        "top_titles": top_titles,
        "landscape_3d": landscape,
    }


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    print(json.dumps(build_jobs_db(root), indent=2))

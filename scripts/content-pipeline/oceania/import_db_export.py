"""Import the read-only database export of the 43 NZ places that existed only in the database
(scripts/audits/seo-structure-5/nz-43-export.json) into oceania/completion/<slug>.json, in the same per-place
format as the other Oceania places. Offline and idempotent; no network, no database, no AI.

- status "published-export": produce.py flows (facts → prepared → publish) skip these files.
- Stored values are copied as-is (including stored "unknown" wording); the site's filters
  (genuineSeason, knownFactsOnly, cleanTravelPlan) decide what is shown.
- route: stored minutes/miles only. No geometry is stored for these places, so no routes.json line is added
  (computing one would need a new routing request).
Run from repo root: PYTHONDONTWRITEBYTECODE=1 python3 scripts/content-pipeline/oceania/import_db_export.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
EXPORT = ROOT / "scripts/audits/seo-structure-5/nz-43-export.json"
OUT = Path(__file__).parent / "completion"
SOURCE = "database export 2026-11-29 (read-only, scripts/audits/seo-structure-5/nz-43-export.json)"
SUMMARY = ["region", "tagline", "best_season", "best_seasons", "scenic_score", "camping_score", "trip_duration_days",
           "recommended_duration", "permit_level", "gateway_cities", "seo_title", "seo_description"]


def item(r):
    plan = r["travel_plan"]
    summary = {k: r.get(k) for k in SUMMARY}
    summary.update(aliases=[], similar_slugs=[], trip_tags=[], avg_daily_budget=None,
                   activities=[s["name"] for d in plan.get("days", []) for s in d.get("stops", [])][:3])
    payload = {**summary, "lat": r["lat"], "lng": r["lng"], "nearest_airport_code": r["nearest_airport_code"],
               "nearest_airport_name": r["nearest_airport_name"], "airport_lat": r["airport_lat"], "airport_lng": r["airport_lng"],
               "drive_minutes": r["drive_minutes"], "drive_miles": r["drive_miles"], "travel_plan": plan,
               "permit_headline": r["permit_headline"], "permit_note": r["permit_note"], "permit_source_url": r["permit_source_url"],
               "access_type": r["access_type"], "destination_type": r["destination_type"]}
    return {
        "slug": r["slug"], "country": "nz", "status": "published-export", "lang": "en", "name": r["name"],
        "lat": r["lat"], "lng": r["lng"], "coordinate_source": SOURCE, "region": r["region_slug"],
        "airport": {"code": r["nearest_airport_code"], "name": r["nearest_airport_name"], "lat": r["airport_lat"], "lng": r["airport_lng"]},
        "route": {"minutes": r["drive_minutes"], "miles": r["drive_miles"]},
        "bundle": {"summary": summary, "travel": {"slug": r["slug"], "overview_name": r["name"], "headline": r["permit_headline"],
                                                  "reservation": r["permit_note"], "source_url": r["permit_source_url"], "plan": plan}},
        "payload": payload,
        "source": SOURCE,
    }


def main():
    rows = json.loads(EXPORT.read_text())
    written = 0
    for r in rows:
        path = OUT / f"{r['slug']}.json"
        if path.exists() and json.loads(path.read_text()).get("status") != "published-export":
            raise SystemExit(f"{path} exists with another status; refusing to overwrite pipeline output")
        path.write_text(json.dumps(item(r), ensure_ascii=False, indent=2) + "\n")
        written += 1
    print(f"{written} NZ places written to {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

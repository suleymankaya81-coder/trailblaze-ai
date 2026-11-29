"""Validate the read-only NZ export (no network, no DB). Writes validation.json; exits non-zero on hard failures.
Run: PYTHONDONTWRITEBYTECODE=1 python3 scripts/audits/seo-structure-5/validate_export.py
"""
import csv, json, math, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
HERE = Path(__file__).parent
rows = json.loads((HERE / "nz-43-export.json").read_text())
catalog = {r["slug"]: r for r in json.loads((ROOT / "scripts/content-pipeline/claude-handoff/oceania/nz-catalog.json").read_text())}
missing_csv = {r["slug"] for r in csv.DictReader(open(ROOT / "scripts/audits/seo-structure-2/nz-missing-fields.csv"))}
geo = json.loads((ROOT / "src/data/destination-geo.json").read_text())
SECRET = re.compile(r"sb_secret_|sb_publishable_|service_role|eyJ[A-Za-z0-9_-]{20,}\.|-----BEGIN|api[_-]?key\s*[:=]|password\s*[:=]|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}", re.I)

checks = []
def check(name, ok, detail=""):
    checks.append({"check": name, "ok": bool(ok), "detail": detail})

slugs = [r["slug"] for r in rows]
check("43 rows", len(rows) == 43, str(len(rows)))
check("unique slugs", len(set(slugs)) == len(slugs), str(len(set(slugs))))
check("all slugs listed in nz-missing-fields.csv", set(slugs) <= missing_csv, ", ".join(sorted(set(slugs) - missing_csv)) or "all 43")
check("csv has no slug missing from the export", missing_csv <= set(slugs), ", ".join(sorted(missing_csv - set(slugs))) or "none")
check("all slugs published in destination-geo.json", all(s in geo and geo[s].startswith("nz/") for s in slugs), "")
check("region_slug matches destination-geo.json", all(geo.get(r["slug"], "").split("/")[-1] == r["region_slug"] for r in rows),
      ", ".join(r["slug"] for r in rows if geo.get(r["slug"], "").split("/")[-1] != r["region_slug"]) or "all match")
mism = []
for r in rows:
    c = catalog.get(r["slug"])
    if not c or c.get("lat") is None:
        mism.append(f"{r['slug']}: not in catalog"); continue
    d = max(abs(r["lat"] - c["lat"]), abs(r["lng"] - c["lng"]))
    if d > 0.01:
        mism.append(f"{r['slug']}: export ({r['lat']}, {r['lng']}) vs catalog ({c['lat']}, {c['lng']}), Δ {d:.3f}°")
check("coordinates within 0.01° of the catalog", not mism, "; ".join(mism) or "all 43 within 0.01°")
hits = []
def scan(o, path):
    if isinstance(o, str):
        if SECRET.search(o): hits.append(path)
    elif isinstance(o, dict):
        for k, v in o.items(): scan(v, f"{path}.{k}")
    elif isinstance(o, list):
        for i, v in enumerate(o): scan(v, f"{path}[{i}]")
for r in rows: scan(r, r["slug"])
check("no secrets or credentials", not hits, ", ".join(hits[:5]) or "none found")
check("status published", all(r["status"] == "published" for r in rows), "")
check("country nz", all(r["country_code"] == "nz" for r in rows), "")
check("travel_plan present", all(isinstance(r.get("travel_plan"), dict) and r["travel_plan"].get("days") for r in rows), "")
(HERE / "validation.json").write_text(json.dumps({"checks": checks, "coordinate_mismatches": mism}, indent=1, ensure_ascii=False))
for c in checks: print(("OK  " if c["ok"] else "FAIL"), c["check"], "—", c["detail"][:300])
hard = [c for c in checks if not c["ok"] and c["check"] != "coordinates within 0.01° of the catalog"]
sys.exit(1 if hard else 0)

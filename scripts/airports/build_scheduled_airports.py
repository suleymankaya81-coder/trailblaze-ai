#!/usr/bin/env python3
"""Build src/data/airports-scheduled.json from OurAirports open data (public domain).

Source: https://davidmegginson.github.io/ourairports-data/airports.csv (fields iata_code, scheduled_service, ...).
Keeps every airport with an IATA code in the countries the site covers, as compact rows
[iata, name, lat, lng, scheduled (1/0)], plus the retrieval date. Run at build/refresh time, never per visit.

usage: python3 scripts/airports/build_scheduled_airports.py [--csv local.csv]
"""
import csv
import datetime
import io
import json
import os
import sys
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
URL = "https://davidmegginson.github.io/ourairports-data/airports.csv"
OUT = os.path.join(ROOT, "src/data/airports-scheduled.json")
TYPES = {"large_airport", "medium_airport", "small_airport", "seaplane_base"}


def covered_countries() -> set[str]:
    geo = json.load(open(os.path.join(ROOT, "src/data/destination-geo.json"), encoding="utf8"))
    return {v.split("/")[0].upper() for v in geo.values()}


def build(text: str, countries: set[str], retrieved: str) -> dict:
    rows = []
    for r in csv.DictReader(io.StringIO(text)):
        code = (r.get("iata_code") or "").strip().upper()
        if len(code) != 3 or r.get("type") not in TYPES or (r.get("iso_country") or "").upper() not in countries:
            continue
        try:
            lat, lng = round(float(r["latitude_deg"]), 4), round(float(r["longitude_deg"]), 4)
        except (TypeError, ValueError):
            continue
        rows.append([code, r.get("name") or code, lat, lng, 1 if (r.get("scheduled_service") or "").strip().lower() == "yes" else 0])
    rows.sort()
    # One row per IATA code (a few codes repeat across heliports/closed fields): prefer the scheduled one.
    seen: dict[str, list] = {}
    for row in rows:
        if row[0] not in seen or (row[4] and not seen[row[0]][4]):
            seen[row[0]] = row
    return {"source": URL, "license": "Public domain (OurAirports)", "retrieved": retrieved,
            "fields": ["iata", "name", "lat", "lng", "scheduled"], "airports": sorted(seen.values())}


if __name__ == "__main__":
    if "--csv" in sys.argv:
        text = open(sys.argv[sys.argv.index("--csv") + 1], encoding="utf8").read()
    else:
        with urllib.request.urlopen(URL, timeout=120) as res:
            text = res.read().decode("utf8")
    data = build(text, covered_countries(), datetime.date.today().isoformat())
    with open(OUT, "w", encoding="utf8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    print(OUT, len(data["airports"]), "airports,", sum(r[4] for r in data["airports"]), "with scheduled service")

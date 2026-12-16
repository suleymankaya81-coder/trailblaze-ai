#!/usr/bin/env python3
"""
airport-guide-3: builds src/data/airport-park.json from real site data instead of a computed estimate.

Source for most rows: scripts/airport-park/destinations-drive-export-2026-12-13.csv, a Supabase export of
public.destinations for the 60 NPS national park slugs (airport_iata/name, drive_minutes, park/airport
lat-lng). This is "site data of unknown provenance" -- the destinations table has no column recording how
drive_minutes was produced for any row, so this script (and the report) call it exactly that, not a
verified fact.

A park slug is one of:
  - EXCLUDED: no meaningful drive exists (fly-in/boat-only parks) -- never shown on the page.
  - NEEDS_REVIEW: a real data-quality concern (explicitly flagged, or the DB's airport_iata is not a
    scheduled-commercial-service airport in src/data/airports-scheduled.json) -- not shown on the page,
    listed in the audit report for the owner to resolve.
  - OVERRIDES: the site owner's assistant's own editorial estimate (source "editorial_estimate_2026-12-13"),
    used instead of the DB row for a handful of slugs where the DB value looked wrong or was missing a
    sane airport.
  - everything else: the DB row as-is (source "site_database").

This script only resolves "which airport, how many minutes, from where" per slug -- it does not compute a
display band. The -15%/+25%/30-minute-rounding band and the "more than N hours" long-haul phrasing are
computed in src/lib/data/airportPark.ts from the single `minutes` value this script writes, so the display
formula lives in one place, in code, not duplicated between Python and TypeScript.

Run: python3 scripts/airport-park/build_airport_park.py
"""
import csv
import json
import math
from datetime import date

ROOT = __file__.rsplit("/scripts/", 1)[0]
CSV_PATH = f"{ROOT}/scripts/airport-park/destinations-drive-export-2026-12-13.csv"

EXTRA_SLUGS = {"seki": ["kings-canyon-national-park", "sequoia-national-park"]}

# Fly-in/boat-only: no road connection exists, so no "drive time" -- never estimated, never shown.
EXCLUDED = {
    "channel-islands-national-park": "fly-in/boat-only, no road connection (see airport-guide-1 report for sourcing)",
    "dry-tortugas-national-park": "fly-in/boat-only, no road connection (see airport-guide-1 report for sourcing)",
    "gates-of-the-arctic-national-park": "fly-in/boat-only, no road connection (see airport-guide-1 report for sourcing)",
    "katmai-national-park": "fly-in/boat-only, no road connection (see airport-guide-1 report for sourcing)",
    "lake-clark-national-park": "fly-in/boat-only, no road connection (see airport-guide-1 report for sourcing)",
    "isle-royale-national-park": "fly-in/boat-only, no road connection (see airport-guide-1 report for sourcing)",
}

# Flagged by the task author for a data-quality review -- not shown until resolved.
NEEDS_REVIEW_EXPLICIT = {
    "wrangell-st-elias-national-park": "flagged for review (task author)",
    "great-basin-national-park": "flagged for review (task author)",
    "petrified-forest-national-park": "flagged for review (task author)",
}

# pilot-wave-4: Padre Island is not in the 2026-12-13 export (national parks only); its row was read from
# public.destinations on 2026-12-16 (nearest_airport_code, nearest_airport_name, drive_minutes, drive_miles 68.8).
PAGE_ONLY_EXTRA = ["padre-island-national-seashore"]
PAGE_ONLY_DB = {"padre-island-national-seashore": {"airport_iata": "CRP", "airport_name": "Corpus Christi International Airport", "drive_minutes": "85", "drive_km": "110.7"}}

# Editorial estimates (this task's author, not a lookup from memory): typical drive time, airport to the
# park's main entrance/visitor area. Used in place of the DB row for these 9 slugs.
OVERRIDES = {
    "death-valley-national-park": ("LAS", "Harry Reid International", 135),
    "haleakala-national-park": ("OGG", "Kahului", 90),
    "hot-springs-national-park": ("LIT", "Little Rock Clinton National", 75),
    "indiana-dunes-national-park": ("ORD", "Chicago O'Hare", 75),
    "white-sands-national-park": ("ELP", "El Paso International", 90),
    "wind-cave-national-park": ("RAP", "Rapid City Regional", 60),
    "denali-national-park": ("FAI", "Fairbanks International", 150),
    "theodore-roosevelt-national-park": ("DIK", "Dickinson Theodore Roosevelt Regional", 40),
    "guadalupe-mountains-national-park": ("ELP", "El Paso International", 110),
}

# Canyonlands' stored park_lat/lng point at the Needles district, not the Island in the Sky entrance most
# visitors use -- so its DB drive time is specifically to Needles, not "the park" in general.
NOTES = {"canyonlands-national-park": "Needles district"}


def haversine_km(a, b):
    lat1, lng1 = a
    lat2, lng2 = b
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def load_csv_rows():
    rows = {}
    with open(CSV_PATH, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f, delimiter=";"):
            row = {k: v.strip() for k, v in row.items()}
            rows[row["slug"]] = row
    return rows


def main():
    access = json.load(open(f"{ROOT}/src/data/access-rules.json"))
    csv_rows = load_csv_rows()
    airports_file = json.load(open(f"{ROOT}/src/data/airports-scheduled.json"))["airports"]
    scheduled = {a[0]: a[4] == 1 for a in airports_file}
    airport_latlng = {a[0]: (a[2], a[3]) for a in airports_file}

    all_slugs = []
    for p in access["parks"]:
        if p["designation"] != "national_park":
            continue  # Padre Island (seashore) excluded, per the original airport-guide-1 task
        all_slugs.extend(EXTRA_SLUGS.get(p["nps_code"], p["slugs"]))

    parks = []
    excluded = []
    needs_review = []
    # pilot-wave-4: place-page-only rows -- the destinations export's own airport and drive time for the
    # needs_review slugs plus Padre Island (a seashore the table does not cover). Never shown by the
    # /airport-to-park table (it reads "parks" only); the place page already shows this same stored airport.
    page_only = []
    for slug in list(NEEDS_REVIEW_EXPLICIT) + PAGE_ONLY_EXTRA:
        r = csv_rows.get(slug) or PAGE_ONLY_DB.get(slug)
        if r:
            page_only.append({"slug": slug, "airport": {"iata": r["airport_iata"], "name": r["airport_name"], "minutes": int(r["drive_minutes"]), "source": "site_database", "distance_km": float(r["drive_km"])}, "note": None})

    for slug in all_slugs:
        if slug in EXCLUDED:
            excluded.append({"slug": slug, "reason": EXCLUDED[slug]})
            continue
        if slug in NEEDS_REVIEW_EXPLICIT:
            needs_review.append({"slug": slug, "reason": NEEDS_REVIEW_EXPLICIT[slug]})
            continue
        csv_row = csv_rows.get(slug)
        if slug in OVERRIDES:
            iata, name, minutes = OVERRIDES[slug]
            # distance_km here is a straight-line approximation (park's own stored coordinate -> the
            # override airport's coordinate), used only by the plausibility guard test, not displayed.
            distance_km = None
            if csv_row and iata in airport_latlng:
                park_latlng = (float(csv_row["park_lat"]), float(csv_row["park_lng"]))
                distance_km = round(haversine_km(park_latlng, airport_latlng[iata]), 1)
            parks.append({
                "slug": slug,
                "airport": {"iata": iata, "name": name, "minutes": minutes, "source": "editorial_estimate_2026-12-13", "distance_km": distance_km},
                "note": NOTES.get(slug),
            })
            continue
        if not csv_row:
            needs_review.append({"slug": slug, "reason": "no row in the destinations export"})
            continue
        code = csv_row["airport_iata"]
        if not scheduled.get(code):
            needs_review.append({"slug": slug, "reason": f"DB airport {code} is not flagged as scheduled commercial service in airports-scheduled.json"})
            continue
        parks.append({
            "slug": slug,
            # distance_km is the DB's own drive_km (a real road distance, not a straight line) -- a better
            # plausibility check than haversine for a row the DB already measured by road.
            "airport": {"iata": code, "name": csv_row["airport_name"], "minutes": int(csv_row["drive_minutes"]), "source": "site_database", "distance_km": float(csv_row["drive_km"])},
            "note": NOTES.get(slug),
        })

    out = {
        "generated": date.today().isoformat(),
        "method": (
            "Per-slug airport and drive_minutes come from one of three sources, recorded per row: "
            "'site_database' (public.destinations, a Supabase export committed as "
            "destinations-drive-export-2026-12-13.csv -- the table has no column recording how this number "
            "was produced, so this is site data of unknown provenance, not a verified fact); "
            "'editorial_estimate_2026-12-13' (this task's own typical-drive-time estimate for 9 slugs where "
            "the DB row was missing or looked wrong); or the slug is excluded (no road) or held in "
            "needs_review (a data-quality concern, listed in the audit report, not shown on the page). "
            "The display band (-15%/+25%, rounded to 30 minutes, long-haul phrasing) is computed from the "
            "single `minutes` value here by src/lib/data/airportPark.ts, not stored in this file. Each "
            "row's distance_km is only for the plausibility-guard test (site_database: the DB's own "
            "drive_km, a real road distance; editorial_estimate: a straight-line approximation from the "
            "park's stored coordinate to the override airport) -- never shown on the page."
        ),
        "parks": parks,
        "excluded": excluded,
        "needs_review": needs_review,
        "page_only": page_only,
    }
    with open(f"{ROOT}/src/data/airport-park.json", "w") as f:
        json.dump(out, f, indent=1, ensure_ascii=False)
    print(f"parks: {len(parks)}, excluded: {len(excluded)}, needs_review: {len(needs_review)}")
    for n in needs_review:
        print(" - needs_review:", n["slug"], "--", n["reason"])
    for n in excluded:
        print(" - excluded:", n["slug"])


if __name__ == "__main__":
    main()

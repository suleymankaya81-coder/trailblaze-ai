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
  - PAGE_ONLY_NPS: airport, official road miles and (only where NPS states one) minutes from the park's own
    nps.gov directions page, corrected on 2026-12-16. These feed place pages, not the airport table.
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

# Owner-approved NPS corrections, read from each park's directions page on 2026-12-16. A null minute value
# is deliberate: NPS gives road miles but no drive time. `note` is the exact endpoint named by NPS.
PAGE_ONLY_NPS = {
    "great-basin-national-park": {
        "airport_iata": "SLC", "airport_name": "Salt Lake City International Airport",
        "drive_minutes": None, "drive_miles": 234, "drive_km": None,
        "source_url": "https://www.nps.gov/grba/planyourvisit/directions.htm",
        "note": "Great Basin National Park",
    },
    "petrified-forest-national-park": {
        "airport_iata": "ABQ", "airport_name": "Albuquerque International Sunport",
        "drive_minutes": None, "drive_miles": 204, "drive_km": None,
        "source_url": "https://www.nps.gov/pefo/planyourvisit/directions.htm",
        "note": "I-40 Exit 311",
    },
    "wrangell-st-elias-national-park": {
        "airport_iata": "ANC", "airport_name": "Ted Stevens Anchorage International Airport",
        "drive_minutes": None, "drive_miles": 200, "drive_km": None,
        "source_url": "https://www.nps.gov/wrst/planyourvisit/directions.htm",
        "note": "Wrangell-St. Elias Visitor Center",
    },
    "padre-island-national-seashore": {
        "airport_iata": "CRP", "airport_name": "Corpus Christi International Airport",
        "drive_minutes": 45, "drive_miles": 38, "drive_km": 61.0,
        "source_url": "https://www.nps.gov/pais/planyourvisit/directions.htm",
        "note": "Malaquite Visitor Center",
    },
}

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
    # Place-page-only NPS corrections. Never shown by /airport-to-park (which reads "parks" only): three
    # rows have official miles but no official minutes, and Padre Island is a seashore outside that table.
    page_only = []
    for slug, r in PAGE_ONLY_NPS.items():
        page_only.append({
            "slug": slug,
            "airport": {
                "iata": r["airport_iata"], "name": r["airport_name"], "minutes": r["drive_minutes"],
                "source": "nps_directions_2026-12-16", "distance_km": r["drive_km"],
                "distance_miles": r["drive_miles"], "source_url": r["source_url"], "retrieved_on": "2026-12-16",
            },
            "note": r["note"],
        })

    for slug in all_slugs:
        if slug in EXCLUDED:
            excluded.append({"slug": slug, "reason": EXCLUDED[slug]})
            continue
        if slug in PAGE_ONLY_NPS:
            continue  # corrected from NPS; emitted in page_only, not the time-based airport table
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
            "Per-slug airport and drive_minutes come from recorded sources: 'site_database' "
            "(public.destinations, a committed export of unknown provenance); 'editorial_estimate_2026-12-13' "
            "(this task's typical-drive-time estimate for 9 slugs); or 'nps_directions_2026-12-16' for four "
            "page-only corrections read from each park's official directions page. NPS rows with minutes=null "
            "display only their official distance_miles and source_url; no replacement drive time is estimated. "
            "Other slugs are excluded (no road) or held in needs_review. The table's display band (-15%/+25%, "
            "rounded to 30 minutes, long-haul phrasing) is computed from minutes by airportPark.ts. distance_km "
            "is only for the plausibility-guard test and is never shown; official page-only rows display miles."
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

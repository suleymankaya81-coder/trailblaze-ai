#!/usr/bin/env python3
"""
airport-guide-1 / airport-guide-1-fix: builds src/data/airport-park.json from data already in the repo --
no web lookup, no values recalled from training knowledge. Two real, stored coordinates feed every number
here:

  - this park's own location: the place's own stored coordinate (the same point used to build this
    destination's climate averages -- the closest thing the repo has to "where this park is", and, unlike
    the route-point centroid used by the first version of this script, not biased toward wherever the
    stored scenic route happens to start).
  - each candidate airport's location: src/data/airports-scheduled.json (OurAirports, scheduled-service
    flag only -- see AGENTS.md "Arrival airports").

The first version of this script used the centroid of the park's src/data/routes.json points as "the
park's location". Those routes start at the airport the route was drawn from, so the centroid sat close to
the airport itself and produced drive times that were far too low. This version uses the park's own
stored coordinate instead.

The drive estimate is a *computed band*, not a stored real drive time (the repo has none for US national
parks -- see scripts/audits/airport-guide-1/report.md "STEP 1 audit" for why):
  road_km   = great_circle_km * ROAD_FACTOR   (roads are never a straight line)
  minutes   = road_km / AVG_KMH * 60           (a single, disclosed constant speed)
  band      = [minutes * (1 - LOW_PCT), minutes * (1 + HIGH_PCT)], rounded to the nearest BAND_STEP_MIN
A park/airport pair more than LONG_HAUL_KM apart (great-circle) is marked long_haul=true so the page shows
an open-ended "more than N hours" phrase instead of a tight band -- a single constant-speed model is least
reliable over a long, mixed-road trip. Every row is written with estimate=true. A calibration test
(src/test/airportToPark.test.ts) checks this method's band midpoint against ~13 real-world drive times for
well-known park/airport pairs and lists any miss in the audit report rather than hand-tuning the constants
to fit them.

Run: python3 scripts/airport-park/build_airport_park.py
"""
import json
import math
from datetime import date

ROOT = __file__.rsplit("/scripts/", 1)[0]
ROAD_FACTOR = 1.35  # a straight line underestimates real road distance; disclosed, not tuned per park
AVG_KMH = 75.0  # a single, disclosed constant; see report.md for why this value
LOW_PCT = 0.15
HIGH_PCT = 0.25
BAND_STEP_MIN = 30
LONG_HAUL_KM = 300.0  # beyond this, show an open-ended band instead of a tight one
MAX_RADIUS_KM = 400.0  # matches the existing arrivalService() cap in airports.server.ts
MAX_AIRPORTS = 3

EXTRA_SLUGS = {"seki": ["kings-canyon-national-park", "sequoia-national-park"]}

# airport-guide-1: a straight-line "drive" estimate is actively misleading for a park with no road
# connection at all -- the park has no road for a visitor to drive on, by air taxi/floatplane/ferry only.
# Each entry is sourced from this repo's own scripts/content-pipeline/travel-content/<slug>.json
# (NPS-derived reservation/plan text), quoted in full in scripts/audits/airport-guide-1/report.md.
# This is a narrow, task-scoped list kept here, not a change to the shared destination-access.json.
NON_ROAD_PARKS = {
    "chis": "Channel Islands: all 5 islands are reached only by boat or small plane from the mainland; no island has any road connection.",
    "drto": "Dry Tortugas: \"Reach the park by reserved concession ferry or seaplane, private vessel, or permitted tour operator.\"",
    "gaar": "Gates of the Arctic: \"Commercial air taxis and private lodges require independent bookings... [no road]\"",
    "glba": "Glacier Bay: \"visitors arriving by air or ferry only need to coordinate their stay at Bartlett Cove or Gustavus.\"",
    "isro": "Isle Royale: \"one for transportation (ferry or seaplane)...\"",
    "katm": "Katmai: \"Walking only within Brooks Camp; floatplane arrival from King Salmon is required.\"",
    "lacl": "Lake Clark: \"There is no road connection to Lake Clark; arrange suitable air or boat access...\"",
}

# airport-guide-1-fix: our stored scheduled-service flag is a public dataset snapshot and is, in these two
# cases, stale -- both fields show scheduled=1 but no longer have regularly scheduled commercial passenger
# service (named by the task author, not looked up here). Reported in full in report.md; the rest of the
# per-park airport list is printed below for manual review rather than hand-excluding more codes from memory.
EXCLUDED_AIRPORTS = {
    "TIW": "Tacoma Narrows Airport -- no longer has regularly scheduled commercial passenger service",
    "OLM": "Olympia Regional Airport -- no longer has regularly scheduled commercial passenger service",
}


def haversine_km(a, b):
    lat1, lng1 = a
    lat2, lng2 = b
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def round_step(minutes, step=BAND_STEP_MIN):
    return max(step, int(round(minutes / step)) * step)


def drive_band(distance_km):
    road_km = distance_km * ROAD_FACTOR
    minutes = road_km / AVG_KMH * 60
    low = round_step(minutes * (1 - LOW_PCT))
    high = round_step(minutes * (1 + HIGH_PCT))
    if high <= low:
        high = low + BAND_STEP_MIN
    return low, high


def main():
    access = json.load(open(f"{ROOT}/src/data/access-rules.json"))
    climate = json.load(open(f"{ROOT}/src/data/climate.json"))["places"]
    airports_file = json.load(open(f"{ROOT}/src/data/airports-scheduled.json"))
    airports_retrieved = airports_file["retrieved"]
    scheduled = [
        a for a in airports_file["airports"]
        if a[4] == 1 and "Seaplane" not in a[1] and a[0] not in EXCLUDED_AIRPORTS
    ]

    parks = []
    needs_data = []
    audit_list = []  # for the report: every park -> the airports we kept, nearest first
    for p in access["parks"]:
        if p["designation"] != "national_park":
            continue  # Padre Island (seashore) excluded, per task instructions
        slugs = EXTRA_SLUGS.get(p["nps_code"], p["slugs"])
        if p["nps_code"] in NON_ROAD_PARKS:
            needs_data.append({"nps_code": p["nps_code"], "slugs": slugs, "missing": f"not reachable by road (fly-in/boat only) -- {NON_ROAD_PARKS[p['nps_code']]}"})
            continue
        place = climate.get(slugs[0]) or next((climate.get(s) for s in slugs if climate.get(s)), None)
        if not place:
            needs_data.append({"nps_code": p["nps_code"], "slugs": slugs, "missing": "no stored place coordinate (climate data) for this park's slug(s)"})
            continue
        park_latlng = (place["lat"], place["lng"])

        candidates = []
        for a in scheduled:
            code, name, lat, lng, _ = a
            d = haversine_km(park_latlng, (lat, lng))
            if d <= MAX_RADIUS_KM:
                candidates.append((d, code, name))
        candidates.sort()
        top = candidates[:MAX_AIRPORTS]
        if not top:
            needs_data.append({"nps_code": p["nps_code"], "slugs": slugs, "missing": f"no scheduled-service airport within {int(MAX_RADIUS_KM)} km of our stored place coordinate"})
            continue

        airport_rows = []
        for d, code, name in top:
            low, high = drive_band(d)
            airport_rows.append({
                "iata": code,
                "name": name,
                "distance_km": round(d, 1),
                "drive_band_minutes": [low, high],
                "long_haul": d > LONG_HAUL_KM,
                "basis": "our stored place coordinates",
                "estimate": True,
            })
        parks.append({"nps_code": p["nps_code"], "slugs": slugs, "airports": airport_rows})
        audit_list.append((p["nps_code"], [(r["iata"], r["name"], r["distance_km"]) for r in airport_rows]))

    out = {
        "generated": date.today().isoformat(),
        "method": (
            f"Park location = this place's own stored coordinate (the same point its climate averages "
            f"are built from). Airport location/scheduled-service flag = src/data/airports-scheduled.json "
            f"(OurAirports, retrieved {airports_retrieved}); seaplane bases and two codes with a stale "
            f"scheduled-service flag ({', '.join(sorted(EXCLUDED_AIRPORTS))}) are excluded (see report.md). "
            f"road_km = great_circle_km * {ROAD_FACTOR}; minutes = road_km / {AVG_KMH} km/h * 60. "
            f"drive_band_minutes = [minutes * {1 - LOW_PCT}, minutes * {1 + HIGH_PCT}], rounded to the "
            f"nearest {BAND_STEP_MIN} minutes (never below {BAND_STEP_MIN}). A pair more than {int(LONG_HAUL_KM)} km "
            f"apart (great-circle) is marked long_haul=true so the page shows an open-ended band instead "
            f"of a tight one. Every row is an estimate (estimate=true), not a stored real drive time -- "
            f"the repo has none for US national parks. Up to {MAX_AIRPORTS} airports within "
            f"{int(MAX_RADIUS_KM)} km, nearest first. Parks with no road connection at all (fly-in/boat "
            f"only, see NON_ROAD_PARKS in this script) are excluded, not estimated."
        ),
        "parks": parks,
        "needs_data": needs_data,
    }
    with open(f"{ROOT}/src/data/airport-park.json", "w") as f:
        json.dump(out, f, indent=1, ensure_ascii=False)
    print(f"parks with data: {len(parks)}, needs_data: {len(needs_data)}")
    for n in needs_data:
        print(" -", n["nps_code"], n["missing"])
    print()
    print("full park -> airport list (for review):")
    for code, rows in audit_list:
        print(" ", code, rows)


if __name__ == "__main__":
    main()

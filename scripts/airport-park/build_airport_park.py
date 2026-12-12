#!/usr/bin/env python3
"""
airport-guide-1: builds src/data/airport-park.json from data already in the repo -- no web lookup, no
values recalled from training knowledge. Two real, stored coordinates feed every number here:

  - this park's own location: the centroid of its src/data/routes.json points (the stored driving route
    used for the interactive map; the closest thing the repo has to "where this park is").
  - each candidate airport's location: src/data/airports-scheduled.json (OurAirports, scheduled-service
    flag only -- see AGENTS.md "Arrival airports").

approx_drive_minutes is a *computed estimate*, not a stored real drive time (the repo has none for US
national parks -- see scripts/audits/airport-guide-1/report.md "STEP 1 audit" for why): great-circle
distance_km converted to minutes at a single, disclosed constant speed (AVG_KMH), rounded to the nearest
15 minutes. Every row is written with estimate=true and a plausibility test checks distance_km/minutes
stays within a believable band.

Run: python3 scripts/airport-park/build_airport_park.py
"""
import json
import math
from datetime import date, timezone, datetime

ROOT = __file__.rsplit("/scripts/", 1)[0]
AVG_KMH = 70.0  # a single, disclosed constant; see report.md for why this value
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


def haversine_km(a, b):
    lat1, lng1 = a
    lat2, lng2 = b
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def round_to_15(minutes):
    return max(15, int(round(minutes / 15.0) * 15))  # never claim a 0-minute drive


def main():
    access = json.load(open(f"{ROOT}/src/data/access-rules.json"))
    routes = json.load(open(f"{ROOT}/src/data/routes.json"))
    airports_file = json.load(open(f"{ROOT}/src/data/airports-scheduled.json"))
    airports_retrieved = airports_file["retrieved"]
    scheduled = [a for a in airports_file["airports"] if a[4] == 1]

    parks = []
    needs_data = []
    for p in access["parks"]:
        if p["designation"] != "national_park":
            continue  # Padre Island (seashore) excluded, per task instructions
        slugs = EXTRA_SLUGS.get(p["nps_code"], p["slugs"])
        if p["nps_code"] in NON_ROAD_PARKS:
            needs_data.append({"nps_code": p["nps_code"], "slugs": slugs, "missing": f"not reachable by road (fly-in/boat only) -- {NON_ROAD_PARKS[p['nps_code']]}"})
            continue
        pts = routes.get(slugs[0]) or next((routes.get(s) for s in slugs if routes.get(s)), None)
        if not pts:
            needs_data.append({"nps_code": p["nps_code"], "slugs": slugs, "missing": "no src/data/routes.json entry for this park's slug(s)"})
            continue
        lngs = [pt[0] for pt in pts]
        lats = [pt[1] for pt in pts]
        park_latlng = (sum(lats) / len(lats), sum(lngs) / len(lngs))

        candidates = []
        for a in scheduled:
            code, name, lat, lng, _ = a
            d = haversine_km(park_latlng, (lat, lng))
            if d <= MAX_RADIUS_KM:
                candidates.append((d, code, name))
        candidates.sort()
        top = candidates[:MAX_AIRPORTS]
        if not top:
            needs_data.append({"nps_code": p["nps_code"], "slugs": slugs, "missing": f"no scheduled-service airport within {int(MAX_RADIUS_KM)} km of our stored route centroid"})
            continue

        airport_rows = []
        for d, code, name in top:
            minutes = round_to_15(d / AVG_KMH * 60)
            airport_rows.append({
                "iata": code,
                "name": name,
                "distance_km": round(d, 1),
                "approx_drive_minutes": minutes,
                "basis": "our route data",
                "estimate": True,
            })
        parks.append({"nps_code": p["nps_code"], "slugs": slugs, "airports": airport_rows})

    out = {
        "generated": date.today().isoformat(),
        "method": (
            f"Park location = centroid of src/data/routes.json's stored route points for the park's slug. "
            f"Airport location/scheduled-service flag = src/data/airports-scheduled.json (OurAirports, "
            f"retrieved {airports_retrieved}). "
            f"approx_drive_minutes = great-circle distance_km converted at a constant {AVG_KMH} km/h, "
            f"rounded to the nearest 15 minutes. Every row is an estimate (estimate=true), not a stored "
            f"real drive time -- the repo has none for US national parks. Up to {MAX_AIRPORTS} airports "
            f"within {int(MAX_RADIUS_KM)} km, nearest first. A minimum of 15 minutes is always shown "
            f"(a drive is never claimed to take 0 minutes). Parks with no road connection at all "
            f"(fly-in/boat only, see NON_ROAD_PARKS in this script) are excluded, not estimated."
        ),
        "parks": parks,
        "needs_data": needs_data,
    }
    with open(f"{ROOT}/src/data/airport-park.json", "w") as f:
        json.dump(out, f, indent=1, ensure_ascii=False)
    print(f"parks with data: {len(parks)}, needs_data: {len(needs_data)}")
    for n in needs_data:
        print(" -", n["nps_code"], n["missing"])


if __name__ == "__main__":
    main()

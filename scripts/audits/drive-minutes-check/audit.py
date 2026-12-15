#!/usr/bin/env python3
"""
drive-minutes-check: read-only audit of every row in src/data/airport-park.json against
scripts/airport-park/destinations-drive-export-2026-12-13.csv. For each of the 51 rows (42
site_database + 9 editorial_estimate), computes the straight-line (haversine) distance between the
park's stored coordinate and the airport actually used by the row, and the implied average speed
(straight_line_km / hours). Flags any row whose implied speed falls outside 35-110 km/h -- too fast to be
a real road distance, or too slow to be a sane direct route. Never writes to airport-park.json; this is
an audit only. Run: python3 scripts/audits/drive-minutes-check/audit.py
"""
import csv
import json
import math

ROOT = __file__.rsplit("/scripts/", 1)[0]
CSV_PATH = f"{ROOT}/scripts/airport-park/destinations-drive-export-2026-12-13.csv"
AIRPORT_PARK_PATH = f"{ROOT}/src/data/airport-park.json"
AIRPORTS_SCHEDULED_PATH = f"{ROOT}/src/data/airports-scheduled.json"

SPEED_MIN_KMH = 35
SPEED_MAX_KMH = 110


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
    csv_rows = load_csv_rows()
    airport_park = json.load(open(AIRPORT_PARK_PATH))
    airports_file = json.load(open(AIRPORTS_SCHEDULED_PATH))["airports"]
    airport_latlng = {a[0]: (a[2], a[3]) for a in airports_file}

    results = []
    for p in airport_park["parks"]:
        slug = p["slug"]
        src = p["airport"]["source"]
        iata = p["airport"]["iata"]
        minutes = p["airport"]["minutes"]
        csv_row = csv_rows.get(slug)

        if src == "site_database":
            # The CSV's own park/airport coordinates and drive figures, used as-is by the live row.
            park_latlng = (float(csv_row["park_lat"]), float(csv_row["park_lng"]))
            arpt_latlng = (float(csv_row["airport_lat"]), float(csv_row["airport_lng"]))
            drive_km = float(csv_row["drive_km"])
            drive_miles = float(csv_row["drive_miles"])
        else:
            # editorial_estimate: the row's airport differs from the CSV's own (superseded) airport_iata.
            # Park coordinate still comes from the CSV (same place, just a different chosen airport).
            park_latlng = (float(csv_row["park_lat"]), float(csv_row["park_lng"])) if csv_row else None
            arpt_latlng = airport_latlng.get(iata)
            drive_km = None
            drive_miles = None

        straight_km = round(haversine_km(park_latlng, arpt_latlng), 1) if park_latlng and arpt_latlng else None
        hours = minutes / 60.0
        implied_speed = round(straight_km / hours, 1) if straight_km is not None and hours > 0 else None
        road_speed = round(drive_km / hours, 1) if drive_km is not None and hours > 0 else None

        flag = None
        if implied_speed is not None:
            if implied_speed > SPEED_MAX_KMH:
                flag = f"implied speed {implied_speed} km/h > {SPEED_MAX_KMH} (too fast for straight-line distance)"
            elif implied_speed < SPEED_MIN_KMH:
                flag = f"implied speed {implied_speed} km/h < {SPEED_MIN_KMH} (too slow even for a direct route)"

        results.append({
            "slug": slug, "source": src, "iata": iata, "airport_name": p["airport"]["name"],
            "minutes": minutes,
            "park_latlng": park_latlng, "airport_latlng": arpt_latlng,
            "csv_drive_km": drive_km, "csv_drive_miles": drive_miles,
            "straight_line_km": straight_km, "implied_speed_kmh": implied_speed, "road_speed_kmh": road_speed,
            "note": p.get("note"),
            "flag": flag,
        })

    results.sort(key=lambda r: r["slug"])
    outliers = [r for r in results if r["flag"]]

    out = {"results": results, "outliers": outliers, "speed_band": [SPEED_MIN_KMH, SPEED_MAX_KMH]}
    with open(f"{ROOT}/scripts/audits/drive-minutes-check/dump.json", "w") as f:
        json.dump(out, f, indent=1)

    print(f"rows checked: {len(results)}, outliers: {len(outliers)}")
    for r in outliers:
        print(f" - {r['slug']} ({r['source']}): {r['iata']} {r['minutes']}min, straight-line {r['straight_line_km']}km -> {r['implied_speed_kmh']} km/h -- {r['flag']}")


if __name__ == "__main__":
    main()

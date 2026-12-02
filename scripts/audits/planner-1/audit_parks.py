#!/usr/bin/env python3
"""planner-1 Part A1: per-country counts and review flags for published national_park rows (from fetch_rows.py JSON)."""
import csv, json, re, sys
from collections import Counter
rows = json.load(open(sys.argv[1]))
out = sys.argv[2]
DESIGNATION = re.compile(r"national park|nationalpark|parc national|parco nazionale|parque nacional|nationaal park|kansallispuisto|nasjonalpark|park narodowy|národný park|národní park|nemzeti park|parcul na[tț]ional|nacionalni park|εθνικό πάρκο", re.I)
np = [r for r in rows if r["destination_type"] == "national_park"]
with open(f"{out}/national_parks.csv", "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["slug", "name", "country_code", "region", "name_without_designation", "missing_hero", "missing_coordinates"])
    for r in sorted(np, key=lambda r: (r["country_code"] or "", r["name"])):
        w.writerow([r["slug"], r["name"], r["country_code"], r.get("region") or "", int(not DESIGNATION.search(r["name"])), int(not r.get("hero_image")), int(r.get("lat") is None or r.get("lng") is None)])
c = Counter(r["country_code"] for r in np)
with open(f"{out}/national_parks_by_country.csv", "w", newline="") as f:
    w = csv.writer(f); w.writerow(["country_code", "parks", "name_without_designation"])
    for k, n in c.most_common():
        w.writerow([k, n, sum(1 for r in np if r["country_code"] == k and not DESIGNATION.search(r["name"]))])
nod = [r for r in np if not DESIGNATION.search(r["name"])]
print(json.dumps({"published": len(rows), "national_parks": len(np), "countries": len(c), "name_without_designation": len(nod),
                  "missing_hero": sum(1 for r in np if not r.get("hero_image")), "missing_coordinates": sum(1 for r in np if r.get("lat") is None or r.get("lng") is None),
                  "by_country_without_designation": Counter(r["country_code"] for r in nod).most_common()}, indent=1))

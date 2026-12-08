"""Build classification_preview.csv.

The task asks to match our 653 published "national_park"-kind rows against an official
designation (NPS, Parks Canada place type, CAPAD TYPE+IUCN, EEA IUCN II, Natural England National
Parks, DOC) and give a verdict. This could not be done for a single row, for two independent
reasons, both explained in report.md:

1. Every one of the 6 sources' hosts was blocked this run (see sources.json) -- there is no live
   designation data to match against, for any country.
2. The 653 figure is a live-DB fact this offline session cannot reproduce or audit. Of this
   repo's locally-committed catalog.json files (which do carry a "kind" field), only 114 rows are
   tagged "national_park" (DACH 23, UK 15, south-europe 65, France 11; Canada's catalog has no
   "kind" field at all -- its 0 is not a real zero, it's a missing field, handled below with a
   clearly-labeled slug-name heuristic). The US (500 published places, no committed catalog.json)
   and every Nordic/Benelux/Baltic/Balkan country added since are not locally enumerable by kind
   at all in this session.

So every row below gets verdict UNVERIFIABLE, and the "enumerated_locally" column says whether
this script could even identify the row as a national park candidate, separately from whether its
designation could be confirmed (it couldn't, for anything, this run).
"""
import csv
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).parent

CATALOGS_WITH_KIND = ["dach/catalog.json", "uk/catalog.json", "south-europe/catalog.json", "france/catalog.json"]


def main():
    rows = []
    for rel in CATALOGS_WITH_KIND:
        for r in json.loads((ROOT / "scripts/content-pipeline" / rel).read_text()):
            if r.get("kind") == "national_park":
                rows.append({"slug": r["slug"], "name": r["name"], "country": r["country"], "region": r.get("region", ""),
                             "enumerated_via": "catalog kind field", "catalog": rel})

    canada = json.loads((ROOT / "scripts/content-pipeline/canada/catalog.json").read_text())
    for r in canada:
        if re.search(r"national park", r.get("name", ""), re.I):
            rows.append({"slug": r["slug"], "name": r["name"], "country": r["country"], "region": r.get("region", ""),
                         "enumerated_via": "HEURISTIC: name contains 'national park' (catalog has no kind field)", "catalog": "canada/catalog.json"})

    with (OUT / "classification_preview.csv").open("w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["slug", "name", "country", "region", "enumerated_via", "catalog_source", "official_designation_source_checked", "verdict", "reason"])
        for r in sorted(rows, key=lambda r: (r["country"], r["slug"])):
            w.writerow([r["slug"], r["name"], r["country"], r["region"], r["enumerated_via"], r["catalog"],
                        "none -- all 6 sources' hosts blocked this run", "UNVERIFIABLE",
                        "No live source data reachable; see sources.json and report.md. This row was NOT confirmed OR disconfirmed as an official national park -- absence of a match is not evidence either way."])
        w.writerow(["", "", "", "", "", "", "", "NOT_ENUMERATED", "US (500 published places) and every country added without a committed catalog.json with a kind field are not locally enumerable by kind in this session; the task's stated total of 653 national_park rows cannot be reproduced or audited offline. Needs a live DB read."])

    print(f"wrote {len(rows)} locally-enumerated candidate rows (of a stated 653 total) to classification_preview.csv")


if __name__ == "__main__":
    main()

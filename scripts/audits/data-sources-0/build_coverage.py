"""Build coverage.csv: for each published place (from the local destination-geo.json -- no live
network access was possible this run, see report.md), which official source COULD in principle
supply each fact type, based on documented country scope only. Every value here is
"YES_DOCUMENTED" / "NO" / "UNCONFIRMED" (never a live-verified "YES") because no source's host was
reachable this run. Coverage is identical for every place in the same country (we have no
place-level signal to differentiate), which is itself a limitation worth stating plainly rather
than papering over with invented per-place detail.
"""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
geo = json.loads((ROOT / "src/data/destination-geo.json").read_text())

# source_id -> (designation, boundary, trails, facilities, alerts, images), per sources.json's documentation
CAP = {
    "nps": ("YES_DOCUMENTED", "UNCONFIRMED", "NO", "YES_DOCUMENTED", "YES_DOCUMENTED", "YES_DOCUMENTED_UNRELIABLE_CREDIT"),
    "parks_canada": ("YES_DOCUMENTED_NO_API_FOUND", "UNCONFIRMED", "YES_DOCUMENTED", "UNCONFIRMED", "NO", "NO"),
    "natural_england": ("YES_DOCUMENTED", "YES_DOCUMENTED", "YES_DOCUMENTED", "NO", "NO", "NO"),
    "eea_cdda": ("YES_DOCUMENTED", "YES_DOCUMENTED", "NO", "NO", "NO", "NO"),
    "capad_au": ("YES_DOCUMENTED", "YES_DOCUMENTED", "NO", "NO", "NO", "NO"),
    "nz_doc": ("UNCONFIRMED", "UNCONFIRMED", "YES_DOCUMENTED", "YES_DOCUMENTED", "UNCONFIRMED", "UNCONFIRMED"),
    "none": ("NO", "NO", "NO", "NO", "NO", "NO"),
}

COUNTRY_SOURCE = {
    "us": "nps", "ca": "parks_canada", "gb": "natural_england", "au": "capad_au", "nz": "nz_doc",
}
# EEA member/cooperating states with reasonably solid documented CDDA presence (per general EEA
# membership, NOT per-country-confirmed in this pass -- see report.md open question on gaps).
EEA_LIKELY = {"de", "at", "ch", "it", "es", "fr", "pt", "gr", "nl", "no", "is", "se", "fi", "dk",
              "pl", "sk", "ro", "hr", "bg", "si", "cz", "hu", "lt", "lv", "lu", "mt", "cy", "be"}
# Flagged by the task itself (or structurally similar: Balkan "cooperating countries") as uncertain.
EEA_UNCERTAIN = {"ee", "ie", "ba", "mk", "me", "al", "rs"}

for v in geo.values():
    pass  # geo values are "country/region"


def source_for(country, region):
    if country == "gb":
        # "Natural England" covers England ONLY -- Wales (Natural Resources Wales), Scotland
        # (NatureScot) and Northern Ireland (NIEA/DAERA) are different bodies, not in this task's
        # scope at all. Conflating "gb" with "England" would have been a real, silent error here.
        if region == "england":
            return "natural_england", "country-specific national source (England only)"
        return "none", f"Natural England covers England only; this place is in {region} (different body: Natural Resources Wales / NatureScot / NIEA, none in scope for this task)"
    if country in COUNTRY_SOURCE:
        return COUNTRY_SOURCE[country], "country-specific national source"
    if country in EEA_LIKELY:
        return "eea_cdda", "EEA member, documented CDDA coverage assumed -- NOT individually confirmed"
    if country in EEA_UNCERTAIN:
        return "eea_cdda", "EEA cooperating/edge country -- coverage gap flagged as an OPEN QUESTION, not confirmed either way"
    return "none", "no mapped official source for this country in this pass"


def main():
    out_path = Path(__file__).parent / "coverage.csv"
    with out_path.open("w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["slug", "country", "mapped_source", "mapping_note", "designation_check", "boundary", "trails", "facilities", "alerts", "images", "live_verified"])
        for slug, v in sorted(geo.items()):
            country, region = v.split("/")
            source, note = source_for(country, region)
            cap = CAP[source]
            w.writerow([slug, country, source, note, *cap, "no"])
    print(f"wrote {out_path} with {len(geo)} rows")


if __name__ == "__main__":
    main()

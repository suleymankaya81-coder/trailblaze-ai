#!/usr/bin/env python3
"""Builds src/data/vehicle-price-benchmarks.json (country vehicle price benchmarks, US$ per day).

Cars: KAYAK country pages (kayak.com, US$): car = "On average a rental car in <country> costs $N per day",
SUV = "SUV rentals in <country> typically cost around $N per day". Snapshot parsed from the fetched pages is
kept beside this script. Campervans: Motorhome Republic Price Index (AU/NZ only), lowest city's typical
2-berth daily price, converted with the Federal Reserve H.10 noon rate. A country or vehicle without a
source gets no entry: the site then shows "Check for price". US and Canada keep their own tables.
"""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
RETRIEVED = "2026-12-16"
NAMES = {"it": "Italy", "nl": "the Netherlands", "de": "Germany", "es": "Spain", "au": "Australia", "gb": "the United Kingdom",
  "no": "Norway", "ie": "Ireland", "is": "Iceland", "fr": "France", "fi": "Finland", "se": "Sweden", "at": "Austria",
  "ch": "Switzerland", "pl": "Poland", "nz": "New Zealand", "sk": "Slovakia", "dk": "Denmark", "ee": "Estonia", "gr": "Greece",
  "pt": "Portugal", "be": "Belgium", "ba": "Bosnia and Herzegovina", "ro": "Romania", "hr": "Croatia", "mk": "North Macedonia",
  "bg": "Bulgaria", "si": "Slovenia", "cz": "the Czech Republic", "hu": "Hungary", "al": "Albania", "rs": "Serbia",
  "lt": "Lithuania", "me": "Montenegro", "lv": "Latvia", "mt": "Malta", "lu": "Luxembourg", "cy": "Cyprus"}
# Motorhome Republic Price Index (published 15 Dec 2026): lowest city median, 2-berth, local currency per day.
MHR_INDEX = "https://www.motorhomerepublic.com/inspiration/campervan-price-index"
RV_LOCAL = {"au": (183, "AUD", "Sydney"), "nz": (212, "NZD", "Christchurch")}
# Federal Reserve H.10, 11 Dec 2026 (US$ per unit).
FX = {"date": "2026-12-11", "source": "https://www.federalreserve.gov/releases/h10/current/", "usdPer": {"AUD": 0.6528, "NZD": 0.5385}}

kayak = json.loads((pathlib.Path(__file__).parent / "kayak-snapshot-2026-12-16.json").read_text())
countries, missing = {}, []
for code, name in NAMES.items():
    k = kayak.get(name)
    entry = {}
    if k and k.get("avg"):
        entry["car"] = k["avg"]
        if k.get("suv"): entry["suv"] = k["suv"]
        entry["carSource"] = f"https://www.kayak.com/{name.replace('the ', '').replace(' ', '-')}-Car-Rentals.{k['id']}.crc.html"
    if code in RV_LOCAL:
        amount, cur, city = RV_LOCAL[code]
        entry["rv"] = round(amount * FX["usdPer"][cur])
        entry["rvLocal"] = {"amount": amount, "currency": cur, "city": city}
        entry["rvSource"] = MHR_INDEX
    if entry: countries[code] = entry
    else: missing.append(code)
out = {"retrieved": RETRIEVED, "currency": "USD", "unit": "day", "fx": FX, "countries": countries, "noSource": missing}
(ROOT / "src/data/vehicle-price-benchmarks.json").write_text(json.dumps(out, indent=1) + "\n")
print(len(countries), "countries;", "no source:", missing)

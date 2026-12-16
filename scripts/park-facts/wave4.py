#!/usr/bin/env python3
"""pilot-wave-4: park-facts files for the last 23 NPS places (no file existed before for any of them).

Writes ONLY src/data/park-facts/<slug>.json for the codes in WAVE4 -- never touches an existing park's file,
coverage.json or snapshot.json (extract.py main() rewrites every park and needs every page in the cache).

Fees: extract.py's fees() (structured NPS fee component / "An entrance pass is not required" sentence). Where the
fees page states free entry in other words, FREE_QUOTES gives the exact sentence; it is stored only when it is an
exact substring of one text block of that page.
Campgrounds: names from the park's own NPS camping page, stored only when the name is an exact substring of that
page. Where the park has no campground a visitor can drive to (or none at all), CAMPING_STATEMENT gives the exact
NPS sentence instead (same substring rule) -> facts["camping_statement"]. Nothing is paraphrased or inferred; a
quote or name that is not on the cached page is reported as a gap and left out.

Usage: python3 scripts/park-facts/fetch.py (pages listed in sources.json) ; python3 scripts/park-facts/wave4.py
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import extract as E  # noqa: E402
from common import load_sources  # noqa: E402

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "src" / "data" / "park-facts"


def nps(code: str, page: str) -> str:
    return f"https://www.nps.gov/{code}/planyourvisit/{page}.htm"


# code -> exact free-entry sentence on the fees page (only where fees() finds neither fee items nor the standard sentence)
FREE_QUOTES = {
    "bisc": "The park has no entrance fees.",
    "noca": "There is no fee to enter North Cascades National Park Service Complex.",
    "wrst": "Wrangell-St. Elias National Park & Preserve is one of the National Park Service sites that does NOT charge an entrance fee.",
    "jeff": "If you wish to browse in the Museum and Visitor Center, there is no entrance fee.",
}
# code -> exact sentence stating what is still paid although entrance is free (fees.paid_extra)
PAID_EXTRA = {
    "jeff": "When park visitors 16 and up buy tram or movie tickets, $3.00 of their ticket price goes to the National Park Service (entrance fee).",
}
# code -> (camping page, [campground names exactly as printed on that page])
CAMPGROUNDS = {
    "chis": ("camping", ["Anacapa Island Campground", "Scorpion Canyon Campground", "Prisoners Harbor Campground", "Water Canyon Campground", "San Miguel Island Campground", "Santa Barbara Island Campground"]),
    "glba": ("campground", ["Bartlett Cove Campground"]),
    "grba": ("campgrounds", ["Lower Lehman Creek Campground", "Upper Lehman Creek Campground", "Wheeler Peak Campground", "Baker Creek Campground", "Grey Cliffs Campground", "Snake Creek Campgrounds"]),
    "havo": ("camp", ["Nāmakanipaio Campground", "Kulanaokuaiki Campground"]),
    "kefj": ("camping", ["Exit Glacier Campground"]),
    "neri": ("camping", ["Stone Cliff Beach", "Army Camp", "Grandview Sandbar", "Glade Creek", "War Ridge/Backus Mountain", "Brooklyn", "Thayer", "Meadow Creek"]),
    "noca": ("camping", ["Newhalem Creek Campground", "Gorge Lake Campground", "Goodell Creek Campground", "Colonial Creek North Campground", "Colonial Creek South Campground"]),
    "pais": ("camping", ["Malaquite Campground", "Bird Island Basin Campground"]),
    "wrst": ("camping-along-the-nabesna-road", ["Kendesnii Campground"]),
}
# code -> (page, exact NPS sentence about camping); shown as a quote, never reworded
CAMPING_STATEMENT = {
    "bisc": ("camping", "There are two campgrounds in the park. Both are located on islands, Elliott Key and Boca Chita Key. The only access to these islands is by boat."),
    "cave": ("eatingsleeping", "Carlsbad Caverns National Park offers no overnight lodging or campgrounds."),
    "cuva": ("camping", "Cuyahoga Valley does not offer camping within the national park."),
    "drto": ("camping", "Campsites at Dry Tortugas are available only on Garden Key, where Fort Jefferson resides."),
    "gaar": ("camping", "There are no designated campsites in Gates of the Arctic National Park and Preserve."),
    "glba": ("campground", "If you plan to visit Glacier Bay with a vehicle, please be aware that the Bartlett Cove campground is a walk in campground, accessible by foot only."),
    "isro": ("camping", "Isle Royale has 36 campgrounds located across the island. Campsites are accessible only by foot or watercraft."),
    "katm": ("brooks-camp", "From June 1 to September 17, the National Park Service operates a visitor center, ranger station, campground, and auditorium with daily ranger-led programs."),
    "kefj": ("camping", "There are no Recreational Vehicle (RV) campsites within Kenai Fjords National Park."),
    "lacl": ("eating-sleeping", "With a few exceptions, visitors may travel and camp where they like in this trail free environment."),
    "pefo": ("camping", "There is no RV, car, or front country camping in the park."),
    "redw": ("camping", "The park has four developed campgrounds managed by California State Parks."),
    "sagu": ("camping", "There are no accommodations for any vehicle camping (including RV)."),
    "voya": ("camping", "All frontcountry and backcountry campsites require travel by boat."),
    "whsa": ("eatingsleeping", "White Sands doesn't offer hotel accommodations or RV/car camping within the park, but there are several campgrounds in the general vicinity of the park, including federal, state, and private options."),
}
WAVE4 = "bisc cave chis cuva drto gaar jeff glba grba havo isro katm kefj lacl neri noca pais pefo redw sagu voya whsa wrst".split()


def norm(s: str) -> str:
    return re.sub(r"\s+", " ", s).strip()


def on_page(p, quote: str) -> bool:
    return any(norm(quote) in norm(t) for _, t in p.blocks)


def build(code: str, park: dict):
    c = E.Collector(code, park["name"])
    facts: dict = {"schema_version": E.SCHEMA_VERSION, "park": {"code": code, "name": park["name"], "nps_url": f"https://www.nps.gov/{code}/"}, "slugs": park["slugs"]}
    fp = c.page(nps(code, "fees"))
    f = E.fees(c, fp) if fp else None
    if not f and fp and code in FREE_QUOTES:
        if on_page(fp, FREE_QUOTES[code]):
            c.gaps = [g for g in c.gaps if g[0] != "fees"]
            f = {"official_url": fp.fact(fp.url, "parsed"), "entries": [], "no_entrance_pass": fp.fact(FREE_QUOTES[code], "verbatim")}
        else:
            c.gap("fees.no_entrance_pass", "configured sentence is not on the fees page")
    if f and code in PAID_EXTRA:
        if on_page(fp, PAID_EXTRA[code]):
            f["paid_extra"] = fp.fact(PAID_EXTRA[code], "verbatim")
        else:
            c.gap("fees.paid_extra", "configured sentence is not on the fees page")
    if f:
        facts["fees"] = f
    facts["reservations"] = []
    cgs = []
    if code in CAMPGROUNDS:
        pg, names = CAMPGROUNDS[code]
        p = c.page(nps(code, pg))
        for name in names:
            if p and on_page(p, name):
                cgs.append({"id": "nps-" + re.sub(r"[^a-z0-9]+", "-", E.norm_name(name).lower()).strip("-"), "name": p.fact(name, "verbatim"), "official_url": p.fact(p.url, "verbatim")})
            else:
                c.gap(f"campground {name}", "name is not on the NPS camping page")
    facts["campgrounds"] = cgs
    if code in CAMPING_STATEMENT:
        pg, quote = CAMPING_STATEMENT[code]
        p = c.page(nps(code, pg))
        if p and on_page(p, quote):
            facts["camping_statement"] = p.fact(quote, "verbatim")
        else:
            c.gap("camping_statement", "configured sentence is not on the NPS page")
    if not cgs and "camping_statement" not in facts:
        c.gap("campgrounds", "no campground name and no camping sentence on the fetched NPS pages")
    facts["access"] = []
    facts["sources"] = [{"url": p.url, "retrieved_on": p.retrieved_on, "sha256": p.meta["sha256"], **({"page_last_updated": p.last_updated} if p.last_updated else {})}
                        for p in sorted(c.pages.values(), key=lambda x: x.url)]
    facts["retrieved_on"] = min(p.retrieved_on for p in c.pages.values())
    return facts, c


def main() -> int:
    sources = load_sources()
    report = {}
    for code in WAVE4:
        park = sources["parks"][code]
        facts, c = build(code, park)
        # A park with no sourced fee fact or no sourced camping fact is held back: no file is written, so
        # nothing half-complete reaches a page (Gateway Arch: no camping sentence on its fetched pages).
        complete = "fees" in facts and (facts["campgrounds"] or "camping_statement" in facts)
        for slug in park["slugs"] if complete else []:
            (OUT / f"{slug}.json").write_text(json.dumps({**facts, "slug": slug}, indent=1, ensure_ascii=False) + "\n", encoding="utf8")
        fees = facts.get("fees")
        report[code] = {"slug": park["slugs"][0], "fees": [f"{e['label']['value']} {e['price']['value']}" for e in fees["entries"]] if fees else None,
                        "free": bool(fees and "no_entrance_pass" in fees), "campgrounds": len(facts["campgrounds"]),
                        "camping_statement": "camping_statement" in facts, "written": bool(complete), "gaps": [f"{a}: {b}" for a, b in c.gaps]}
        print(code, json.dumps(report[code], ensure_ascii=False))
    (HERE / "wave4-report.json").write_text(json.dumps(report, indent=1, ensure_ascii=False) + "\n", encoding="utf8")
    return 0


if __name__ == "__main__":
    sys.exit(main())

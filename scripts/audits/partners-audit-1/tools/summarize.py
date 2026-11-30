#!/usr/bin/env python3
"""Counts outbound links per page family and partner class from the live sample (crawl_outbound.py).

Classification mirrors src/lib/affiliates/partnerRegistry.ts (classifyOutbound): tracked partner links → their
class (A, or B for widgets/frames/scripts); a partner host reached without its tracking → C; dormant hosts → D.
Prints Markdown tables; no tracking values are printed (hosts and partner names only).
"""
from __future__ import annotations

import json
import sys
from collections import Counter, defaultdict
from urllib.parse import parse_qs, urlparse

AWIN = {"22326": "Campspot", "32065": "RoverPass", "111454": "Harvest Hosts", "58007": "ROCKBROS", "126831": "WILDGUARDER",
        "59183": "Jackery", "49127": "Generali Travel Insurance", "99589": "BNESIM", "29649": "Outdooractive"}
TP = {"aviasales": "Aviasales", "airalo": "Airalo", "ektatraveling": "EKTA", "radicalstorage": "Radical Storage", "klook": "Klook",
      "tiqets": "Tiqets", "gocity": "Go City", "bikesbooking": "BikesBooking", "economybookings": "EconomyBookings", "qeeq": "QEEQ"}
DORMANT = {"hipcamp.com": "Hipcamp", "glampinghub.com": "Glamping Hub", "arriveoutdoors.com": "Arrive Outdoors", "koa.com": "KOA"}
EDITORIAL = ("nps.gov", "recreation.gov", "parks.canada.ca", "wikimedia.org", "wikipedia.org", "wikivoyage.org", "creativecommons.org",
             "openstreetmap.org", "google.com", "maps.app.goo.gl", "paidforadvertising.com", "nasa.gov", "ourairports.com")


def classify(href: str, tag: str) -> tuple[str, str]:
    u = urlparse(href)
    host = u.netloc.lower().removeprefix("www.")
    q = parse_qs(u.query)
    if host == "awin1.com":
        return "A", AWIN.get((q.get("awinmid") or [""])[0], "Awin (unmapped advertiser)")
    if host.endswith(".tpm.lv"):
        return "A", TP.get(host.split(".")[0], "Travelpayouts (unmapped)")
    if host.endswith("wildparkroutes.com") and tag == "iframe":
        return "B", "Viator (API frame)" if "/experiences/" in u.path else "own frame"
    for d, name in DORMANT.items():
        if host.endswith(d):
            return "D", name
    if host.endswith("motorhomerepublic.com"):
        return ("A" if "affiliate" in q else "C"), "Motorhome Republic"
    if host.endswith("airportrentals.com"):
        return ("A" if "affiliate" in q else "C"), "Airport Rentals"
    if host.endswith("expedia.com"):
        return ("A" if u.path.startswith("/affiliate") and "camref" in q else "C"), "Expedia"
    if host.endswith("vrbo.com"):
        return ("A" if u.path.startswith("/affiliate") and "camref" in q else "C"), "Vrbo"
    if host.endswith("viator.com"):
        return ("A" if ("pid" in q or "mcid" in q or "medium" in q) else "C"), "Viator"
    if host.endswith("tp-em.com"):
        return "B", "Travelpayouts script"
    if host.endswith("getyourguide.com"):
        return "B", "GetYourGuide"
    for h, name in (("rei.com", "REI"), ("campspot.com", "Campspot"), ("roverpass.com", "RoverPass"), ("harvesthosts.com", "Harvest Hosts"),
                    ("kayak.com", "Kayak (price source)"), ("gorvrentals.com", "GoRVRentals (price source)")):
        if host.endswith(h):
            return "C", name
    if any(host.endswith(e) for e in EDITORIAL):
        return "C", "editorial: " + next(e for e in EDITORIAL if host.endswith(e))
    return "C", "other: " + host


def main(path: str) -> int:
    rows = [json.loads(l) for l in open(path) if l.strip()]
    ok = [r for r in rows if "links" in r]
    fam_pages: Counter = Counter()
    by_fam: dict[str, Counter] = defaultdict(Counter)
    total: Counter = Counter()
    rels: dict[tuple[str, str], Counter] = defaultdict(Counter)
    pages_with: dict[tuple[str, str], set] = defaultdict(set)
    for r in ok:
        fam = r["family"]
        fam_pages[fam] += 1
        for l in r["links"]:
            if l["tag"] == "script" and not ("tp-em.com" in l["href"] or "getyourguide" in l["href"]):
                continue
            cls, name = classify(l["href"], l["tag"])
            if name == "own frame":
                continue
            by_fam[fam][(cls, name)] += 1
            total[(cls, name)] += 1
            rels[(cls, name)][l.get("rel", "")] += 1
            pages_with[(cls, name)].add(r["url"])
    print(f"Pages sampled: {len(ok)} ok, {len(rows) - len(ok)} failed; languages: {dict(Counter(r.get('lang') for r in ok))}\n")
    print("| Class | Partner / link type | Links | Pages | rel values |\n|---|---|---|---|---|")
    for (cls, name), n in sorted(total.items(), key=lambda x: (x[0][0], -x[1])):
        rv = ", ".join(f"`{k or '(none)'}` {v}" for k, v in rels[(cls, name)].most_common(3))
        print(f"| {cls} | {name} | {n} | {len(pages_with[(cls, name)])} | {rv} |")
    print("\n| Family | Pages | A | B | C | D | Partners (A/B) |\n|---|---|---|---|---|---|---|")
    for fam in sorted(fam_pages):
        c = by_fam[fam]
        per = Counter()
        for (cls, _), n in c.items():
            per[cls] += n
        names = sorted({n for (cls, n) in c if cls in ("A", "B")})
        print(f"| {fam} | {fam_pages[fam]} | {per['A']} | {per['B']} | {per['C']} | {per['D']} | {', '.join(names)} |")
    print("\nClass C links per family (non-editorial commercial hosts only):")
    for fam in sorted(fam_pages):
        com = {n: v for (cls, n), v in by_fam[fam].items() if cls == "C" and not n.startswith("editorial")}
        if com:
            print(f"- {fam}: " + ", ".join(f"{n} {v}" for n, v in sorted(com.items(), key=lambda x: -x[1])))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))

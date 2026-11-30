#!/usr/bin/env python3
"""Checklist scan of rendered family pages (ux-commerce-1).

usage: python3 audit_families.py <dir with <id>.html> [--json out.json]
Prints, per page: partner anchor counts (duplicates), frames and whether they have a reserved skeleton,
shared stock images, bare "$" prices, disclosure/answer order, gear block and climate band, sticky navs,
subtitle wording and odd day grids.
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
POOL = {p["url"] for v in json.load(open(os.path.join(ROOT, "src/data/servicePhotos.json"))).values() for p in v}
OLD_STAY = ["691f1c88879c4a44", "cffc770c69bb63c1", "1b08cebd8eed3485", "8c1244b0bcbdbf2a", "2964233f4bb55299",
            "2fb61dd1ee0baf88", "7ff8cde9bccf9e6c", "6175fbab4b3dd562"]
DISC = ("WildParkRoutes may earn a commission", "WildParkRoutes erhält möglicherweise eine Provision", "WildParkRoutes peut percevoir une commission")
PARTNER = ["aviasales.tpm", "airportrentals", "motorhomerepublic", "vrbo.com", "expedia.com", "awin1.com", "/experiences/", "klook.tpm", "tiqets.tpm"]


def scan(html: str) -> dict:
    main = max(html.find("<main"), 0)
    hrefs = [x.replace("&amp;", "&") for x in re.findall(r'<a\b[^>]*href="([^"]+)"', html)]
    count = lambda pat: sum(1 for x in hrefs if re.search(pat, x))
    imgs = re.findall(r'<img[^>]*src="([^"]+)"', html)
    text = re.sub(r"<script[\s\S]*?</script>", "", html)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\$[\d.,]+\s+USD", "", text)
    frames = re.findall(r"<iframe[^>]*>", html)
    firsts = [i for i in (html.find(p, main) for p in PARTNER) if i > 0]
    first = min(firsts) if firsts else -1
    ans = html.find('id="answer"')
    disc = max(html.find(d) for d in DISC)
    odd = []
    for m in re.finditer(r'<ol class="([^"]*grid[^"]*md:grid-cols-2[^"]*)">([\s\S]*?)</ol>', html):
        items = len(re.findall(r"<li\b(?![^>]*\bclass=\"flex gap)", m.group(2)))
        if items % 2 == 1 and items > 1 and "md:col-span-2" not in m.group(2):
            odd.append(items)
    return {
        "aviasales": count(r"aviasales\.tpm"), "airportrentals": count("airportrentals"), "motorhome": count("motorhomerepublic"),
        "vrbo": count(r"vrbo\.com"), "expedia": count(r"expedia\.com"), "frames": len(frames),
        "framesWithSkeleton": sum(1 for f in frames if "opacity-0" in f), "stockImages": [i for i in imgs if i in POOL or any(o in i for o in OLD_STAY)],
        "barePrices": re.findall(r"(?<!US)(?<!C)(?<!A)(?<!NZ)\$\s?\d+", text)[:5],
        "disclosure": disc > 0, "disclosureBeforeFirstPartner": disc > 0 and (first < 0 or disc < first),
        "answer": ans > 0, "answerBeforeFirstPartner": ans > 0 and (first < 0 or ans < first),
        "gearBlock": 'id="trip-gear"' in html, "climateBand": "data-band=" in html,
        "quickNav": "trip-quick-nav" in html, "bottomBar": "booking-path-bar" in html,
        # Hero only: the H1 and the line under it (the header menu also says "RV & Camping").
        "rvWording": bool(re.search(r"RV rentals|Wohnmobile|camping-cars", html[html.find("<h1"):html.find("<h1") + 1200] if "<h1" in html else "")),
        "oddGrids": odd,
    }


if __name__ == "__main__":
    d = sys.argv[1]
    out = {os.path.basename(f)[:-5]: scan(open(f, encoding="utf8").read()) for f in sorted(glob.glob(os.path.join(d, "*.html")))}
    if "--json" in sys.argv:
        json.dump(out, open(sys.argv[sys.argv.index("--json") + 1], "w"), indent=1)
    for k, v in out.items():
        print(f"{k:20s} av{v['aviasales']} ar{v['airportrentals']} mhr{v['motorhome']} vrbo{v['vrbo']} exp{v['expedia']} fr{v['frames']}/{v['framesWithSkeleton']} "
              f"stock{len(v['stockImages'])} bare{v['barePrices']} disc{int(v['disclosure'])}/{int(v['disclosureBeforeFirstPartner'])} "
              f"ans{int(v['answer'])}/{int(v['answerBeforeFirstPartner'])} gear{int(v['gearBlock'])}/{int(v['climateBand'])} nav{int(v['quickNav'])}{int(v['bottomBar'])} rv{int(v['rvWording'])} odd{v['oddGrids']}")

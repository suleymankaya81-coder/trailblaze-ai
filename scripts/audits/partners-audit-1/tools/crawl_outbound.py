#!/usr/bin/env python3
"""Read-only sample of outbound links on the live site (partners-audit-1).

Takes up to N URLs from every child sitemap (all page families, en/de/fr) plus fixed extras (home, frames, legal,
gear shop), fetches each page once (GET, 1 s apart), and records every <a href>, <iframe src> and <script src> that
leaves the site, with the page family. Output: JSON lines per page in --out. No tracking values are printed.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import time
import urllib.request
from urllib.parse import urljoin, urlparse

SITE = "https://wildparkroutes.com"
UA = "WildParkRoutes-PartnersAudit/1.0 (read-only owner audit)"
EXTRA = [
    "/", "/de", "/fr", "/privacy", "/de/privacy", "/fr/privacy", "/affiliate-disclosure", "/about", "/terms", "/contact",
    "/gear-shop", "/trip-guides", "/road-trips/north-coast-500", "/trip-builder/zion",
    "/experiences/home", "/experiences/place/acadia", "/experiences/place/zion",
    "/destinations/us/maine/acadia", "/de/destinations/us/maine/acadia", "/fr/destinations/us/maine/acadia",
]


def get(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "identity"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode("utf8", "replace")


def family(path: str) -> str:
    p = re.sub(r"^/(de|fr)(?=/|$)", "", path) or "/"
    parts = [x for x in p.split("/") if x]
    if not parts:
        return "home"
    if parts[0] == "destinations":
        if len(parts) >= 4 and parts[-1] in ("best-time", "things-to-do", "itinerary", "glamping"):
            return f"guide-{parts[-1]}"
        if parts[-1] == "best-time":
            return "area-best-time"
        return {1: "destinations-index", 2: "country-hub", 3: "region-hub"}.get(len(parts), "place")
    if parts[0] in ("fly-and-drive", "rv-camping", "no-reservation", "road-trips", "corridors", "trip-builder", "experiences", "gear-shop"):
        return parts[0] + ("-hub" if len(parts) == 1 else "")
    if len(parts) == 1:
        return "landing-or-static"
    return parts[0]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--per-sitemap", type=int, default=3)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    index = get(f"{SITE}/sitemap.xml")
    children = re.findall(r"<loc>([^<]+)</loc>", index)
    urls: list[str] = [SITE + p for p in EXTRA]
    for ch in children:
        try:
            locs = re.findall(r"<loc>([^<]+)</loc>", get(ch))
        except Exception as e:  # noqa: BLE001
            print("sitemap failed", ch, e, file=sys.stderr)
            continue
        step = max(1, len(locs) // a.per_sitemap)
        urls += locs[::step][: a.per_sitemap]
        time.sleep(0.5)
    seen = set()
    with open(a.out, "w") as out:
        for u in urls:
            if u in seen:
                continue
            seen.add(u)
            try:
                html = get(u)
            except Exception as e:  # noqa: BLE001
                out.write(json.dumps({"url": u, "error": str(e)}) + "\n")
                continue
            path = urlparse(u).path
            links = []
            for tag, attr in (("a", "href"), ("iframe", "src"), ("script", "src"), ("form", "action")):
                for m in re.finditer(rf"<{tag}\b[^>]*\b{attr}=\"([^\"]+)\"([^>]*)", html):
                    href = urljoin(u, m.group(1).replace("&amp;", "&"))
                    host = urlparse(href).netloc
                    if not host or host.endswith("wildparkroutes.com"):
                        if tag == "iframe":
                            links.append({"tag": tag, "href": href, "rel": ""})
                        continue
                    rel = re.search(r'\brel="([^"]*)"', m.group(0))
                    links.append({"tag": tag, "href": href, "rel": rel.group(1) if rel else ""})
            out.write(json.dumps({"url": u, "family": family(path), "lang": (re.match(r"^/(de|fr)(/|$)", path) or [None, "en"])[1], "links": links}) + "\n")
            time.sleep(1)
    print(len(seen), "pages")
    return 0


if __name__ == "__main__":
    sys.exit(main())

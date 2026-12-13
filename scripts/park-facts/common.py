"""Shared helpers for the park-facts pipeline (no network here)."""
from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path

from bs4 import BeautifulSoup

HERE = Path(__file__).resolve().parent
CACHE = HERE / "cache"

# Campground listings on a recreation.gov gateway page that are NOT individual-site car campgrounds are skipped:
# group sites, horse camps, marina slips, clubhouses, tent villages, picnic pavilions, cabins, backcountry/
# wilderness permits and stock/equestrian camps (park-facts-wave2-data: these are permits/horse camps, not
# drive-up campgrounds, found while sourcing the wave-2 parks).
CAMPGROUND_EXCLUDE = re.compile(r"group|horse|marina|end ties|clubhouse|tent village|pavilion|picnic|cabin|lodge|backcountry|wilderness|permit|stock|equestrian", re.I)


def cache_key(url: str) -> str:
    return hashlib.sha1(url.encode("utf8")).hexdigest()


def cached_html(url: str) -> str | None:
    f = CACHE / f"{cache_key(url)}.html"
    return f.read_text(encoding="utf8", errors="replace") if f.exists() else None


def cached_meta(url: str) -> dict | None:
    f = CACHE / f"{cache_key(url)}.meta.json"
    return json.loads(f.read_text()) if f.exists() else None


def gateway_campgrounds(html: str) -> list[tuple[str, str]]:
    """(name, url) of every campground link on a recreation.gov gateway page, in page order, minus CAMPGROUND_EXCLUDE."""
    soup = BeautifulSoup(html, "lxml")
    out: list[tuple[str, str]] = []
    seen: set[str] = set()
    for a in soup.find_all("a", href=True):
        m = re.fullmatch(r"(?:https://www\.recreation\.gov)?/camping/campgrounds/(\d+)", a["href"])
        if not m:
            continue
        url = f"https://www.recreation.gov/camping/campgrounds/{m.group(1)}"
        name = re.sub(r"\s+", " ", a.get_text(" ")).strip()
        if url in seen or not name or CAMPGROUND_EXCLUDE.search(name):
            continue
        seen.add(url)
        out.append((name, url))
    return out


def load_sources() -> dict:
    return json.loads((HERE / "sources.json").read_text())

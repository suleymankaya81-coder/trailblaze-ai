#!/usr/bin/env python3
"""Read-only fetcher for official park pages (nps.gov, recreation.gov).

- Only URLs listed in sources.json are fetched (plus each host's robots.txt).
- robots.txt is respected (urllib.robotparser); disallowed URLs are skipped and reported.
- Rate limit per host: max(robots Crawl-delay, MIN_DELAY) seconds between requests.
- Raw responses are cached under scripts/park-facts/cache/ (gitignored); a cached URL is not fetched again
  unless --refresh is given, so an interrupted run resumes where it stopped.
- Each fetch writes cache/<sha1(url)>.html plus a .meta.json (url, status, fetched_on, sha256 of the body).

Usage: python3 scripts/park-facts/fetch.py [--refresh] [--park acad] [--discover]
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import cached_html, gateway_campgrounds  # noqa: E402

HERE = Path(__file__).resolve().parent
CACHE = HERE / "cache"
SOURCES = HERE / "sources.json"
USER_AGENT = "WildParkRoutes-ParkFacts/1.0 (read-only official facts check; +https://wildparkroutes.com/about)"
MIN_DELAY = 3.0
ALLOWED_HOSTS = {"www.nps.gov", "www.recreation.gov"}

_robots: dict[str, urllib.robotparser.RobotFileParser] = {}
_last: dict[str, float] = {}


def cache_key(url: str) -> str:
    return hashlib.sha1(url.encode("utf8")).hexdigest()


def cached(url: str) -> tuple[str, dict] | None:
    body = CACHE / f"{cache_key(url)}.html"
    meta = CACHE / f"{cache_key(url)}.meta.json"
    if body.exists() and meta.exists():
        return body.read_text(encoding="utf8", errors="replace"), json.loads(meta.read_text())
    return None


def robots_for(host: str) -> urllib.robotparser.RobotFileParser:
    if host not in _robots:
        rp = urllib.robotparser.RobotFileParser()
        req = urllib.request.Request(f"https://{host}/robots.txt", headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=30) as r:
            rp.parse(r.read().decode("utf8", "replace").splitlines())
        _robots[host] = rp
    return _robots[host]


def polite_wait(host: str) -> None:
    delay = max(MIN_DELAY, float(robots_for(host).crawl_delay(USER_AGENT) or 0))
    wait = _last.get(host, 0) + delay - time.time()
    if wait > 0:
        time.sleep(wait)
    _last[host] = time.time()


def fetch(url: str, refresh: bool = False) -> tuple[str, dict]:
    host = urllib.parse.urlparse(url).netloc
    if host not in ALLOWED_HOSTS:
        raise ValueError(f"host not allowed: {host}")
    if not refresh and (hit := cached(url)):
        return hit
    if not robots_for(host).can_fetch(USER_AGENT, url):
        raise PermissionError(f"robots.txt disallows {url}")
    polite_wait(host)
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "text/html"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            status, body, final = r.status, r.read(), r.geturl()
    except urllib.error.HTTPError as e:
        status, body, final = e.code, e.read() or b"", url
    text = body.decode("utf8", "replace")
    meta = {"url": url, "final_url": final, "status": status, "fetched_on": dt.date.today().isoformat(),
            "sha256": hashlib.sha256(body).hexdigest(), "bytes": len(body)}
    CACHE.mkdir(exist_ok=True)
    (CACHE / f"{cache_key(url)}.html").write_text(text, encoding="utf8")
    (CACHE / f"{cache_key(url)}.meta.json").write_text(json.dumps(meta, indent=1))
    return text, meta


def all_urls(sources: dict, park: str | None) -> list[str]:
    """Listed pages plus each gateway; campground pages are added after the gateway is cached (see main)."""
    out: list[str] = []
    for code, p in sources["parks"].items():
        if park and code != park:
            continue
        out.extend(page["url"] for page in p["pages"])
        if p.get("gateway"):
            out.append(p["gateway"])
    return out


def campground_urls(sources: dict, park: str | None) -> list[str]:
    out: list[str] = []
    for code, p in sources["parks"].items():
        if park and code != park or not p.get("gateway"):
            continue
        html = cached_html(p["gateway"])
        if html:
            out.extend(url for _, url in gateway_campgrounds(html))
    return out


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--refresh", action="store_true")
    ap.add_argument("--park")
    ap.add_argument("--url", action="append", default=[], help="fetch an extra official URL (exploration)")
    a = ap.parse_args(argv)
    sources = json.loads(SOURCES.read_text()) if SOURCES.exists() else {"parks": {}}
    urls = a.url or all_urls(sources, a.park)
    failed = 0
    for url in urls + ([] if a.url else ["__campgrounds__"]):
        if url == "__campgrounds__":
            for cg in campground_urls(sources, a.park):
                try:
                    _, meta = fetch(cg, a.refresh)
                    print(f"{meta['status']} {meta['bytes']:>7} {cg}")
                    failed += meta["status"] != 200
                except Exception as e:
                    failed += 1
                    print(f"ERR {cg}: {e}", file=sys.stderr)
            continue
        try:
            _, meta = fetch(url, a.refresh)
            print(f"{meta['status']} {meta['bytes']:>7} {url}")
            if meta["status"] != 200:
                failed += 1
        except Exception as e:  # report and keep going (resumable)
            failed += 1
            print(f"ERR {url}: {e}", file=sys.stderr)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

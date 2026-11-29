"""Build src/data/translated-places.json: which places have a PUBLISHED German/French translation
({"only": [...]} or {"except": [...]}, whichever list is shorter).

Links on /de and /fr pages point to a localized place, region or country page only when it exists
(src/lib/i18n/localPath.ts); otherwise they point to the English page directly instead of a URL that
302-redirects to English. Refresh this file whenever translate-content.py publishes translations.

Sources (read-only, no writes, no AI):
  --from-sitemaps DIR   saved live sitemaps (de-<cc>-destinations.xml / fr-<cc>-destinations.xml)
  (default)             content_translations via the public REST API with the publishable key
                        (SUPABASE_URL + SUPABASE_PUBLISHABLE_KEY; published rows are public by RLS)
Run: python3 scripts/content-pipeline/build-translated-places.py [--from-sitemaps DIR]
"""
import glob, json, os, re, sys, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "src/data/translated-places.json")
LOCALES = ("de", "fr")


def from_sitemaps(d):
    out = {l: set() for l in LOCALES}
    for f in glob.glob(os.path.join(d, "*-destinations.xml")):
        m = re.fullmatch(r"(de|fr)-[a-z]{2}-destinations\.xml", os.path.basename(f))
        if not m:
            continue
        for loc in re.findall(r"<loc>([^<]+)</loc>", open(f).read()):
            parts = loc.split("://", 1)[-1].split("/")[1:]
            if len(parts) == 5 and parts[1] == "destinations":
                out[m.group(1)].add(parts[4])
    return out


def from_api():
    url, key = os.environ["SUPABASE_URL"], os.environ["SUPABASE_PUBLISHABLE_KEY"]
    out = {l: set() for l in LOCALES}
    for l in LOCALES:
        offset = 0
        while True:
            q = f"{url}/rest/v1/content_translations?select=entity_id&entity_type=eq.destination&status=eq.published&locale=eq.{l}&limit=1000&offset={offset}"
            req = urllib.request.Request(q, headers={"apikey": key})
            rows = json.load(urllib.request.urlopen(req, timeout=60))
            out[l].update(r["entity_id"] for r in rows)
            if len(rows) < 1000:
                break
            offset += 1000
    return out


def main():
    geo = json.load(open(os.path.join(ROOT, "src/data/destination-geo.json")))
    src = sys.argv[sys.argv.index("--from-sitemaps") + 1] if "--from-sitemaps" in sys.argv else None
    sets = from_sitemaps(src) if src else from_api()
    # Compact form for the browser bundle: list whichever side is shorter (translated slugs, or the untranslated ones).
    data = {}
    for l in LOCALES:
        yes = sorted(s for s in sets[l] if s in geo)
        no = sorted(s for s in geo if s not in sets[l])
        data[l] = {"only": yes} if len(yes) <= len(no) else {"except": no}
    # Keep the locale-gate "thin" lists (built from stored translation fields) unless rebuilt separately.
    try:
        old = json.load(open(OUT))
        for k in ("thin", "thinSource"):
            if k in old:
                data[k] = old[k]
    except (OSError, ValueError):
        pass
    with open(OUT, "w") as f:
        json.dump(data, f, separators=(",", ":"))
        f.write("\n")
    print({l: (len(sets[l] & set(geo)), next(iter(v)), len(next(iter(v.values())))) for l, v in data.items()})


if __name__ == "__main__":
    main()

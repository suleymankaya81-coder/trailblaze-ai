"""Build src/data/climate.json: monthly climate averages per place from NASA POWER (no AI, no database).

Source: NASA POWER Climatology API, point request per place
  https://power.larc.nasa.gov/api/temporal/climatology/point
  community=RE, parameters T2M, T2M_RANGE, PRECTOTCORR, RH2M (and T2M_MAX/T2M_MIN, which are period extremes).
Period: the API's pre-computed climatology; the period string from the response header is stored in
  climate.json "meta.period" (at build time: January 2001 - December 2025).
Derived values: average daily high/low = T2M +/- T2M_RANGE/2 (T2M_MAX/T2M_MIN are record extremes, not
  average highs); precipitation mm/day x days in month = monthly mm.
Coordinates: the same stored coordinates as nearby.json (route end point, else Oceania catalog).

Raw responses are cached in scripts/climate/cache/<slug>.json (gitignored); reruns only fetch what is
missing (resumable). Requests are sequential with a pause and back-off on HTTP 429/5xx.
Run from repo root:  python3 scripts/climate/build_climate.py [--limit N] [--offline]
"""
import importlib.util, json, os, sys, time, urllib.error, urllib.parse, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CACHE = os.path.join(ROOT, "scripts/climate/cache")
OUT = os.path.join(ROOT, "src/data/climate.json")
API = "https://power.larc.nasa.gov/api/temporal/climatology/point"
PARAMS = "T2M,T2M_RANGE,T2M_MAX,T2M_MIN,PRECTOTCORR,RH2M"
MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"]
DAYS = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
PAUSE_S = 1.0
FILL = -999.0
# Exact wording from https://power.larc.nasa.gov/docs/referencing/ ("POWER's Reference" and "POWER's Data Reference").
ATTRIBUTION = ("The data was obtained from National Aeronautics and Space Administration (NASA) Langley Research "
               "Center's Prediction Of Worldwide Energy Resources (POWER) project funded through the NASA Earth Science Division.")


def load_coords():
    spec = importlib.util.spec_from_file_location("nearby", os.path.join(ROOT, "scripts/content-pipeline/build-nearby.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    geo = json.load(open(os.path.join(ROOT, "src/data/destination-geo.json")))
    return mod.load_coords(geo)


def fetch(slug, lat, lng):
    path = os.path.join(CACHE, slug + ".json")
    if os.path.exists(path):
        return json.load(open(path)), False
    q = urllib.parse.urlencode({"parameters": PARAMS, "community": "RE", "latitude": round(lat, 4),
                                "longitude": round(lng, 4), "format": "JSON"})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(f"{API}?{q}", timeout=90) as r:
                data = json.load(r)
            os.makedirs(CACHE, exist_ok=True)
            tmp = path + ".tmp"
            json.dump(data, open(tmp, "w"))
            os.replace(tmp, path)
            return data, True
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504):
                time.sleep(min(120, 5 * 2 ** attempt))
                continue
            raise
        except (urllib.error.URLError, TimeoutError):
            time.sleep(min(120, 5 * 2 ** attempt))
    raise RuntimeError(f"{slug}: no response after retries")


def r1(v):
    return None if v is None or v == FILL else round(v, 1)


def months(raw):
    """Monthly rows from one cached POWER response; None when a core value is missing."""
    p = raw["properties"]["parameter"]
    rows = []
    for i, m in enumerate(MONTHS):
        t, rng, pr = p["T2M"][m], p["T2M_RANGE"][m], p["PRECTOTCORR"][m]
        if FILL in (t, rng, pr):
            return None
        rh = p.get("RH2M", {}).get(m)
        rows.append({"mean": r1(t), "high": r1(t + rng / 2), "low": r1(t - rng / 2),
                     "recordHigh": r1(p["T2M_MAX"][m]), "recordLow": r1(p["T2M_MIN"][m]),
                     "precipMm": round(pr * DAYS[i]), "humidity": None if rh in (None, FILL) else round(rh)})
    return rows


def build(coords, offline=False, limit=None):
    places, period, version, fetched, failed = {}, None, None, 0, []
    accessed = None
    for n, slug in enumerate(sorted(coords)):
        if limit is not None and fetched >= limit:
            break
        lat, lng = coords[slug]
        path = os.path.join(CACHE, slug + ".json")
        if offline and not os.path.exists(path):
            continue
        try:
            raw, new = fetch(slug, lat, lng)
        except Exception as e:  # noqa: BLE001 - keep going, report at the end
            failed.append(f"{slug}: {e}")
            continue
        if new:
            fetched += 1
            time.sleep(PAUSE_S)
        rows = months(raw)
        if rows is None:
            failed.append(f"{slug}: fill values")
            continue
        h = raw.get("header", {})
        period = period or h.get("range")
        version = version or h.get("api", {}).get("version")
        stamp = time.strftime("%Y/%m/%d", time.gmtime(os.path.getmtime(path)))
        accessed = max(accessed or stamp, stamp)
        elev = raw.get("geometry", {}).get("coordinates", [None, None, None])[2]
        places[slug] = {"lat": round(lat, 3), "lng": round(lng, 3), "gridElevationM": None if elev is None else round(elev),
                        "months": rows}
        if new and fetched % 100 == 0:
            print(f"{fetched} fetched ({n + 1}/{len(coords)})", flush=True)
    meta = {"source": "NASA POWER Climatology API", "api": API, "apiVersion": version, "community": "RE",
            "period": period, "parameters": PARAMS.split(","), "attribution": ATTRIBUTION,
            "dataReference": f"The data was obtained from the POWER Project's Climatology {version or ''} version on "
                             f"{accessed}.",
            "derived": "high/low = T2M +/- T2M_RANGE/2; precipMm = PRECTOTCORR mm/day x days; recordHigh/recordLow = period extremes"}
    return {"meta": meta, "places": places}, failed


def main():
    offline = "--offline" in sys.argv
    limit = int(sys.argv[sys.argv.index("--limit") + 1]) if "--limit" in sys.argv else None
    coords = load_coords()
    data, failed = build(coords, offline=offline, limit=limit)
    with open(OUT, "w") as f:
        json.dump(data, f, separators=(",", ":"), sort_keys=True)
    print(f"{len(data['places'])} of {len(coords)} places written; {len(failed)} failed: {failed[:10]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

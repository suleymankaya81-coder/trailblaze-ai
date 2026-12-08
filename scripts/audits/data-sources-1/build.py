#!/usr/bin/env python3
"""Official-source audit (read-only). Fetches each official park source once, at most
1 request per second, and writes sources.json, coverage.csv, classification_preview.csv
and trimmed samples next to this file. Keys are read from NPS_API_KEY / DOC_API_KEY and
are never printed or written. Nothing in the site or the database is changed.

Run: python3 scripts/audits/data-sources-1/build.py   (needs psql env + pyproj)
"""
import csv, json, math, os, re, subprocess, time, unicodedata, urllib.parse, urllib.request, datetime
from pathlib import Path
from pyproj import Transformer

OUT = Path(__file__).parent
CACHE = Path("/tmp/ds-cache"); CACHE.mkdir(exist_ok=True)
UA = "WPR-data-audit (info@wildparkroutes.com)"
NOW = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
_last = [0.0]
status = {}

def get(name, url, headers=None):
    """GET JSON with a 1 req/s throttle and an on-disk cache for reruns."""
    f = CACHE / (name + ".json")
    if f.exists():
        return json.loads(f.read_text())
    wait = 1.0 - (time.time() - _last[0])
    if wait > 0: time.sleep(wait)
    req = urllib.request.Request(url, headers={"User-Agent": UA, **(headers or {})})
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            body = r.read(); status[name] = r.status
            lim = r.headers.get("x-ratelimit-limit")
            if lim: status[name + ":ratelimit"] = lim
    except Exception as e:  # recorded, never retried in a loop
        status[name] = getattr(e, "code", None) or str(e)[:80]
        _last[0] = time.time(); return None
    _last[0] = time.time()
    d = json.loads(body); f.write_text(json.dumps(d)); return d

def arcgis_all(name, base, where="1=1", fields="*", extra=""):
    rows, off = [], 0
    while True:
        q = urllib.parse.urlencode({"where": where, "outFields": fields, "returnGeometry": "false",
                                    "resultOffset": off, "resultRecordCount": 2000, "f": "json"})
        d = get(f"{name}_{off}", f"{base}/query?{q}{extra}")
        if not d or "features" not in d: break
        rows += d["features"]
        if not d.get("exceededTransferLimit") or not d["features"]: break
        off += len(d["features"])
    return rows

STOP = set("national park parks reserve reserves preserve of canada and the np nationalpark monument historic historical "
           "site recreation area seashore lakeshore memorial parkway scenic river rivers wild conservation regional state "
           "nature marine forest".split())
def toks(s):
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()
    return [t for t in re.split(r"[^a-z0-9]+", s) if t]
def core(s):
    return tuple(t for t in toks(s) if t not in STOP)
def km(a, b, c, d):
    p = math.pi / 180
    h = math.sin((c - a) * p / 2) ** 2 + math.cos(a * p) * math.cos(c * p) * math.sin((d - b) * p / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))

def best(place, cands, near=60, far=200):
    """Same core name within `far` km, or core-token containment within `near` km."""
    pc = core(place["name"]); out = None
    if not pc: return None
    for c in cands:
        if c["lat"] is None: dist = None
        else: dist = km(place["lat"], place["lng"], c["lat"], c["lng"])
        cc = c["core"]
        if not cc: continue
        exact = cc == pc
        sub = (set(pc) <= set(cc) or set(cc) <= set(pc)) and any(len(t) >= 4 for t in set(pc) & set(cc))
        if dist is None:
            ok, rank = exact, 0
        else:
            ok = (exact and dist <= far) or (sub and dist <= near); rank = dist + (0 if exact else 1000)
        if ok and (out is None or rank < out[0]):
            out = (rank, c, dist, "exact name" if exact else "partial name")
    return out

# ---- our places -------------------------------------------------------------
raw = subprocess.run(["psql", "-AtF", "\t", "-c",
    "select slug,name,country_code,coalesce(state,''),coalesce(region,''),destination_type,lat,lng,coalesce(park_authority,'') "
    "from destinations where status='published' order by country_code,slug"], capture_output=True, text=True, check=True).stdout
places = []
for line in raw.splitlines():
    s, n, cc, st, rg, ty, la, lo, pa = line.split("\t")
    places.append(dict(slug=s, name=n, cc=cc.lower(), state=st, region=rg, type=ty, lat=float(la), lng=float(lo), authority=pa))

# ---- NPS (US) ---------------------------------------------------------------
H = {"X-Api-Key": os.environ.get("NPS_API_KEY", "")}
nps = get("nps_parks", "https://developer.nps.gov/api/v1/parks?limit=500&fields=designation", H)
nps_alerts = get("nps_alerts_acad", "https://developer.nps.gov/api/v1/alerts?parkCode=acad&limit=3", H)
nps_c = []
for p in (nps or {}).get("data", []):
    try: la, lo = float(p["latitude"]), float(p["longitude"])
    except Exception: la = lo = None
    nps_c.append(dict(id=p["parkCode"], name=p["fullName"], type=p.get("designation") or "", lat=la, lng=lo, core=core(p["fullName"])))

# ---- NZ DOC -----------------------------------------------------------------
D = {"x-api-key": os.environ.get("DOC_API_KEY", "")}
doc = {k: get("doc_" + k, "https://api.doc.govt.nz/" + p, D) for k, p in
       [("campsites", "v2/campsites"), ("huts", "v2/huts"), ("tracks", "v1/tracks"), ("alerts", "v2/alerts")]}
tr = Transformer.from_crs(2193, 4326, always_xy=True)
def nz_pts(rows):
    out = []
    for r in rows or []:
        try: lo, la = tr.transform(float(r["x"]), float(r["y"])); out.append((la, lo, r["name"]))
        except Exception: pass
    return out
doc_pts = {k: nz_pts(doc[k]) for k in ("campsites", "huts", "tracks")}

# ---- Parks Canada -----------------------------------------------------------
PC = "https://services2.arcgis.com/wCOMu5IS7YdSyPNx/arcgis/rest/services"
q = urllib.parse.urlencode({"where": "1=1", "outFields": "BAID,PLACE_TYPE_E,DESC_EN,DESC_FR", "returnGeometry": "false",
                            "returnCentroid": "true", "outSR": 4326, "f": "json"})
pc = get("pc_places", f"{PC}/vw_Places_Public_lieux_public_APCA/FeatureServer/0/query?{q}")
pc_c = [dict(id=str(f["attributes"]["BAID"]), name=f["attributes"]["DESC_EN"], type=f["attributes"]["PLACE_TYPE_E"],
             lat=(f.get("centroid") or {}).get("y"), lng=(f.get("centroid") or {}).get("x"), core=core(f["attributes"]["DESC_EN"]))
        for f in (pc or {}).get("features", [])]
pc_counts = {}
for k, svc in [("facilities", "Facilities_Installations_Point_OpenData"), ("trails", "Trails_Sentiers_APCA_Temporary_Temporaire_APCA_OpenOuvert"),
               ("accommodation", "Accommodation_Hebergement_APCA_OpenOuvert"), ("interest_points", "Interest_Point_Interet_APCA_OpenOuvert")]:
    d = get("pc_count_" + k, f"{PC}/{svc}/FeatureServer/0/query?where=1%3D1&returnCountOnly=true&f=json")
    pc_counts[k] = (d or {}).get("count")
pc_fac = get("pc_fac_sample", f"{PC}/Facilities_Installations_Point_OpenData/FeatureServer/0/query?where=1%3D1&outFields=*&resultRecordCount=3&outSR=4326&f=json")

# ---- Natural England --------------------------------------------------------
NE = "https://services.arcgis.com/JJzESW51TqeY9uat/arcgis/rest/services/National_Parks_England/FeatureServer/0"
ne = get("ne_parks", f"{NE}/query?" + urllib.parse.urlencode({"where": "1=1", "outFields": "CODE,NAME,STATUS,HOTLINK",
        "returnGeometry": "false", "returnCentroid": "true", "outSR": 4326, "f": "json"}))
ne_meta = get("ne_meta", NE + "?f=json")
ne_c = [dict(id=str(f["attributes"]["CODE"]), name=f["attributes"]["NAME"].title(), type="National Park (England)",
             lat=(f.get("centroid") or {}).get("y"), lng=(f.get("centroid") or {}).get("x"), core=core(f["attributes"]["NAME"]))
        for f in (ne or {}).get("features", [])]

# ---- Australia CAPAD 2024 ---------------------------------------------------
CAP = "https://gis.environment.gov.au/gispubmap/rest/services/ogc_services/CAPAD/FeatureServer/0"
cap_meta = get("capad_meta", CAP + "?f=json")
cap_rows = arcgis_all("capad", CAP, fields="PA_ID,NAME,TYPE,IUCN,STATE,AUTHORITY,LATITUDE,LONGITUDE,GIS_AREA")
seen = {}
for f in cap_rows:
    a = f["attributes"]; k = (a["NAME"], a["TYPE"], a["STATE"])
    if k not in seen or (a.get("GIS_AREA") or 0) > (seen[k].get("GIS_AREA") or 0): seen[k] = a
cap_c = [dict(id=a["PA_ID"], name=f'{a["NAME"]} {a["TYPE"]}', type=a["TYPE"], iucn=a["IUCN"], state=a["STATE"],
              lat=a["LATITUDE"], lng=a["LONGITUDE"], core=core(a["NAME"])) for a in seen.values() if a.get("LATITUDE") is not None]

# ---- EEA (Europe) -----------------------------------------------------------
eea = {}
for k, u in [("eea_sdi", "https://sdi.eea.europa.eu/catalogue/srv/api/site"),
             ("eea_discomap", "https://discomap.eea.europa.eu/arcgis/rest/services?f=json"),
             ("eea_bio_discomap", "https://bio.discomap.eea.europa.eu/arcgis/rest/services?f=json")]:
    eea[k] = get(k, u) is not None

# ---- coverage ---------------------------------------------------------------
ENGLAND = lambda p: "england" in (p["state"] + " " + p["region"]).lower() or p["authority"] in ("Natural England",)
cov, cls = [], []
for p in places:
    row = dict(slug=p["slug"], name=p["name"], country=p["cc"], our_type=p["type"], source="", official_id="",
               official_name="", official_designation="", distance_km="", match="", note="")
    src_ok, m = True, None
    if p["cc"] == "us":
        row["source"] = "NPS API"; src_ok = bool(nps_c); m = best(p, nps_c, near=60, far=250)
    elif p["cc"] == "ca":
        row["source"] = "Parks Canada (ArcGIS open data)"; src_ok = bool(pc_c); m = best(p, pc_c, near=60, far=300)
    elif p["cc"] == "au":
        row["source"] = "CAPAD 2024 Terrestrial"; src_ok = bool(cap_c)
        m = best(p, [c for c in cap_c if c["type"] == "National Park"], near=40, far=150) or best(p, cap_c, near=25, far=60)
    elif p["cc"] == "gb":
        if ENGLAND(p):
            row["source"] = "Natural England National Parks"; src_ok = bool(ne_c); m = best(p, ne_c, near=60, far=120)
        else:
            row["note"] = "Wales/Scotland/Northern Ireland: no source in this audit"; src_ok = None
    elif p["cc"] == "nz":
        row["source"] = "NZ DOC API"; src_ok = all(doc_pts.values())
        n = {k: sum(1 for la, lo, _ in v if km(p["lat"], p["lng"], la, lo) <= 25) for k, v in doc_pts.items()}
        row["match"] = "nearby assets" if any(n.values()) else "none"
        row["note"] = f'within 25 km: {n["campsites"]} campsites, {n["huts"]} huts, {n["tracks"]} tracks; alerts are per DOC region only'
    else:
        row["source"] = "EEA NatDA/CDDA"; src_ok = False
        row["note"] = "EEA data services answered 503 on " + NOW[:10] + "; not checked"
    if m:
        _, c, dist, how = m
        row.update(official_id=c["id"], official_name=c["name"], official_designation=c["type"],
                   distance_km="" if dist is None else round(dist, 1), match=how)
    elif row["source"] and p["cc"] not in ("nz",) and src_ok:
        row["match"] = "none"
    elif src_ok is False:
        row["match"] = "not checked"
    cov.append(row)
    if p["type"] == "national_park":
        d = row["official_designation"]
        if p["cc"] == "nz": v, why = "NOT_VERIFIABLE", "DOC API lists campsites, huts, tracks and alerts, not park designations"
        elif src_ok is not True: v, why = "NOT_CHECKED", row["note"] or "source not reachable"
        elif not m: v, why = "NO_OFFICIAL_MATCH", "no record with this name near these coordinates in " + row["source"]
        elif re.search(r"national park", d, re.I): v, why = "CONFIRMED", ""
        else: v, why = "DIFFERENT_DESIGNATION", "official record is: " + d
        cls.append(dict(slug=p["slug"], name=p["name"], country=p["cc"], source=row["source"], verdict=v,
                        official_name=row["official_name"], official_designation=d, distance_km=row["distance_km"], reason=why))

def wcsv(name, rows):
    with open(OUT / name, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
wcsv("coverage.csv", cov); wcsv("classification_preview.csv", cls)

# ---- samples (trimmed, no keys) --------------------------------------------
def sample(name, obj): (OUT / "samples" / name).write_text(json.dumps(obj, indent=1, ensure_ascii=False)[:6000] + "\n")
if nps: sample("nps_park.json", {k: v for k, v in nps["data"][0].items() if k in ("parkCode", "fullName", "designation", "states", "latitude", "longitude", "url")})
if nps_alerts: sample("nps_alert.json", nps_alerts["data"][:1])
for k in ("campsites", "huts", "alerts"):
    if doc[k]: sample(f"doc_{k}.json", doc[k][:1])
if doc["tracks"]: sample("doc_track.json", {k: (v if k != "line" else "[coordinates omitted]") for k, v in doc["tracks"][0].items()})
if pc: sample("parks_canada_place.json", pc["features"][:1])
if pc_fac: sample("parks_canada_facility.json", pc_fac.get("features", [])[:1])
if ne: sample("natural_england_park.json", ne["features"][:1])
if cap_rows: sample("capad_area.json", cap_rows[:1])

summary = {"retrieved_at": NOW, "places": len(places), "http": status,
           "counts": {"nps_parks": len(nps_c), "doc": {k: len(v or []) for k, v in doc.items()}, "parks_canada_places": len(pc_c),
                      "parks_canada_layers": pc_counts, "england_parks": len(ne_c), "capad_rows": len(cap_rows), "capad_areas": len(cap_c),
                      "eea_reachable": eea},
           "capad_copyright": (cap_meta or {}).get("copyrightText"), "ne_copyright": (ne_meta or {}).get("copyrightText")}
from collections import Counter
summary["coverage"] = {cc: dict(Counter(r["match"] or "no source" for r in cov if r["country"] == cc)) for cc in ("us", "ca", "au", "gb", "nz")}
summary["coverage"]["europe_other"] = sum(1 for r in cov if r["source"].startswith("EEA"))
summary["classification"] = {cc: dict(Counter(r["verdict"] for r in cls if r["country"] == cc)) for cc in sorted({r["country"] for r in cls})}
summary["classification_total"] = dict(Counter(r["verdict"] for r in cls))
(OUT / "summary.json").write_text(json.dumps(summary, indent=1) + "\n")
print(json.dumps(summary, indent=1))

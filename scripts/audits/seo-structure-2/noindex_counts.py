"""Estimate page counts per noindex rule from repository data (read-only; no DB, no network).
Inputs: src/data/{destination-geo,routes,destination-access}.json, the content-pipeline bundles (stored permit
level/note), and optionally the live sitemaps saved by the seo-structure audit (path via SITEMAPS env).
If scripts/audits/seo-structure-2/gsc-noindex.csv exists, each URL is classified into a rule.
Run: PYTHONDONTWRITEBYTECODE=1 python3 scripts/audits/seo-structure-2/noindex_counts.py
"""
import csv, glob, json, os, re, sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
HERE = Path(__file__).parent
sys.path.insert(0, str(ROOT / "scripts/audits/seo-structure-1"))
geo = json.loads((ROOT / "src/data/destination-geo.json").read_text())
routes = json.loads((ROOT / "src/data/routes.json").read_text())
access = json.loads((ROOT / "src/data/destination-access.json").read_text())
cc = {s: v.split("/")[0] for s, v in geo.items()}

# Boilerplate test identical in spirit to src/lib/seo/unknownFacts.ts knownFactsOnly (sentence filter).
UNKNOWN = re.compile(r"(do|does|did) not (establish|specify|contain|confirm)|not (verified|specified|established|confirmed)|^no verified|are separate checks|(überprüften|geprüften) quellen|quellenauszüge|n'établissent pas|ne précisent pas", re.I)
ADVICE = re.compile(r"^(check|consult|confirm|verify|contact) (the )?(current |official |local )?(official |visitor |park |local )?(visitor |park )?(information|website|authority|authorities|rules|conditions|updates|sources?)\b.*(before|ahead|prior)", re.I)
def known(note):
    if not note:
        return None
    keep = [s for s in re.split(r"(?<=[.!?])\s+", note.strip()) if s and not UNKNOWN.search(s) and not ADVICE.search(s)]
    return " ".join(keep) or None

stored = {}
for p in glob.glob(str(ROOT / "scripts/content-pipeline/*/completion/*.json")) + glob.glob(str(ROOT / "scripts/content-pipeline/fr-pt-gr-completion/*.json")) + glob.glob(str(ROOT / "scripts/content-pipeline/combined-content/*.json")):
    try:
        j = json.loads(Path(p).read_text())
    except Exception:
        continue
    if not isinstance(j, dict):
        continue
    slug = j.get("slug") or Path(p).stem
    if slug in geo and slug not in stored:
        b = j.get("bundle") or {}
        s = {**(j.get("payload") or {}), **(b.get("summary") or {})}
        stored[slug] = {"level": s.get("permit_level"), "note": (b.get("travel") or {}).get("reservation")}

counts = {}
nr_noindex = Counter(); nr_index = Counter()
for slug, r in stored.items():
    if r["level"] in ("high", "moderate") and r["note"]:
        (nr_index if known(r["note"]) else nr_noindex)[cc[slug]] += 1
counts["no-reservation boilerplate-only (non-US, repo bundles)"] = dict(nr_noindex)
counts["no-reservation indexable (non-US, repo bundles)"] = dict(nr_index)

road = [s for s in geo if s in routes and access.get(s, "road") == "road"]
counts["trip-builder en (road place with stored route)"] = dict(Counter(cc[s] for s in road))

sm = os.environ.get("SITEMAPS")
de_places = set()
if sm and os.path.isdir(sm):
    for f in glob.glob(os.path.join(sm, "de-*-destinations.xml")):
        de_places |= {l.rstrip("/").split("/")[-1] for l in re.findall(r"<loc>([^<]+)</loc>", open(f).read()) if l.rstrip("/").count("/") == 7}
    counts["trip-builder de (road place with German page, saved sitemaps)"] = dict(Counter(cc[s] for s in road if s in de_places))
    live_nr = re.findall(r"<loc>([^<]+)</loc>", open(os.path.join(sm, "no-reservation.xml")).read())
    counts["no-reservation live sitemap total (2026-11 snapshot)"] = {"all": len(live_nr)}
counts["experiences/place frame (one per published place)"] = dict(Counter(cc.values()))

gsc = HERE / "gsc-noindex.csv"
classified = None
if gsc.exists():
    RULES = [
        ("trip-builder", re.compile(r"/(de/)?trip-builder/")),
        ("experiences frame", re.compile(r"/experiences/")),
        ("no-reservation boilerplate", re.compile(r"/(de/)?no-reservation/")),
        ("search page", re.compile(r"/search(\?|$)")),
        ("filtered destination list", re.compile(r"/(fr/|de/)?destinations/?\?")),
        ("guide indexable=false", re.compile(r"/destinations/[^/]+/[^/]+/[^/]+/[^/?]+")),
        ("legacy 410", re.compile(r"/(plans|blog|curated-plans|returns|product|shop)/")),
        ("corridor pilot", re.compile(r"/corridors/")),
    ]
    rows = list(csv.reader(gsc.open()))
    urls = [r[0] for r in rows[1:] if r and r[0].startswith("http")]
    by, rest = Counter(), []
    for u in urls:
        rule = next((n for n, rx in RULES if rx.search(u)), None)
        by[rule or "unclassified"] += 1
        if not rule:
            rest.append(u)
    classified = {"total": len(urls), "by_rule": dict(by), "unclassified": rest}

out = {"counts": {k: {"total": sum(v.values()), **dict(sorted(v.items(), key=lambda kv: -kv[1]))} for k, v in counts.items()},
       "gsc_csv_present": gsc.exists(), "gsc": classified}
(HERE / "noindex_counts.json").write_text(json.dumps(out, indent=1))
for k, v in out["counts"].items():
    print(f"{v['total']:>6}  {k}")
print("GSC CSV present:", gsc.exists())

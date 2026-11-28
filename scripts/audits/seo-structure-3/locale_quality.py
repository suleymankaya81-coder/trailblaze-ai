"""D1/D4: measure de/fr place pages (and fly-and-drive / no-reservation pages) on the live site.

Read-only public GET requests to wildparkroutes.com, sequential (~1 request/second), raw HTML cached in
--cache (not committed). No database, no AI. Metrics per page, from <main> visible text:
  words, template words (sentences shared by >= 40% of pages of the same locale+family), unique words,
  English share (sentences classified English by stopword counts) on de/fr pages, title/description
  duplicates (within the sample, and fr/de vs en of the same place), canonical self-reference,
  hreflang reciprocity with x-default.
Run: python3 scripts/audits/seo-structure-3/locale_quality.py --cache DIR [--per-country 25]
"""
import hashlib, html, json, os, re, sys, time, urllib.request
from collections import Counter, defaultdict

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
SITE = "https://wildparkroutes.com"
geo = json.load(open(os.path.join(ROOT, "src/data/destination-geo.json")))
_tp = sys.argv[sys.argv.index("--translated") + 1] if "--translated" in sys.argv else os.path.join(ROOT, "src/data/translated-places.json")
_raw = json.load(open(_tp))
# Both list formats: plain slug lists, or {"only": [...]} / {"except": [...]}.
tr = {l: (v if isinstance(v, list) else v.get("only") or [s for s in geo if s not in set(v.get("except", []))]) for l, v in _raw.items() if l in ("de", "fr")}
live = json.load(open(os.path.join(ROOT, "src/test/fixtures/live-family-pages.json")))
CACHE = sys.argv[sys.argv.index("--cache") + 1]
PER = int(sys.argv[sys.argv.index("--per-country") + 1]) if "--per-country" in sys.argv else 25
os.makedirs(CACHE, exist_ok=True)

def path_of(slug, loc="en"):
    c, r = geo[slug].split("/")
    return ("" if loc == "en" else f"/{loc}") + f"/destinations/{c}/{r}/{slug}"

def fetch(path):
    f = os.path.join(CACHE, hashlib.sha1(path.encode()).hexdigest() + ".html")
    if os.path.exists(f):
        return open(f, encoding="utf-8").read()
    req = urllib.request.Request(SITE + path, headers={"User-Agent": "WildParkRoutes-audit/1.0 (read-only)"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            body = r.read().decode("utf-8", "replace")
            final = r.geturl()
    except urllib.error.HTTPError as e:
        body, final = f"<!--status {e.code}-->", SITE + path
    open(f, "w", encoding="utf-8").write(f"<!--final {final}-->" + body)
    time.sleep(1.0)
    return open(f, encoding="utf-8").read()

def pick(slugs, n):
    return sorted(slugs, key=lambda s: hashlib.md5(s.encode()).hexdigest())[:n]

# Sample: per locale, the countries with most translations (fr: it/us/nl/au first, as in Search Console).
sample = []
for loc in ("fr", "de"):
    by = defaultdict(list)
    for s in tr[loc]:
        by[geo[s].split("/")[0]].append(s)
    order = sorted(by, key=lambda c: -len(by[c]))
    for c in order[:6]:
        for s in pick(by[c], PER):
            sample.append(("place", loc, c, s, path_of(s, loc)))
            sample.append(("place", "en", c, s, path_of(s, "en")))
for fam in ("fly-and-drive", "no-reservation"):
    for slug in pick(live[fam], 40):
        sample.append((fam, "en", "", slug, f"/{fam}/{slug}"))

EN_SW = set("the and of to in is for with on at by from this that are be it as or an you your".split())
FR_SW = set("le la les et des du de un une est pour dans sur au aux avec par vous votre ce cette qui que".split())
DE_SW = set("der die das und den dem des ein eine ist für mit auf im in von zu sie ihr nicht oder als".split())

def main_text(h):
    m = re.search(r"<main[^>]*>(.*?)</main>", h, re.S)
    body = m.group(1) if m else h
    body = re.sub(r"<(script|style|svg|noscript)[^>]*>.*?</\1>", " ", body, flags=re.S)
    body = re.sub(r"<(nav|footer|header)[^>]*>.*?</\1>", " ", body, flags=re.S)
    t = html.unescape(re.sub(r"<[^>]+>", "\n", body))
    return [x.strip() for x in re.split(r"\n+|(?<=[.!?])\s+", t) if len(x.strip()) > 2]

def lang_of(sentence):
    w = re.findall(r"[a-zà-ÿäöüß']+", sentence.lower())
    if len(w) < 4:
        return None
    sc = {"en": sum(x in EN_SW for x in w), "fr": sum(x in FR_SW for x in w), "de": sum(x in DE_SW for x in w)}
    best = max(sc, key=sc.get)
    return best if sc[best] >= 2 else None

def head(h):
    g = lambda rx: (re.search(rx, h, re.S) or [None, None])[1]
    return {
        "title": html.unescape(g(r"<title>(.*?)</title>") or ""),
        "description": html.unescape(g(r'<meta name="description" content="([^"]*)"') or ""),
        "canonical": g(r'<link rel="canonical" href="([^"]+)"'),
        "robots": g(r'<meta name="robots" content="([^"]+)"'),
        "hreflang": dict(re.findall(r'<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"', h, re.I)),
        "h1": len(re.findall(r"<h1[\s>]", h)),
        "final": g(r"<!--final ([^>]+)-->"), "status": g(r"<!--status (\d+)-->"),
    }

pages = []
seen_paths = set()
sample = [x for x in sample if not (x[4] in seen_paths or seen_paths.add(x[4]))]  # each URL once
for i, (fam, loc, c, slug, path) in enumerate(sample):
    h = fetch(path)
    pages.append({"family": fam, "locale": loc, "country": c, "slug": slug, "path": path, **head(h), "sentences": main_text(h)})
    if i % 50 == 0:
        print(i, len(sample), flush=True)

# Template sentences: shared by >= 40% of pages of the same locale+family.
groups = defaultdict(list)
for p in pages:
    groups[(p["family"], p["locale"])].append(p)
template = {}
for k, ps in groups.items():
    cnt = Counter(s for p in ps for s in set(p["sentences"]))
    template[k] = {s for s, n in cnt.items() if n >= max(2, 0.4 * len(ps))}

for p in pages:
    tpl = template[(p["family"], p["locale"])]
    words = lambda ss: sum(len(s.split()) for s in ss)
    p["words"] = words(p["sentences"])
    p["template_words"] = words([s for s in p["sentences"] if s in tpl])
    p["unique_words"] = p["words"] - p["template_words"]
    if p["locale"] in ("de", "fr"):
        langs = [lang_of(s) for s in p["sentences"]]
        en = sum(len(s.split()) for s, l in zip(p["sentences"], langs) if l == "en")
        p["english_words"] = en
        p["english_share"] = round(en / max(1, p["words"]), 3)
        p["english_samples"] = [s[:120] for s, l in zip(p["sentences"], langs) if l == "en"][:5]
    full = SITE + p["path"]
    p["canonical_ok"] = p["canonical"] == full
    hl = p["hreflang"]
    p["hreflang_ok"] = bool(hl) and "x-default" in hl and hl.get(p["locale"]) == full

by_slug = defaultdict(dict)
for p in pages:
    if p["family"] == "place":
        by_slug[p["slug"]][p["locale"]] = p
for s, d in by_slug.items():
    for loc in ("de", "fr"):
        if loc in d and "en" in d:
            p, e = d[loc], d["en"]
            p["title_same_as_en"] = p["title"] == e["title"]
            p["description_same_as_en"] = p["description"] == e["description"]
            p["reciprocal"] = e["hreflang"].get(loc) == SITE + p["path"] and p["hreflang"].get("en") == SITE + e["path"]

def summarize(ps):
    n = len(ps)
    if not n:
        return {}
    med = lambda k: sorted(x.get(k, 0) for x in ps)[n // 2]
    titles = Counter(x["title"] for x in ps); descs = Counter(x["description"] for x in ps)
    out = {"pages": n, "median_words": med("words"), "median_unique_words": med("unique_words"),
           "dup_titles": sum(v for v in titles.values() if v > 1), "dup_descriptions": sum(v for v in descs.values() if v > 1),
           "canonical_ok": sum(x["canonical_ok"] for x in ps), "hreflang_ok": sum(x["hreflang_ok"] for x in ps),
           "noindex": sum(1 for x in ps if (x["robots"] or "").startswith("noindex")), "redirected": sum(1 for x in ps if x["final"] and x["final"] != SITE + x["path"])}
    if ps[0]["locale"] in ("de", "fr"):
        out.update(median_english_share=sorted(x.get("english_share", 0) for x in ps)[n // 2],
                   pages_english_over_20pct=sum(1 for x in ps if x.get("english_share", 0) > 0.2),
                   title_same_as_en=sum(1 for x in ps if x.get("title_same_as_en")),
                   description_same_as_en=sum(1 for x in ps if x.get("description_same_as_en")),
                   reciprocal_hreflang=sum(1 for x in ps if x.get("reciprocal")))
    return out

report = {"sample_size": len(pages), "by_locale_country": {}, "by_family": {}}
for (fam, loc), ps in groups.items():
    report["by_family"][f"{fam}:{loc}"] = summarize(ps)
    if fam == "place":
        for c in sorted({x["country"] for x in ps}):
            report["by_locale_country"][f"{loc}/{c}"] = summarize([x for x in ps if x["country"] == c])
eng = Counter(s for p in pages if p["locale"] in ("de", "fr") for s in p.get("english_samples", []))
report["top_english_sentences_on_de_fr"] = eng.most_common(25)
json.dump(report, open(os.path.join(os.path.dirname(__file__), "locale_quality.json"), "w"), indent=1, ensure_ascii=False)
json.dump([{k: v for k, v in p.items() if k != "sentences"} for p in pages], open(os.path.join(CACHE, "pages.json"), "w"), ensure_ascii=False)
print(json.dumps(report["by_family"], indent=1, ensure_ascii=False))

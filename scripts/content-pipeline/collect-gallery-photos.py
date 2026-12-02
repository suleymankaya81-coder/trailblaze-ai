#!/usr/bin/env python3
"""Collect gallery photo candidates for published places that have no gallery (no AI, no database writes).

Identity chain: the place's stored Wikipedia article -> its Wikidata item -> that item's Commons category (P373 or
the commonswiki sitelink) -> files directly in that category. Search results and sub-categories are never used.
Kept: files whose title names the place, landscape JPEGs >= 1280 px with a CC BY / CC BY-SA / CC0 / public-domain licence and a named author; maps,
signs, logos, drawings, old photos and the place's current cover are skipped. Up to three per place.

Input : /tmp/dest_rows.json (slug, name, gallery, photo_credit, park_authority, permit_source_url) from the public read.
Output: scripts/content-pipeline/gallery-topup/candidates.json (resumable; rerun continues where it stopped).
"""
import html, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request
from pathlib import Path

OUT = Path(os.environ.get("OUT") or Path(__file__).parent / "gallery-topup" / "candidates.json")
UA = "WildParkRoutes gallery top-up (info@wildparkroutes.com)"
BAD = re.compile(r"\b(maps?|karte|carte|mapa|kaart|kart|logo|signs?|signage|schild|skilt|wappen|coat of arms|flag|diagram|plan|plaque|tafel|panneau|portrait|locator|location|satellite|landsat|sentinel|herbarium|specimen|stamp|poster|drawing|painting|engraving|lithograph|sketch|illustration|chart|graph|scheme|icon|symbol|banner|interior|museum|memorial|grave|tomb|toilet|parking|car park|info|board|aerial|iss\d+|nasa|centro|centre|center|maison|casa|haus|festa|fest|festival|visitor|besucher|hotel|restaurant|church|kirche|coral|fungus|fungi|flower|flowers|flora|fauna|bird|birds|vogel|insect|beetle|butterfly|moth|spider|lichen|moss|plant|bacteria|cyanobacteria|digitalis|people|person|group|team|event|race|rally|concert|station|petrol|shop|store)\b", re.I)
LICENSE = re.compile(r"^(CC BY(-SA)? \d\.\d|CC0( 1\.0)?|Public domain)$", re.I)

def api(host, params, tries=4):
    url = f"https://{host}/w/api.php?" + urllib.parse.urlencode({**params, "format": "json", "maxlag": "5"})
    for n in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30) as r:
                d = json.load(r)
            if "error" in d and d["error"].get("code") == "maxlag": time.sleep(5); continue
            return d
        except Exception as e:  # network hiccup: wait and retry, then give up on this request
            time.sleep(2 + 3 * n); err = e
    print("api failed", host, str(err)[:120], file=sys.stderr); return {}

def wiki_ref(row):
    for u in (row.get("park_authority"), row.get("permit_source_url")):
        m = re.match(r"https://([a-z-]+)\.wikipedia\.org/wiki/([^#?]+)", u or "")
        if m: return m.group(1), urllib.parse.unquote(m.group(2)).replace("_", " ")
    return None

def chunks(xs, n):
    for i in range(0, len(xs), n): yield xs[i:i + n]

GENERIC = set("national nationalpark park parc parco parque parks nature natural naturel naturale naturpark naturreservat reserve reserva reservat regional regionale regionalny forest forêt wald lake lago lac mount mountain mountains monte island islands isla beach falls waterfall river valley coast coastal track trail area hiking state provincial county north south east west upper lower great little saint santa from with near the and des les del dell della delle".split())
def fold(v): return "".join(c for c in unicodedata.normalize("NFKD", v.lower()) if not unicodedata.combining(c))
def name_words(*names):
    """Distinctive words (3+ letters, not generic) of the place and category names; a file title must contain one."""
    return {w for n in names for w in re.findall(r"[a-z]{3,}", fold(n or "")) if w not in GENERIC}

def text(v): return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", v or ""))).strip()

def main():
    rows = [r for r in json.load(open("/tmp/dest_rows.json")) if not r["gallery"]]
    if os.environ.get("SAMPLE"): rows = rows[::int(os.environ["SAMPLE"])]  # dry sample run
    done = json.loads(OUT.read_text()) if OUT.exists() else {}
    refs = {r["slug"]: wiki_ref(r) for r in rows}
    # 1. article -> Wikidata item (50 titles per request, per language)
    qid = {}
    by_lang = {}
    for slug, ref in refs.items():
        if ref and slug not in done: by_lang.setdefault(ref[0], []).append((slug, ref[1]))
    for lang, items in by_lang.items():
        for part in chunks(items, 50):
            d = api(f"{lang}.wikipedia.org", {"action": "query", "prop": "pageprops", "ppprop": "wikibase_item", "redirects": "1", "titles": "|".join(t for _, t in part)})
            q = d.get("query", {})
            alias = {}
            for k in ("normalized", "redirects"):
                for x in q.get(k, []): alias[x["from"]] = x["to"]
            found = {p["title"]: p.get("pageprops", {}).get("wikibase_item") for p in q.get("pages", {}).values()}
            for slug, t in part:
                t2 = alias.get(t, t); t2 = alias.get(t2, t2)
                if found.get(t2): qid[slug] = found[t2]
    # 2. item -> Commons category
    cat = {}
    for part in chunks(sorted(set(qid.values())), 50):
        d = api("www.wikidata.org", {"action": "wbgetentities", "ids": "|".join(part), "props": "claims|sitelinks"})
        for q, e in d.get("entities", {}).items():
            c = None
            for cl in e.get("claims", {}).get("P373", []):
                c = cl.get("mainsnak", {}).get("datavalue", {}).get("value")
                if c: break
            if not c:
                s = e.get("sitelinks", {}).get("commonswiki", {}).get("title", "")
                if s.startswith("Category:"): c = s[9:]
            if c: cat[q] = c
    print("places", len(rows), "todo", sum(len(v) for v in by_lang.values()), "items", len(qid), "categories", len(cat), flush=True)
    # 3. category -> files
    n = 0
    for r in rows:
        slug = r["slug"]
        if slug in done: continue
        c = cat.get(qid.get(slug, ""))
        if not c: done[slug] = {"category": None, "photos": []}; continue
        d = api("commons.wikimedia.org", {"action": "query", "generator": "categorymembers", "gcmtitle": "Category:" + c, "gcmtype": "file", "gcmlimit": "50",
                                         "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": "1280"})
        if not d: continue  # retried on the next run
        hero = urllib.parse.unquote(re.search(r"File:([^)\s]+)", r.get("photo_credit") or "").group(1)).replace("_", " ") if re.search(r"File:([^)\s]+)", r.get("photo_credit") or "") else ""
        # The category must be about the same place: the distinctive words of one name are all in the other.
        pw, cw = name_words(r.get("name")), name_words(c)
        same = lambda a, b: a == b or (min(len(a), len(b)) >= 5 and abs(len(a) - len(b)) <= 3 and (a.startswith(b) or b.startswith(a)))  # fjord / fjorden
        inside = lambda xs, ys: bool(xs) and all(any(same(x, y) for y in ys) for x in xs)
        words = {min(x, y, key=len) for x in pw for y in cw if same(x, y)} if inside(pw, cw) or inside(cw, pw) else set()
        if not words: done[slug] = {"category": c, "photos": [], "skipped": "category name differs from place name"}; continue
        cands = []
        for p in d.get("query", {}).get("pages", {}).values():
            ii = (p.get("imageinfo") or [{}])[0]; em = ii.get("extmetadata", {})
            title = p["title"][5:]
            w, h = ii.get("width", 0), ii.get("height", 0)
            lic = text(em.get("LicenseShortName", {}).get("value")); author = text(em.get("Artist", {}).get("value")).replace(" / ", ", ").replace(";", ",")[:80].strip()
            year = re.search(r"(1[89]\d\d|20\d\d)", text(em.get("DateTimeOriginal", {}).get("value")))
            if ii.get("mime") != "image/jpeg" or w < 1280 or not h or not 1.25 <= w / h <= 2.2: continue
            if not LICENSE.match(lic) or not author or re.search(r"unknown|anonymous", author, re.I): continue
            if not any(re.search((r"\b%s\b" if len(x) < 5 else "%s") % re.escape(x), fold(title)) for x in words): continue  # the file must name this place
            if re.match(r"[A-Z][a-z]+ [a-z]+ (in|at|im|en|dans)\b", title) or re.search(r"\([A-Z][a-z]+ [a-z]+\)", title): continue  # species close-ups
            author = re.sub(r"^\(?User:", "", author).strip("() ")
            if len(author) > 40 or re.search(r"own work|illustration|appreciate|please|licen[sc]e|https?:|see below|uploader", author, re.I): continue
            if BAD.search(title) or title.rsplit(".", 1)[0] == hero.rsplit(".", 1)[0]: continue
            if year and int(year.group(1)) < 1995: continue
            thumb = ii.get("thumburl", "").split("?")[0]
            if not re.match(r"https://(upload|thumb)\.wikimedia\.org/.+\.jpe?g$", thumb, re.I): continue
            if w >= 1920: thumb = thumb.replace("/1280px-", "/1920px-")
            assessed = 1 if text(em.get("Assessments", {}).get("value")) else 0
            cands.append({"title": title, "url": thumb, "credit": author, "license": lic, "source": ii.get("descriptionurl"), "width": w, "assessed": assessed})
        cands.sort(key=lambda x: (-x["assessed"], -min(x["width"], 4000), x["title"]))
        picked, stems, authors = [], set(), {}
        for x in cands:  # skip numbered siblings of one shot; at most two photos by one author
            stem = re.sub(r"[\W\d_]+", "", x["title"].rsplit(".", 1)[0]).lower()
            if stem in stems or authors.get(x["credit"], 0) >= 2: continue
            stems.add(stem); authors[x["credit"]] = authors.get(x["credit"], 0) + 1; picked.append(x)
            if len(picked) == 3: break
        done[slug] = {"category": c, "photos": picked}
        n += 1
        if n % 50 == 0:
            OUT.write_text(json.dumps(done, ensure_ascii=False, indent=1, sort_keys=True)); print(n, flush=True)
        time.sleep(0.15)
    OUT.write_text(json.dumps(done, ensure_ascii=False, indent=1, sort_keys=True))
    got = [v for v in done.values() if v["photos"]]
    print("done", len(done), "with photos", len(got), "photos", sum(len(v["photos"]) for v in got))

main()

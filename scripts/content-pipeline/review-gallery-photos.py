#!/usr/bin/env python3
"""Second review of gallery candidates by each file's own Commons categories (no AI, no database writes).

Drops photos whose categories or titles show a subject other than scenery of the place: animals, plants and
species close-ups, signs and boards, maps, people, buildings, vehicles, crops of another kept photo.
Input : gallery-topup/candidates.json + file-categories.json   Output: gallery-topup/approved.json
"""
import json, re, unicodedata
from pathlib import Path
D = Path(__file__).parent / "gallery-topup"
BAD_CAT = re.compile(r"\b(signs?|information boards?|boards|maps?|birds?|animals?|mammals?|reptiles?|insects?|lepidoptera|butterfl\w+|sheep|cattle|cows?|horses?|goats?|deer|dogs?|fish|flora|flowers?|fungi|plants?|unidentified|people|persons?|men|women|children|portraits?|sculptures?|statues?|monuments?|memorials?|buildings?|houses?|churches|chapels?|hotels?|restaurants?|museums?|towers?|transport|vehicles?|cars|automobiles|buses|trains?|railway\w*|stations?|ships?|ferries|remote sensing|satellite\w*|events?|festivals?|competitions?|sports?|skiing|cyclists?|cycling|camping|tents|fences?|gates|entrances?|parking|toilets?|benches|bins|plaques?|logos?|diagrams?|drawings?|paintings?|black and white|historical images|history of|cemeter\w+|graves?|military|power lines|wind turbines|quarr\w+|mines|construction|dams|pumping stations?|villages in|streets? in|squares in|cities in)\b", re.I)
TAXON = re.compile(r"^[A-Z][a-z]{3,} [a-z]{4,}(us|a|um|is|ii|ae|ens|ica|ata|osa|ris|ides|ium|ea|eus|ix|yx|ops|ana|ina|ensis)( \(.*\))?( in .+)?$")
BAD_TITLE = re.compile(r"\b(cropped|crop|tablica|cartel|informativ\w*|panel|sign|entrance|fence|shed|gemaal|children|kinder|enfants|viper|adder|honeyeater|lizard|beaver|deer|sheep|cow|cows|horse|dog|bird|eagle|owl|frog|snake|butterfly|orchid|mushroom|funghi|capela|chapel|kaple|kapelle|iglesia|chiesa|ermita|church|castle|castillo|castello|schloss|aldeia|village|dorf|museum|hut|refugio|rifugio|piste|ski|windmill|bridge|kangaroo|urchin|lily|kasteel|maketa|faunareste|detail|wallaby|koala|informas\w*|centrale|idroelettrica|hydroelectric|kraftwerk|escalator\w*|eskal\w*|tram\w*)\b", re.I)
GENERIC = set("national nationalpark park parc parco parque parks nature natural naturel naturale naturpark naturreservat reserve reserva reservat regional regionale forest foret wald lake lago lac mount mountain mountains monte island islands isla beach falls waterfall river valley coast coastal track trail area state provincial county north south east west upper lower great little saint santa pointe punta cape capo cabo sierra serra with the and des les del dell della delle".split())
fold = lambda v: "".join(c for c in unicodedata.normalize("NFKD", v.lower()) if not unicodedata.combining(c))
def names_place(title, category):
    """The title carries the category's distinctive words: both when it has two or more, the single one otherwise."""
    ws = {w for w in re.findall(r"[a-z]{3,}", fold(category.split(",")[0])) if w not in GENERIC}
    t = fold(title)
    return bool(ws) and sum(w[:max(5, len(w) - 2)] in t for w in ws) >= min(2, len(ws))
cands = json.loads((D / "candidates.json").read_text()); cats = json.loads((D / "file-categories.json").read_text())
out, kept, dropped = {}, 0, 0
for slug, v in sorted(cands.items()):
    ok = []
    for p in v["photos"]:
        cs = cats.get(p["title"])
        if not cs or any(BAD_CAT.search(c) or TAXON.match(c) for c in cs) or BAD_TITLE.search(p["title"]) or not names_place(p["title"], v["category"]): dropped += 1; continue
        ok.append(p)
    if ok: out[slug] = {"category": v["category"], "photos": ok}; kept += len(ok)
(D / "approved.json").write_text(json.dumps(out, ensure_ascii=False, indent=1, sort_keys=True))
print("places", len(out), "photos", kept, "dropped", dropped)

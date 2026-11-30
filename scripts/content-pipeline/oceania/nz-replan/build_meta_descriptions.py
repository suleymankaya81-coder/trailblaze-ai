"""Search descriptions for the 43 NZ places, written from each place's own stored plan (stop names) and stored
airport drive time. Writes src/data/place-meta-descriptions.json, the completion files' seo_description and
nz-replan/meta-descriptions.sql (reviewed data change). No model calls. Run from project root."""
import json, re, unicodedata
from pathlib import Path
ROOT = Path('scripts/content-pipeline/oceania'); COMP = ROOT / 'completion'
MAX, MIN = 160, 70
# Reviewed stop picks for the multi-day plans (must be stop names of that place's stored plan).
PICKS = {
    'abel-tasman-coast-track': ['Mārahau', 'Torrent Bay', 'Bark Bay', 'Awaroa Inlet', 'Tōtaranui'],
    'abel-tasman-national-park': ['Abel Tasman Coast Track', 'Abel Tasman Monument', 'Wainui Falls Track'],
    'banks-peninsula': ['Lyttelton Harbour', 'Port Hills', 'Akaroa'],
    'cathedral-cove': ['Cathedral Cave', "Mare's Leg Cove", 'Hahei Beach', 'Hot Water Beach'],
    'craigieburn-forest-park': ['Bridge Hill Walk', 'Craigieburn Valley Track', 'Lyndon Saddle', 'Helicopter Hill'],
    'fiordland-national-park': ['Milford Sound', 'Homer Tunnel', 'Doubtful Sound', 'Dusky Sound'],
    'heaphy-track': ['Brown Hut', 'Shakespeare Flat', 'Gouland Downs'],
    'kepler-track': ['Mount Luxmore', 'Luxmore Caves', 'Iris Burn Valley', 'Iris Burn Waterfall'],
    'lake-waikaremoana-great-walk': ['Onepoto', 'Panekire Hut', 'Home Bay', 'Āniwaniwa Visitor Centre'],
    'mount-taranaki': ['Fanthams Peak', 'Pouākai Range', 'Kaitake Range'],
    'nelson-lakes-national-park': ['Lake Rotoroa', 'Travers Valley', 'Mount Franklin'],
    'oteake-conservation-park': ['Hawkdun Range', 'Saint Bathans Range', 'Saint Marys Range'],
    'paparoa-national-park': ['Punakaiki', 'Pancake Rocks and Blowholes', 'Paparoa Track'],
    'paparoa-track': ['Croesus Track', 'Moonlight Tops Hut', 'Pororari Hut', 'Pororari River Track'],
    'punakaiki': ['Pancake Rocks', 'Pororari Lagoon', 'Perpendicular Point'],
    'routeburn-track': ['Routeburn Flats Hut', 'Harris Saddle', 'Lake Mackenzie Hut', 'Earland Falls', 'Key Summit'],
    'tarawera-falls': ['Tarawera Falls', 'Tarawera River'],
    'tongariro-northern-circuit': ['Whakapapa Village', 'Mangatepopo Valley', 'Emerald Lakes', 'Tama Lakes', 'Taranaki Falls'],
    'waitomo-caves': ['Waitomo Walkway', 'Ruakuri Cave', 'Aranui Cave', 'Mangapohue Natural Bridge'],
    'westland-tai-poutini-national-park': ['Fox Glacier', 'Gillespies Beach', 'Ōkārito Lagoon', 'Copland Track', 'Welcome Flat Hut'],
}
norm = lambda s: unicodedata.normalize('NFC', s).replace('’', "'").lower()
def drive(m):
    h, r = divmod(int(m), 60)
    return f'{m} min' if h == 0 else (f'{h} h' if r == 0 else f'{h} h {r} min')
def join(xs): return xs[0] if len(xs) == 1 else ', '.join(xs[:-1]) + ' and ' + xs[-1]
def fit(cands):
    for c in cands:
        if MIN <= len(c) <= MAX: return c
    raise SystemExit('no candidate fits: ' + ' | '.join(f'{len(c)}:{c}' for c in cands))
out = {}
for slug in (ROOT / 'nz-replan/slugs.txt').read_text().split():
    f = COMP / f'{slug}.json'; d = json.loads(f.read_text()); p = d['payload']
    name, region = d['name'], p['region'].replace('Hawkes Bay', "Hawke's Bay").replace('Bay Of Plenty', 'Bay of Plenty').replace('Manawatu Whanganui', 'Manawatū-Whanganui')
    air, mins = p.get('nearest_airport_name'), p.get('drive_minutes')
    days = p['travel_plan']['days']; n = len(days)
    arrive = f'{drive(mins)} by road from {air}' if air and mins else None
    if n >= 2:
        picks = PICKS[slug]; stops = [norm(s['name']) for dy in days for s in dy['stops']]
        for pk in picks:
            assert any(norm(pk) in s for s in stops), (slug, pk)
        c = []
        for k in range(len(picks), 1, -1):
            lead = f'{name}: {n}-day plan with {join(picks[:k])}.'
            c += [f'{lead} Map, {arrive}, stays and RV rentals.', f'{lead} Map, {arrive}.', f'{lead} Map, stays and RV rentals.']
        desc = fit(c)
    else:
        assert slug not in PICKS, slug
        where = f'{name} on the West Coast, New Zealand' if region == 'West Coast' else f'{name} in {region}, New Zealand'
        desc = fit([f'{where}: {arrive}. Trip planner with map, arrival route, nearby places, stays and RV rentals.',
                    f'{where}: {arrive}. Trip planner with map, nearby places, stays and RV rentals.',
                    f'{where}: {arrive}. Map, nearby places, stays and RV rentals.',
                    f'{name}, New Zealand: {arrive}. Map, nearby places, stays and RV rentals.',
                    f'{name}: {arrive}. Map, stays and RV rentals.'])
    out[slug] = desc
    for k in ('payload',):
        d[k]['seo_description'] = desc
    f.write_text(json.dumps(d, ensure_ascii=False, indent=2) + '\n')
assert len(out) == 43 and len(set(out.values())) == 43
Path('src/data/place-meta-descriptions.json').write_text(json.dumps(out, ensure_ascii=False, indent=2) + '\n')
q = lambda s: "'" + s.replace("'", "''") + "'"
sql = 'update public.destinations d set seo_description = v.t, updated_at = now() from (values\n' + ',\n'.join(f'  ({q(k)}, {q(v)})' for k, v in out.items()) + "\n) as v(s, t) where d.slug = v.s and d.country_code = 'nz';\n"
(ROOT / 'nz-replan/meta-descriptions.sql').write_text(sql)
for k, v in out.items(): print(len(v), v)

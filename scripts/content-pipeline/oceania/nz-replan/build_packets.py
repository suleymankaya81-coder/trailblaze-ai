"""Source packets for the 43 NZ places from the identity-checked English Wikipedia articles
(scripts/audits/seo-structure-5/nz-tagline-rewrite.json). Existing packets are never overwritten. Run from project root."""
import json, time, datetime, requests
from pathlib import Path
from urllib.parse import unquote
ROOT = Path('scripts/content-pipeline'); OUT = ROOT / 'source-packets'
src = json.loads(Path('scripts/audits/seo-structure-5/nz-tagline-rewrite.json').read_text())
H = {'User-Agent': 'WildParkRoutes/1.0 (https://wildparkroutes.com; info@wildparkroutes.com)'}
slugs = []
for slug, v in src.items():
    slugs.append(slug); p = OUT / f'{slug}.json'
    if p.exists(): continue
    title = unquote(v['source'].rsplit('/wiki/', 1)[1]).replace('_', ' ')
    d = requests.get('https://en.wikipedia.org/w/api.php', params={'action': 'query', 'format': 'json', 'formatversion': 2, 'titles': title, 'redirects': 1, 'prop': 'extracts', 'explaintext': 1}, headers=H, timeout=30).json()
    text = d['query']['pages'][0].get('extract', '')[:14000]
    p.write_text(json.dumps({'slug': slug, 'approved_for_generation': True, 'country_code': 'nz', 'evidence_policy': 'dach-wikipedia-overview', 'identity_verified': True,
        'sources': [{'url': v['source'], 'kind': 'wikipedia', 'fetched_at': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'text': text, 'generation_excerpts': []}], 'approved_stops': []}, ensure_ascii=False, indent=2))
    print(slug, len(text)); time.sleep(0.3)
(ROOT / 'oceania/nz-replan/slugs.txt').write_text('\n'.join(slugs) + '\n')

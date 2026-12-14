"""Fetch each park's nps.gov planning pages (index, basicinfo, fees, permitsandreservations and the
reservation/permit/shuttle/camping/tour pages linked from them) and store block-level text per URL.
Output: cache/pages.json.gz {url: {status, text, fetched_at, recgov: [links]}}. Re-running skips cached URLs.
Usage: python3 fetch_pages.py <code> [<code> ...]"""
import sys,re,json,gzip,os,datetime,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
from bs4 import BeautifulSoup
HERE=os.path.dirname(os.path.abspath(__file__)); CACHE=os.path.join(HERE,"cache","pages.json.gz")
UA={"User-Agent":"WildParkRoutes/1.0 (info@wildparkroutes.com)"}
KW=re.compile(r"reserv|permit|timed|entry|shuttle|camp|tour|ticket|backcountry|wilderness|vehicle|sunrise|cave|tram|ferry|boat|lottery",re.I)
BLOCK=['p','li','h1','h2','h3','h4','h5','h6','td','th','tr','div','br','section','dt','dd','summary','figcaption','ul','ol','table']
def get(u):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40)
        if r.geturl().rstrip('/')!=u.rstrip('/') and '/planyourvisit/' not in r.geturl(): return dict(status="redirect:"+r.geturl())
        s=BeautifulSoup(r.read(),'html.parser'); m=s.find(id='main') or s.body or s
        for t in m(['script','style','noscript']): t.decompose()
        links=[(urllib.parse.urljoin(u,a['href']).split('#')[0],a.get_text(' ',strip=True)) for a in m.find_all('a',href=True)]
        for t in m.find_all(BLOCK): t.insert_before('\n'); t.append('\n')
        lines=[' '.join(l.replace('\xa0',' ').split()) for l in m.get_text('').split('\n')]
        text='\n'.join(l for l in lines if l)
        return dict(status=200,text=text,links=links,fetched_at=datetime.datetime.now(datetime.timezone.utc).isoformat())
    except Exception as e:
        return dict(status=str(getattr(e,'code',type(e).__name__)))
def park(code,cache):
    base=f"https://www.nps.gov/{code}/planyourvisit/"
    seeds=[base+p+".htm" for p in ("index","basicinfo","fees","permitsandreservations")]
    res={u:(cache.get(u) if cache.get(u,{}).get('status')==200 else get(u)) for u in seeds}
    cand={}
    for u,r in res.items():
        for h,t in r.get('links',[]):
            h=h.replace('http://','https://')
            if h.startswith(base) and h.endswith('.htm') and h not in res and (KW.search(h) or KW.search(t)): cand.setdefault(h,t)
    for h in list(cand)[:14]: res[h]=cache.get(h) if cache.get(h,{}).get('status')==200 else get(h)
    for u,r in res.items():
        r['recgov']=sorted({h for h,_ in r.get('links',[]) if 'recreation.gov' in h})[:12]
    return code,res
if __name__=="__main__":
    cache=json.load(gzip.open(CACHE,'rt')) if os.path.exists(CACHE) else {}
    with ThreadPoolExecutor(8) as ex:
        for code,res in ex.map(lambda c:park(c,cache),sys.argv[1:]):
            cache.update(res)
            print(code,sum(r['status']==200 for r in res.values()),"ok",[u.rsplit('/',1)[1]+"="+str(r['status']) for u,r in res.items() if r['status']!=200])
    json.dump(cache,gzip.open(CACHE,'wt'))
    print("urls",len(cache))

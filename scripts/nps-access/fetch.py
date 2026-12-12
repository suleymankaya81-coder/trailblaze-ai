import os, re, time, json, html, ssl
import concurrent.futures as cf
import urllib.request, urllib.error
CODES = {"acadia":"acad","arches-national-park":"arch","badlands-national-park":"badl","big-bend-national-park":"bibe","biscayne-national-park":"bisc","black-canyon-of-the-gunnison":"blca","bryce-canyon":"brca","canyonlands-national-park":"cany","capitol-reef-national-park":"care","carlsbad-caverns-national-park":"cave","channel-islands-national-park":"chis","congaree-national-park":"cong","crater-lake-national-park":"crla","cuyahoga-valley-national-park":"cuva","death-valley-national-park":"deva","denali-national-park":"dena","dry-tortugas-national-park":"drto","everglades-national-park":"ever","gates-of-the-arctic-national-park":"gaar","gateway-arch-national-park":"jeff","glacier":"glac","glacier-bay-national-park":"glba","grand-canyon":"grca","grand-teton":"grte","great-basin-national-park":"grba","great-sand-dunes-national-park":"grsa","great-smoky-mountains":"grsm","guadalupe-mountains-national-park":"gumo","haleakala-national-park":"hale","hawaii-volcanoes-national-park":"havo","hot-springs-national-park":"hosp","indiana-dunes-national-park":"indu","isle-royale-national-park":"isro","joshua-tree":"jotr","katmai-national-park":"katm","kenai-fjords-national-park":"kefj","kings-canyon-national-park":"seki","lake-clark-national-park":"lacl","lassen-volcanic-national-park":"lavo","mammoth-cave-national-park":"maca","mesa-verde-national-park":"meve","mount-rainier":"mora","new-river-gorge-national-park":"neri","north-cascades-national-park":"noca","olympic":"olym","padre-island-national-seashore":"pais","petrified-forest-national-park":"pefo","pinnacles-national-park":"pinn","redwood-national-and-state-parks":"redw","rocky-mountain":"romo","saguaro-national-park":"sagu","shenandoah":"shen","theodore-roosevelt-national-park":"thro","voyageurs-national-park":"voya","white-sands-national-park":"whsa","wind-cave-national-park":"wica","wrangell-st-elias-national-park":"wrst","yellowstone":"yell","yosemite":"yose","zion":"zion"}
PAGES = ["basicinfo.htm","fees.htm","permits.htm","reservations.htm","index.htm"]
ctx = ssl.create_default_context()
def totext(h):
    m = re.search(r'<main[^>]*>(.*?)</main>', h, re.S|re.I)
    if m: h = m.group(1)
    h = re.sub(r'<(script|style|nav|footer|header)[^>]*>.*?</\1>', ' ', h, flags=re.S|re.I)
    h = re.sub(r'<(br|/p|/li|/h\d|/div|/tr)[^>]*>', '\n', h, flags=re.I)
    h = re.sub(r'<[^>]+>', ' ', h)
    h = html.unescape(h)
    h = re.sub(r'[ \t ]+', ' ', h)
    h = re.sub(r'\n\s*\n+', '\n', h)
    return h.strip()
def job(it):
    slug, code, page = it
    url = f"https://www.nps.gov/{code}/planyourvisit/{page}"
    fn = f"/home/claude/nps/raw/{code}__{page}.json"
    if os.path.exists(fn): return "cached"
    req = urllib.request.Request(url, headers={"User-Agent":"Mozilla/5.0"})
    st, body, final = 0, "", url
    try:
        with urllib.request.urlopen(req, timeout=30, context=ctx) as r:
            st, body, final = r.status, r.read().decode("utf-8","replace"), r.geturl()
    except urllib.error.HTTPError as e:
        st = e.code
    except Exception:
        st = 0
    time.sleep(0.3)
    json.dump({"slug":slug,"code":code,"url":url,"final":final,"status":st,"text":totext(body) if st==200 else ""}, open(fn,"w"))
    return st
if __name__=="__main__":
    seen = {}
    for s,c in CODES.items(): seen.setdefault(c, s)
    items = [(s,c,p) for c,s in seen.items() for p in PAGES]
    with cf.ThreadPoolExecutor(4) as ex:
        res = list(ex.map(job, items))
    from collections import Counter
    print(Counter(res))

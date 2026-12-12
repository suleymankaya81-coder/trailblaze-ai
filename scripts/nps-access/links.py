import os,re,json,time,ssl,html,glob
import concurrent.futures as cf
import urllib.request, urllib.error
import sys
sys.path.insert(0,'/home/claude/nps/scripts')
from fetch import CODES, totext, ctx
PAGES=["basicinfo.htm","fees.htm","permits.htm","index.htm"]
HK=re.compile(r'(reserv|timed|permit|ticket|lottery|shuttle|angels|fiery|entry|sunrise|vehicle|tour)',re.I)
def get(url):
    req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0"})
    try:
        with urllib.request.urlopen(req,timeout=30,context=ctx) as r: return r.status,r.read().decode('utf-8','replace')
    except urllib.error.HTTPError as e: return e.code,""
    except Exception: return 0,""
def disc(it):
    code,page=it
    st,h=get(f"https://www.nps.gov/{code}/planyourvisit/{page}")
    time.sleep(0.25)
    out=set()
    for m in re.finditer(r'href="([^"#?]+)"',h):
        u=m.group(1)
        if u.startswith('/'+code+'/planyourvisit/') and u.endswith('.htm') and HK.search(u):
            b=u.split('/')[-1]
            if b not in PAGES+["reservations.htm"]: out.add(u)
    return code,out
seen={}
for s,c in CODES.items(): seen.setdefault(c,s)
items=[(c,p) for c in seen for p in PAGES]
with cf.ThreadPoolExecutor(4) as ex: res=list(ex.map(disc,items))
found={}
for c,o in res: found.setdefault(c,set()).update(o)
tot=0
def dl(it):
    c,u=it
    fn=f"/home/claude/nps/raw/{c}__X_{u.split('/')[-1]}.json"
    if os.path.exists(fn): return 1
    st,h=get("https://www.nps.gov"+u); time.sleep(0.25)
    json.dump({"slug":seen[c],"code":c,"url":"https://www.nps.gov"+u,"final":"","status":st,"text":totext(h) if st==200 else ""},open(fn,"w"))
    return 1
todo=[]
for c,o in found.items():
    for u in sorted(o)[:6]: todo.append((c,u))
with cf.ThreadPoolExecutor(4) as ex: list(ex.map(dl,todo))
print(len(todo),'extra pages')
json.dump({c:sorted(o)[:6] for c,o in found.items()},open('/home/claude/nps/extra_links.json','w'),indent=1)

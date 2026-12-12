import json,glob,re,sys,datetime
sys.path.insert(0,'/home/claude/nps/scripts')
from fetch import CODES
from spec import R
def norm(s): return re.sub(r'\s+',' ',s).strip()
slugs={}
for s,c in CODES.items(): slugs.setdefault(c,[]).append(s)
pages={}
for f in sorted(glob.glob('raw/*.json')):
    d=json.load(open(f))
    pages.setdefault(d['code'],[]).append(d)
def find(code,phrase,hint):
    exact=phrase.startswith('=')
    phrase=phrase.lstrip('=')
    ps=[p for p in pages[code] if p['status']==200]
    ps.sort(key=lambda p:(0 if hint and hint in p['url'] else 1, p['url']))
    for p in ps:
        t=norm(p['text'])
        i=t.find(phrase)
        if i<0: continue
        start=i
        j=t.find('. ',i+len(phrase)-1)
        end=i+len(phrase) if exact else (j+1 if j>=0 else min(len(t),i+300))
        q=t[start:end].strip()
        trunc=False
        if len(q)>300:
            q=q[:297].rsplit(' ',1)[0]+'…'; trunc=True
        return p,q,trunc
    return None,None,False
out={}; errs=[]
for code,sl in slugs.items():
    pass
for code,phrase,scope,rtype,status,applies,year,hint in R:
    rec={'conflict':status=='conflict','scope':scope,'rule_type':rtype,'status':status,'applies_to':applies,'season_year':year}
    if phrase is None:
        rec['quote']=None; rec['source_url']=None
    else:
        p,q,tr=find(code,phrase,hint)
        if not p: errs.append((code,phrase)); continue
        body=norm(p['text'])
        chk=q[:-1] if q.endswith('…') else q
        assert chk in body,(code,phrase)
        rec['quote']=q; rec['source_url']=p['url']; rec['quote_truncated']=tr
    out.setdefault(code,[]).append(rec)
final=[]
now=datetime.date.today().isoformat()
for code,sl in slugs.items():
    checked=[{'url':p['url'],'ok':p['status']==200} for p in pages.get(code,[]) if p['status']==200]
    recs=out.get(code,[])
    final.append({'nps_code':code,'slugs':sl,'designation':'national_seashore' if code=='pais' else 'national_park','checked_at':now,'pages_read':[c['url'] for c in checked],'rules':recs})
json.dump({'generated':now,'source':'nps.gov (official park pages only)','parks':final},open('access-rules.json','w'),indent=1,ensure_ascii=False)
print('errors:',errs)
print('parks',len(final),'rules',sum(len(x['rules']) for x in final))
missing=[c for c in slugs if c not in out]; print('no records:',missing)

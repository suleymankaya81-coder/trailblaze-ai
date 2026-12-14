"""Print candidate requirement sentences (REQ) and 'not required' sentences (NEG) per park from cache/pages.json.gz."""
import sys,re,json,gzip,os
HERE=os.path.dirname(os.path.abspath(__file__))
C=json.load(gzip.open(os.path.join(HERE,"cache","pages.json.gz"),'rt'))
TOP=re.compile(r"timed.entry|vehicle reservation|reservations? (is|are|will be) (now )?required|requires? (a |an )?(advance[d]? )?(reservation|permit|ticket)|permits? (is|are) required|must (have|obtain|purchase|get|make|reserve|book)[^.]{0,40}(permit|reservation|ticket)|by reservation only|reservation.only|tickets? (is|are) required|required to (obtain|have|get|make)|need (a|to make a|to have a|an advance) (reservation|permit|ticket)|shuttle[^.]{0,60}(only|required|mandatory)|only (way|accessible) [^.]{0,40}(shuttle|bus|boat|ferry)|lottery",re.I)
NEG=re.compile(r"(no|not|n't|without)[^.]{0,50}(reservation|timed|permit|ticket)s?[^.]{0,40}(required|needed|necessary|need)|do(es)? not (need|require|offer)[^.]{0,40}(reservation|permit|ticket)|first.come,? first.served",re.I)
SKIP=re.compile(r"special use|film|photograph|wedding|commercial|research|scientific|first amendment|CUA|media|ashes|drone",re.I)
def sents(text):
    for line in text.split('\n'):
        for s in re.split(r'(?<=[.!?])\s+',line):
            if 25<len(s)<420: yield s
n=int(sys.argv[1])
for code in sys.argv[2:]:
    pages={u:r for u,r in C.items() if f"/{code}/planyourvisit/" in u}
    ok=[u.rsplit('/',1)[1][:-4] for u,r in pages.items() if r['status']==200]; bad=[u.rsplit('/',1)[1][:-4]+"="+str(r['status']) for u,r in pages.items() if r['status']!=200]
    print(f"\n### {code} ok: {' '.join(ok)} | fail: {' '.join(bad)}")
    seen=set(); req=[]; neg=[]
    for u,r in pages.items():
        if r['status']!=200: continue
        p=u.rsplit('/',1)[1][:-4]
        for s in sents(r['text']):
            k=s.lower()[:80]
            if k in seen or SKIP.search(s): continue
            if TOP.search(s): seen.add(k); req.append((p,s))
            elif NEG.search(s) and re.search(r"enter|entry|entrance|park|visit|timed",s,re.I) and not re.search("first.come",s,re.I): seen.add(k); neg.append((p,s))
    for p,s in req[:n]: print(f"R[{p}] {s[:270]}")
    for p,s in neg[:4]: print(f"N[{p}] {s[:230]}")

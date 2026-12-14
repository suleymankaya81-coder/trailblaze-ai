"""ctx.py 'code::page::regex' ... -> print the block line(s) (and previous line) matching the regex."""
import sys,re,json,gzip,os
C=json.load(gzip.open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"cache","pages.json.gz"),'rt'))
for a in sys.argv[1:]:
    code,page,rx=a.split('::',2); n=0
    for u,r in C.items():
        if f"/{code}/planyourvisit/" not in u or r['status']!=200: continue
        p=u.rsplit('/',1)[1][:-4]
        if page!='*' and p!=page: continue
        L=r['text'].split('\n')
        for i,l in enumerate(L):
            if re.search(rx,l,re.I) and n<3:
                n+=1; print(f"<{code}/{p}> {L[i-1][:160]} ¶ {l[:520]}")

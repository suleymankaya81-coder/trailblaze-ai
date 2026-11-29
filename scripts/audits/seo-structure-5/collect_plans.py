"""Collect stored travel plans per slug from the repo bundles (multi-day plans win). Usage: collect_plans.py <out.json>"""
import glob, json, os, sys
plans = {}
for p in sorted(glob.glob("scripts/content-pipeline/*/completion/*.json")) + sorted(glob.glob("scripts/content-pipeline/combined-content/*.json")):
    try:
        j = json.load(open(p))
    except Exception:
        continue
    if not isinstance(j, dict):
        continue
    s = j.get("slug") or os.path.basename(p)[:-5]
    pl = ((j.get("bundle") or {}).get("travel") or {}).get("plan") or (j.get("payload") or {}).get("travel_plan")
    if pl and (s not in plans or j.get("method") == "multiday-verbatim-quotes"):
        plans[s] = pl
json.dump(plans, open(sys.argv[1], "w"))
print(len(plans))

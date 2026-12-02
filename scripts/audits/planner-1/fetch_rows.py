#!/usr/bin/env python3
"""Read-only: published destinations (slug, name, country, type, hero, coords) via the public REST API with the
publishable key from .env (never printed). Writes JSON to the path given. SELECT only; no writes."""
import json, os, sys, urllib.request
U, K = os.environ["SUPABASE_URL"], os.environ["SUPABASE_PUBLISHABLE_KEY"]
H = {"apikey": K, "Authorization": f"Bearer {K}", "User-Agent": "WildParkRoutes-PlannerAudit/1.0 (read-only)"}
def get(q):
    out, off = [], 0
    while True:
        rows = json.load(urllib.request.urlopen(urllib.request.Request(f"{U}/rest/v1/{q}&offset={off}&limit=1000", headers=H), timeout=60))
        out += rows
        if len(rows) < 1000: return out
        off += 1000
rows = get("destinations?select=slug,name,country_code,destination_type,status,hero_image,lat,lng,region&status=eq.published&order=slug")
json.dump(rows, open(sys.argv[1], "w"))
print(len(rows))

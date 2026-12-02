#!/usr/bin/env python3
"""Write reviewed gallery photos (gallery-topup/approved.json) to published places that still have no gallery.

Guarded: the update only matches a row whose gallery is still empty, the stored cover credit is kept and the gallery credits are added
(a leftover gallery credit of an emptied gallery is replaced) in the format parsePhotoCredit reads, and every write is read back. The previous credit text is kept in
gallery-topup/applied.json, so a place can be restored by clearing gallery and writing that text back. Resumable.
Run: python3 scripts/content-pipeline/apply-gallery-topup.py [--dry-run]
"""
import json, os, sys, requests
from pathlib import Path
D = Path(__file__).parent / "gallery-topup"
REST = os.environ["SUPABASE_URL"] + "/rest/v1"; SK = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
H = {"apikey": SK, "Authorization": "Bearer " + SK, "Content-Type": "application/json", "Prefer": "return=representation"}
DRY = "--dry-run" in sys.argv
approved = json.loads((D / "approved.json").read_text())
LOG = D / "applied.json"; applied = json.loads(LOG.read_text()) if LOG.exists() else {}
rows = {}
for i in range(0, 10000, 1000):
    part = requests.get(f"{REST}/destinations?select=slug,hero_image,gallery,photo_credit&status=eq.published&order=slug.asc", headers={**H, "Range": f"{i}-{i + 999}"}, timeout=60).json()
    rows.update({r["slug"]: r for r in part})
    if len(part) < 1000: break
done = skipped = 0
for slug, v in sorted(approved.items()):
    r = rows.get(slug)
    if slug in applied or not r or r["gallery"] or not (r["photo_credit"] or "").startswith("Hero:"): skipped += 1; continue
    photos = [p for p in v["photos"] if p["url"] != r["hero_image"] and ";" not in p["credit"] and " / " not in p["credit"]]
    if not photos: skipped += 1; continue
    body = {"gallery": [p["url"] for p in photos],
            "photo_credit": r["photo_credit"].split(" · Gallery:")[0] + " · Gallery: " + "; ".join(f"{p['credit']} / {p['license']} via Wikimedia Commons" for p in photos)}
    if not DRY:
        res = requests.patch(f"{REST}/destinations", params={"slug": "eq." + slug, "gallery": "eq.{}", "status": "eq.published"}, headers=H, json=body, timeout=60)
        back = res.json() if res.ok else []
        if len(back) != 1 or back[0]["gallery"] != body["gallery"] or back[0]["photo_credit"] != body["photo_credit"]:
            print("not written", slug, res.status_code, res.text[:200], file=sys.stderr); continue
        applied[slug] = {"previous_photo_credit": r["photo_credit"], "photos": len(photos)}
        if len(applied) % 100 == 0: LOG.write_text(json.dumps(applied, ensure_ascii=False, indent=0, sort_keys=True)); print(len(applied), flush=True)
    done += 1
if not DRY: LOG.write_text(json.dumps(applied, ensure_ascii=False, indent=0, sort_keys=True))
print("dry run" if DRY else "written", done, "skipped", skipped, "total applied", len(applied))

"""List suspicious values in the NZ export (nothing is fixed). Writes export-anomalies.csv.
Checks: duplicate plan/stop text across places, identical stops inside one plan, taglines that only repeat the
name, drive times of 0 or > 6 h, airport farther than 300 km in a straight line, stored boilerplate fields.
"""
import csv, json, math, re
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).parent
rows = json.loads((HERE / "nz-43-export.json").read_text())
BOILER = re.compile(r"no verified|check official|do(es)? not establish|not verified|are separate checks|check the official|check visitor access", re.I)
out = []
def flag(slug, kind, detail):
    out.append({"slug": slug, "issue": kind, "detail": detail[:300]})

detail_owner = defaultdict(set)
for r in rows:
    for d in r["travel_plan"].get("days", []):
        for s in d.get("stops", []):
            t = (s.get("detail") or "").strip()
            if len(t) > 40: detail_owner[t].add(r["slug"])
for t, owners in detail_owner.items():
    if len(owners) > 1:
        for o in sorted(owners): flag(o, "stop text shared with another place", f"{', '.join(sorted(owners - {o}))}: {t[:120]}")
for r in rows:
    s, name = r["slug"], r["name"]
    stops = [(x.get("name") or "").strip().lower() for d in r["travel_plan"].get("days", []) for x in d.get("stops", [])]
    dup = sorted({x for x in stops if stops.count(x) > 1})
    if dup: flag(s, "same stop repeated in the plan", ", ".join(dup))
    details = [(x.get("detail") or "").strip() for d in r["travel_plan"].get("days", []) for x in d.get("stops", [])]
    if len(details) > 1 and len(set(details)) < len(details): flag(s, "identical stop details inside the plan", f"{len(details) - len(set(details))} repeats")
    tg = (r.get("tagline") or "").strip()
    if not tg: flag(s, "empty tagline", "")
    elif re.sub(r"\W", "", tg.lower()).startswith(re.sub(r"\W", "", name.lower())) and len(tg) < len(name) + 30:
        flag(s, "tagline repeats the name", tg)
    if r.get("seo_description", "").strip() == tg: flag(s, "seo_description equals tagline", tg[:80])
    m = r.get("drive_minutes")
    if m is None or m == 0 or m > 360: flag(s, "implausible drive time", f"{m} min")
    dk = 6371 * 2 * math.asin(math.sqrt(math.sin(math.radians(r["lat"] - r["airport_lat"]) / 2) ** 2 + math.cos(math.radians(r["lat"])) * math.cos(math.radians(r["airport_lat"])) * math.sin(math.radians(r["lng"] - r["airport_lng"]) / 2) ** 2))
    if dk > 300: flag(s, "airport far away (straight line)", f"{dk:.0f} km to {r['nearest_airport_code']}")
    if r.get("drive_miles") and m and r["drive_miles"] / (m / 60) > 70: flag(s, "drive speed above 70 mph", f"{r['drive_miles']} mi in {m} min")
    for f in ("best_season", "permit_note", "permit_headline"):
        if BOILER.search(r.get(f) or ""): flag(s, f"{f} is stored boilerplate (filtered on the site)", (r.get(f) or "")[:100])
    days = r["travel_plan"].get("days", [])
    if any(BOILER.search(d.get("note") or "") for d in days): flag(s, "plan day notes are stored boilerplate (filtered on the site)", f"{len(days)} days")
with open(HERE / "export-anomalies.csv", "w", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=["slug", "issue", "detail"]); w.writeheader(); w.writerows(out)
from collections import Counter
for k, v in Counter(x["issue"] for x in out).most_common(): print(v, k)

#!/usr/bin/env python3
"""One-off, deterministic migration of stored de/fr phrases to the shared price format (ux-commerce-1).

English keys "Est. from $45/day", "Est. avg. US$36/day", "Check live price" become "Est. from US$45 / day" and
"Check for price"; the German/French values are rewritten to the same strings formatPrice() produces
("Geschätzt ab 45 US$ / Tag", "Estimation dès 45 US$ / jour"). No AI calls; numbers are preserved.
Usage: python3 scripts/i18n/migrate_price_phrases.py
"""
import json
import re

NB = " "
UNIT = {"de": {"day": "Tag", "night": "Nacht"}, "fr": {"day": "jour", "night": "nuit"}}
WORD = {"de": "Geschätzt ab", "fr": "Estimation dès"}
UNKNOWN = {"de": "Preis prüfen", "fr": "Voir le prix"}

KEY_RE = re.compile(r"Est\. (?:from \$|avg\. US\$)(\d+)(?:/(day|night))?")
# Old German/French renderings of the same price fragment.
VAL_RE = {
    "de": re.compile(r"(?:Ca\.|Geschätzt|Durchschn\.) ab (?:ca\. )?(\d+) ?(?:\$|US\$)(?:/(Tag|Nacht))?"),
    "fr": re.compile(r"(?:Est\.|Estimation|Dès env\.|Est\. moy\.) ?(?:dès|à partir de)? ?(?:env\. )?\$?(\d+) ?(?:\$|US\$)?(?:/(jour|nuit))?"),
}


def new_key(k: str) -> str:
    k = KEY_RE.sub(lambda m: f"Est. from US${m.group(1)}" + (f" / {m.group(2)}" if m.group(2) else ""), k)
    return k.replace("Check live price", "Check for price")


def new_val(v: str, locale: str) -> str:
    def rep(m: re.Match) -> str:
        unit = m.group(2)
        return f"{WORD[locale]} {m.group(1)}{NB}US$" + (f" / {unit}" if unit else "")
    return VAL_RE[locale].sub(rep, v, count=1)


def migrate(table: dict, locale: str) -> tuple[dict, int]:
    out, n = {}, 0
    for k, v in table.items():
        if KEY_RE.search(k) or "Check live price" in k:
            nk = new_key(k)
            nv = UNKNOWN[locale] if k == "Check live price" else new_val(v, locale)
            out[nk] = nv
            n += 1
        else:
            out[k] = v
    return out, n


if __name__ == "__main__":
    # Line-wise so the files keep their existing layout; only migrated lines change.
    for loc in ("de", "fr"):
        path = f"src/lib/i18n/phrases.{loc}.generated.json"
        lines = open(path, encoding="utf8").read().split("\n")
        n = 0
        for i, line in enumerate(lines):
            body = line.strip()
            if not body.startswith('"') or not (KEY_RE.search(body) or "Check live price" in body):
                continue
            comma = body.endswith(",")
            (k, v), = json.loads("{" + body.rstrip(",") + "}").items()
            (nk, nv), = migrate({k: v}, loc)[0].items()
            indent = line[: len(line) - len(line.lstrip())]
            lines[i] = indent + json.dumps(nk, ensure_ascii=False) + ": " + json.dumps(nv, ensure_ascii=False) + ("," if comma else "")
            n += 1
        open(path, "w", encoding="utf8").write("\n".join(lines))
        json.load(open(path, encoding="utf8"))
        print(path, n, "entries migrated")

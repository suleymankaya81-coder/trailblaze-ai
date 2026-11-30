#!/usr/bin/env python3
"""Show what changed between two park-facts runs. Read-only; no network.

Page level: compares the committed snapshot.json (content hash per official page, written by extract.py) with a
fresh snapshot computed from the current cache (run fetch.py --refresh first).
Fact level: compares src/data/park-facts/*.json in the working tree with the committed version (git HEAD), listing
every fact whose value changed, appeared or disappeared.

Usage: python3 scripts/park-facts/diff.py [--against <git-ref>]
"""
from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from common import cached_html, cached_meta  # noqa: E402
from extract import Page  # noqa: E402

ROOT = HERE.parent.parent
FACTS = ROOT / "src" / "data" / "park-facts"


def page_changes(old: dict) -> list[str]:
    out = []
    for url, prev in sorted(old.items()):
        if cached_html(url) is None or cached_meta(url) is None:
            out.append(f"  ? {url} (not in cache; run fetch.py)")
            continue
        p = Page(url)
        text = "\n".join(f"{k}\t{t}" for k, t in p.blocks) if p.blocks else json.dumps(p.jsonld("Campground") or {}, sort_keys=True)
        now = hashlib.sha256(text.encode()).hexdigest()
        if now != prev["content_sha256"]:
            out.append(f"  * {url} changed (retrieved {prev['retrieved_on']} → {p.retrieved_on})")
    return out


def flatten(obj, prefix="") -> dict[str, str]:
    """path → value for every fact ({"value", "source_url", …}) in a facts file."""
    out: dict[str, str] = {}
    if isinstance(obj, dict):
        if "value" in obj and "source_url" in obj:
            out[prefix] = json.dumps(obj["value"], ensure_ascii=False)
            return out
        for k, v in obj.items():
            if k in ("sources", "retrieved_on"):
                continue
            out.update(flatten(v, f"{prefix}.{k}" if prefix else k))
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            ident = v.get("id") if isinstance(v, dict) and "id" in v else (v.get("topic") + str(i) if isinstance(v, dict) and "topic" in v else str(i))
            out.update(flatten(v, f"{prefix}[{ident}]"))
    return out


def fact_changes(ref: str) -> list[str]:
    out = []
    for f in sorted(FACTS.glob("*.json")):
        rel = f.relative_to(ROOT).as_posix()
        try:
            prev = json.loads(subprocess.run(["git", "show", f"{ref}:{rel}"], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
        except subprocess.CalledProcessError:
            out.append(f"  + {rel} (new file)")
            continue
        a, b = flatten(prev), flatten(json.loads(f.read_text()))
        for k in sorted(set(a) | set(b)):
            if a.get(k) != b.get(k):
                out.append(f"  {f.stem}: {k}: {a.get(k, '∅')} → {b.get(k, '∅')}")
    return out


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--against", default="HEAD")
    a = ap.parse_args(argv)
    snap = HERE / "snapshot.json"
    old = json.loads(subprocess.run(["git", "show", f"{a.against}:scripts/park-facts/snapshot.json"], cwd=ROOT, capture_output=True, text=True).stdout or "{}") \
        if a.against != "WORKTREE" else json.loads(snap.read_text())
    pages = page_changes(old)
    facts = fact_changes(a.against)
    print("Official pages changed since the last extraction:")
    print("\n".join(pages) or "  none")
    print("Fact values changed (working tree vs %s):" % a.against)
    print("\n".join(facts) or "  none")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

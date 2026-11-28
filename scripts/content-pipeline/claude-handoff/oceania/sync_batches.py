"""Re-split the reviewed AU/NZ catalogs into the 25-row batch files and manifest (offline; no network).
Run after any direct edit of au-catalog.json / nz-catalog.json so batches stay lossless
(validate_catalogs.py "batches not lossless"). Same layout and JSON format as build_catalogs.py.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def dump(name, value):
    (ROOT / name).write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')


def main():
    manifest = []
    for cc in ['au', 'nz']:
        rows = json.loads((ROOT / f'{cc}-catalog.json').read_text())
        for i in range(0, len(rows), 25):
            filename = f'batches/{cc}-input-part{i // 25 + 1:02d}.json'
            chunk = rows[i:i + 25]
            dump(filename, chunk)
            manifest.append(dict(country=cc, file=filename, count=len(chunk), slugs=[r['slug'] for r in chunk]))
    dump('batch-manifest.json', manifest)
    print(f'{len(manifest)} batches written')


if __name__ == '__main__':
    main()

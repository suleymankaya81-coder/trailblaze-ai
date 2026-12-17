"""Record a draft only after Gmail readback; never call it sent."""
import argparse
import base64
import csv
import json
import os
from email import policy
from email.parser import BytesParser
from pathlib import Path
from tempfile import NamedTemporaryFile

from prepare import FIELDS, ROOT, SENDER, fresh, utcnow, validate_profile


def mime(raw):
    return BytesParser(policy=policy.default).parsebytes(
        base64.urlsafe_b64decode(raw + '=' * (-len(raw) % 4)))


def verified_draft(entry, readback):
    if not readback.get('id') or not readback.get('message', {}).get('raw'):
        raise ValueError('Gmail taslak kimliği ve tam okuma yanıtı gerekli')
    if 'DRAFT' not in readback['message'].get('labelIds', []):
        raise ValueError('Bu mesaj Gmail taslağı değil')
    expected = mime(entry['body']['message']['raw'])
    actual = mime(readback['message']['raw'])
    for key in ('From', 'Reply-To', 'To', 'Subject'):
        if str(expected[key]) != str(actual[key]):
            raise ValueError(f'Taslak {key} alanı eşleşmiyor')
    def content(message):
        return [(p.get_content_type(), p.get_content().strip())
                for p in message.walk() if not p.is_multipart()]
    if content(expected) != content(actual):
        raise ValueError('Gmail taslak metni hazırlanandan farklı')
    return {'site': entry['site'], 'email': entry['email'],
            'article_url': entry['article_url'], 'contact_url': entry['contact_url'],
            'draft_date': utcnow().date().isoformat(), 'draft_id': readback['id'],
            'status': 'draft_created', 'sent_at': '', 'reply_at': '', 'notes': entry['key']}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('manifest', type=Path)
    p.add_argument('key')
    p.add_argument('readback', type=Path, help='GET drafts/{id}?format=raw response')
    p.add_argument('--profile', type=Path, required=True)
    args = p.parse_args()
    profile = json.loads(args.profile.read_text())
    validate_profile(profile)
    if not fresh(profile['checked_at']):
        raise ValueError('Gmail profil kontrolü güncel değil')
    manifest = json.loads(args.manifest.read_text())
    if manifest['sender'] != SENDER or manifest['date'] != utcnow().date().isoformat():
        raise ValueError('Manifestonun hesabı veya günü yanlış')
    entry = next(e for e in manifest['drafts'] if e['key'] == args.key)
    if not fresh(entry['checked_at']):
        raise ValueError('Taslak kanıt kontrolü güncel değil')
    row = verified_draft(entry, json.loads(args.readback.read_text()))
    ledger = ROOT / 'ledger.csv'
    with ledger.open(newline='') as f:
        rows = list(csv.DictReader(f))
    if any(r['draft_id'] == row['draft_id'] or r['notes'] == args.key for r in rows):
        raise ValueError('Taslak zaten kayıtlı; tekrar eklenmedi')
    with NamedTemporaryFile(mode='w', newline='', dir=ROOT, delete=False) as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(rows + [row])
        temp = f.name
    os.chmod(temp, 0o600)
    os.replace(temp, ledger)
    print('Gmail okumasıyla doğrulanan taslak kaydedildi; gönderilmiş sayılmadı.')


if __name__ == '__main__':
    main()
"""Offline Gmail draft preparation. No credentials, Gmail writes or sending here."""
import argparse
import base64
import csv
import hashlib
import ipaddress
import json
import re
import socket
import subprocess
from datetime import datetime, timezone
from email.message import EmailMessage
from email.policy import SMTP
from html import escape
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlparse, urljoin
from urllib.request import HTTPRedirectHandler, Request, build_opener

SENDER = 'info@wildparkroutes.com'
LIMIT = 30
HOME = 'https://wildparkroutes.com'
ROOT = Path('/mnt/documents/.lovable/outreach')
FIELDS = ['site', 'email', 'article_url', 'contact_url', 'draft_date', 'draft_id',
          'status', 'sent_at', 'reply_at', 'notes']


def utcnow():
    return datetime.now(timezone.utc)


def fresh(value, now=None):
    stamp = datetime.fromisoformat(value.replace('Z', '+00:00'))
    if stamp.tzinfo is None:
        raise ValueError('Kontrol zamanı saat dilimi içermeli')
    return 0 <= ((now or utcnow()) - stamp).total_seconds() <= 86400


def host(url):
    return (urlparse(url).hostname or '').lower().removeprefix('www.')


def public_url(url):
    p = urlparse(url)
    if p.scheme != 'https' or not p.hostname or p.username or p.password or p.port not in (None, 443):
        raise ValueError('Yalnızca genel HTTPS adresleri kullanılabilir')
    addresses = socket.getaddrinfo(p.hostname, 443, type=socket.SOCK_STREAM)
    if not addresses or any(not ipaddress.ip_address(a[4][0]).is_global for a in addresses):
        raise ValueError('Yerel/özel adres reddedildi')


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonical = []
        self.text = []
        self.mail = []
        self.hidden = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ('script', 'style'):
            self.hidden += 1
        if tag == 'link' and 'canonical' in a.get('rel', '').lower().split():
            self.canonical.append(a.get('href', ''))
        if tag == 'a' and a.get('href', '').lower().startswith('mailto:'):
            self.mail.append(a['href'][7:].split('?')[0])

    def handle_endtag(self, tag):
        if tag in ('script', 'style') and self.hidden:
            self.hidden -= 1

    def handle_data(self, data):
        if not self.hidden:
            self.text.append(data)


def check_url(url, own=False):
    public_url(url)
    try:
        with build_opener(NoRedirect()).open(Request(url, headers={
                'User-Agent': 'WildParkRoutes editorial link check'}), timeout=20) as r:
            if r.status != 200 or 'text/html' not in r.headers.get('Content-Type', ''):
                raise ValueError('Adres doğrudan HTML 200 döndürmedi')
            data = r.read(3_000_001)
            if len(data) > 3_000_000:
                raise ValueError('Sayfa kontrol boyutunu aştı')
            page = Page()
            page.feed(data.decode(r.headers.get_content_charset() or 'utf-8', errors='replace'))
    except HTTPError as e:
        raise ValueError(f'HTTP {e.code}: {url}') from e
    def canonical_key(value):
        p = urlparse(value)
        return (p.scheme, p.netloc, p.path or '/', p.query, p.fragment)
    if own and (len(page.canonical) != 1 or canonical_key(urljoin(url, page.canonical[0])) != canonical_key(url)):
        raise ValueError('Kendi sayfamızın canonical adresi eşleşmiyor')
    return page


def mail_domain(email):
    result = subprocess.run(['dig', '+short', '+time=3', '+tries=1', 'MX', email.split('@')[1]],
                            capture_output=True, text=True, timeout=8, check=True)
    rows = result.stdout.strip().splitlines()
    return any(re.fullmatch(r'\d+\s+[^\s.][^\s]*\.', r) for r in rows)


def validate_profile(profile):
    if profile.get('emailAddress', '').lower() != SENDER:
        raise ValueError('Yanlış Gmail hesabı: hazırlama durduruldu')


def normalize(text):
    return ' '.join(text.split()).casefold()


def excluded(row, ledger, legacy):
    address, domain = row['email'].lower(), host(row['site'])
    for old in [*ledger, *legacy]:
        if old.get('email', '').lower() == address or host(old.get('site', '')) == domain:
            return True
    return False


def validate_row(row, ledger, legacy, checker=check_url, dns=mail_domain):
    email = row['email']
    if not re.fullmatch(r'[A-Za-z0-9.!#$%&\x27*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', email):
        raise ValueError('Tek, geçerli alıcı adresi gerekli')
    if excluded(row, ledger, legacy):
        raise ValueError('Bu alıcı/site daha önce işlendi veya engellendi')
    if row.get('link_seller') is not False or row.get('editorial_reviewed') is not True:
        raise ValueError('Editoryal uygunluk incelemesi eksik')
    if not fresh(row['reviewed_at']):
        raise ValueError('Editoryal inceleme 24 saatten eski')
    if host(row['contact_url']) != host(row['site']) or host(row['article_url']) != host(row['site']):
        raise ValueError('İletişim ve yazı aynı siteye ait olmalı')
    article = checker(row['article_url'])
    contact = checker(row['contact_url'])
    if normalize(email) not in normalize(' '.join(contact.text + contact.mail)):
        raise ValueError('Alıcı e-posta adresi iletişim sayfasında doğrulanamadı')
    if not row['article_quote'].strip() or normalize(row['article_quote']) not in normalize(' '.join(article.text)):
        raise ValueError('Yazı alıntısı sayfada bulunamadı')
    if not dns(email):
        raise ValueError('E-posta alan adında geçerli MX bulunamadı')
    resource = row['resource_url']
    if resource not in (HOME + '/airport-to-park', HOME + '/no-reservation'):
        raise ValueError('Önce yalnızca onaylı iki tablo kaynağı kullanılabilir')
    resource_page = checker(resource, own=True)
    checker(HOME, own=True)
    if not row['resource_quote'].strip() or normalize(row['resource_quote']) not in normalize(' '.join(resource_page.text)):
        raise ValueError('Kaynak açıklamasının alıntısı canlı sayfada bulunamadı')
    for key in ('subject', 'opening', 'resource_summary'):
        if not row[key].strip() or '\r' in row[key] or '\n' in row[key]:
            raise ValueError('Konu/giriş/açıklama tek satır ve boş olmayan metin olmalı')
    if row.get('copy_reviewed') is not True:
        raise ValueError('Kişiselleştirilmiş metin incelemesi eksik')


def raw_message(row):
    message = EmailMessage(policy=SMTP)
    message['From'] = f'WildParkRoutes <{SENDER}>'
    message['Reply-To'] = SENDER
    message['To'] = row['email']
    message['Subject'] = row['subject']
    text = (f"Hello,\n\n{row['opening']}\n\n{row['resource_summary']}\n"
            f"{row['resource_url']}\n\nIf it would help your readers, would you consider "
            "referencing this resource in your article? No paid placement or reciprocal link is requested.\n\n"
            "WildParkRoutes is an independent travel publisher funded by disclosed affiliate links. "
            "The resource is not a substitute for checking official park information for your travel dates.\n\n"
            f"If this is not relevant, let us know and we will not contact you again.\n\n"
            f"Best regards,\nWildParkRoutes Editorial Team\n{SENDER}\n{HOME}\n")
    message.set_content(text)
    message.add_alternative('<html><body>' + ''.join(
        '<p>' + escape(p).replace('\n', '<br>') + '</p>' for p in text.split('\n\n')) + '</body></html>', subtype='html')
    return base64.urlsafe_b64encode(message.as_bytes()).decode().rstrip('=')


def prepare(rows, profile, ledger, legacy, validator=validate_row):
    validate_profile(profile)
    chosen, rejected = [], []
    seen = list(ledger)
    for row in rows:
        if len(chosen) == LIMIT:
            break
        try:
            validator(row, seen, legacy)
            raw = raw_message(row)
            key = hashlib.sha256((utcnow().date().isoformat() + ':' + row['email'].lower()).encode()).hexdigest()
            chosen.append({'key': key, 'site': row['site'], 'email': row['email'],
                           'article_url': row['article_url'], 'contact_url': row['contact_url'],
                           'body': {'message': {'raw': raw}}, 'checked_at': utcnow().isoformat()})
            seen.append(row)
        except (ValueError, KeyError, OSError, subprocess.SubprocessError) as e:
            rejected.append({'email': row.get('email', ''), 'reason': str(e)})
    return {'date': utcnow().date().isoformat(), 'sender': SENDER, 'target': LIMIT,
            'ready': len(chosen), 'shortfall': LIMIT - len(chosen), 'drafts': chosen, 'rejected': rejected}


def read_json(path, fallback):
    return json.loads(path.read_text()) if path.exists() else fallback


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('candidates', type=Path)
    parser.add_argument('--profile', type=Path, required=True,
                        help='Fresh users/me/profile tool result, saved locally; never credentials')
    args = parser.parse_args()
    profile = json.loads(args.profile.read_text())
    if not fresh(profile['checked_at']):
        raise ValueError('Gmail hesap kontrolü 24 saatten eski')
    ledger_path = ROOT / 'ledger.csv'
    with ledger_path.open(newline='') as f:
        ledger = list(csv.DictReader(f))
    legacy_path = ROOT / 'legacy-recipients.json'
    if not legacy_path.exists():
        raise ValueError('Eski alıcı listesi olmadan parti hazırlanamaz')
    result = prepare(json.loads(args.candidates.read_text()), profile, ledger,
                     read_json(legacy_path, []))
    destination = ROOT / ('prepared-' + result['date'] + '.json')
    if destination.exists():
        raise ValueError('Bugünün manifestosu mevcut; yeniden yazmadan Gmail/defter ile uzlaştırın')
    ROOT.mkdir(parents=True, exist_ok=True)
    destination.write_text(json.dumps(result, ensure_ascii=False, indent=2))
    destination.chmod(0o600)
    print(json.dumps({'ready': result['ready'], 'shortfall': result['shortfall'],
                      'rejected': len(result['rejected']), 'manifest': str(destination)}))


if __name__ == '__main__':
    main()
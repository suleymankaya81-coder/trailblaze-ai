import base64
import unittest
from datetime import timedelta
from email import policy
from email.parser import BytesParser
from io import BytesIO
from urllib.error import HTTPError
from unittest.mock import patch

from prepare import (HOME, SENDER, Page, check_url, excluded, fresh,
                     prepare, public_url, raw_message, utcnow, validate_profile, validate_row)
from record import verified_draft


def candidate(n=0):
    return {'site': f'https://blog{n}.example', 'email': f'editor@blog{n}.example',
            'article_url': f'https://blog{n}.example/parks',
            'contact_url': f'https://blog{n}.example/contact',
            'article_quote': 'A road trip through the parks',
            'resource_url': HOME + '/airport-to-park', 'resource_quote': 'Airport to Park',
            'resource_summary': 'An airport planning reference with labelled estimates.',
            'subject': 'A resource for your parks article — thank you',
            'opening': 'Your road trip article may benefit from an airport reference.',
            'reviewed_at': utcnow().isoformat(), 'editorial_reviewed': True,
            'copy_reviewed': True, 'link_seller': False}


def pages(url, own=False):
    p = Page()
    n = url.split('blog')[-1].split('.')[0] if 'blog' in url else '0'
    p.feed(f'<p>A road trip through the parks Airport to Park editor@blog{n}.example</p>')
    return p


class Safeguards(unittest.TestCase):
    def test_retired_sender_is_rejected(self):
        with self.assertRaises(ValueError):
            validate_profile({'emailAddress': 'info@minialife.com'})
        validate_profile({'emailAddress': SENDER})

    def test_maximum_thirty_without_padding(self):
        result = prepare([candidate(i) for i in range(35)], {'emailAddress': SENDER}, [], [],
                         validator=lambda *args: None)
        self.assertEqual(result['ready'], 30)
        self.assertEqual(result['shortfall'], 0)
        result = prepare([candidate()], {'emailAddress': SENDER}, [], [], validator=lambda *args: None)
        self.assertEqual(result['ready'], 1)
        self.assertEqual(result['shortfall'], 29)

    def test_duplicate_and_optout_all_blocked(self):
        row = candidate()
        for status in ('sent', 'draft_created', 'do_not_contact', 'bounced'):
            self.assertTrue(excluded(row, [dict(row, status=status)], []))
        self.assertTrue(excluded(row, [], [{'email': row['email']}]))
        self.assertTrue(excluded(row, [], [{'site': row['site'], 'email': 'other@example.org'}]))

    def test_valid_evidence_and_exchange_not_automatic_exclusion(self):
        row = dict(candidate(), link_exchange_requested=True)
        validate_row(row, [], [], checker=pages, dns=lambda email: True)

    def test_link_sellers_and_unreviewed_copy_are_blocked(self):
        for change in ({'link_seller': True}, {'copy_reviewed': False}, {'editorial_reviewed': False}):
            with self.assertRaises(ValueError):
                validate_row(dict(candidate(), **change), [], [], checker=pages, dns=lambda email: True)

    def test_missing_contact_and_wrong_quotes_are_blocked(self):
        for change in ({'email': 'guessed@blog0.example'}, {'article_quote': 'Not in article'},
                       {'resource_quote': 'All sixty-three verified airports'},
                       {'contact_url': 'https://another.example/contact'}):
            with self.assertRaises(ValueError):
                validate_row(dict(candidate(), **change), [], [], checker=pages, dns=lambda email: True)

    def test_stale_checks_and_missing_mx_are_blocked(self):
        old = (utcnow() - timedelta(days=2)).isoformat()
        self.assertFalse(fresh(old))
        self.assertFalse(fresh((utcnow() + timedelta(hours=1)).isoformat()))
        with self.assertRaises(ValueError):
            validate_row(dict(candidate(), reviewed_at=old), [], [], checker=pages, dns=lambda email: True)
        with self.assertRaises(ValueError):
            validate_row(candidate(), [], [], checker=pages, dns=lambda email: False)

    def test_rejections_not_replaced_with_fakes(self):
        def reject(*args):
            raise ValueError('Evidence not found')
        result = prepare([candidate()], {'emailAddress': SENDER}, [], [], validator=reject)
        self.assertEqual(result['ready'], 0)
        self.assertEqual(result['shortfall'], 30)
        self.assertEqual(len(result['rejected']), 1)

    def test_mime_utf8_sender_and_both_parts(self):
        raw = raw_message(candidate())
        msg = BytesParser(policy=policy.default).parsebytes(base64.urlsafe_b64decode(raw + '=' * (-len(raw) % 4)))
        self.assertEqual(str(msg['From']), f'WildParkRoutes <{SENDER}>')
        self.assertEqual(str(msg['Reply-To']), SENDER)
        self.assertEqual(str(msg['Subject']), candidate()['subject'])
        self.assertEqual([part.get_content_type() for part in msg.iter_parts()], ['text/plain', 'text/html'])
        self.assertNotIn('info@minialife.com', msg.as_string())

    def test_header_injection_is_rejected(self):
        with self.assertRaises(ValueError):
            raw_message(dict(candidate(), subject='Hello\r\nBcc: bad@example.org'))

    def test_private_and_http_addresses_are_blocked(self):
        for url in ('http://example.org', 'https://user:pass@example.org'):
            with self.assertRaises(ValueError):
                public_url(url)
        with patch('prepare.socket.getaddrinfo', return_value=[(None, None, None, None, ('127.0.0.1', 443))]):
            with self.assertRaises(ValueError):
                public_url('https://example.org')

    def test_redirects_are_rejected(self):
        with patch('prepare.public_url'), patch('prepare.build_opener') as opener:
            opener.return_value.open.side_effect = HTTPError(HOME, 301, 'Moved', {}, None)
            with self.assertRaisesRegex(ValueError, 'HTTP 301'):
                check_url(HOME, own=True)

    def test_gmail_readback_is_recorded_as_draft_not_sent(self):
        row = candidate()
        entry = dict(row, key='unique-key', body={'message': {'raw': raw_message(row)}})
        readback = {'id': 'draft-id', 'message': {'raw': raw_message(row), 'labelIds': ['DRAFT']}}
        self.assertEqual(verified_draft(entry, readback)['status'], 'draft_created')
        self.assertEqual(verified_draft(entry, readback)['sent_at'], '')
        changed = dict(readback, message={'raw': raw_message(dict(row, subject='Different')), 'labelIds': ['DRAFT']})
        with self.assertRaises(ValueError):
            verified_draft(entry, changed)
        with self.assertRaises(ValueError):
            verified_draft(entry, dict(readback, message={'raw': raw_message(row), 'labelIds': ['SENT']}))

    def test_wrong_canonical_is_rejected_but_root_slash_is_equivalent(self):
        from email.message import Message
        class Response(BytesIO):
            status = 200
            headers = Message()
        Response.headers['Content-Type'] = 'text/html; charset=utf-8'
        for canonical, passes in ((HOME + '/', True), (HOME + '/wrong', False)):
            with patch('prepare.public_url'), patch('prepare.build_opener') as opener:
                opener.return_value.open.return_value = Response(
                    f'<link rel="canonical" href="{canonical}">'.encode())
                if passes:
                    check_url(HOME, own=True)
                else:
                    with self.assertRaisesRegex(ValueError, 'canonical'):
                        check_url(HOME, own=True)


if __name__ == '__main__':
    unittest.main()
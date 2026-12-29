import io
import json
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

import brussels_refresh as refresh


class RefreshTests(unittest.TestCase):
    def setUp(self):
        self.today = date(2026, 11, 24)
        self.show = {'id': '1', 'ids': ['1'], 'titel': 'Een voorstelling', 'locatie': 'Een zaal',
                     'gemeente': 'Brussel', 'postcode': '1000', 'adres': 'Straat 1',
                     'speeldata': [{'datum': '2026-12-01', 'aanvang': '20:00:00'}],
                     'bronlink': 'https://visit.brussels/event.1'}

    def test_oauth_request_uses_form_data_and_returns_token(self):
        reply = io.BytesIO(json.dumps({'access_token': 'temporary'}).encode())
        with patch.object(refresh, 'urlopen', return_value=reply) as call:
            self.assertEqual(refresh.access_token('client', 'secret'), 'temporary')
        request = call.call_args.args[0]
        self.assertEqual(request.full_url, refresh.TOKEN_URL)
        self.assertIn(b'grant_type=client_credentials', request.data)

    def test_empty_results_and_suspicious_drop_are_rejected(self):
        with self.assertRaises(ValueError):
            refresh.website_snapshot([], {'voorstellingen': []}, self.today, '2026-11-24T10:00:00Z')
        previous = {'voorstellingen': [dict(self.show, id=str(i)) for i in range(6)]}
        with self.assertRaises(ValueError):
            refresh.website_snapshot([self.show], previous, self.today, '2026-11-24T10:00:00Z')

    def test_preserves_reviewed_link_only_when_dates_and_venue_match(self):
        old = dict(self.show, bronlink='https://zaal.example/show', opmerking='Controleer de weekdag')
        previous = {'gecontroleerd_op': '2026-11-20', 'voorstellingen': [old]}
        snapshot = refresh.website_snapshot([self.show], previous, self.today, '2026-11-24T10:00:00Z')
        self.assertEqual(snapshot['voorstellingen'][0]['bronlink'], 'https://zaal.example/show')
        self.assertEqual(snapshot['gecontroleerd_op'], '2026-11-20')
        changed = dict(self.show, speeldata=[{'datum': '2026-12-02', 'aanvang': '20:00:00'}])
        item = refresh.website_snapshot([changed], previous, self.today, '2026-11-24T10:00:00Z')['voorstellingen'][0]
        self.assertEqual(item['bronlink'], self.show['bronlink'])
        self.assertNotIn('opmerking', item)

    def test_merged_event_keeps_reviewed_links(self):
        old = dict(self.show, ids=['1', '2'], bronlink='https://zaal.example/show', extra_bronlink='https://zaal.example/two')
        new = dict(self.show, ids=['1', '2'])
        snapshot = refresh.website_snapshot([new], {'voorstellingen': [old]}, self.today, '2026-11-24T10:00:00Z')
        self.assertEqual(snapshot['voorstellingen'][0]['extra_bronlink'], 'https://zaal.example/two')

    def test_verified_venue_alias_is_retained_only_for_matching_show_and_date(self):
        old = dict(self.show, id='5700027541', ids=['5700027541'], locatie='Le Fourquet (Archipel 19)', opmerking='Controleer de weekdag')
        new = dict(self.show, id='5700027541', ids=['5700027541'], locatie='Archipel 19')
        item = refresh.website_snapshot([new], {'voorstellingen': [old]}, self.today, '2026-11-24T10:00:00Z')['voorstellingen'][0]
        self.assertEqual(item['locatie'], 'Le Fourquet (Archipel 19)')
        self.assertEqual(item['opmerking'], 'Controleer de weekdag')
        new['speeldata'] = [{'datum': '2026-12-02', 'aanvang': '20:00:00'}]
        item = refresh.website_snapshot([new], {'voorstellingen': [old]}, self.today, '2026-11-24T10:00:00Z')['voorstellingen'][0]
        self.assertEqual(item['locatie'], 'Archipel 19')
        self.assertNotIn('opmerking', item)

    def test_write_snapshot_produces_readable_json(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'shows.json'
            refresh.write_snapshot(path, {'voorstellingen': [self.show]})
            self.assertEqual(json.loads(path.read_text(encoding='utf8'))['voorstellingen'][0]['id'], '1')

    def test_verified_extra_performance_survives_refresh_but_not_changed_data(self):
        show = dict(self.show, id='5700029990', ids=['5700029990'],
                    titel="Les 10 ans du Théâtre CreaNova - No Women's Land",
                    locatie='Théâtre CreaNova', gemeente='Sint-Gillis', postcode='1060',
                    speeldata=[{'datum': '2027-01-16', 'aanvang': '18:00:00'}])
        def result(item):
            return refresh.website_snapshot([item], {'voorstellingen': []}, self.today, '2026-12-29T10:00:00Z')['voorstellingen'][0]
        item = result(show)
        self.assertIn({'datum': '2027-01-17', 'aanvang': '18:00:00'}, item['speeldata'])
        self.assertEqual(item['bronlink'], 'https://www.theatrecreanova.be/programmation/')
        self.assertEqual(len(result(dict(show, locatie='Een andere zaal'))['speeldata']), 1)
        conflicting = dict(show, speeldata=[*show['speeldata'], {'datum': '2027-01-17', 'aanvang': '19:00:00'}])
        self.assertNotIn({'datum': '2027-01-17', 'aanvang': '18:00:00'}, result(conflicting)['speeldata'])


if __name__ == '__main__':
    unittest.main()

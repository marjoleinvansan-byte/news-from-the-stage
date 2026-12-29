import unittest
from datetime import date
from unittest.mock import patch

import brussels_shows as shows


class BrusselsShowsTests(unittest.TestCase):
    def event(self, name='La Légende de Monte-Cristo, Le Musical'):
        return {'id': 1, 'publication_state': 'public', 'date_start': '2026-11-20', 'date_end': '2027-05-20',
                'dates': {'is_canceled': False, 'day': '2027-05-20', 'start': '20:00:00'},
                'categories': {'main': {'id': 12, 'translations': {'nl': 'Voorstelling'}},
                               'others': {'translations': {'nl': 'Musical'}}},
                'place': {'translations': {'nl': {'name': 'Vorst Nationaal', 'address_city': 'Vorst',
                                                   'address_zip': 1190, 'address_line1': 'Victor Rousseaulaan'}}},
                'translations': {'nl': {'name': name,
                'agenda_url': 'https://visit.brussels/nl/visitors/agenda/event-detail.1'}}}

    def test_future_show_is_kept_with_source(self):
        item = shows.event_record(self.event(), date(2026, 11, 24))
        self.assertEqual(item['titel'], 'La Légende de Monte-Cristo, Le Musical')
        self.assertEqual(item['bron'], shows.SOURCE)
        self.assertTrue(item['bronlink'].startswith('https://'))

    def test_courses_cancelled_and_old_are_excluded(self):
        self.assertIsNone(shows.event_record(self.event('Musical Theatre Youth - Ages 10 - 12'), date(2026, 11, 24)))
        self.assertIsNone(shows.event_record(self.event('Met BOp vzw: Theaterateliers met Maud Goddeeris'), date(2026, 11, 24)))
        cancelled = self.event()
        cancelled['dates']['is_canceled'] = True
        self.assertIsNone(shows.event_record(cancelled, date(2026, 11, 24)))
        self.assertIsNone(shows.event_record(self.event(), date(2028, 1, 1)))

    def test_french_article_les_is_not_confused_with_a_lesson(self):
        event = self.event()
        event['translations']['nl']['shortdescr'] = 'Een musical voor iedereen.'
        event['translations']['fr'] = {'name': 'La Légende de Monte-Cristo, Le Musical',
            'shortdescr': 'Une histoire pour les spectateurs.',
            'agenda_url': 'https://visit.brussels/fr/visitors/agenda/event-detail.1'}
        self.assertIsNotNone(shows.event_record(event, date(2026, 11, 24)))

    def test_unrelated_translation_is_not_combined_with_a_different_title(self):
        event = self.event('HALF & HALF | Klei & keramiek')
        event['categories']['others']['translations']['nl'] = 'Keramiek'
        event['translations']['fr'] = {'name': 'Atelier de céramique', 'shortdescr': 'une activité de théâtre',
            'agenda_url': 'https://visit.brussels/fr/visitors/agenda/event-detail.1'}
        self.assertIsNone(shows.event_record(event, date(2026, 11, 24)))

    def test_conflicting_translation_does_not_override_dutch_title(self):
        event = self.event('HALF & HALF | Klei & keramiek')
        event['categories']['others']['translations']['nl'] = 'Keramiek'
        event['translations']['fr'] = {'name': 'Théâtre: VERFIE', 'agenda_url': 'https://visit.brussels/fr/event.1'}
        self.assertIsNone(shows.event_record(event, date(2026, 11, 24)))

    def test_reason_is_recorded_for_excluded_event(self):
        item, reason = shows.event_decision(self.event('Musical Theatre Academy'), date(2026, 11, 24))
        self.assertIsNone(item)
        self.assertIn('cursus', reason)

    def test_pagination_starts_at_one_and_deduplicates(self):
        def page(token, keyword, number):
            self.assertGreaterEqual(number, 1)
            return {'response': {'pageCount': 1, 'results': {'event': [self.event()]}}}
        with patch.object(shows, 'request_page', side_effect=page):
            self.assertEqual(len(shows.collect('secret', date(2026, 11, 24))), 1)

    def test_known_venue_and_separate_dates(self):
        event = self.event()
        event['dates'] = [{'day': '2026-12-01', 'start': '19:30:00'},
                          {'day': '2026-12-03', 'start': '20:00:00'},
                          {'day': '2026-12-04', 'is_canceled': True},
                          {'day': '2026-11-01', 'start': '20:00:00'}]
        item = shows.event_record(event, date(2026, 11, 24))
        self.assertEqual(item['locatie'], 'Vorst Nationaal')
        self.assertEqual([x['datum'] for x in item['speeldata']], ['2026-12-01', '2026-12-03'])

    def test_other_city_or_missing_venue_is_excluded(self):
        event = self.event()
        event['place']['translations']['nl'].update(address_city='Ath', address_zip=7800)
        self.assertIsNone(shows.event_record(event, date(2026, 11, 24)))
        event['place'] = {}
        self.assertIsNone(shows.event_record(event, date(2026, 11, 24)))

    def test_date_range_is_not_fabricated_into_performances(self):
        event = self.event()
        event['dates'] = []
        self.assertIsNone(shows.event_record(event, date(2026, 11, 24)))

    def test_festival_and_placeholder_title_are_excluded(self):
        for title in ('Festival Noël au Théâtre', 'Untitled activity #4893'):
            with self.subTest(title=title):
                self.assertIsNone(shows.event_record(self.event(title), date(2026, 11, 24)))

    def test_multiple_venues_are_excluded(self):
        event = self.event()
        event['place']['translations']['nl']['name'] = 'Diverse locaties in het Brussels Hoofdstedelijk Gewest'
        self.assertIsNone(shows.event_record(event, date(2026, 11, 24)))

    def test_dance_main_category_is_excluded_even_if_theatre_appears(self):
        event = self.event('Faso Danse Théâtre')
        event['categories']['main'] = {'id': 99, 'translations': {'nl': 'Dans', 'fr': 'Danse'}}
        event['categories']['others']['translations']['nl'] = 'Theater'
        self.assertIsNone(shows.event_record(event, date(2026, 11, 24)))

    def test_placeholder_time_is_not_presented_as_a_performance_time(self):
        event = self.event()
        event['dates']['start'] = '00:00:00'
        item = shows.event_record(event, date(2026, 11, 24))
        self.assertEqual(item['speeldata'][0], {'datum': '2027-05-20', 'aanvang': None})

    def test_workshop_category_is_excluded_and_generic_title_allowed(self):
        event = self.event('Een voorstelling zonder genre in de titel')
        self.assertIsNotNone(shows.event_record(event, date(2026, 11, 24)))
        event['categories']['main']['id'] = 73
        self.assertIsNone(shows.event_record(event, date(2026, 11, 24)))

    def test_theatre_subcategory_in_another_main_category(self):
        event = self.event('Willy')
        event['categories']['main']['id'] = 55
        event['categories']['others']['translations']['nl'] = 'Theater'
        self.assertIsNotNone(shows.event_record(event, date(2026, 11, 24)))
        event['categories']['others']['translations']['nl'] = ['Theater', 'Cursus']
        self.assertIsNone(shows.event_record(event, date(2026, 11, 24)))

    def test_invalid_search_result_is_recorded(self):
        audit = {}
        event = self.event()
        event['place'] = {}
        page = {'response': {'pageCount': 1, 'results': {'event': [event]}}}
        with patch.object(shows, 'request_page', return_value=page):
            self.assertEqual(shows.collect('secret', date(2026, 11, 24), audit), [])
        self.assertIn('locatie', audit['1']['reden'])

    def test_two_verified_non_theatre_events_are_excluded(self):
        for identifier in (596801, 5700028703):
            event = self.event()
            event['id'] = identifier
            record, reason = shows.event_decision(event, date(2026, 11, 24))
            self.assertIsNone(record)
            self.assertIn('redactioneel gecontroleerd', reason)

    def test_duplicate_house_number_is_cleaned_without_guessing(self):
        event = self.event()
        place = event['place']['translations']['nl']
        place['address_line1'] = 'rue Père Eudore Devroye, 12, 12'
        item = shows.event_record(event, date(2026, 11, 24))
        self.assertEqual(item['adres'], 'rue Père Eudore Devroye, 12')
        self.assertIn('Controleer', item['adres_controle'])
        place['address_line1'] = 'Voorbeeldstraat, 12, 14'
        self.assertEqual(shows.event_record(event, date(2026, 11, 24))['adres'], 'Voorbeeldstraat, 12, 14')

    def test_verified_address_only_applies_to_matching_original_venue_and_address(self):
        event = self.event()
        event['id'] = 591966
        event['place']['translations']['nl']['address_line1'] = 'Victor Rousseaulaan'
        item = shows.event_record(event, date(2026, 11, 24))
        self.assertEqual(item['adres'], 'Victor Rousseaulaan 208')
        self.assertIn('forest-national.be', item['adres_bron'])
        event['place']['translations']['nl']['address_line1'] = 'Nieuw adres 1'
        item = shows.event_record(event, date(2026, 11, 24))
        self.assertEqual(item['adres'], 'Nieuw adres 1')
        self.assertNotIn('adres_bron', item)

    def test_same_show_at_same_venue_merges_times_and_sources(self):
        first, second = self.event('KIDSfabriek × theater Ik wil naar huis (2+) × 15:00'), self.event('KIDSfabriek × theater Ik wil naar huis (2+) × 17:00')
        first['dates']['start'] = '15:00:00'
        second['dates']['start'] = '17:00:00'
        second['id'] = 2
        second['translations']['nl']['agenda_url'] = 'https://visit.brussels/nl/event.2'
        records = [shows.event_record(e, date(2026, 11, 24)) for e in (first, second)]
        merged = shows.merge_shows(records)
        self.assertEqual(len(merged), 1)
        self.assertEqual(merged[0]['titel'], 'KIDSfabriek × theater Ik wil naar huis (2+)')
        self.assertEqual([d['aanvang'] for d in merged[0]['speeldata']], ['15:00:00', '17:00:00'])
        self.assertEqual(merged[0]['ids'], ['1', '2'])
        self.assertEqual(len(merged[0]['bronlinks']), 2)
        records[1]['locatie'] = 'Een andere zaal'
        self.assertEqual(len(shows.merge_shows(records)), 2)

    def test_time_in_title_not_removed_when_it_does_not_match(self):
        event = self.event('De trein - 17:00')
        record = shows.event_record(event, date(2026, 11, 24))
        self.assertEqual(shows.merge_title(record), 'De trein - 17:00')

    def test_missing_pagination_is_failure_not_empty_list(self):
        with patch.object(shows, 'request_page', return_value={'response': {}}):
            with self.assertRaises(ValueError):
                shows.collect('secret', date(2026, 11, 24))

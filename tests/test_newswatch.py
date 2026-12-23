import io
import json
import os
from pathlib import Path
import tempfile
import unittest
from datetime import datetime, timezone
from unittest.mock import patch
from urllib.error import HTTPError

import newswatch as news


class NewsletterTests(unittest.TestCase):
    def candidate(self):
        return {'id': 0, 'title': 'Een première', 'url': 'https://example.com/article',
                'source': 'Voorbeeldbron', 'excerpt': 'Een voorstelling gaat in première.', 'summary': 'Een voorstelling gaat in première.'}

    def model_response(self, items):
        return {'candidates': [{'content': {'parts': [{'text': json.dumps({'items': items})}]}}]}

    def test_selected_sources_are_summarized_individually(self):
        candidates = [
            {'id': 0, 'title': 'Guardian review', 'excerpt': 'A review of a play', 'source': 'Guardian', 'url': 'https://example.com/review'},
            {'id': 1, 'title': 'Studio 100 singalong', 'excerpt': 'A musical concert in Antwerp', 'source': 'Studio', 'url': 'https://example.com/singalong'},
        ]
        def fake_gemini(model, prompt):
            if '"ids"' in prompt:
                return {'ids': [1, 0]}
            if '"accepted"' in prompt:
                return {'accepted': True}
            if '"title_nl"' in prompt:
                payload = json.loads(prompt.split('\n')[-1])
                self.assertEqual(set(payload), {'title', 'excerpt'})
                if payload['title'] == 'Studio 100 singalong':
                    return {'title_nl': 'Studio 100 zingt', 'summary': 'Een concert in Antwerpen.'}
                return {'title_nl': 'Recensie van toneelstuk', 'summary': 'Een recensie.'}
            return {'overview': 'Een concert en een recensie.'}
        with patch.dict(os.environ, {'GEMINI_MODEL': 'test'}), patch.object(news, 'gemini_json', side_effect=fake_gemini):
            items, overview = news.summarize(candidates, include_overview=True)
        self.assertEqual([(i['title'], i['source'], i['url']) for i in items], [
            ('Studio 100 zingt', 'Studio', 'https://example.com/singalong'),
            ('Recensie van toneelstuk', 'Guardian', 'https://example.com/review'),
        ])
        self.assertEqual(overview, 'Een concert en een recensie.')

    def test_invalid_selection_stops_before_writing_summaries(self):
        for ids in ([99], [0, 0], [True], ['0']):
            with self.subTest(ids=ids), patch.dict(os.environ, {'GEMINI_MODEL': 'test'}), patch.object(news, 'gemini_json', return_value={'ids': ids}) as call:
                with self.assertRaises(ValueError):
                    news.summarize([self.candidate()])
                call.assert_called_once()

    def test_individual_summary_failure_is_skipped(self):
        with patch.dict(os.environ, {'GEMINI_MODEL': 'test'}), patch.object(news, 'gemini_json', side_effect=[{'ids': [0]}, {'summary': '<bad>'}, {'summary': '<bad>'}, {'summary': '<bad>'}]):
            self.assertEqual(news.summarize([self.candidate()]), [])

    def test_rejected_item_does_not_block_another_checked_item(self):
        first = self.candidate()
        second = {**first, 'id': 1, 'title': 'Een nieuw toneelstuk'}
        bad = {'title_nl': 'Een première', 'summary': 'Een onjuiste samenvatting.'}
        rejected = {'accepted': False, 'reason': 'taal', 'detail': 'Onnatuurlijke formulering.'}
        good = {'title_nl': 'Een nieuw toneelstuk', 'summary': 'Een voorstelling gaat in première.'}
        responses = [{'ids': [0, 1]}] + [bad, rejected] * 3 + [good, {'accepted': True}]
        with patch.dict(os.environ, {'GEMINI_MODEL': 'test'}), patch.object(news, 'gemini_json', side_effect=responses):
            items = news.summarize([first, second])
        self.assertEqual([item['title'] for item in items], ['Een nieuw toneelstuk'])

    def test_numeric_rejection_logs_source_reason_and_sends_feedback(self):
        candidate = {**self.candidate(), 'title': 'Billy Crystal speelt 860'}
        wrong = {'title_nl': 'Billy Crystal speelt 860', 'summary': 'Billy Crystal speelt 800.'}
        good = {'title_nl': 'Billy Crystal speelt 860', 'summary': 'Billy Crystal speelt 860.'}
        with patch.dict(os.environ, {'GEMINI_MODEL': 'test'}), patch.object(news, 'gemini_json', side_effect=[{'ids': [0]}, wrong, good, {'accepted': True}]) as calls, patch('sys.stderr', new_callable=io.StringIO) as log:
            items = news.summarize([candidate])
        self.assertIn('Billy Crystal speelt 860', log.getvalue())
        self.assertIn('getal staat niet', log.getvalue())
        self.assertIn('getal staat niet', calls.call_args_list[2].args[1])
        self.assertEqual(items[0]['summary'], good['summary'])

    def test_repeated_item_is_skipped_and_other_item_is_checked(self):
        first = self.candidate()
        second = {**first, 'id': 1, 'title': 'Een nieuw toneelstuk'}
        bad = {'title_nl': 'Een première', 'summary': 'Een première. Het is een première.'}
        good = {'title_nl': 'Een nieuw toneelstuk', 'summary': 'Een voorstelling gaat in première.'}
        rejected = {'accepted': False, 'reason': 'herhaling', 'detail': 'De zinnen herhalen elkaar.'}
        responses = [{'ids': [0, 1]}] + [bad, rejected, {'repeated': True}] * 3 + [good, {'accepted': True}]
        with patch.dict(os.environ, {'GEMINI_MODEL': 'test'}), patch.object(news, 'gemini_json', side_effect=responses), patch('sys.stderr', new_callable=io.StringIO) as log:
            items = news.summarize([first, second])
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]['title'], good['title_nl'])
        self.assertIn('overgeslagen', log.getvalue())

    def test_empty_edition_is_not_written(self):
        with tempfile.TemporaryDirectory() as directory, patch.object(news, 'collect', return_value=[]), patch.object(news, 'summarize', return_value=([], None)):
            output = Path(directory) / 'preview.json'
            with self.assertRaisesRegex(ValueError, 'Geen gecontroleerde nieuwsberichten'):
                news.prepare(output, datetime(2026, 12, 11, tzinfo=timezone.utc))
            self.assertFalse(output.exists())

    def test_repetition_feedback_gives_details_to_next_attempt(self):
        choice = {'title_nl': 'Een première', 'summary': 'Een première. Het is een première.'}
        corrected = {'title_nl': 'Een première', 'summary': 'Een voorstelling gaat in première.'}
        detail = 'Een première. / Het is een première.'
        responses = [{'ids': [0]}, choice, {'accepted': False, 'reason': 'herhaling', 'detail': detail}, {'repeated': True}, corrected, {'accepted': True}]
        with patch.dict(os.environ, {'GEMINI_MODEL': 'test'}), patch.object(news, 'gemini_json', side_effect=responses) as calls:
            items = news.summarize([self.candidate()])
        self.assertIn('kop mag hetzelfde hoofdnieuws', calls.call_args_list[2].args[1])
        self.assertIn(detail, calls.call_args_list[4].args[1])
        self.assertEqual(items[0]['summary'], corrected['summary'])
    def test_false_repetition_requires_separate_factual_review(self):
        choice = {'title_nl': 'Een première', 'summary': 'De voorstelling gaat in première. De voorstelling keert later terug.'}
        responses = [{'ids': [0]}, choice, {'accepted': False, 'reason': 'herhaling', 'detail': 'twee zinnen'},
                     {'repeated': False}, {'accepted': True}]
        with patch.dict(os.environ, {'GEMINI_MODEL': 'test'}), patch.object(news, 'gemini_json', side_effect=responses) as calls:
            items = news.summarize([self.candidate()])
        self.assertIn('beoordeel nu uitsluitend', calls.call_args_list[4].args[1].lower())
        self.assertEqual(items[0]['summary'], choice['summary'])

    def test_editorial_error_identifies_prohibited_word(self):
        self.assertIn('vandaag', news.editorial_problem('De voorstelling opent vandaag.', 1200))

    def test_retry_avoids_all_earlier_promotional_words(self):
        first = {'title_nl': 'Een spectaculaire première', 'summary': 'Een voorstelling gaat in première.'}
        second = {'title_nl': 'Een première', 'summary': 'Een indrukwekkende voorstelling gaat in première.'}
        good = {'title_nl': 'Een première', 'summary': 'Een voorstelling gaat in première.'}
        responses = [{'ids': [0]}, first, second, good, {'accepted': True}]
        with patch.dict(os.environ, {'GEMINI_MODEL': 'test'}), patch.object(news, 'gemini_json', side_effect=responses) as calls:
            items = news.summarize([self.candidate()])
        self.assertIn('spectaculaire', calls.call_args_list[3].args[1])
        self.assertIn('indrukwekkende', calls.call_args_list[3].args[1])
        self.assertEqual(items[0]['summary'], good['summary'])

    def test_preview_writes_only_local_file_without_sending_or_publication(self):
        responses = [{'ids': [0]}, {'title_nl': 'Een première', 'summary': 'Een voorstelling gaat in première.'}, {'accepted': True}, {'overview': 'Er komt een première.'}]
        with tempfile.TemporaryDirectory() as directory, patch.dict(os.environ, {'GEMINI_MODEL': 'test'}), \
             patch.object(news, 'collect', return_value=[self.candidate()]), \
             patch.object(news, 'gemini_json', side_effect=responses), \
             patch.object(news, 'deliver') as deliver, patch.object(news, 'persist') as persist:
            output = Path(directory) / 'preview.json'
            news.prepare(output, datetime(2026, 12, 4, tzinfo=timezone.utc))
            edition = json.loads(output.read_text(encoding='utf-8'))
            self.assertEqual(edition['items'][0]['url'], self.candidate()['url'])
            deliver.assert_not_called()
            persist.assert_not_called()

    def test_gemini_503_then_success(self):
        error = HTTPError('https://example.com', 503, 'Unavailable', {}, None)
        with patch.object(news, 'urlopen', side_effect=[error, io.BytesIO(b'{"ok":true}')]) as http, patch.object(news.time, 'sleep') as sleep:
            result = news.request_json('https://example.com', {}, retry_safe=True, service='Gemini')
            self.assertTrue(result['ok'])
            self.assertEqual(http.call_count, 2)
            sleep.assert_called_once()

    def test_gemini_retries_are_bounded(self):
        error = HTTPError('https://example.com', 503, 'Unavailable', {}, None)
        with patch.object(news, 'urlopen', side_effect=error) as http, patch.object(news.time, 'sleep') as sleep:
            with self.assertRaisesRegex(RuntimeError, 'Gemini.*503.*5 attempt'):
                news.request_json('https://example.com', {}, retry_safe=True, service='Gemini')
            self.assertEqual(http.call_count, 5)
            self.assertEqual(sleep.call_count, 4)

    def test_provider_send_is_never_automatically_retried(self):
        error = HTTPError('https://example.com', 503, 'Unavailable', {}, None)
        with patch.object(news, 'urlopen', side_effect=error) as http, patch.object(news.time, 'sleep') as sleep:
            with self.assertRaises(RuntimeError):
                news.request_json('https://example.com', {})
            http.assert_called_once()
            sleep.assert_not_called()

    def test_gemini_does_not_retry_invalid_key_or_model(self):
        for status in (400, 401, 403, 404):
            error = HTTPError('https://example.com', status, 'Invalid request', {}, None)
            with self.subTest(status=status), patch.object(news, 'urlopen', side_effect=error) as http:
                with self.assertRaises(RuntimeError):
                    news.request_json('https://example.com', {}, retry_safe=True, service='Gemini')
                http.assert_called_once()

    def test_old_articles_are_excluded_and_duplicates_removed(self):
        xml = b'''<rss><channel>
          <item><title>Current news</title><link>https://example.com/new</link><pubDate>Fri, 06 Nov 2026 06:00:00 GMT</pubDate><description>News</description></item>
          <item><title>Old news</title><link>https://example.com/old</link><pubDate>Wed, 04 Nov 2026 06:00:00 GMT</pubDate></item>
          <item><title>Undated news</title><link>https://example.com/no-date</link></item>
        </channel></rss>'''
        with patch.object(news, 'urlopen', side_effect=lambda *args, **kwargs: io.BytesIO(xml)):
            collected = news.collect(datetime(2026, 11, 6, 7, tzinfo=timezone.utc))
        self.assertEqual(len(collected), 1)
        self.assertEqual(collected[0]['url'], 'https://example.com/new')

    def test_feed_outage_stops_publication(self):
        with patch.object(news, 'urlopen', side_effect=OSError('Offline')), patch.object(news.time, 'sleep'):
            with self.assertRaises(RuntimeError):
                news.collect(datetime(2026, 11, 6, 7, tzinfo=timezone.utc))

    def test_two_sources_still_fail(self):
        entry = {'title': 'Theater news', 'link': 'https://example.com/new',
                 'published': 'Fri, 06 Nov 2026 06:00:00 GMT', 'summary': 'News'}
        def fetch(url):
            if url in (news.FEEDS[1][1], news.FEEDS[2][1]):
                return [entry]
            raise ValueError('RSS/Atom feed contains no articles')
        with patch.object(news, 'fetch_feed', side_effect=fetch):
            with self.assertRaises(RuntimeError):
                news.collect(datetime(2026, 11, 6, 7, tzinfo=timezone.utc))

    def test_sources_include_bbc_vrt_and_new_sources(self):
        self.assertTrue({'Theaterkrant', 'Musical Vibes'} <= {name for name, _ in news.FEEDS})
        self.assertIn('VRT NWS', [name for name, _ in news.FEEDS])
        self.assertIn('BBC Entertainment & Arts', [name for name, _ in news.FEEDS])

    def test_broad_sources_exclude_unrelated_news(self):
        date = 'Fri, 06 Nov 2026 06:00:00 GMT'
        entries = [
            {'title': 'Political debate', 'link': 'https://example.com/politics', 'published': date},
            {'title': 'Nieuwe musical aangekondigd', 'link': 'https://example.com/musical', 'published': date},
        ]
        with patch.object(news, 'fetch_feed', return_value=entries):
            items = news.collect(datetime(2026, 11, 6, 7, tzinfo=timezone.utc))
        self.assertEqual(items[0]['title'], 'Nieuwe musical aangekondigd')
        self.assertEqual(items[0]['source'], 'VRT NWS')

    def test_empty_feed_is_reported_honestly(self):
        with patch.object(news, 'urlopen', return_value=io.BytesIO(b'<rss><channel/></rss>')):
            with self.assertRaisesRegex(ValueError, 'contains no articles'):
                news.fetch_feed('https://example.com/feed')

    def test_transient_server_error_retried(self):
        error = HTTPError('https://example.com/feed', 503, 'Unavailable', {}, None)
        xml = b'<rss><channel><item><title>News</title></item></channel></rss>'
        with patch.object(news, 'urlopen', side_effect=[error, io.BytesIO(xml)]) as reader, patch.object(news.time, 'sleep'):
            self.assertEqual(len(news.fetch_feed('https://example.com/feed')), 1)
            self.assertEqual(reader.call_count, 2)

    def test_access_denial_is_not_retried(self):
        error = HTTPError('https://example.com/feed', 403, 'Forbidden', {}, None)
        with patch.object(news, 'urlopen', side_effect=error) as reader:
            with self.assertRaises(HTTPError):
                news.fetch_feed('https://example.com/feed')
            self.assertEqual(reader.call_count, 1)

    def test_atom_feed_and_iso_date(self):
        xml = b'<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>News</title><link href="https://example.com/new"/><updated>2026-11-06T06:00:00Z</updated></entry></feed>'
        entries = news.parse_feed(xml)
        self.assertEqual(entries[0]['link'], 'https://example.com/new')
        self.assertEqual(news.published_date(entries[0]['published']).hour, 6)

    def test_bad_item_does_not_discard_good_articles(self):
        bad = {'title': 'Bad', 'link': 'javascript:bad', 'published': 'Fri, 06 Nov 2026 06:00:00 GMT'}
        good = {'title': 'Good', 'link': 'https://example.com/good', 'published': 'Fri, 06 Nov 2026 06:00:00 GMT'}
        with patch.object(news, 'fetch_feed', return_value=[bad, good]):
            items = news.collect(datetime(2026, 11, 6, 7, tzinfo=timezone.utc))
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]['title'], 'Good')

    def test_invalid_summary_is_retried_and_original_link_kept(self):
        responses = [{'ids': [0]}, {'summary': 'Een "verzonnen quote".'},
                     {'title_nl': 'Nieuwe première', 'summary': 'Een voorstelling gaat in première.'}, {'accepted': True}]
        with patch.dict(os.environ, {'GEMINI_MODEL': 'test'}), patch.object(news, 'gemini_json', side_effect=responses) as call:
            item = news.summarize([self.candidate()])[0]
        self.assertEqual(call.call_count, 4)
        self.assertEqual(item['title'], 'Nieuwe première')
        self.assertEqual(item['url'], self.candidate()['url'])
        self.assertEqual(item['source'], self.candidate()['source'])

    def test_invalid_title_is_retried_instead_of_copying_the_source(self):
        responses = [{'ids': [0]}, {'title_nl': 'Een spectaculaire première', 'summary': 'Een première.'},
                     {'title_nl': 'Een première', 'summary': 'Een première.'}, {'accepted': True}]
        with patch.dict(os.environ, {'GEMINI_MODEL': 'test'}), patch.object(news, 'gemini_json', side_effect=responses):
            item = news.summarize([self.candidate()])[0]
        self.assertEqual(item['title'], 'Een première')

    def test_relative_time_and_unsubstantiated_missing_details_are_rejected(self):
        for text in ['Dat maakte de zaal vandaag bekend.', 'De première vond vanavond plaats.',
                     'Verdere details zijn niet bekendgemaakt.']:
            with self.subTest(text=text):
                self.assertFalse(news.editorial_text_valid(text, 1200))
        self.assertTrue(news.editorial_text_valid('De voorstelling is op 24 januari te zien.', 1200))

    def test_numeric_title_and_dutch_date_are_checked(self):
        source = 'Billy Crystal’s 860 verlengd tot 28 februari'
        self.assertFalse(news.numbers_supported('De voorstelling 800 loopt tot 28 februari.', source))
        self.assertTrue(news.numbers_supported('860 loopt tot 28 februari.', source))
        self.assertFalse(news.editorial_text_valid('Vanaf december 22 op Broadway.', 1200))
        self.assertTrue(news.editorial_text_valid('Vanaf 22 december op Broadway.', 1200))

    def test_reviewer_rejects_repeated_or_unsupported_claims(self):
        responses = [{'ids': [0]},
                     {'title_nl': 'Een première', 'summary': 'Een première. Het is een première.'}, {'accepted': False},
                     {'title_nl': 'Een première', 'summary': 'Een voorstelling gaat in première.'}, {'accepted': True}]
        with patch.dict(os.environ, {'GEMINI_MODEL': 'test'}), patch.object(news, 'gemini_json', side_effect=responses):
            item = news.summarize([self.candidate()])[0]
        self.assertEqual(item['summary'], 'Een voorstelling gaat in première.')

    def test_overview_with_altered_number_is_discarded(self):
        candidate = {**self.candidate(), 'title': 'Billy Crystal: 860'}
        responses = [{'ids': [0]}, {'title_nl': 'Billy Crystal speelt 860', 'summary': 'De voorstelling 860 komt terug.'},
                     {'accepted': True}, {'overview': 'Billy Crystal speelt 800.'}]
        with patch.dict(os.environ, {'GEMINI_MODEL': 'test'}), patch.object(news, 'gemini_json', side_effect=responses):
            items, overview = news.summarize([candidate], include_overview=True)
        self.assertEqual(len(items), 1)
        self.assertIsNone(overview)

    def test_invalid_overview_is_not_used(self):
        responses = [{'ids': [0]}, {'title_nl': 'Een première', 'summary': 'Een voorstelling gaat in première.'}, {'accepted': True}, {'overview': '<bad>'}]
        with patch.dict(os.environ, {'GEMINI_MODEL': 'test'}), patch.object(news, 'gemini_json', side_effect=responses):
            items, overview = news.summarize([self.candidate()], include_overview=True)
        self.assertEqual(len(items), 1)
        self.assertIsNone(overview)

    def test_unsafe_links_rejected(self):
        for url in ['javascript:alert(1)', 'https://user:secret@example.com', 'file:///tmp/test']:
            with self.assertRaises(ValueError):
                news.safe_url(url)

    def test_existing_edition_is_not_regenerated(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / 'edition.json'
            output.write_text('{}')
            with patch.object(news, 'collect') as collect:
                news.prepare(output, datetime.now(timezone.utc))
                collect.assert_not_called()

    def test_brussels_winter_and_summer(self):
        self.assertEqual(datetime(2026, 1, 1, 7, tzinfo=timezone.utc).astimezone(news.BRUSSELS).hour, 8)
        self.assertEqual(datetime(2026, 7, 1, 6, tzinfo=timezone.utc).astimezone(news.BRUSSELS).hour, 8)

    def test_no_duplicate_after_uncertain_dispatch(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            edition = {'date': '2026-11-06', 'digest': 'digest', 'items': [self.candidate()]}
            path = root / 'edition.json'
            news.write_json(path, edition)
            news.write_json(root / '.newsletter/2026-11-06.json', {
                'digest': 'digest', 'campaignId': 7, 'dispatchRequested': True,
            })
            with patch.object(news, 'ROOT', root), patch.dict(os.environ, {
                'GITHUB_ACTIONS': 'true', 'SITE_URL': 'https://example.com', 'VERCEL_DEPLOY_HOOK': '',
                'BREVO_API_KEY': 'test', 'BREVO_SENDER_EMAIL': 'sender@example.com', 'BREVO_LIST_ID': '2'
            }), patch.object(news, 'request_json', return_value={'digest': 'digest'}), patch.object(
                news, 'brevo', return_value={'status': 'draft'}
            ) as provider:
                with self.assertRaises(RuntimeError):
                    news.deliver(path)
                self.assertEqual(provider.call_count, 1)
                self.assertEqual(provider.call_args.args[0], 'emailCampaigns/7')

    def test_no_dispatch_when_git_persistence_fails(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            edition = {'date': '2026-11-06', 'digest': 'digest', 'items': [self.candidate()]}
            path = root / 'edition.json'
            news.write_json(path, edition)
            with patch.object(news, 'ROOT', root), patch.dict(os.environ, {
                'GITHUB_ACTIONS': 'true', 'SITE_URL': 'https://example.com', 'VERCEL_DEPLOY_HOOK': '',
                'BREVO_API_KEY': 'test', 'BREVO_SENDER_EMAIL': 'sender@example.com', 'BREVO_LIST_ID': '2',
            }), patch.object(news, 'request_json', return_value={'digest': 'digest'}), patch.object(
                news, 'brevo', return_value={'id': 7}
            ) as provider, patch.object(news, 'persist', side_effect=RuntimeError('Push failed')):
                with self.assertRaises(RuntimeError):
                    news.deliver(path)
                self.assertEqual(provider.call_count, 1)
                self.assertEqual(provider.call_args.args[0], 'emailCampaigns')

    def test_brevo_daily_never_recreates_recorded_campaign(self):
        with tempfile.TemporaryDirectory() as directory, patch.object(news, 'ROOT', Path(directory)), patch.dict(
            os.environ, {'GITHUB_ACTIONS': 'true'}
        ), patch.object(news, 'prepare') as prepare, patch.object(news, 'deliver') as deliver:
            news.write_json(Path(directory) / '.newsletter/2026-11-06.json', {'dispatchRequested': True})
            news.send_brevo_daily(datetime(2026, 11, 6, 7, tzinfo=timezone.utc))
            prepare.assert_not_called()
            deliver.assert_not_called()

    def test_brevo_daily_uses_unpublished_edition(self):
        with tempfile.TemporaryDirectory() as directory, patch.object(news, 'ROOT', Path(directory)), patch.dict(
            os.environ, {'GITHUB_ACTIONS': 'true'}
        ), patch.object(news, 'prepare') as prepare, patch.object(news, 'deliver') as deliver:
            news.send_brevo_daily(datetime(2026, 11, 6, 7, tzinfo=timezone.utc))
            prepare.assert_called_once()
            deliver.assert_called_once_with(Path(directory) / 'work/brevo-2026-11-06.json', require_site_published=False)

    def gmail_edition(self, output, now):
        news.write_json(output, {'date': '2026-11-06', 'digest': 'testdigest',
                                'items': [self.candidate()]})

    def test_gmail_only_sends_to_own_address_after_persistence(self):
        with tempfile.TemporaryDirectory() as directory, patch.object(news, 'ROOT', Path(directory)), patch.dict(os.environ, {
            'GITHUB_ACTIONS': 'true', 'EMAIL_FROM': 'owner@example.com', 'SMTP_PASSWORD': 'test-password',
        }), patch.object(news, 'prepare', side_effect=self.gmail_edition), patch.object(
            news.smtplib, 'SMTP_SSL'
        ) as connection, patch.object(news.ssl, 'create_default_context', return_value=None), patch.object(news, 'persist') as persist:
            smtp = connection.return_value.__enter__.return_value
            def send(message):
                persist.assert_called_once()
                self.assertEqual(message['To'], 'owner@example.com')
                self.assertEqual(message['From'], 'owner@example.com')
                self.assertNotIn('{{ unsubscribe }}', message.as_string())
            smtp.send_message.side_effect = send
            news.send_gmail(datetime(2026, 11, 6, 7, tzinfo=timezone.utc))
            smtp.send_message.assert_called_once()
            state = (Path(directory) / '.newsletter/gmail-2026-11-06.json').read_text()
            self.assertNotIn('owner@example.com', state)
            self.assertNotIn('test-password', state)
            # Same-day reruns do not generate or send a second newsletter.
            news.send_gmail(datetime(2026, 11, 6, 8, tzinfo=timezone.utc))
            smtp.send_message.assert_called_once()

    def test_gmail_does_not_send_if_persist_fails(self):
        with tempfile.TemporaryDirectory() as directory, patch.object(news, 'ROOT', Path(directory)), patch.dict(os.environ, {
            'GITHUB_ACTIONS': 'true', 'EMAIL_FROM': 'owner@example.com', 'SMTP_PASSWORD': 'test-password',
        }), patch.object(news, 'prepare', side_effect=self.gmail_edition), patch.object(
            news.smtplib, 'SMTP_SSL'
        ) as connection, patch.object(news.ssl, 'create_default_context', return_value=None), patch.object(news, 'persist', side_effect=RuntimeError('Git push failed')):
            with self.assertRaises(RuntimeError):
                news.send_gmail(datetime(2026, 11, 6, 7, tzinfo=timezone.utc))
            connection.return_value.__enter__.return_value.send_message.assert_not_called()

    def test_html_escapes_source_content_and_has_unsubscribe(self):
        item = self.candidate() | {'title': '<script>bad</script>', 'summary': 'Een samenvatting.'}
        email = news.email_html({'date': '2026-11-06', 'items': [item]}, 'https://example.com')
        self.assertNotIn('<script>', email)
        self.assertIn('{{ unsubscribe }}', email)


if __name__ == '__main__':
    unittest.main()

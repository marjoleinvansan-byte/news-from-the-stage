import io
import json
import os
from pathlib import Path
import tempfile
import unittest
from datetime import datetime, timezone
from unittest.mock import patch

import newswatch as news


class NewsletterTests(unittest.TestCase):
    def candidate(self):
        return {'id': 0, 'title': 'Een première', 'url': 'https://example.com/article',
                'source': 'Voorbeeldbron', 'excerpt': 'Een voorstelling gaat in première.', 'summary': 'Een voorstelling gaat in première.'}

    def model_response(self, items):
        return {'candidates': [{'content': {'parts': [{'text': json.dumps({'items': items})}]}}]}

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
        with patch.object(news, 'urlopen', side_effect=OSError('Offline')):
            with self.assertRaises(RuntimeError):
                news.collect(datetime(2026, 11, 6, 7, tzinfo=timezone.utc))

    def test_unknown_source_cannot_be_published(self):
        with patch.dict(os.environ, {'GEMINI_MODEL': 'test-model', 'GEMINI_API_KEY': 'test'}), patch.object(
            news, 'request_json', return_value=self.model_response([{'id': 99, 'summary': 'Tekst.'}])
        ):
            with self.assertRaises(ValueError):
                news.summarize([self.candidate()])

    def test_quotes_and_long_summaries_are_rejected(self):
        for summary in ['Een "verzonnen quote".', 'woord ' * 41, '<script>tekst</script>']:
            with self.subTest(summary=summary), patch.dict(os.environ, {'GEMINI_MODEL': 'test', 'GEMINI_API_KEY': 'test'}), patch.object(
                news, 'request_json', return_value=self.model_response([{'id': 0, 'summary': summary}])
            ):
                with self.assertRaises(ValueError):
                    news.summarize([self.candidate()])

    def test_original_link_is_kept(self):
        with patch.dict(os.environ, {'GEMINI_MODEL': 'test', 'GEMINI_API_KEY': 'test'}), patch.object(
            news, 'request_json', return_value=self.model_response([{'id': 0, 'summary': 'Een voorstelling gaat in première.'}])
        ):
            items = news.summarize([self.candidate()])
        self.assertEqual(items[0]['url'], self.candidate()['url'])
        self.assertEqual(items[0]['title'], self.candidate()['title'])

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
                'GITHUB_ACTIONS': 'true', 'SITE_URL': 'https://example.com', 'VERCEL_DEPLOY_HOOK': ''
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
                'BREVO_SENDER_ID': '1', 'BREVO_LIST_ID': '2',
            }), patch.object(news, 'request_json', return_value={'digest': 'digest'}), patch.object(
                news, 'brevo', return_value={'id': 7}
            ) as provider, patch.object(news, 'persist', side_effect=RuntimeError('Push failed')):
                with self.assertRaises(RuntimeError):
                    news.deliver(path)
                self.assertEqual(provider.call_count, 1)
                self.assertEqual(provider.call_args.args[0], 'emailCampaigns')

    def test_html_escapes_source_content_and_has_unsubscribe(self):
        item = self.candidate() | {'title': '<script>bad</script>', 'summary': 'Een samenvatting.'}
        email = news.email_html({'date': '2026-11-06', 'items': [item]}, 'https://example.com')
        self.assertNotIn('<script>', email)
        self.assertIn('{{ unsubscribe }}', email)


if __name__ == '__main__':
    unittest.main()

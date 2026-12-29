"""Ververs de Brusselse websitegegevens via de agenda.brussels-API.

De API-inloggegevens komen uitsluitend uit omgevingsvariabelen. Bij een fout
blijft de vorige momentopname intact. Dit script publiceert zelf niets.
"""
import json
import os
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

import brussels_shows

ROOT = Path(__file__).resolve().parent
DESTINATION = ROOT / 'src' / 'data' / 'brussels-shows.json'
TOKEN_URL = 'https://api.brussels/api/token'
# Alternative names and addresses confirmed for the existing editorial snapshot.
# These apply only while the API still reports the expected original value.
VENUE_ALIASES = {
    '5700028036': ('La Plume Persée', 'Le Trac (La Plume Persée)'),
    '5700027541': ('Archipel 19', 'Le Fourquet (Archipel 19)'),
}
ADDRESS_ALIASES = {
    '592760': ('Emile Jacqmainlaan, 111', 'Emile Jacqmainlaan 111-115'),
    '592772': ('Emile Jacqmainlaan, 111', 'Emile Jacqmainlaan 111-115'),
    '594792': ('Leopold I-straat , 329', 'Leopold I-straat 329'),
}


def access_token(key, secret):
    body = urlencode({'grant_type': 'client_credentials', 'client_id': key, 'client_secret': secret}).encode('utf-8')
    request = Request(TOKEN_URL, data=body, headers={'Accept': 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'NewsFromTheStage/1.0'})
    with urlopen(request, timeout=30) as response:
        result = json.load(response)
    token = result.get('access_token') if isinstance(result, dict) else None
    if not isinstance(token, str) or not token.strip():
        raise ValueError('Geen toegangscode in het antwoord')
    return token.strip()


def active_dates(show, today):
    return sorted((d['datum'], d.get('aanvang') or '') for d in show.get('speeldata', [])
                  if isinstance(d, dict) and isinstance(d.get('datum'), str) and d['datum'] >= today.isoformat())


def website_snapshot(shows, previous, today, retrieved_at):
    if not shows:
        raise ValueError('Geen resultaten: bestaande gegevens blijven behouden')
    old_shows = previous.get('voorstellingen', [])
    if not isinstance(old_shows, list):
        raise ValueError('Ongeldig bestaand overzicht')
    old_active = [show for show in old_shows if active_dates(show, today)]
    if len(old_active) >= 6 and len(shows) * 2 < len(old_active):
        raise ValueError('Onverwacht sterke daling: bestaande gegevens blijven behouden')
    old_by_id = {}
    for old in old_shows:
        for identifier in old.get('ids', [old.get('id')]):
            old_by_id[str(identifier)] = old
    output = []
    for show in shows:
        record = {key: show.get(key) for key in ('id', 'ids', 'titel', 'locatie', 'gemeente', 'postcode', 'adres', 'speeldata', 'bronlink')}
        # Extra performance checked with the theatre on 29 December 2026.
        # Never apply it to a changed venue, title, conflicting time or event.
        if (str(record['id']) == '5700029990'
                and 'no women\'s land' in (record['titel'] or '').lower()
                and record['locatie'] == 'Théâtre CreaNova'
                and record['gemeente'] == 'Sint-Gillis' and record['postcode'] == '1060'
                and today.isoformat() <= '2027-01-17'
                and any(d.get('datum') == '2027-01-16' and d.get('aanvang') == '18:00:00' for d in record['speeldata'])
                and not any(d.get('datum') == '2027-01-17' for d in record['speeldata'])):
            record['speeldata'] = sorted([*record['speeldata'], {'datum': '2027-01-17', 'aanvang': '18:00:00'}],
                                         key=lambda d: (d['datum'], d.get('aanvang') or ''))
            record['bronlink'] = 'https://www.theatrecreanova.be/programmation/'
        # Only retain reviewed details when the venue and future performances
        # still match. Changed information always comes from the latest API.
        matches = [old_by_id.get(str(identifier)) for identifier in show.get('ids', [show['id']])]
        matches = {str(old.get('id')): old for old in matches if old and
                   (old.get('locatie') == show.get('locatie') or
                    VENUE_ALIASES.get(str(show['id'])) == (show.get('locatie'), old.get('locatie')))
                   and old.get('gemeente') == show.get('gemeente')
                   and old.get('postcode') == show.get('postcode')
                   and active_dates(old, today) == active_dates(show, today)}
        if len(matches) == 1:
            old = next(iter(matches.values()))
            if VENUE_ALIASES.get(str(show['id'])) == (show.get('locatie'), old.get('locatie')):
                record['locatie'] = old['locatie']
            if ADDRESS_ALIASES.get(str(show['id'])) == (show.get('adres'), old.get('adres')):
                record['adres'] = old['adres']
            for key in ('bronlink', 'extra_bronlink', 'opmerking'):
                if old.get(key):
                    record[key] = old[key]
        if not brussels_shows.link_is_safe(record['bronlink']):
            raise ValueError('Ongeldige bronlink')
        output.append(record)
    return {'gecontroleerd_op': previous.get('gecontroleerd_op'), 'opgehaald_op': retrieved_at,
            'bron': brussels_shows.SOURCE, 'voorstellingen': output}


def write_snapshot(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp_name = None
    try:
        with tempfile.NamedTemporaryFile('w', encoding='utf-8', dir=path.parent, delete=False, newline='\n') as temp:
            temp_name = temp.name
            json.dump(data, temp, ensure_ascii=False, indent=2)
            temp.write('\n')
        os.replace(temp_name, path)
    finally:
        if temp_name and os.path.exists(temp_name):
            os.unlink(temp_name)


def main():
    key = os.environ.get('BRUSSELS_CONSUMER_KEY', '').strip()
    secret = os.environ.get('BRUSSELS_CONSUMER_SECRET', '').strip()
    if not key or not secret:
        raise ValueError('Brusselse API-inloggegevens ontbreken')
    previous = json.loads(DESTINATION.read_text(encoding='utf-8'))
    now = datetime.now(timezone.utc)
    today = now.astimezone(ZoneInfo('Europe/Brussels')).date()
    shows = brussels_shows.collect(access_token(key, secret), today)
    snapshot = website_snapshot(shows, previous, today, now.isoformat())
    write_snapshot(DESTINATION, snapshot)
    print(f"Brusselse lijst bijgewerkt: {len(snapshot['voorstellingen'])} voorstellingen.")


if __name__ == '__main__':
    try:
        main()
    except HTTPError as error:
        print(f'Brusselse lijst niet bijgewerkt: serverantwoord HTTP {error.code}.', file=sys.stderr)
        sys.exit(1)
    except (URLError, TimeoutError, OSError, ValueError, KeyError, TypeError):
        print('Brusselse lijst niet bijgewerkt; controleer de API-toegang en de workflow.', file=sys.stderr)
        sys.exit(1)

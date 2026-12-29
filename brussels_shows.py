"""Haal een controlelijst van mogelijke podiumvoorstellingen op, zonder publicatie.

De toegangscode wordt via de omgeving of een verborgen invoerveld aangeleverd.
Uitvoer in work/ wordt niet door Git gevolgd.
"""
import argparse
import csv
import getpass
import json
import os
import re
import sys
from datetime import date, datetime, time, timezone
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent
API = 'https://api.brussels/api/agenda/0.0.1/events/search'
SOURCE = 'agenda.brussels / visit.brussels'
KEYWORDS = ('musical', 'theater', 'theatre', 'théâtre', 'toneel')
MAX_PAGES = 100
THEATRE = re.compile(r'\b(?:musicals?|toneel(?:stuk|voorstelling|spel)?|theat(?:er|re|revoorstelling)|théâtre|théâtral(?:e|es)?|pièce\s+de\s+théâtre|comédie\s+musicale|musical\s+theatre)\b', re.I)
EXCLUDE = re.compile(r'\b(?:workshops?|(?:theater|theatre|toneel)ateliers?|ateliers?|cursussen|cursus|lessen|cours|classes|training|kampen?|[ée]veil|awakening|audition|auditie|opleiding|formation|academy|academie|laboratoire|youth|foundations|making|stage\s+de|blind\s+test|concert|huiskamerconcert|rondleiding|tour|makers|speltheater|theater\s+volwassenen|theater\s+ten\s+top)\b|taal\s*&\s*theater|theater\s*&\s*beeld', re.I)
UNCLEAR_TITLE = re.compile(r'\b(?:untitled\s+(?:activity|event)|naamloze\s+(?:activiteit|voorstelling)|sans\s+titre|titre\s+à\s+définir|tba|tbd)\b', re.I)
FESTIVAL = re.compile(r'\b(?:festival|festivals|festivalprogramma|festivalprogrammering)\b', re.I)
UNCLEAR_PLACE = re.compile(r'\b(?:diverse|meerdere|verschillende|various|multiple|plusieurs|divers|verschillend)\b|\b(?:n\.b\.|tba|tbd)\b', re.I)
DANCE = re.compile(r'\b(?:dans|dance|danse|ballet)\b', re.I)
# These specific entries were checked against the organiser; this is not a
# blanket exclusion of dance companies or events mentioning Saint Nicholas.
EDITORIAL_EXCLUSIONS = {
    '596801': 'redactioneel gecontroleerd: dansconcert, geen theater- of musicalvoorstelling',
    '5700028703': 'redactioneel gecontroleerd: sinterklaasactiviteit, geen theater- of musicalvoorstelling',
}
# Aanvullingen voor deze specifieke voorstellingen, gecontroleerd op 24-11-2026.
# Laat de nieuwste agenda-gegevens ongemoeid als de zaal of het adres wijzigt.
ADDRESS_CORRECTIONS = {
    '593302': {'locatie': 'GC De Zeyp', 'oorspronkelijk': 'Van Overbekelaan',
               'adres': 'Zeypstraat 47', 'bron': 'https://tickets.vgc.be/dezeyp/ticketingActivity/subscribe?id=GCZEY_WILLY210327'},
    '591966': {'locatie': 'Vorst Nationaal', 'oorspronkelijk': 'Victor Rousseaulaan',
               'adres': 'Victor Rousseaulaan 208', 'bron': 'https://www.forest-national.be/en/mobility'},
}
BRUSSELS_ZIPS = {'1000', '1020', '1030', '1040', '1050', '1060', '1070', '1080', '1081', '1082', '1083', '1090', '1120', '1130', '1140', '1150', '1160', '1170', '1180', '1190', '1200', '1210'}
BRUSSELS_CITIES = {'brussel', 'bruxelles', 'brussels', 'laken', 'laeken', 'haren', 'neder-over-heembeek', 'schaarbeek', 'schaerbeek', 'etterbeek', 'elsene', 'ixelles', 'sint-gillis', 'saint-gilles', 'anderlecht', 'sint-jans-molenbeek', 'molenbeek-saint-jean', 'koekelberg', 'sint-agatha-berchem', 'berchem-sainte-agathe', 'ganshoren', 'jette', 'evere', 'sint-pieters-woluwe', 'woluwe-saint-pierre', 'oudergem', 'auderghem', 'watermaal-bosvoorde', 'watermael-boitsfort', 'ukkel', 'uccle', 'vorst', 'forest', 'sint-lambrechts-woluwe', 'woluwe-saint-lambert', 'sint-joost-ten-node', 'saint-josse-ten-noode'}


def translations(event):
    raw = event.get('translations')
    if not isinstance(raw, dict):
        return []
    return [raw[lang] for lang in ('nl', 'fr', 'en', 'de') if isinstance(raw.get(lang), dict)]


def parse_day(value):
    try:
        return date.fromisoformat(value) if isinstance(value, str) else None
    except ValueError:
        return None


def link_is_safe(url):
    if not isinstance(url, str):
        return False
    parsed = urlsplit(url)
    return parsed.scheme == 'https' and bool(parsed.hostname) and not parsed.username and not parsed.password


def category_words(categories):
    words = []
    if isinstance(categories, dict):
        for part in ('main', 'others'):
            section = categories.get(part) or {}
            if isinstance(section, dict):
                values = section.get('translations') or {}
                if isinstance(values, dict):
                    for value in values.values():
                        words.extend(value if isinstance(value, list) else [value])
    return ' '.join(v for v in words if isinstance(v, str))


def place_details(event):
    place = event.get('place') or {}
    trans = translations(place) if isinstance(place, dict) else []
    for item in trans:
        name, city, code = item.get('name'), item.get('address_city'), item.get('address_zip')
        if not all(isinstance(v, str) and v.strip() for v in (name, city)):
            continue
        if UNCLEAR_PLACE.search(name):
            continue
        if str(code).strip() in BRUSSELS_ZIPS and city.strip().casefold() in BRUSSELS_CITIES:
            address = item.get('address_line1')
            address = address.strip() if isinstance(address, str) and address.strip() else None
            # Only remove an exact repeated final house number; do not infer one.
            if address:
                address = re.sub(r'(,\s*(\d+[A-Za-z]?))\s*,\s*\2\s*$', r'\1', address, flags=re.I)
            return {'locatie': name.strip(), 'gemeente': city.strip(), 'postcode': str(code).strip(),
                    'adres': address, 'adres_controle': 'Controleer bij de zaal' if address else 'Adres ontbreekt; controleer bij de zaal'}
    return None


def playing_dates(event, today):
    dates = event.get('dates')
    if isinstance(dates, dict):
        dates = [dates]
    if not isinstance(dates, list):
        return []
    result = []
    for item in dates:
        if not isinstance(item, dict) or item.get('is_canceled') is True:
            continue
        day = parse_day(item.get('day'))
        if day and day >= today:
            start = item.get('start')
            try:
                parsed = time.fromisoformat(start) if isinstance(start, str) else None
            except ValueError:
                parsed = None
            # Midnight is frequently used by the agenda as a placeholder.
            start = parsed.isoformat() if parsed and parsed != time.min else None
            result.append({'datum': day.isoformat(), 'aanvang': start})
    return sorted({(d['datum'], d['aanvang'] or '') for d in result})


def event_decision(event, today):
    """Geef ook de reden terug, zodat een afgewezen voorstelling te controleren is."""
    if not isinstance(event, dict) or event.get('publication_state') != 'public':
        return None, 'niet openbaar of onbekende publicatiestatus'
    if event.get('is_canceled') is True:
        return None, 'geannuleerd'
    if str(event.get('id')) in EDITORIAL_EXCLUSIONS:
        return None, EDITORIAL_EXCLUSIONS[str(event['id'])]
    profile = event.get('visit_profile') or {}
    profile_names = profile.get('translations') or {} if isinstance(profile, dict) else {}
    if isinstance(profile_names, dict) and any(str(v).casefold() == 'jazz' for v in profile_names.values()):
        return None, 'volgens bron een jazzactiviteit'
    trans = translations(event)
    if not trans:
        return None, 'geen vertalingen'
    selected = next((t for t in trans if isinstance(t.get('name'), str) and t['name'].strip() and link_is_safe(t.get('agenda_url'))), None)
    if not selected:
        return None, 'geen titel met veilige bronlink'
    # Keep the preferred source language together with its link. Translations in
    # the upstream feed can occasionally describe entirely different activities.
    if UNCLEAR_TITLE.search(selected['name']):
        return None, 'geen duidelijke titel van een voorstelling'
    if FESTIVAL.search(selected['name']):
        return None, 'festival of programma, geen afzonderlijke voorstelling'
    if EXCLUDE.search(selected['name']):
        return None, 'titel duidt op een cursus, workshop, concert of rondleiding'
    categories = event.get('categories') or {}
    main_category = categories.get('main') or {} if isinstance(categories, dict) else {}
    if not isinstance(main_category, dict) or not main_category.get('id'):
        return None, 'geen hoofdcategorie beschikbaar'
    if main_category.get('id') == 73:
        return None, 'bron noemt dit lessen, stages of workshops'
    main_text = category_words({'main': main_category})
    if DANCE.search(main_text) and not THEATRE.search(main_text):
        return None, 'bron noemt dit een dansactiviteit'
    category_text = category_words(categories)
    if EXCLUDE.search(category_text):
        return None, 'bron noemt dit een cursus, workshop, concert of rondleiding'
    if not THEATRE.search(category_text) and not (main_category.get('id') == 12 and THEATRE.search(selected['name'])):
        return None, 'geen duidelijke theater- of musicalcategorie'
    identifier = event.get('id')
    if not isinstance(identifier, (int, str)) or not str(identifier).strip():
        return None, 'geen geldige identificatie'
    place = place_details(event)
    if not place:
        return None, 'locatie ontbreekt of ligt niet aantoonbaar in het Brussels Gewest'
    correction = ADDRESS_CORRECTIONS.get(str(identifier))
    if correction and place['locatie'] == correction['locatie'] and place['adres'] == correction['oorspronkelijk']:
        place['adres'] = correction['adres']
        place['adres_controle'] = 'Redactioneel gecontroleerd op 24-11-2026; controleer opnieuw bij wijzigingen'
        place['adres_bron'] = correction['bron']
    dates = playing_dates(event, today)
    if not dates:
        return None, 'geen afzonderlijke toekomstige speeldata beschikbaar'
    return {'id': str(identifier), 'titel': selected['name'], **place,
            'speeldata': [{'datum': day, 'aanvang': time or None} for day, time in dates],
            'bron': SOURCE, 'bronlink': selected['agenda_url'],
            'controle': 'Nog redactioneel te controleren'}, None


def event_record(event, today):
    return event_decision(event, today)[0]


def request_page(token, keyword, page):
    url = API + '?' + urlencode({'name': keyword, 'page': page})
    request = Request(url, headers={'Authorization': 'Bearer ' + token, 'Accept': 'application/json',
                                   'User-Agent': 'NewsFromTheStage/1.0'})
    with urlopen(request, timeout=30) as response:
        return json.load(response)


def merge_title(record):
    """Remove a trailing display time only when it matches this event's time."""
    title = record['titel'].strip()
    match = re.search(r'\s*[×|–—-]\s*(\d{1,2}:\d{2})\s*$', title)
    if match:
        display_time = match.group(1).zfill(5)
        if any((entry['aanvang'] or '')[:5] == display_time for entry in record['speeldata']):
            return title[:match.start()].strip()
    return title


def merge_shows(shows):
    grouped = {}
    for show in shows:
        title = merge_title(show)
        # Never merge across venues or conflicting addresses.
        key = (title.casefold(), show['locatie'].casefold(), show['gemeente'].casefold(),
               show['postcode'], (show.get('adres') or '').casefold())
        if key not in grouped:
            grouped[key] = {**show, 'titel': title, 'ids': [show['id']], 'bronlinks': [show['bronlink']]}
            continue
        target = grouped[key]
        target['ids'].append(show['id'])
        if show['bronlink'] not in target['bronlinks']:
            target['bronlinks'].append(show['bronlink'])
        dates = {(d['datum'], d['aanvang'] or '') for d in target['speeldata'] + show['speeldata']}
        target['speeldata'] = [{'datum': day, 'aanvang': start or None} for day, start in sorted(dates)]
    return sorted(grouped.values(), key=lambda x: (x['speeldata'][0]['datum'], x['titel'].casefold()))


def collect(token, today, audit=None):
    candidates = {}
    for keyword in KEYWORDS:
        page = 1  # De geteste API geeft een databasefout bij pagina 0.
        while True:
            response = request_page(token, keyword, page)
            data = response.get('response') if isinstance(response, dict) else None
            if not isinstance(data, dict) or not isinstance(data.get('pageCount'), int):
                raise ValueError('Ongeldig antwoord of ontbrekende paginering')
            if data['pageCount'] > MAX_PAGES:
                raise ValueError('Te veel pagina’s voor een veilige controle')
            results = data.get('results') or {}
            events = results.get('event', []) if isinstance(results, dict) else []
            if isinstance(events, dict):
                events = [events]
            if not isinstance(events, list):
                raise ValueError('Ongeldige evenementenlijst')
            for event in events:
                if isinstance(event, dict) and str(event.get('id', '')).isdigit():
                    candidates[str(event['id'])] = event
            if page >= data['pageCount']:
                break
            page += 1
    found = []
    for identifier, event in candidates.items():
        names = [t.get('name') for t in translations(event) if isinstance(t.get('name'), str)]
        record, reason = event_decision(event, today)
        if record:
            found.append(record)
        elif audit is not None:
            audit[identifier] = {'id': identifier, 'titel': names[0] if names else '', 'reden': reason}
    return merge_shows(found)


def main():
    parser = argparse.ArgumentParser(description='Maak een lokale controlelijst, zonder publicatie.')
    parser.add_argument('--vandaag', help='Optioneel: controledatum JJJJ-MM-DD voor een herhaalbare test')
    args = parser.parse_args()
    today = date.fromisoformat(args.vandaag) if args.vandaag else datetime.now(ZoneInfo('Europe/Brussels')).date()
    token = os.environ.get('BRUSSELS_ACCESS_TOKEN', '').strip()
    if not token and sys.stdin.isatty():
        token = getpass.getpass('Plak de tijdelijke Brussels Access Token (invoer blijft verborgen): ').strip()
    if not token:
        raise ValueError('Geen toegangscode: stel BRUSSELS_ACCESS_TOKEN in of start interactief')
    audit = {}
    shows = collect(token, today, audit)
    for item in shows:
        audit.pop(item['id'], None)
    directory = ROOT / 'work'
    directory.mkdir(parents=True, exist_ok=True)
    data = {'opgehaald_op': datetime.now(timezone.utc).isoformat(), 'controledatum': today.isoformat(),
            'bron': SOURCE, 'volledig': False, 'toelichting': 'Automatische selectie; controleer elk resultaat bij de bron.',
            'voorstellingen': shows}
    (directory / 'brusselse-voorstellingen.json').write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    with (directory / 'brusselse-voorstellingen.csv').open('w', encoding='utf-8-sig', newline='') as output:
        writer = csv.DictWriter(output, fieldnames=['titel', 'speeldata', 'locatie', 'gemeente', 'postcode', 'adres', 'adres_controle', 'adres_bron', 'bron', 'bronlink', 'bronlinks', 'controle'], extrasaction='ignore')
        writer.writeheader()
        for show in shows:
            row = dict(show)
            row['speeldata'] = '; '.join(d['datum'] + ((' ' + d['aanvang']) if d['aanvang'] else '') for d in show['speeldata'])
            row['bronlinks'] = '; '.join(show['bronlinks'])
            writer.writerow(row)
    (directory / 'brusselse-uitgesloten.json').write_text(json.dumps(list(audit.values()), ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{len(shows)} mogelijke voorstellingen voor redactionele controle.')
    print('Bekijk work/brusselse-voorstellingen.csv of work/brusselse-voorstellingen.json.')
    print('Afgewezen resultaten en redenen: work/brusselse-uitgesloten.json.')


if __name__ == '__main__':
    try:
        main()
    except HTTPError as error:
        print(f'Controlelijst niet bijgewerkt: de Brusselse server gaf HTTP {error.code}.', file=sys.stderr)
        sys.exit(1)
    except (URLError, TimeoutError, OSError, ValueError, KeyError) as error:
        print(f'Controlelijst niet bijgewerkt ({type(error).__name__}). Controleer de toegangscode en probeer opnieuw.', file=sys.stderr)
        sys.exit(1)

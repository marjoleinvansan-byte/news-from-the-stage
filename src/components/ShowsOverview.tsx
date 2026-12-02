import data from '../data/brussels-shows.json';
import international from '../data/international-shows.json';

type Performance = { datum: string; aanvang: string | null };
type BrusselsShow = {
  id: string; titel: string; locatie: string; gemeente: string; postcode: string;
  adres: string | null; speeldata: Performance[]; bronlink: string;
  opmerking?: string; extra_bronlink?: string;
};
const brusselsShows: BrusselsShow[] = data.voorstellingen;

function brusselsToday() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Brussels', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const part = (name: string) => parts.find(item => item.type === name)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function dateLabel(day: string) {
  return new Intl.DateTimeFormat('nl-BE', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(`${day}T12:00:00Z`));
}

function Dates({ dates }: { dates: Performance[] }) {
  return <ul className="show-dates">{dates.map(date => <li key={`${date.datum}-${date.aanvang ?? ''}`}>
    <time dateTime={date.aanvang ? `${date.datum}T${date.aanvang}` : date.datum}>
      {dateLabel(date.datum)}{date.aanvang ? ` · ${date.aanvang.slice(0, 5)} uur` : ''}
    </time>
  </li>)}</ul>;
}

export default function ShowsOverview() {
  const today = brusselsToday();
  const performances = brusselsShows.map(show => ({
    ...show, speeldata: show.speeldata.filter(date => date.datum >= today && date.datum <= '2027-01-31'),
  })).filter(show => show.speeldata.length > 0)
    .sort((a, b) => a.speeldata[0].datum.localeCompare(b.speeldata[0].datum) || a.titel.localeCompare(b.titel, 'nl'));

  return <div className="shows-page">
    <div className="shows-heading">
      <span className="eyebrow">MUSICAL &amp; THEATER</span>
      <h2 className="shows-title">Voorstellingen <em>uitgelicht</em></h2>
      <p className="intro">Ontdek theater en musicals in Brussel, op het Londense West End en op Broadway.</p>
      <p className="shows-source">Deze selectie is niet volledig. Brusselse gegevens opgehaald op {dateLabel(data.opgehaald_op.slice(0, 10))}; Londen en Broadway handmatig gecontroleerd op {dateLabel(international.gecontroleerd_op)}. Controleer actuele speeldata en tickets bij de organisator.</p>
    </div>

    {performances.length === 0 ? <div className="shows-empty">
      <h3>Geen voorstellingen gevonden</h3>
      <p>Er staan momenteel geen Brusselse voorstellingen tot en met 31 januari 2027 in dit overzicht.</p>
    </div> : <section className="shows-overview" aria-labelledby="performances-title">
      <div className="shows-list-heading"><div>
        <span className="eyebrow">OP DE PLANKEN</span>
        <h3 id="performances-title">Binnenkort in Brussel</h3>
      </div><p>Voorstellingen tot en met 31 januari 2027. Klik voor speeldata en praktische informatie.</p></div>
      <div className="shows-list">
      {performances.map(show => <details className="show-row" key={show.id}>
        <summary className="show-summary">
          <span className="show-main"><span className="show-title">{show.titel}</span>
            <span className="show-venue">{show.locatie} · {show.gemeente}</span>
          </span>
          <span className="show-next"><span className="show-next-label">Eerstvolgende datum</span>
            <time dateTime={show.speeldata[0].datum}>{dateLabel(show.speeldata[0].datum)}</time>
          </span>
          <span className="show-chevron" aria-hidden="true">+</span>
        </summary>
        <div className="show-details"><div className="show-info">
          <div><h4>Waar</h4><p><strong>{show.locatie}</strong><br />
            {show.adres && <>{show.adres}<br /></>}{show.postcode} {show.gemeente}
          </p></div>
          <div><h4>Wanneer</h4><Dates dates={show.speeldata} /></div>
        </div>
        {show.opmerking && <p className="show-note">{show.opmerking}</p>}
        <div className="show-links">
          <a className="text-link" href={show.bronlink} target="_blank" rel="noopener noreferrer">Meer informatie ↗</a>
          {show.extra_bronlink && <a className="text-link" href={show.extra_bronlink} target="_blank" rel="noopener noreferrer">Meer informatie over 15 uur ↗</a>}
        </div></div>
      </details>)}
      </div>
    </section>}
    {international.steden.map(city => {
      const shows = city.producties.filter(show => !show.zichtbaar_tot || show.zichtbaar_tot >= today);
      return <section className="shows-overview shows-international" key={city.naam}>
        <div className="shows-list-heading"><div><span className="eyebrow">THEATER &amp; MUSICAL</span>
          <h3>{city.naam}</h3></div><p>Handmatige selectie op basis van {city.bron}. Speeldata en tickets: kijk bij de bron.</p></div>
        {shows.length === 0 ? <p className="international-empty">Er zijn momenteel geen producties in deze selectie.</p> :
          <div className="international-list">{shows.map(show => <article className="international-row" key={`${city.naam}-${show.titel}`}>
            <div><h4>{show.titel}</h4><p>{show.locatie} · {show.soort}</p></div>
            <div className="international-meta"><span>{show.periode}</span><a className="text-link" href={show.bronlink} target="_blank" rel="noopener noreferrer">Meer informatie ↗</a></div>
          </article>)}</div>}
      </section>;
    })}
  </div>;
}

import Link from 'next/link';
import { editionTeaser, formatEditionDate, getNewsletters, subscriptionUrl } from '@/lib/newsletters';

export const metadata = { title: 'Nieuwsbrief' };

export default async function NewsletterPage() {
  const editions = await getNewsletters();
  const latest = editions[0];
  const signup = subscriptionUrl();
  return (
    <main id="main" className="section newsletter-page">
      <p className="eyebrow">NIEUWS UIT DE THEATERWERELD</p>
      <h1>Nieuwsbrief</h1>
      <p className="intro">Ontdek wat er speelt in de wereld van musicals en theater.</p>
      <aside className="newsletter-signup" aria-labelledby="signup-title">
        <h2 id="signup-title">Ontvang de nieuwsbrief</h2>
        {signup ? <>
          <p>Ontvang het nieuws in je mailbox. Schrijf je in via het formulier en bevestig je e-mailadres.</p>
          <a className="button" href={signup} target="_blank" rel="noopener noreferrer">Schrijf je in <span>↗</span></a>
        </> : <p>Inschrijven is nog niet beschikbaar.</p>}
      </aside>
      {!latest ? <p>Er zijn nog geen edities gepubliceerd.</p> : <>
        <section className="newsletter-edition" aria-labelledby="latest-title">
          <p className="eyebrow">EEN VOORPROEFJE</p>
          <h2 id="latest-title">In de nieuwsbrief van {formatEditionDate(latest.date)}</h2>
          <p>Een blik op het nieuws in de nieuwste editie.</p>
          {latest.items.length === 0 ? <p>Geen nieuwe berichten gevonden in deze editie.</p> : latest.items.map(item => <article key={item.url}>
            <small>{item.source}</small>
            <h3>{item.title}</h3>
            <p>{editionTeaser(latest, item) || 'Lees meer over dit bericht in de volledige editie.'}</p>
          </article>)}
          <Link className="text-link newsletter-read" href={`/nieuwsbrief/${latest.date}`}>Lees de volledige editie van {formatEditionDate(latest.date)} ↗</Link>
        </section>
        <section className="newsletter-archive" aria-labelledby="archive-title">
          <p className="eyebrow">EERDER VERSCHENEN</p>
          <h2 id="archive-title">Nieuwsbriefarchief</h2>
          <p>Kies een datum en lees de volledige nieuwsbrief van die dag.</p>
          <ul>{editions.map(edition => <li key={edition.date}><Link href={`/nieuwsbrief/${edition.date}`}><time dateTime={edition.date}>{formatEditionDate(edition.date)}</time><span aria-hidden="true">↗</span></Link></li>)}</ul>
        </section>
        <p className="demo-note">Automatisch samengesteld met AI op basis van RSS-berichten. Samenvattingen kunnen fouten bevatten; lees het originele artikel voor de volledige informatie.</p>
      </>}
    </main>
  );
}

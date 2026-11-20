import Link from 'next/link';
import { editionOverview, formatEditionDate, getNewsletters, subscriptionUrl } from '@/lib/newsletters';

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
      {latest && <section className="newsletter-overview" aria-labelledby="latest-title">
        <h2 id="latest-title">Nieuwsbrief van {formatEditionDate(latest.date)}</h2>
        {editionOverview(latest) && <p>{editionOverview(latest)}</p>}
        <Link href={`/nieuwsbrief/${latest.date}`}>Lees de volledige editie <span aria-hidden="true">↗</span></Link>
      </section>}
      <aside className="newsletter-signup" aria-labelledby="signup-title">
        <h2 id="signup-title">Ontvang de nieuwsbrief</h2>
        {signup ? <>
          <p>Ontvang het nieuws in je mailbox. Schrijf je in via het formulier en bevestig je e-mailadres.</p>
          <a className="button" href={signup} target="_blank" rel="noopener noreferrer">Schrijf je in <span>↗</span></a>
        </> : <p>Inschrijven is nog niet beschikbaar.</p>}
      </aside>
      {!latest ? <p>Er zijn nog geen edities gepubliceerd.</p> : <>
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

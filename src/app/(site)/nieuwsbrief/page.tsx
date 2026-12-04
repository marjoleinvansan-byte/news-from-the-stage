import teksten from '../../../../content/paginateksten.json';
import Link from 'next/link';
import { editionOverview, formatEditionDate, getNewsletters, subscriptionUrl } from '@/lib/newsletters';

export const metadata = { title: 'Nieuwsbrief' };

export default async function NewsletterPage() {
  const editions = await getNewsletters();
  const latest = editions[0];
  const signup = subscriptionUrl();
  return (
    <main id="main" className="section newsletter-page">
      <p className="eyebrow">{teksten.nieuwsbriefLabel}</p>
      <h1>{teksten.nieuwsbriefTitel}</h1>
      <p className="intro">{teksten.nieuwsbriefIntro}</p>
      {latest && <section className="newsletter-overview" aria-labelledby="latest-title">
        <h2 id="latest-title">Nieuwsbrief van {formatEditionDate(latest.date)}</h2>
        {editionOverview(latest) && <p>{editionOverview(latest)}</p>}
        <Link href={`/nieuwsbrief/${latest.date}`}>Lees de volledige editie <span aria-hidden="true">↗</span></Link>
      </section>}
      <aside className="newsletter-signup" aria-labelledby="signup-title">
        <h2 id="signup-title">{teksten.nieuwsbriefInschrijfTitel}</h2>
        {signup ? <>
          <p>{teksten.nieuwsbriefInschrijfTekst}</p>
          <a className="button" href={signup} target="_blank" rel="noopener noreferrer">{teksten.nieuwsbriefInschrijfKnop} <span>↗</span></a>
        </> : <p>Inschrijven is nog niet beschikbaar.</p>}
      </aside>
      {!latest ? <p>Er zijn nog geen edities gepubliceerd.</p> : <>
        <section className="newsletter-archive" aria-labelledby="archive-title">
          <p className="eyebrow">{teksten.nieuwsbriefArchiefLabel}</p>
          <h2 id="archive-title">{teksten.nieuwsbriefArchiefTitel}</h2>
          <p>{teksten.nieuwsbriefArchiefTekst}</p>
          <ul>{editions.map(edition => <li key={edition.date}><Link href={`/nieuwsbrief/${edition.date}`}><time dateTime={edition.date}>{formatEditionDate(edition.date)}</time><span aria-hidden="true">↗</span></Link></li>)}</ul>
        </section>
        <p className="demo-note">{teksten.nieuwsbriefMelding}</p>
      </>}
    </main>
  );
}

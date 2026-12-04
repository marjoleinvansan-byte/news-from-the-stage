import Link from 'next/link';
import { notFound } from 'next/navigation';
import { formatEditionDate, getNewsletters, subscriptionUrl } from '@/lib/newsletters';

export const metadata = { title: 'Nieuwsbriefeditie' };

export default async function NewsletterEditionPage({ params }: { params: Promise<{ datum: string }> }) {
  const { datum } = await params;
  const edition = (await getNewsletters()).find(item => item.date === datum);
  if (!edition) notFound();
  const signup = subscriptionUrl();
  return <main id="main" className="section newsletter-page">
    <Link className="text-link" href="/nieuwsbrief">← Terug naar de nieuwsbrief</Link>
    <p className="eyebrow newsletter-date-label">NIEUWSBRIEFARCHIEF</p>
    <h1>Nieuwsbrief van {formatEditionDate(edition.date)}</h1>
    <p className="intro">Het nieuws over musicals en theater van deze editie.</p>
    {edition.correctionNote && <p className="demo-note">{edition.correctionNote}</p>}
    <p className="demo-note">Automatisch samengesteld met AI op basis van RSS-berichten. Samenvattingen kunnen fouten bevatten; lees het originele artikel voor de volledige informatie.</p>
    <section className="newsletter-edition" aria-label="Berichten in deze editie">
      {edition.items.length === 0 ? <p>Geen nieuwe berichten gevonden in deze editie.</p> : edition.items.map(item => <article key={item.url}>
        <small>{item.source}</small>
        <h2>{item.title}</h2>
        <p>{item.summary}</p>
        <a className="text-link" href={item.url} target="_blank" rel="noopener noreferrer">Lees de bron ↗</a>
      </article>)}
    </section>
    {signup && <aside className="newsletter-signup"><h2>Ontvang de volgende editie</h2><p>Schrijf je in en ontvang de nieuwsbrief in je mailbox.</p><a className="button" href={signup} target="_blank" rel="noopener noreferrer">Schrijf je in <span>↗</span></a></aside>}
  </main>;
}

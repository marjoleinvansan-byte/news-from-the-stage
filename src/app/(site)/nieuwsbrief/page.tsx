import { getNewsletters, subscriptionUrl } from '@/lib/newsletters';
export const metadata = { title: 'Nieuwsbrief' };

export default async function NewsletterPage() {
  const editions = await getNewsletters();
  const signup = subscriptionUrl();
  return (
    <main id="main" className="section newsletter-page">
      <h1>Nieuwsbrief</h1>
      <p className="intro">Nieuws over musicals en theater, met links naar de originele artikelen.</p>
      <aside className="newsletter-signup" aria-labelledby="signup-title">
        <h2 id="signup-title">Ontvang de nieuwsbrief</h2>
        {signup ? <>
          <p>Schrijf je in via het formulier en bevestig je e-mailadres.</p>
          <a className="button" href={signup} target="_blank" rel="noopener noreferrer">Inschrijven via Brevo <span>↗</span></a>
        </> : <p>Inschrijven is nog niet beschikbaar.</p>}
      </aside>
      {editions.length === 0 ? <p>Er zijn nog geen edities gepubliceerd.</p> : <>
        <p className="demo-note">Automatisch samengesteld met AI op basis van RSS-berichten. Samenvattingen kunnen fouten bevatten; lees het originele artikel voor de volledige informatie.</p>
        {editions.map(edition => <section className="newsletter-edition" key={edition.date}>
          <h2>{new Date(`${edition.date}T12:00:00+01:00`).toLocaleDateString('nl-BE', { day: 'numeric', month: 'long', year: 'numeric' })}</h2>
          {edition.items.length === 0 ? <p>Geen nieuwe berichten gevonden in deze editie.</p> : edition.items.map(item => <article key={item.url}>
            <small>{item.source}</small>
            <h3><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title} ↗</a></h3>
            <p>{item.summary}</p>
            <a className="text-link" href={item.url} target="_blank" rel="noopener noreferrer">Lees het originele artikel ↗</a>
          </article>)}
        </section>)}
      </>}
    </main>
  );
}

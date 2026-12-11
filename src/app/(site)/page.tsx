import teksten from '../../../content/paginateksten.json';
import Link from 'next/link';
import { getArticles, reader } from '@/lib/articles';
import { getAuthor } from '@/lib/authors';
import StageArt from '@/components/StageArt';
import { showFiguresAndListings } from '@/lib/visibility';
import brussels from '@/data/brussels-shows.json';

export default async function Home() {
  const articles = await getArticles();
  const featured = articles[0];
  const fullFeatured = featured ? await reader.collections.artikelen.read(featured.slug) : null;
  const author = fullFeatured && getAuthor(fullFeatured.author);
  const today = new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Brussels', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
  const shows = brussels.voorstellingen.map(show => ({...show, dates: show.speeldata.filter(date => date.datum >= today && date.datum <= '2027-01-31').sort((a,b) => a.datum.localeCompare(b.datum))})).filter(show => show.dates.length).sort((a,b) => a.dates[0].datum.localeCompare(b.dates[0].datum)).slice(0,3);

  return <main id="main" className="editorial-home">
    <div className="home-curtain" aria-hidden="true"><div className="curtain-panel curtain-panel-left"><img className="curtain-panel-logo" src="/brand/logo.png" alt="" /></div><div className="curtain-panel curtain-panel-right"><img className="curtain-panel-logo" src="/brand/logo.png" alt="" /></div></div>
    <div className="home-intro"><span className="eyebrow">Het nieuws van op en rond het podium</span><h1>Laatste nieuws <span aria-hidden="true">✦</span></h1><p>Van Vlaanderen tot ver daarbuiten.</p></div>
    {featured && <article className="design3-feature">
      <Link className="design3-feature-image" href={`/artikelen/${featured.slug}`} aria-label={featured.entry.title}>
        {featured.entry.image ? <img src={featured.entry.image} alt="" /> : <StageArt kind={featured.entry.visual}/>}<span className="design3-category">{featured.entry.category}</span>
      </Link>
      <div className="design3-feature-copy"><span className="eyebrow">{featured.entry.fictional ? 'Fictief voorbeeld' : 'Uitgelicht'}</span><h2><Link href={`/artikelen/${featured.slug}`}>{featured.entry.title}</Link></h2><p>{featured.entry.excerpt}</p>{author && <p className="design3-byline">Door {author.name}</p>}<Link className="text-link" href={`/artikelen/${featured.slug}`}>{teksten.homeLeesArtikel} ↗</Link></div>
    </article>}
    <div className="design3-columns"><section className="design3-news"><h2 className="design3-heading">Meer <em>nieuws</em></h2>
      {articles.slice(1).map(article => <article className="design3-story" key={article.slug}><Link className="design3-story-image" href={`/artikelen/${article.slug}`} aria-label={article.entry.title}>{article.entry.image ? <img src={article.entry.image} alt="" /> : <StageArt kind={article.entry.visual}/>}</Link><div><span className="eyebrow">{article.entry.category}{article.entry.fictional && ' · Fictief voorbeeld'}</span><h3><Link href={`/artikelen/${article.slug}`}>{article.entry.title}</Link></h3><p>{article.entry.excerpt}</p></div></article>)}
    </section><aside className="design3-sidebar">
      {showFiguresAndListings && <section><h2 className="design3-heading">Op de <em>agenda</em></h2><span className="eyebrow">BINNENKORT IN BRUSSEL</span>{shows.length ? shows.map(show => <div className="design3-show" key={show.id}><h3>{show.titel}</h3><p>{show.locatie} · {show.gemeente}<br/><time dateTime={show.dates[0].datum}>{new Intl.DateTimeFormat('nl-BE',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(show.dates[0].datum+'T12:00:00Z'))}</time></p></div>) : <p>Er zijn momenteel geen voorstellingen beschikbaar in deze selectie.</p>}<Link className="text-link" href="/artikelen?rubriek=Binnenkort">Bekijk binnenkort ↗</Link></section>}
      <section className="design3-newsletter"><span className="eyebrow">ONTDEK EEN MUSICAL</span><h2>Welke musical past bij jou?</h2><p>Beantwoord de vragen en ontdek een musical die aansluit bij jouw smaak.</p><Link className="button" href="/musicalquiz.html">Doe de quiz ↗</Link></section>
      <section className="design3-newsletter"><span className="eyebrow">{teksten.homeNieuwsbriefTitel}</span><h2>{teksten.homeNieuwsbriefTitel}</h2><p>{teksten.homeNieuwsbriefTekst}</p><Link className="button" href="/nieuwsbrief">{teksten.homeNieuwsbriefKnop} ↗</Link></section>
      {showFiguresAndListings && <section className="broadway-stats"><div className="broadway-stats-box"><span className="eyebrow">{teksten.homeCijfersLabel}</span><h2>{teksten.homeCijfersTitel}</h2><p className="broadway-stats-date">{teksten.homeCijfersPeriode}</p><dl className="broadway-stats-grid"><div><dt>{teksten.homeCijfersProductiesLabel}</dt><dd>{teksten.homeCijfersProducties}</dd></div><div><dt>{teksten.homeCijfersBezoekenLabel}</dt><dd>{teksten.homeCijfersBezoeken}</dd></div><div><dt>{teksten.homeCijfersOpbrengstLabel}</dt><dd>{teksten.homeCijfersOpbrengst}</dd></div></dl><Link className="text-link" href="/cijfers">{teksten.homeCijfersLink} ↗</Link><p className="broadway-stats-source">Bron: <a href={teksten.homeCijfersBronUrl}>{teksten.homeCijfersBronNaam}</a>. {teksten.homeCijfersBronTekst}</p></div></section>}
    </aside></div>
  </main>;
}

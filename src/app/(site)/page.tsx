import teksten from '../../../content/paginateksten.json';
import Link from 'next/link';
import { getArticles } from '@/lib/articles';
import ArticleCard from '@/components/ArticleCard';
import StageArt from '@/components/StageArt';
import { showFiguresAndListings } from '@/lib/visibility';

export default async function Home() {
  const articles = await getArticles();
  const featured = articles[0];

  return (
    <main id="main">
      <section className={showFiguresAndListings ? 'hero' : 'hero hero-without-stats'}>
        {featured && (
          <Link className="hero-art" href={`/artikelen/${featured.slug}`}>
            {featured.entry.image ? <img className="article-photo" src={featured.entry.image} alt="" /> : <StageArt kind={featured.entry.visual}/>}
            <div className="hero-art-bottom">
              {featured.entry.fictional && <span className="pill">FICTIEF VOORBEELD</span>}
              <h2>{featured.entry.title}</h2>
              <span>{teksten.homeLeesArtikel} <b>↗</b></span>
            </div>
          </Link>
        )}
      {showFiguresAndListings && <section className="broadway-stats" aria-labelledby="broadway-heading">
        <div className="broadway-stats-box">
          <span className="eyebrow">{teksten.homeCijfersLabel}</span>
          <h2 id="broadway-heading">{teksten.homeCijfersTitel}</h2>
          <p className="broadway-stats-date">{teksten.homeCijfersPeriode}</p>
          <dl className="broadway-stats-grid">
            <div><dt>{teksten.homeCijfersProductiesLabel}</dt><dd>{teksten.homeCijfersProducties}</dd></div>
            <div><dt>{teksten.homeCijfersBezoekenLabel}</dt><dd>{teksten.homeCijfersBezoeken}</dd></div>
            <div><dt>{teksten.homeCijfersOpbrengstLabel}</dt><dd>{teksten.homeCijfersOpbrengst}</dd></div>
          </dl>
          <Link className="text-link" href="/cijfers">{teksten.homeCijfersLink} ↗</Link>
          <p className="broadway-stats-source">Bron: <a href={teksten.homeCijfersBronUrl}>{teksten.homeCijfersBronNaam}</a>. {teksten.homeCijfersBronTekst}</p>
        </div>
      </section>}
      </section>
      <section className="stories section">
        <div className="section-heading">
          <h2>{teksten.homeArtikelen}</h2>

        </div>
        <div className="article-grid">
          {articles.map(article => <ArticleCard key={article.slug} article={article}/>)}
        </div>
      </section>
      <section className="section newsletter-signup"><h2>{teksten.homeNieuwsbriefTitel}</h2><p>{teksten.homeNieuwsbriefTekst}</p><Link className="button" href="/nieuwsbrief">{teksten.homeNieuwsbriefKnop} <span>↗</span></Link></section>
    </main>
  );
}

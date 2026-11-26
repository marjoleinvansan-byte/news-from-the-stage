import Link from 'next/link';
import { getArticles } from '@/lib/articles';
import ArticleCard from '@/components/ArticleCard';
import StageArt from '@/components/StageArt';

export default async function Home() {
  const articles = await getArticles();
  const featured = articles[0];

  return (
    <main id="main">
      <section className="hero">
        <div className="hero-copy">
          <h1>News From<br/>The <em>Stage</em></h1>
          <p>Een website over musicals, met nieuws, komende producties en fun facts.</p>
          <Link className="button" href="/artikelen">Bekijk de artikelen <span>↗</span></Link>
        </div>
        {featured && (
          <Link className="hero-art" href={`/artikelen/${featured.slug}`}>
            {featured.entry.image ? <img className="article-photo" src={featured.entry.image} alt="" /> : <StageArt kind={featured.entry.visual}/>}
            <div className="hero-art-bottom">
              {featured.entry.fictional && <span className="pill">FICTIEF VOORBEELD</span>}
              <h2>{featured.entry.title}</h2>
              <span>Lees het artikel <b>↗</b></span>
            </div>
          </Link>
        )}
      </section>
      <section className="stories section">
        <div className="section-heading">
          <h2>Artikelen</h2>
          <Link className="text-link" href="/artikelen">Alle artikelen ↗</Link>
        </div>
        <div className="article-grid">
          {articles.map(article => <ArticleCard key={article.slug} article={article}/>)}
        </div>
      </section>
      <section className="section newsletter-signup"><h2>Nieuwsbrief</h2><p>Nieuws over musicals en theater, met links naar de originele artikelen.</p><Link className="button" href="/nieuwsbrief">Bekijk de nieuwsbrief <span>↗</span></Link></section>
    </main>
  );
}

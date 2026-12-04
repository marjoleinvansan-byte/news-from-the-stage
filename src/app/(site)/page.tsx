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
              <span>Lees het artikel <b>↗</b></span>
            </div>
          </Link>
        )}
      {showFiguresAndListings && <section className="broadway-stats" aria-labelledby="broadway-heading">
        <div className="broadway-stats-box">
          <span className="eyebrow">BROADWAY IN CIJFERS</span>
          <h2 id="broadway-heading">Een week op Broadway</h2>
          <p className="broadway-stats-date">Week tot en met 22 november 2026</p>
          <dl className="broadway-stats-grid">
            <div><dt>Producties</dt><dd>38</dd></div>
            <div><dt>Bezoeken</dt><dd>313.587</dd></div>
            <div><dt>Bruto ticketopbrengst</dt><dd>$ 40.374.391</dd></div>
          </dl>
          <Link className="text-link" href="/cijfers">Meer theatercijfers ↗</Link>
          <p className="broadway-stats-source">Bron: <a href="https://www.broadwayworld.com/article/Broadway-Grosses-Week-Ending-112226-20261124">BroadwayWorld</a>, op basis van cijfers van The Broadway League. Deze cijfers worden handmatig bijgewerkt.</p>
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

import Link from 'next/link';
import StageArt from './StageArt';
export type Article = {slug:string;entry:{title:string;category:string;excerpt:string;date:string|null;visual:string;fictional:boolean}};
export default function ArticleCard({article}:{article:Article}) { return <Link href={`/artikelen/${article.slug}`} className="article-card"><div className="card-image"><StageArt kind={article.entry.visual}/><span className="image-label">{article.entry.category}</span><span className="card-arrow">↗</span></div>{article.entry.fictional && <div className="card-meta">VOORBEELDARTIKEL</div>}<h3>{article.entry.title}</h3><p>{article.entry.excerpt}</p><span className="text-link">Lees het artikel ↗</span></Link>; }

import teksten from '../../../../content/paginateksten.json';
import {redirect} from 'next/navigation';
import {getArticles} from '@/lib/articles';
import ArticleExplorer from '@/components/ArticleExplorer';
import ShowsOverview from '@/components/ShowsOverview';
import {showFiguresAndListings} from '@/lib/visibility';
export const metadata={title:'Artikelen'};
export default async function Articles({searchParams}:{searchParams:Promise<{rubriek?:string}>}) { const {rubriek}=await searchParams; if (!rubriek) redirect('/'); const category=['Nieuws','Binnenkort','Fun facts'].includes(rubriek||'')?rubriek!:'Alles'; const articles = await getArticles(); const showExplorer = category !== 'Binnenkort' || articles.some(article => article.entry.category === 'Binnenkort'); return <main id="main" className="section overview"><h1>{category === 'Binnenkort' ? teksten.binnenkortTitel : teksten.artikelenTitel}</h1><p className="intro">{teksten.artikelenIntro}</p>{showFiguresAndListings && category === 'Binnenkort' && <ShowsOverview />}{showExplorer && <ArticleExplorer key={category} initialCategory={category} articles={articles}/>}</main>; }

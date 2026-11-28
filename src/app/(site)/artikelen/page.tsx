import {redirect} from 'next/navigation';
import {getArticles} from '@/lib/articles';
import ArticleExplorer from '@/components/ArticleExplorer';
import ShowsOverview from '@/components/ShowsOverview';
import {showFiguresAndListings} from '@/lib/visibility';
export const metadata={title:'Artikelen'};
export default async function Articles({searchParams}:{searchParams:Promise<{rubriek?:string}>}) { const {rubriek}=await searchParams; if (!rubriek) redirect('/'); const category=['Nieuws','Binnenkort','Fun facts'].includes(rubriek||'')?rubriek!:'Alles';return <main id="main" className="section overview"><h1>{category === 'Binnenkort' ? 'Binnenkort' : 'Artikelen'}</h1><p className="intro">Nieuws, komende musicals en fun facts.</p>{showFiguresAndListings && category === 'Binnenkort' && <ShowsOverview />}<ArticleExplorer key={category} initialCategory={category} articles={await getArticles()}/></main>; }

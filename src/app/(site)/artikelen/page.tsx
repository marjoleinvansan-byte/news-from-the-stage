import {getArticles} from '@/lib/articles';
import ArticleExplorer from '@/components/ArticleExplorer';
import ShowsOverview from '@/components/ShowsOverview';
export const metadata={title:'Artikelen'};
export default async function Articles({searchParams}:{searchParams:Promise<{rubriek?:string}>}) { const {rubriek}=await searchParams; const category=['Nieuws','Binnenkort','Fun facts'].includes(rubriek||'')?rubriek!:'Alles';return <main id="main" className="section overview"><h1>{category === 'Binnenkort' ? 'Binnenkort' : 'Artikelen'}</h1><p className="intro">Nieuws, komende musicals en fun facts.</p>{category === 'Binnenkort' && <ShowsOverview />}<p className="demo-note">Dit is een eerste versie. Alle artikelen zijn fictieve voorbeelden.</p><ArticleExplorer key={category} initialCategory={category} articles={await getArticles()}/></main>; }

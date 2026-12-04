import teksten from '../../../../content/paginateksten.json';
import ShowsOverview from '@/components/ShowsOverview';
import { redirect } from 'next/navigation';
import { showFiguresAndListings } from '@/lib/visibility';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Voorstellingen' };

export default function PerformancesPage() {
  if (!showFiguresAndListings) redirect('/artikelen?rubriek=Binnenkort');
  return <main id="main" className="section"><h1>{teksten.voorstellingenTitel}</h1><ShowsOverview /></main>;
}

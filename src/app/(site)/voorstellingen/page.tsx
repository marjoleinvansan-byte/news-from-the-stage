import ShowsOverview from '@/components/ShowsOverview';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Voorstellingen' };

export default function PerformancesPage() {
  return <main id="main" className="section"><h1>Voorstellingen</h1><ShowsOverview /></main>;
}

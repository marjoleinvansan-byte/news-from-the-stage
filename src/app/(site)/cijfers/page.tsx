import teksten from '../../../../content/paginateksten.json';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { showFiguresAndListings } from '@/lib/visibility';

export const metadata = { title: 'Theater in cijfers' };

const topGrosses = [
  ['Hamilton', '$ 3.234.330'],
  ['Other Desert Cities', '$ 2.744.835'],
  ['Much Ado About Nothing', '$ 2.249.575'],
  ['Harry Potter and the Cursed Child', '$ 2.209.484'],
  ['The Lion King', '$ 2.150.951'],
];
const longRuns = [
  ['The Phantom of the Opera', '13.981'],
  ['Chicago (revival)', '11.768'],
  ['The Lion King', '11.394'],
  ['Wicked', '8.931'],
  ['Cats', '7.485'],
];

export default function Cijfers() {
  if (!showFiguresAndListings) redirect('/');
  return <main id="main" className="section figures-page">
    <span className="eyebrow">THEATER EN MUSICAL</span>
    <h1>{teksten.cijfersTitel}</h1>
    <p>{teksten.cijfersIntro}</p>
    <p className="figures-note">{teksten.cijfersMelding}</p>
    <section className="figures-panel" aria-labelledby="weekly-heading">
      <h2 id="weekly-heading">{teksten.cijfersWeekTitel}</h2>
      <p>{teksten.cijfersWeekTekst}</p>
      <ol className="figures-list">{topGrosses.map(([title, value]) => <li key={title}><span>{title}</span><strong>{value}</strong></li>)}</ol>
      <p className="figures-source">Bron: <a href="https://www.broadwayworld.com/article/Broadway-Grosses-Week-Ending-121326-20261215">BroadwayWorld</a>, op basis van cijfers van The Broadway League.</p>
    </section>
    <section className="figures-panel" aria-labelledby="long-heading">
      <h2 id="long-heading">{teksten.cijfersLangTitel}</h2>
      <p>{teksten.cijfersLangTekst}</p>
      <ol className="figures-list">{longRuns.map(([title, value]) => <li key={title}><span>{title}</span><strong>{value}</strong></li>)}</ol>
      <p className="figures-source">Bron: <a href="https://www.broadwayworld.com/article/A-Guide-to-Broadways-Longest-Running-Shows-of-All-Time-20190713">BroadwayWorld</a>.</p>
    </section>
    <Link className="text-link" href="/">← Terug naar de homepage</Link>
  </main>;
}

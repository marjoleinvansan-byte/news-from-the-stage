import teksten from '../../../../content/paginateksten.json';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { showFiguresAndListings } from '@/lib/visibility';

export const metadata = { title: 'Theater in cijfers' };

const topGrosses = [
  ['Hamilton', '$ 3.962.516'],
  ['The Lion King', '$ 2.669.495'],
  ['Harry Potter and the Cursed Child', '$ 2.556.638'],
  ['Other Desert Cities', '$ 2.539.335'],
  ['Much Ado About Nothing', '$ 2.347.829'],
];
const longRuns = [
  ['The Phantom of the Opera', '13.981'],
  ['Chicago (revival)', '11.856'],
  ['The Lion King', '11.481'],
  ['Wicked', '9.019'],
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
      <p className="figures-source">Bron: <a href="https://www.broadwayworld.com/article/Broadway-Grosses-Week-Ending-122026-20261222">BroadwayWorld</a>, op basis van cijfers van The Broadway League.</p>
    </section>
    <section className="figures-panel" aria-labelledby="long-heading">
      <h2 id="long-heading">{teksten.cijfersLangTitel}</h2>
      <p>{teksten.cijfersLangTekst}</p>
      <ol className="figures-list">{longRuns.map(([title, value]) => <li key={title}><span>{title}</span><strong>{value}</strong></li>)}</ol>
      <p className="figures-source">Bron: <a href="https://news.frombroadway.com/post/longest-running-broadway-shows">News From Broadway</a>, op basis van cijfers van Playbill.</p>
    </section>
    <Link className="text-link" href="/">← Terug naar de homepage</Link>
  </main>;
}

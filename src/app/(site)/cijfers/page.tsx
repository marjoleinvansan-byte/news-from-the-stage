import Link from 'next/link';
import { redirect } from 'next/navigation';
import { showFiguresAndListings } from '@/lib/visibility';

export const metadata = { title: 'Theater in cijfers' };

const topGrosses = [
  ['Hamilton', '$ 3.039.502'],
  ['Other Desert Cities', '$ 2.562.632'],
  ['Much Ado About Nothing', '$ 2.073.288'],
  ['The Lion King', '$ 1.936.616'],
  ['Harry Potter and the Cursed Child', '$ 1.699.842'],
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
    <h1>Theater in cijfers</h1>
    <p>Van Broadway tot Vlaanderen: cijfers over voorstellingen en publiek, met telkens de periode en de bron.</p>
    <p className="figures-note">Deze cijfers worden handmatig bijgewerkt en zijn momentopnames.</p>
    <section className="figures-panel" aria-labelledby="weekly-heading">
      <h2 id="weekly-heading">Broadway: hoogste ticketopbrengst</h2>
      <p>Week tot en met 22 november 2026. Het gaat om bruto ticketopbrengst in Amerikaanse dollar, niet om winst of een ranglijst op basis van bezoekers.</p>
      <ol className="figures-list">{topGrosses.map(([title, value]) => <li key={title}><span>{title}</span><strong>{value}</strong></li>)}</ol>
      <p className="figures-source">Bron: <a href="https://www.broadwayworld.com/article/Broadway-Grosses-Week-Ending-112226-20261124">BroadwayWorld</a>, op basis van cijfers van The Broadway League.</p>
    </section>
    <section className="figures-panel" aria-labelledby="long-heading">
      <h2 id="long-heading">Langstlopende Broadwayproducties</h2>
      <p>Aantal gespeelde voorstellingen volgens de stand van 25 september 2026. Sommige producties speelden na die datum verder.</p>
      <ol className="figures-list">{longRuns.map(([title, value]) => <li key={title}><span>{title}</span><strong>{value}</strong></li>)}</ol>
      <p className="figures-source">Bron: <a href="https://www.broadwayworld.com/article/A-Guide-to-Broadways-Longest-Running-Shows-of-All-Time-20190713">BroadwayWorld</a>.</p>
    </section>
    <section className="figures-panel" aria-labelledby="audience-heading">
      <h2 id="audience-heading">Publiek in Londen en Vlaanderen</h2>
      <p><strong>17,6 miljoen bezoeken</strong> aan West End-theaters in 2025. Bron: <a href="https://www.akauk.com/our-key-takeaways-from-the-society-of-london-theatre-2026-report/">AKA</a>, over het rapport van SOLT en UK Theatre.</p>
      <p><strong>89%</strong> van de volwassenen in het Vlaamse Gewest nam in het najaar van 2025 deel aan minstens één van elf onderzochte culturele activiteiten. Die omvatten meer dan theater. Bron: <a href="https://www.vlaanderen.be/statistiek-vlaanderen/cultuur-en-vrije-tijd/cultuurparticipatie">Statistiek Vlaanderen</a>.</p>
      <p>Deze cijfers hebben een andere meetbasis en zijn niet rechtstreeks vergelijkbaar.</p>
    </section>
    <Link className="text-link" href="/">← Terug naar de homepage</Link>
  </main>;
}

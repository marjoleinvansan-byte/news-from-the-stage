import teksten from '../../../../content/paginateksten.json';
import Link from 'next/link';
export const metadata = { title: 'Onderhoud' };

export default function Maintenance() {
  return (
    <main id="main" className="maintenance section">
      <h1>{teksten.onderhoudTitel}</h1>
      <p className="intro">{teksten.onderhoudTekst}</p>
      <Link className="button" href="/">Naar de homepage <span>↗</span></Link>
    </main>
  );
}

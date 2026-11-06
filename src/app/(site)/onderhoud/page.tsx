import Link from 'next/link';
export const metadata = { title: 'Onderhoud' };

export default function Maintenance() {
  return (
    <main id="main" className="maintenance section">
      <h1>Onderhoud</h1>
      <p className="intro">De website is momenteel bereikbaar.</p>
      <Link className="button" href="/">Naar de homepage <span>↗</span></Link>
    </main>
  );
}

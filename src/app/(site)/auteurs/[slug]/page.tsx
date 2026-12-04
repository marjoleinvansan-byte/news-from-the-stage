import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { authors, getAuthor } from '@/lib/authors';

export function generateStaticParams() {
  return Object.keys(authors).map(slug => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const author = getAuthor((await params).slug);
  return { title: author?.name ?? 'Auteur niet gevonden' };
}

export default async function AuthorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === 'marjolein-van-san') redirect('/over-ons#marjolein');
  const author = getAuthor(slug);
  if (!author) notFound();
  return <main id="main" className="section">
    <Link className="text-link" href="/">← Naar de homepage</Link>
    <h1>{author.name}</h1>
    {author.bio && <p className="intro">{author.bio}</p>}
    {author.link && <p><a className="text-link" href={author.link}>Artikelen en audio bij 21bis ↗</a></p>}
  </main>;
}

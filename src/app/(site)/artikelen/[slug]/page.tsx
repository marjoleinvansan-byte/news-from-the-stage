import Link from 'next/link';
import React from 'react';
import Markdoc from '@markdoc/markdoc';
import {notFound} from 'next/navigation';
import {reader,getArticles} from '@/lib/articles';
import StageArt from '@/components/StageArt';
import {getAuthor} from '@/lib/authors';
export async function generateStaticParams() { return (await getArticles()).map(a=>({slug:a.slug})); }
export async function generateMetadata({params}:{params:Promise<{slug:string}>}) { const {slug}=await params; const article=await reader.collections.artikelen.read(slug);return {title:article?.title||'Verhaal niet gevonden'}; }
export default async function Article({params}:{params:Promise<{slug:string}>}) { const {slug}=await params; const article=await reader.collections.artikelen.read(slug);if(!article)notFound();const {node}=await article.content();const author=getAuthor(article.author);return <main id="main" className="article-page"><Link className="text-link" href="/artikelen">← Alle artikelen</Link><div className="article-heading"><div className="eyebrow">{article.category}{article.fictional && ' / FICTIEF VOORBEELD'}</div><h1>{article.title}</h1><p className="intro">{article.excerpt}</p><div className="card-meta">{author && <>Door <Link href={`/auteurs/${article.author}`}>{author.name}</Link>{article.date && ' · '}</>}{article.date ? new Date(article.date+'T12:00:00').toLocaleDateString('nl-BE',{day:'numeric',month:'long',year:'numeric'}):''}</div></div><div className="article-illustration"><StageArt kind={article.visual}/></div><div className="article-body">{article.fictional && <aside className="demo-note">Dit artikel is fictief en dient om de website te demonstreren. Genoemde producties, personen en gebeurtenissen zijn verzonnen.</aside>}{Markdoc.renderers.react(Markdoc.transform(node),React)}<Link className="button" href="/artikelen">Meer artikelen <span>↗</span></Link></div></main>; }

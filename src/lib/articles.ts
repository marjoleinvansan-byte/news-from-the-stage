import { createReader } from '@keystatic/core/reader';
import config from '../../keystatic.config';

export const reader = createReader(process.cwd(), config);

export async function getArticles() {
  const articles = await reader.collections.artikelen.all();
  // Only send serialisable summary fields to the interactive overview.
  // The content reader stays on the server for individual article pages.
  return articles.map(({ slug, entry }) => ({
    slug,
    entry: {
      title: entry.title,
      category: entry.category,
      excerpt: entry.excerpt,
      date: entry.date,
      fictional: entry.fictional,
      image: entry.image,
      imageAlt: entry.imageAlt,
      visual: typeof entry.visual === 'string' ? entry.visual : 'stage',
    },
  })).sort((a, b) => (b.entry.date || '').localeCompare(a.entry.date || ''));
}

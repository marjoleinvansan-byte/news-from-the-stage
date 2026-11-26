export const authors = {
  'marjolein-van-san': {
    name: 'Marjolein Van San',
    bio: 'Marjolein Van San maakt journalistieke verhalen in tekst en audio. Haar werk verscheen onder meer bij 21bis.',
    link: 'https://21bis.be/author/r0982534/',
  },
  'thorben-dhaens': {
    name: "Thorben D'Haens",
    bio: '',
    link: '',
  },
} as const;

export type AuthorSlug = keyof typeof authors;

export function getAuthor(slug: string) {
  return Object.prototype.hasOwnProperty.call(authors, slug) ? authors[slug as AuthorSlug] : undefined;
}

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

export type Newsletter = {
  date: string;
  generatedAt: string;
  digest: string;
  overview?: string;
  correctionNote?: string;
  items: { title: string; summary: string; source: string; url: string }[];
};

export function formatEditionDate(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('nl-BE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function editionOverview(edition: Newsletter): string | undefined {
  if (edition.overview) return edition.overview;
  if (edition.date === '2026-12-23') return 'Een opname van de musical Titaníque krijgt een bioscooprelease en de West End-productie van Into the Woods wordt gefilmd. Verder is er nieuws over de Broadwayopbrengsten en de sluitingsdatum van Galileo.';
  if (edition.date === '2026-12-07') return 'In Brussel brengen musicalstudenten The Addams Family op de planken. Op Broadway en in Londen is er nieuws over nieuwe musicals en de bezetting van Cabaret.';
  if (edition.date === '2026-11-20') return 'Op Broadway komt er een castwisseling bij Schmigadoon! en maakt Birthright zijn debuut. Daarnaast zijn er nieuwe musicals in voorbereiding en is er nieuws over de Macy’s Thanksgiving Day Parade en een Britse tournee.';
  const sentences = edition.items.slice(0, 2).map(item => item.summary.trim().split(/(?<=[.!?])\s+/u)[0]).filter(Boolean);
  return sentences.length ? sentences.join(' ') : undefined;
}

export async function getNewsletters(): Promise<Newsletter[]> {
  const directory = path.join(process.cwd(), 'content/newsletters');
  const files = await readdir(directory);
  return Promise.all(files.filter(file => /^\d{4}-\d{2}-\d{2}\.json$/.test(file))
    .sort().reverse().map(async file => {
      const edition = JSON.parse(await readFile(path.join(directory, file), 'utf8')) as Newsletter;
      if (edition.date !== '2026-12-04') return edition;
      const corrections: Record<string, Partial<Newsletter['items'][number]>> = {
        'https://www.broadwaynews.com/great-gatsby-lead-producer-chunsoo-shin-on-creating-the-musicals-staying-power/': { title: 'Hoofdproducent Chunsoo Shin spreekt over het succes van de musical The Great Gatsby' },
        'https://www.theguardian.com/stage/2026/dec/04/ian-mckellen-fell-off-stage-lear-yard-theatre-player-kings': { source: 'Theaterkrant', url: 'https://www.theaterkrant.nl/nieuws/jetse-batelaan-vertrek-over-twee-jaar-bij-theater-artemis/' },
        'https://www.theguardian.com/stage/2026/dec/03/charlie-and-the-chocolate-factory-curve-theatre-leicester-review': { source: 'Studio 100', url: 'https://studio100.com/be-nl/shows/studio-100-singalong-in-symphony', title: 'Studio 100 viert dertigste verjaardag met SingAlong in Symphony', summary: 'Studio 100 viert zijn dertigste verjaardag met Studio 100 SingAlong in Symphony. De show staat op 3, 4 en 5 december in de AFAS Dome in Antwerpen, met onder meer liedjes van K3, Kabouter Plop en Samson & Marie.' },
        'https://stageberry.com/news/royal-variety-performance-tv-air-date-and-line-up-confirmed/': { source: 'OpenNieuws', url: 'https://www.opennieuws.be/nieuws/maaike-cafmeyer-schittert-in-openluchtmusical-over-maria-van-bourgondie/', summary: 'Maaike Cafmeyer en Gitte Vanderhoydonck spelen mee in het openluchtspektakel Maria van Bourgondië. De productie is in de zomer van 2027 te zien bij het Kasteel van Wijnendale.' },
        'https://www.theaterkrant.nl/nieuws/jetse-batelaan-vertrek-over-twee-jaar-bij-theater-artemis/': { source: 'Musical Vibes', url: 'https://www.musicalvibes.net/conrad-nuyts-brengt-wonderland-naar-alden-biesen-op-10-en-13-december/' },
      };
      return { ...edition, correctionNote: 'Correctie: in de verstuurde nieuwsbrief stonden bij vier berichten verkeerde bronlinks. Deze online versie is aangepast; de e-mail zelf kan niet meer worden gewijzigd.', items: edition.items.map(item => ({ ...item, ...corrections[item.url] })) };
    }));
}

// Public signup link supplied by the project team; this is not a secret.
const defaultSignupUrl = 'https://b8af12ce.sibforms.com/serve/MUIFAFd49xYMUd8zqzS0U7vNeI7o23LAugGYTXXANCQU2XLgSTkr917KY6v2FBPvv1VBRNFgGocVA4g9jtwnaq0CVZZ8coqobNTkPLJeEGD5DqfoY1Zni6xoHktUTSaI5AcTI1NqevCqqYYtg6JUN2DV58a2Qf2qo0K6iKncgLWkPFrjDqes6npuoboWUTYUqdosjpS3Qj4H_xdWHg==';

export function subscriptionUrl(): string | null {
  try {
    const url = new URL(process.env.BREVO_SIGNUP_URL || defaultSignupUrl);
    // The public URL of the hosted Brevo form, never an API key.
    return url.protocol === 'https:' && (url.hostname === 'sibforms.com' || url.hostname.endsWith('.sibforms.com')) ? url.href : null;
  } catch { return null; }
}

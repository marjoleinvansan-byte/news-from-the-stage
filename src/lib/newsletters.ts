import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

export type Newsletter = {
  date: string;
  generatedAt: string;
  digest: string;
  items: { title: string; summary: string; teaser?: string; source: string; url: string }[];
};

export function formatEditionDate(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('nl-BE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

// The first published edition predates website teasers. Keep its signed edition unchanged.
const firstEditionTeasers: Record<string, string> = {
  'josh-radnor-and-beth-behrs-to-star-in-broadways-schmigadoon': 'Er komen nieuwe gezichten naar Schmigadoon! op Broadway. In de nieuwsbrief lees je meer over de castwisseling.',
  'jonathan-spectors-birthright-to-make-broadway-debut-this-spring': 'Birthright maakt de overstap naar Broadway. De nieuwsbrief vertelt wanneer en waar het stuk te zien is.',
  'new-musical-havana-sets-world-premiere-at-san-diegos-old-globe': 'Een nieuwe musical met de titel Havana krijgt een wereldpremière. Ontdek in de nieuwsbrief wie de productie vormgeeft.',
  'diane-paulus-to-direct-world-premiere-of-new-frida-kahlo-musical': 'Het leven van Frida Kahlo vormt de inspiratie voor een nieuwe musical. In de nieuwsbrief lees je wie aan de voorstelling werken.',
  '2026-macys-thanksgiving-day-parade-announces-10-minute-medley-featuring-nine-broadway-shows': 'Broadway krijgt een plek in de Macy’s Thanksgiving Day Parade. Welke musicals zijn daarbij betrokken? Je leest het in de nieuwsbrief.',
  'paul-ogrady-play-savage-announces-full-cast-for-uk-tour': 'Savage brengt het verhaal van Paul O’Grady naar het theater. De voorstelling gaat op tournee door het Verenigd Koninkrijk.',
  'concord-theatricals-acquires-licensing-rights-to-the-balusters': 'Er is nieuws over de licentierechten van The Balusters. De nieuwsbrief vertelt wat er met het toneelstuk van David Lindsay-Abaire gebeurt.',
};

export function editionTeaser(edition: Newsletter, item: Newsletter['items'][number]): string | undefined {
  if (item.teaser) return item.teaser;
  if (edition.date !== '2026-11-20') return undefined;
  try { return firstEditionTeasers[new URL(item.url).pathname.split('/').filter(Boolean).pop() || '']; }
  catch { return undefined; }
}

export async function getNewsletters(): Promise<Newsletter[]> {
  const directory = path.join(process.cwd(), 'content/newsletters');
  const files = await readdir(directory);
  return Promise.all(files.filter(file => /^\d{4}-\d{2}-\d{2}\.json$/.test(file))
    .sort().reverse().map(async file => JSON.parse(await readFile(path.join(directory, file), 'utf8')) as Newsletter));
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

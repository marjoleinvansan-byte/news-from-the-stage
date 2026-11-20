import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

export type Newsletter = {
  date: string;
  generatedAt: string;
  digest: string;
  overview?: string;
  items: { title: string; summary: string; source: string; url: string }[];
};

export function formatEditionDate(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('nl-BE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function editionOverview(edition: Newsletter): string | undefined {
  if (edition.overview) return edition.overview;
  if (edition.date === '2026-11-20') return 'Op Broadway komt er een castwisseling bij Schmigadoon! en maakt Birthright zijn debuut. Daarnaast zijn er nieuwe musicals in voorbereiding en is er nieuws over de Macy’s Thanksgiving Day Parade en een Britse tournee.';
  return undefined;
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

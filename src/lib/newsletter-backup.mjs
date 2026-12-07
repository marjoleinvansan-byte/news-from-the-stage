import { timingSafeEqual } from 'node:crypto';

const api = 'https://api.github.com/repos/marjoleinvansan-byte/news-from-the-stage';

function sameSecret(actual, expected) {
  if (!actual || !expected) return false;
  const a = Buffer.from(actual);
  const b = Buffer.from(`Bearer ${expected}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function runBackup({ authorization, env, request = fetch, now = new Date() }) {
  if (!env.CRON_SECRET || !env.NEWSLETTER_BACKUP_GITHUB_TOKEN) return { status: 503, message: 'Backup is not configured.' };
  if (!sameSecret(authorization, env.CRON_SECRET)) return { status: 401, message: 'Unauthorized.' };
  const mode = env.NEWSLETTER_BACKUP_MODE || 'off';
  if (!['off', 'preview', 'live'].includes(mode)) return { status: 503, message: 'Invalid backup mode.' };
  if (mode === 'off') return { status: 200, message: 'Backup is disabled.' };
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Brussels', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
  if (time < '07:00' || time >= '10:00') return { status: 200, message: 'Outside the Brussels automatic window; skipped.' };
  const headers = { Accept: 'application/vnd.github+json', Authorization: `Bearer ${env.NEWSLETTER_BACKUP_GITHUB_TOKEN}`, 'X-GitHub-Api-Version': '2022-11-28' };
  try {
    if (mode === 'live') {
      for (const name of ['BREVO_NEWSLETTER_ENABLED', 'WEBSITE_NEWSLETTER_ENABLED']) {
        const response = await request(`${api}/actions/variables/${name}`, { headers, cache: 'no-store' });
        if (!response.ok || (await response.json()).value !== 'true') return { status: 503, message: 'Newsletter publishing or sending is not enabled; skipped.' };
      }
    }
    const response = await request(`${api}/actions/workflows/newsletter.yml/dispatches`, {
      method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ref: 'main', inputs: { send_now: mode === 'live' ? 'true' : 'false', automatic_backup: 'true' } }),
      cache: 'no-store',
    });
    if (!response.ok) return { status: 502, message: 'GitHub did not accept the request.' };
    return { status: 202, message: mode === 'preview' ? 'Preview requested; no newsletter will be sent.' : 'Backup workflow requested.' };
  } catch {
    return { status: 502, message: 'Could not confirm GitHub request; do not retry automatically.' };
  }
}

import { getNewsletters } from '@/lib/newsletters';
export const dynamic = 'force-dynamic';
export async function GET() {
  const latest = (await getNewsletters())[0];
  return Response.json(latest ? { date: latest.date, digest: latest.digest } : null,
    { headers: { 'Cache-Control': 'no-store' } });
}

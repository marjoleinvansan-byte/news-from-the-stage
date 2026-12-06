import { runBackup } from '../../../lib/newsletter-backup.mjs';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const result = await runBackup({ authorization: request.headers.get('authorization'), env: process.env });
  return Response.json({ message: result.message }, { status: result.status, headers: { 'Cache-Control': 'no-store' } });
}

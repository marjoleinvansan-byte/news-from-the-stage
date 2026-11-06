import { makeRouteHandler } from '@keystatic/next/route-handler';
import config from '../../../../../keystatic.config';

// Initialise at request time, so the public website can build before the
// GitHub App credentials have been configured. Never fall back to local writes.
function isConfigured() {
  return process.env.NODE_ENV !== 'production' || Boolean(
    process.env.KEYSTATIC_GITHUB_CLIENT_ID &&
    process.env.KEYSTATIC_GITHUB_CLIENT_SECRET &&
    process.env.KEYSTATIC_SECRET
  );
}
function unavailable() {
  return Response.json({ error: 'De online editor is nog niet ingesteld.' }, { status: 503 });
}
export async function GET(request: Request) {
  if (!isConfigured()) return unavailable();
  return makeRouteHandler({ config }).GET(request);
}
export async function POST(request: Request) {
  if (!isConfigured()) return unavailable();
  return makeRouteHandler({ config }).POST(request);
}

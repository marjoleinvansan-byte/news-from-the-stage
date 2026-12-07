import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runBackup } from '../src/lib/newsletter-backup.mjs';

const env = { CRON_SECRET: 'secret', NEWSLETTER_BACKUP_GITHUB_TOKEN: 'token' };
const now = new Date('2026-12-06T08:10:00Z');

test('unauthorized and disabled requests make no GitHub calls', async () => {
  let calls = 0;
  const request = async () => { calls++; throw Error(); };
  assert.equal((await runBackup({ authorization: 'Bearer wrong', env, request, now })).status, 401);
  assert.equal((await runBackup({ authorization: 'Bearer secret', env, request, now })).message, 'Backup is disabled.');
  assert.equal(calls, 0);
});
test('preview requests a non-sending workflow', async () => {
  let body;
  const request = async (_url, options) => { body = JSON.parse(options.body); return { ok: true }; };
  const result = await runBackup({ authorization: 'Bearer secret', env: { ...env, NEWSLETTER_BACKUP_MODE: 'preview' }, request, now });
  assert.equal(result.status, 202);
  assert.equal(body.inputs.send_now, 'false');
  assert.equal(body.inputs.automatic_backup, 'true');
});
test('live refuses to dispatch when publication is disabled', async () => {
  let calls = 0;
  const request = async () => { calls++; return { ok: true, json: async () => ({ value: 'false' }) }; };
  const result = await runBackup({ authorization: 'Bearer secret', env: { ...env, NEWSLETTER_BACKUP_MODE: 'live' }, request, now });
  assert.equal(result.status, 503);
  assert.equal(calls, 1);
});
test('live dispatches only after both enable checks', async () => {
  let calls = 0;
  const request = async (_url, options) => { calls++; if (calls < 3) return { ok: true, json: async () => ({ value: 'true' }) }; assert.equal(JSON.parse(options.body).inputs.send_now, 'true'); return { ok: true }; };
  assert.equal((await runBackup({ authorization: 'Bearer secret', env: { ...env, NEWSLETTER_BACKUP_MODE: 'live' }, request, now })).status, 202);
  assert.equal(calls, 3);
});
test('outside the morning window and ambiguous requests fail safely', async () => {
  let calls = 0;
  const request = async () => { calls++; throw Error(); };
  assert.equal((await runBackup({ authorization: 'Bearer secret', env: { ...env, NEWSLETTER_BACKUP_MODE: 'live' }, request, now: new Date('2026-12-06T05:59:00Z') })).status, 200);
  assert.equal(calls, 0);
  assert.equal((await runBackup({ authorization: 'Bearer secret', env: { ...env, NEWSLETTER_BACKUP_MODE: 'preview' }, request, now })).status, 502);
  assert.equal(calls, 1);
});

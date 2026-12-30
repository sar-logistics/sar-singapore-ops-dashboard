// Apps Script push check (api/_auth.js syncAuthorized). Run: npm install && node --test test/
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.SSO_SHARED_SECRET = 'test-secret';
process.env.BATCH_SECRET = 'sync-secret';
const { syncAuthorized } = await import('../api/_auth.js');

const req = (secret) => ({ headers: secret === undefined ? {} : { 'x-batch-secret': secret } });
const ok = { action: 'updateOne', collection: 'users' };

test('the right secret may update users', () => assert.equal(syncAuthorized(req('sync-secret'), ok), true));
test('the right secret may clear and refill ops_mapping', () => {
  assert.equal(syncAuthorized(req('sync-secret'), { action: 'deleteMany', collection: 'ops_mapping' }), true);
  assert.equal(syncAuthorized(req('sync-secret'), { action: 'insertOne', collection: 'ops_mapping' }), true);
});
test('no secret, a wrong secret or a wrong-length secret is refused', () => {
  assert.equal(syncAuthorized(req(), ok), false);
  assert.equal(syncAuthorized(req('nope'), ok), false);
  assert.equal(syncAuthorized(req('sync-secreT'), ok), false);
});
test('the secret does not open other collections or deleting users', () => {
  assert.equal(syncAuthorized(req('sync-secret'), { action: 'find', collection: 'th_ops_export' }), false);
  assert.equal(syncAuthorized(req('sync-secret'), { action: 'deleteMany', collection: 'users' }), false);
  assert.equal(syncAuthorized(req('sync-secret'), { action: 'bulkWrite', collection: 'users' }), false);
  assert.equal(syncAuthorized(req('sync-secret'), { action: 'find', collection: '__proto__' }), false);
  assert.equal(syncAuthorized(req('sync-secret'), undefined), false);
});
test('with BATCH_SECRET not set on the server nothing passes', async () => {
  const saved = process.env.BATCH_SECRET; delete process.env.BATCH_SECRET;
  try { assert.equal(syncAuthorized(req('anything'), ok), false); assert.equal(syncAuthorized(req(''), ok), false); }
  finally { process.env.BATCH_SECRET = saved; }
});

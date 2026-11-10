import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createProgressClient } from '../mission/shared/progress-client.js';
const alice = { access_token: 'test-token', expired: false, profile: { sub: 'alice' } };
const data = { lessonId: 'mission-1', completed: true };
function client(options = {}) {
  return createProgressClient({ apiBaseUrl: 'https://api.example.test', getUser: async () => alice,
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => data }), ...options });
}
test('sends bearer token and completion without a learner ID', async () => {
  let request;
  const api = client({ fetchImpl: async (url, options) => {
    request = { url, ...options };
    return { ok: true, json: async () => data };
  } });
  assert.deepEqual(await api.complete(), data);
  assert.equal(request.url, 'https://api.example.test/progress');
  assert.equal(request.headers.Authorization, 'Bearer test-token');
  assert.deepEqual(JSON.parse(request.body), data);
  assert.equal(request.cache, 'no-store');
});
test('loads saved progress without accepting a target user', async () => {
  assert.deepEqual(await client().load(), data);
});
test('missing configuration or sign-in does not send requests', async () => {
  const fetchImpl = () => { assert.fail('must not send request'); };
  await assert.rejects(client({ apiBaseUrl: '', fetchImpl }).load(), /not-configured/);
  for (const user of [null, { ...alice, expired: true }]) {
    await assert.rejects(client({ getUser: async () => user, fetchImpl }).complete(), /sign-in-required/);
  }
});
test('authentication and network failures never report success', async () => {
  await assert.rejects(client({ fetchImpl: async () => ({ ok: false, status: 401 }) }).load(), /sign-in-required/);
  await assert.rejects(client({ fetchImpl: async () => ({ ok: false, status: 503 }) }).complete(), /unavailable/);
  await assert.rejects(client({ fetchImpl: async () => { throw new Error('offline'); } }).complete(), /offline/);
});
test('rejects responses after an account switch', async () => {
  let calls = 0;
  await assert.rejects(client({ getUser: async () => ++calls === 1 ? alice : { ...alice, profile: { sub: 'bob' } } }).load(), /account-changed/);
});
test('rejects an insecure API URL and malformed records', async () => {
  await assert.rejects(client({ apiBaseUrl: 'http://api.example.test' }).load(), /invalid-config/);
  await assert.rejects(client({ fetchImpl: async () => ({ ok: true, json: async () => ({ completed: true }) }) }).load(), /invalid-response/);
});

const test = require('node:test');
const assert = require('node:assert');
const { igGet, fetchList, runTask } = require('../mobile/ig');

const reply = (status, body) => async () => ({ status, ok: status < 400, json: async () => body });

test('fetchList follows next_max_id across pages', async () => {
  const pages = {
    '': { status: 'ok', users: [{ pk: 1, username: 'a', full_name: 'A' }], next_max_id: 'p2' },
    p2: { status: 'ok', users: [{ pk: 2, username: 'b', full_name: '' }] },
  };
  const urls = [];
  const fetchFn = async (url) => {
    urls.push(url);
    const maxId = new URL(url, 'https://x').searchParams.get('max_id') ?? '';
    return reply(200, pages[maxId])();
  };
  const progress = [];
  const users = await fetchList('42', 'followers', (p) => progress.push(p.done), fetchFn, async () => {});
  assert.deepStrictEqual(users.map((u) => u.pk), ['1', '2']);
  assert.ok(urls.every((u) => u.startsWith('/api/v1/friendships/42/followers/')));
  assert.deepStrictEqual(progress, [1, 2]);
});

test('igGet maps Instagram failures to readable errors', async () => {
  await assert.rejects(igGet('/x', reply(429, {})), /rate limiting/);
  await assert.rejects(igGet('/x', reply(401, {})), /signed you out/);
  await assert.rejects(igGet('/x', reply(200, { status: 'fail' })), /security check/);
});

test('runTask reports errors instead of throwing', async () => {
  const sent = [];
  const realFetch = global.fetch;
  global.fetch = reply(429, {});
  try {
    await runTask({ type: 'username' }, (m) => sent.push(m));
  } finally {
    global.fetch = realFetch;
  }
  assert.strictEqual(sent.at(-1).type, 'error');
  assert.match(sent.at(-1).message, /rate limiting/);
});

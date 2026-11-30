const test = require('node:test');
const assert = require('node:assert');
const { notFollowingBack } = require('../diff');

test('returns accounts you follow that do not follow you', () => {
  const followers = [{ pk: '1' }, { pk: '2' }];
  const following = [{ pk: '2', username: 'b' }, { pk: '3', username: 'c' }, { pk: '4', username: 'd' }];
  assert.deepStrictEqual(notFollowingBack(followers, following).map((u) => u.username), ['c', 'd']);
});

test('matches ids across number and string types', () => {
  assert.deepStrictEqual(notFollowingBack([{ pk: 5 }], [{ pk: '5' }]), []);
});

test('ignores followers you do not follow', () => {
  assert.deepStrictEqual(notFollowingBack([{ pk: '9' }], []), []);
});

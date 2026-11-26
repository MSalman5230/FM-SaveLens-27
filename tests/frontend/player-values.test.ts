import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatPlayerMoney, formatReputation, formatWeeklyWage } from '../../web/lib/player-values.ts';
import { columnMatches, defaultColumns, playerColumns, restoreColumnPreferences, resolveColumnSort } from '../../web/lib/player-columns.ts';

test('optional reputation and value columns preserve saved views and sort independently', () => {
  const available = playerColumns([]);
  const ids = ['currentReputation', 'homeReputation', 'worldReputation', 'askingPrice', 'marketValue', 'weeklyWage'];
  assert.deepEqual(defaultColumns, ['name', 'age', 'club', 'nationalities', 'positions', 'bestRoleRating', 'ca', 'pa']);
  const saved = ['name', 'marketValue', 'currentReputation', 'age'];
  assert.deepEqual(restoreColumnPreferences(JSON.stringify(saved), null, available), saved);
  assert.deepEqual(restoreColumnPreferences(null, null, available), defaultColumns);
  for (const id of ids) {
    assert.equal(available.find(c => c.id === id)?.sort, id);
    for (const direction of ['asc', 'desc']) {
      assert.deepEqual(resolveColumnSort(['name', id], id, direction, ''), { sort: id, direction });
    }
    assert.deepEqual(resolveColumnSort(['name'], id, 'desc', ''), { sort: 'name', direction: 'asc' });
  }
  assert.equal(available.filter(c => columnMatches(c, 'reputation')).length, 3);
  assert.equal(available.find(c => columnMatches(c, 'sales value'))?.id, 'askingPrice');
  assert.equal(available.find(c => columnMatches(c, 'player value'))?.id, 'marketValue');
  assert.equal(available.find(c => columnMatches(c, 'contract salary'))?.id, 'weeklyWage');
});

test('weekly wages preserve exact amounts per week and distinguish no pay from missing data', () => {
  assert.deepEqual(formatWeeklyWage(343612), { text: '343.61K', title: '343,612 per week (save units)' });
  assert.deepEqual(formatWeeklyWage(0), { text: '0', title: '0 per week (save units)' });
  assert.deepEqual(formatWeeklyWage(null), { text: '—', title: 'Weekly wage unavailable' });
});

test('reputations retain the raw 0–10,000 scale and reject invalid values', () => {
  assert.equal(formatReputation(0), '0');
  assert.equal(formatReputation(6887), '6,887');
  assert.equal(formatReputation(10000), '10,000');
  for (const value of [null, undefined, -1, 10001, 1.5, NaN, Infinity]) assert.equal(formatReputation(value), '—');
});

test('stored valuations have compact labels and exact hover values without a currency assumption', () => {
  for (const [value, text, exact] of [
    [0, '0', '0'], [999, '999', '999'], [1250, '1.25K', '1,250'],
    [1250000, '1.25M', '1,250,000'], [161534382, '161.53M', '161,534,382'],
    [3000000000, '3B', '3,000,000,000'],
  ] as const) assert.deepEqual(formatPlayerMoney(value), { text, title: `${exact} (save units)` });
  for (const value of [null, undefined, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.deepEqual(formatPlayerMoney(value), { text: '—', title: 'Stored value unavailable' });
  }
});

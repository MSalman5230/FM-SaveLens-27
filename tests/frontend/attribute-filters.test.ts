import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attributeRangeError, readAttributeRanges, replaceAttributeRanges } from '../../web/lib/attribute-filters.ts';
import { clearClubOnSnapshotChange, defaultToolbar, normalizeToolbar } from '../../web/lib/filter-toolbar.ts';
import { playerQuery } from '../../web/lib/role-ratings.ts';

test('switching snapshots clears only the save-local club filter', () => {
  const filters = { club: '23', nation: '15', ageMax: '27' };
  assert.equal(clearClubOnSnapshotChange(filters, 'first', 'first'), filters);
  const next = clearClubOnSnapshotChange(filters, 'first', 'second');
  assert.deepEqual(next, { ...filters, club: '' });
  const query = new URLSearchParams(playerQuery(next, 'pa', 'desc', 1, '50'));
  assert.equal(query.has('club'), false);
  assert.equal(query.get('ageMax'), '27');
  assert.deepEqual(clearClubOnSnapshotChange({ club: '-1' }, 'first', 'second'), { club: '' });
});

test('toolbar migration retains the order of general filters and drops old attribute controls', () => {
  assert.deepEqual(normalizeToolbar(undefined), defaultToolbar);
  assert.deepEqual(normalizeToolbar(['role', 'attr_passing', 'nation', 'age', 'age']), ['role', 'nation', 'age']);
  assert.deepEqual(normalizeToolbar(['weeklyWageMax', 'askingPriceMax']), ['weeklyWageMax', 'askingPriceMax']);
});

test('applying ranges preserves general filters and sends only the active bounds', () => {
  const filters = { q: 'test', ageMax: '27', attr_passing: '12', attr_stamina: '13' };
  const range = readAttributeRanges(filters, [{ key: 'passing' }, { key: 'stamina' }]);
  assert.deepEqual(range.passing, { min: '12', max: '' });
  const replacement = { passing: { min: '14', max: '16' }, pace: { min: '', max: '18' } };
  const next = replaceAttributeRanges(filters, replacement);
  assert.deepEqual(readAttributeRanges(next, [{ key: 'passing' }, { key: 'pace' }, { key: 'stamina' }]), replacement);
  const query = new URLSearchParams(playerQuery(next, 'pa', 'desc', 1, '50'));
  assert.equal(query.get('q'), 'test');
  assert.equal(query.get('ageMax'), '27');
  assert.equal(query.get('attr_passing'), '14');
  assert.equal(query.get('attr_passingMax'), '16');
  assert.equal(query.get('attr_paceMax'), '18');
  assert.ok(!query.has('attr_pace') && !query.has('attr_stamina'));
  assert.deepEqual(replaceAttributeRanges(next, {}), { q: 'test', ageMax: '27' });
});

test('attribute bounds allow exact or open-ended ranges but reject reversed and invalid ratings', () => {
  for (const range of [{ min: '', max: '20' }, { min: '1', max: '' }, { min: '16', max: '16' }]) {
    assert.equal(attributeRangeError(range), undefined);
  }
  for (const range of [{ min: '17', max: '16' }, { min: '0', max: '20' }, { min: '', max: '21' }, { min: '1.5', max: '12' }]) {
    assert.ok(attributeRangeError(range));
  }
});

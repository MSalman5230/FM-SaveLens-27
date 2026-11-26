import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { eligiblePlayerRoles, formatBestRole, phaseRatingColumns, roleLabel, rolesForPhase } from '../../web/lib/role-ratings.ts';
import { readRoleFilter, reconcileRoleFilter, replaceRoleFilter, roleFilterSections } from '../../web/lib/role-filter.ts';
import { editRole, fm27SystemId, ratingModelNote, ratingSystemLabel } from '../../web/lib/rating-systems.ts';
import type { RoleDefinition } from '../../web/lib/scout-api.ts';

const { roles } = JSON.parse(readFileSync(new URL('../../native/roles_fm27.json', import.meta.url), 'utf8')) as { roles: RoleDefinition[] };

test('a goalkeeper profile exposes the exact outfield role opened from the table', () => {
  assert.ok(eligiblePlayerRoles(roles, [15]).every(role => role.group === 'Goalkeepers'));
  const open = eligiblePlayerRoles(roles, [15], 'chf-ip');
  assert.deepEqual(open.filter(role => role.group !== 'Goalkeepers').map(role => role.id), ['chf-ip']);
  const columns = phaseRatingColumns(open, [{ roleId: 'chf-ip', score: 80, missingAttributes: [] }], '', '');
  assert.equal(columns[0].rows.find(({ role }) => role.id === 'chf-ip')?.rating?.score, 80);
  const keeper = roles.find(role => role.group === 'Goalkeepers')!;
  assert.deepEqual(eligiblePlayerRoles(roles, [1], keeper.id).filter(role => role.group === 'Goalkeepers'), [keeper]);
});

test('player role columns apply the same filters while ranking each phase separately', () => {
  const profiles = roles.filter(role => ['cfd-ip', 'chf-ip', 'tf-ip', 'cfd-oop', 'ocf-oop', 'dlp-ip', 'pdm-oop'].includes(role.id));
  const ratings = Object.entries({ 'cfd-ip': 80, 'chf-ip': 90, 'cfd-oop': 82, 'ocf-oop': 98, 'dlp-ip': 99, 'pdm-oop': 100 })
    .map(([roleId, score]) => ({ roleId, score, missingAttributes: [] }));
  const columns = phaseRatingColumns(profiles, ratings, 'forward', 'ST');
  assert.deepEqual(columns.map(column => column.label), ['In Possession', 'Out of Possession']);
  assert.deepEqual(columns.map(column => column.total), [4, 3]);
  assert.deepEqual(columns.map(column => column.rows.map(({ role }) => role.id)), [
    ['chf-ip', 'cfd-ip', 'tf-ip'], ['ocf-oop', 'cfd-oop'],
  ]);
  assert.deepEqual(phaseRatingColumns(profiles, ratings, 'channel', 'ST').map(column => column.rows.length), [1, 0]);
  assert.deepEqual(phaseRatingColumns(profiles, ratings, '', 'DM').map(column => column.rows.map(({ role }) => role.id)), [['dlp-ip'], ['pdm-oop']]);
});

test('the role picker lists both phases in goalkeeper-to-striker order and includes every role', () => {
  const sections = roleFilterSections(roles, '');
  assert.deepEqual(sections.map(section => section.label), ['In Possession', 'Out of Possession']);
  for (const section of sections) {
    assert.deepEqual(section.groups.map(group => group.label), [
      'Goalkeepers', 'Central defenders', 'Full-backs and wing-backs',
      'Defensive midfielders', 'Central midfielders', 'Attacking midfielders',
      'Wingers and wide midfielders', 'Strikers',
    ]);
    assert.deepEqual(new Set(section.groups.flatMap(group => group.roles.map(role => role.id))),
      new Set(roles.filter(role => role.phase === section.id).map(role => role.id)));
  }
  const inPossession = roleFilterSections(roles, 'advanced playmaker')[0];
  assert.deepEqual(inPossession.groups.filter(group => group.roles.some(role => role.id === 'ap-ip')).map(group => group.label),
    ['Central midfielders', 'Attacking midfielders']);
  assert.deepEqual(roleFilterSections(roles, 'wingbacks').map(section => section.groups.map(group => group.label)),
    [['Full-backs and wing-backs'], ['Full-backs and wing-backs']]);
});

test('role rules retain the match mode and optional minimums, and drop retired roles', () => {
  const rule = { match: 'or' as const, minimums: { 'dlp-ip': '74.5', 'pdm-oop': '' } };
  const filters = replaceRoleFilter({ ageMax: '25' }, rule);
  assert.deepEqual(JSON.parse(filters.roleFilters), { 'dlp-ip': 74.5, 'pdm-oop': null });
  assert.deepEqual(readRoleFilter(filters, roles), rule);
  assert.equal(filters.role, '');
  assert.equal(filters.ageMax, '25');
  const revised = reconcileRoleFilter(filters, roles.filter(role => role.id !== 'dlp-ip'));
  assert.deepEqual(readRoleFilter(revised, roles), { match: 'or', minimums: { 'pdm-oop': '' } });
  assert.equal(revised.role, 'pdm-oop');
  assert.equal(replaceRoleFilter(filters, { match: 'and', minimums: {} }).roleFilters, '');
});

test('FM27 highlights regenerate with a complete phase and position catalog', () => {
  const result = spawnSync(process.execPath, ['scripts/fm27-role-catalog.mjs', '--check'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(rolesForPhase(roles, 'ip').length, 40);
  assert.equal(rolesForPhase(roles, 'oop').length, 39);
  assert.equal(roles.reduce((total, role) => total + (role.positions?.length ?? 0), 0), 119);
  assert.ok(rolesForPhase(roles, 'ip', 'MC').some(role => role.id === 'ap-ip'));
  assert.ok(rolesForPhase(roles, 'ip', 'AMC').some(role => role.id === 'ap-ip'));
  assert.ok(!rolesForPhase(roles, 'oop', 'ST').some(role => role.id === 'p-ip'));
});

test('identical names stay distinct across phases and under custom edits', () => {
  const ip = roles.find(role => role.id === 'cfd-ip')!;
  const oop = roles.find(role => role.id === 'cfd-oop')!;
  assert.equal(roleLabel(ip), 'Centre Forward (In Possession)');
  assert.equal(roleLabel(oop), 'Centre Forward (Out of Possession)');
  assert.equal(formatBestRole(85.2, oop), '85.2 (CFD OOP)');
  const system = { id: 'my-system', name: 'My system', revision: 1, builtIn: false, roles };
  const edited = editRole(system, oop.id, oop.name, { workRate: 3 });
  assert.deepEqual(edited.find(role => role.id === oop.id)?.weights, { workRate: 3 });
  assert.throws(() => editRole(system, oop.id, oop.name, { workRate: 3 }, 'new-id'), /phase/);
  assert.match(ratingModelNote(fm27SystemId), /twice/);
  assert.match(ratingSystemLabel({ name: 'Hybrid', gameVersion: 'FM24', builtIn: true }), /legacy/);
});

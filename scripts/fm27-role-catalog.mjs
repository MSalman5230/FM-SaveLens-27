import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8').replace(/\r\n/g, '\n');
const [header, ...rows] = read('research/fm27-role-highlights.tsv')
  .split('\n').filter(line => line && !line.startsWith('#'));
assert.equal(header, 'phase\tcode\tname\tpositions\tkey\tpreferable');
const { attributes, positions } = JSON.parse(read('native/parser/attributes.json'));
const labels = new Map(attributes.map(attribute => [attribute.key, attribute.label]));

const phaseNames = { ip: 'In Possession', oop: 'Out of Possession' };
const groups = [
  ['Goalkeepers', ['GK']],
  ['Central defenders', ['DC']],
  ['Full-backs and wing-backs', ['DL', 'DR', 'WBL', 'WBR']],
  ['Central and defensive midfielders', ['DM', 'MC']],
  ['Wide roles', ['ML', 'MR', 'AML', 'AMR']],
  ['Attacking midfielders and forwards', ['AMC', 'ST']],
];
const groupByPosition = new Map(groups.flatMap(([group, slots]) => slots.map(slot => [slot, group])));
const codes = new Set();
const slotPairs = new Set();
const roles = rows.map(line => {
  const [phase, code, name, slots, key, preferred, extra] = line.split('\t');
  assert.ok(Object.hasOwn(phaseNames, phase) && /^[A-Z0-9]+$/.test(code) && name && extra === undefined, line);
  const role = code.toLowerCase();
  const id = `${role}-${phase}`;
  assert.ok(!codes.has(id), id);
  codes.add(id);
  const pos = slots.split(',');
  assert.ok(pos.every(slot => positions.includes(slot) && groupByPosition.has(slot)), id);
  for (const slot of pos) {
    const pair = `${id}/${slot}`;
    assert.ok(!slotPairs.has(pair), pair);
    slotPairs.add(pair);
  }
  const keyAttributes = key.split(',');
  const preferableAttributes = preferred ? preferred.split(',') : [];
  const all = [...keyAttributes, ...preferableAttributes];
  assert.ok(new Set(all).size === all.length && all.every(key => labels.has(key)), id);
  return { id, role, name, phase, group: groupByPosition.get(pos[0]), positions: pos,
    keyAttributes, preferableAttributes, source: 'screenshots', sourceRole: `${code} ${phase.toUpperCase()}` };
});
assert.equal(roles.filter(role => role.phase === 'ip').length, 40);
assert.equal(roles.filter(role => role.phase === 'oop').length, 39);
assert.equal(slotPairs.size, 119);

const evidence = 'https://github.com/ElectroHugin/FM-Player-Analyzer/blob/126c97007946604b4e83bb6c089b473442581753';
const sources = [
  { id: 'screenshots', title: 'ElectroHugin FM27 in-game screenshot transcription', url: evidence + '/desktop/data/fm27/rollen-fm27.csv' },
  { id: 'positions', title: 'In-game abbreviations and position slots', url: evidence + '/desktop/data/fm27/rollen-kuerzel-fm27.csv' },
  { id: 'installed-labels', title: 'Touchline FM role names and phases from installed FM27 UI resources', url: 'https://touchlinefm.com/tactics' },
  { id: 'phase-system', title: 'Sports Interactive on replacing duties with possession-phase roles', url: 'https://www.footballmanager.com/fm26/features/possession-out-possession-fm26s-new-tactical-evolution' },
];
const catalog = {
  version: 'fm27-roles-1',
  modelVersion: 'key2-preferable1-v1',
  gameVersion: 'FM27',
  keyWeight: 2, preferableWeight: 1, scale: 100,
  sourceMatrixSha256: createHash('sha256').update(rows.join('\n')).digest('hex'),
  sources, roles,
};

let doc = `# FM27 role highlights

SaveLens ships 79 role profiles for the FM27 desktop tactics system, 40 In Possession and 39 Out of Possession. Each is identified by phase and in-game abbreviation. Roles with the same name in both phases are separate profiles. FM24 duties do not apply. The tables cover 119 role and position combinations.

## Evidence and scoring

${sources.map(source => `- [${source.title}](${source.url})`).join('\n')}

The bundled facts come from the two pinned tables transcribed from FM27 screenshots. All repeated position rows agree on their highlight tiers. The separate installed-UI reference corroborates the names and phases. Its coaching recommendations were not used as highlight data. Position slots are from the transcription and do not describe formation-specific restrictions, such as wide centre-back slots.

**Key** and **Preferable** are the game's displayed highlight tiers. SaveLens weighs them 2:1 for its own attribute-fit score out of 100. It does not reproduce in-game stars, Tactical Effectiveness, or match-engine weights. Position eligibility and familiarity are separate from scoring.

Mezzala, Enganche and Trequartista are absent from the FM27 catalog. The FM24 presets remain available as clearly labeled legacy options for existing custom setups. FM27 is the default, and switching systems does not require reimporting saves.

The normalized source is [fm27-role-highlights.tsv](../research/fm27-role-highlights.tsv). Run \`node scripts/fm27-role-catalog.mjs\` to regenerate this document and the application catalog.
`;
for (const phase of ['ip', 'oop']) {
  doc += `\n## ${phaseNames[phase]}\n`;
  for (const [group] of groups) {
    doc += `\n### ${group}\n\n| Role | Code | Slots | Key attributes | Preferable attributes |\n|---|---|---|---|---|\n`;
    for (const role of roles.filter(role => role.phase === phase && role.group === group))
      doc += `| ${role.name} | ${role.role.toUpperCase()} | ${role.positions.join(', ')} | ${role.keyAttributes.map(key => labels.get(key)).join(', ')} | ${role.preferableAttributes.map(key => labels.get(key)).join(', ')} |\n`;
  }
}

for (const [path, value] of [
  ['native/roles_fm27.json', JSON.stringify(catalog, null, 2) + '\n'],
  ['docs/FM27_ROLE_RATINGS.md', doc],
]) {
  if (process.argv.includes('--check')) assert.equal(read(path), value, `${path} is out of date`);
  else writeFileSync(new URL(path, root), value);
}
console.log('Verified 79 FM27 phase-role profiles and 119 position combinations.');

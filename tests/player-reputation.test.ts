import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readAbilities } from './reference/parser/people.ts';

test('the TypeScript reference preserves zero reputation and isolates invalid optional fields', () => {
  const b = Buffer.alloc(256);
  const at = 100;
  b.writeUInt32LE(7, at - 58);
  b.writeUInt32LE(1000, at - 54);
  b.writeUInt32LE(1000, at - 50);
  b[at - 46] = 2;
  b.writeUInt16LE(0, at - 45);
  b.writeUInt16LE(10000, at - 43);
  b.writeUInt16LE(10001, at - 41);
  b.writeUInt16LE(100, at - 39);
  b.writeUInt16LE(150, at - 37);
  b.fill(1, at - 15, at);
  b[at - 15] = 20;
  b.fill(60, at, at + 54);
  const blocks = readAbilities(b, 0);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].homeReputation, 0);
  assert.equal(blocks[0].currentReputation, 10000);
  assert.equal(blocks[0].worldReputation, null);
  assert.equal(blocks[0].ownerId, 8);
  b.writeUInt16LE(65535, at - 43);
  assert.equal(readAbilities(b, 0)[0].currentReputation, null);
});

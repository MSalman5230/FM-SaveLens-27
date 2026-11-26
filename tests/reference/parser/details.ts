type International = { intCaps: number; intGoals: number; u21Caps: number; u21Goals: number };

export function playerValue(b: Buffer, ability: number, person: number): number | null {
  const at = ability + 54;
  if (ability < 0 || at + 4 > Math.min(person, b.length)) return null;
  const value = b.readInt32LE(at);
  return value >= 0 ? value : null;
}

function international(tail: Buffer): International | null {
  let found: International | null = null;
  for (let at = 86; at + 14 <= Math.min(8192, tail.length); at++) {
    if (
      tail[at - 11] !== 255 || tail[at - 10] !== 0 || !(tail[at - 9] & 0x40) ||
      tail.readUIntLE(at - 6, 6) !== 0 || tail.readUInt32LE(at + 6) !== 0x076c0001 ||
      tail.readUInt32LE(at + 10) !== tail.readUInt32LE(59)
    ) continue;
    if (found) return null;
    found = {
      intCaps: tail.readUInt16LE(at), intGoals: tail.readUInt16LE(at + 2),
      u21Caps: tail[at + 4], u21Goals: tail[at + 5],
    };
  }
  return found;
}

export function scoutingDetails(b: Buffer, ability: number, person: number) {
  const tail = b.subarray(ability, person);
  const at16 = (at: number) => at + 2 <= tail.length ? tail.readUInt16LE(at) : null;
  const centesimal = (at: number) => {
    const value = at16(at);
    return value !== null && value <= 10000 ? value : null;
  };
  const morale = tail[58];
  const height = at16(82);
  const moveType = tail.length >= 99 ? tail.readUInt16LE(tail.length - 15) : 0;
  return {
    morale: morale >= 1 && morale <= 20 ? morale : null,
    matchSharpness: centesimal(67),
    jadedness: tail.length >= 71 ? tail.readInt16LE(69) : null,
    condition: centesimal(71),
    height: height !== null && height >= 100 && height <= 250 ? height : null,
    preferredMoves: moveType === 2 || moveType === 65535 ? tail.readBigUInt64LE(tail.length - 8).toString() : null,
    international: international(tail),
  };
}

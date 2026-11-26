const nullDate = 0x076c0001;
const firstContractYear = 1901 * 512;

function packedDate(bytes: Buffer, offset: number): number | null {
  const day = bytes.readUInt16LE(offset) & 511;
  const year = bytes.readUInt16LE(offset + 2);
  return year >= 1900 && year <= 2300 && day >= 1 && day <= 366 ? year * 512 + day : null;
}

export function weeklyWage(bytes: Buffer, ability: number, person: number, owner: number, today: number): number | null {
  if (ability < 0 || person < ability + 99 || person > bytes.length) return null;
  const terms = bytes.subarray(ability + 84, person - 15);
  let latest: { team: number; start: number; wage: number | null } | null = null;
  for (let at = 66; at + 28 <= terms.length; at++) {
    if (terms[at + 21] !== 1 || terms[at + 23] !== 0 || terms[at + 4] > 2 ||
        terms.readUInt32LE(at + 5) !== owner || terms.readUInt32LE(at + 13) !== 0 || packedDate(terms, at) === null) continue;
    const trailer = terms.readUInt32LE(at + 24);
    if (trailer !== 0xffffffff && trailer !== 1 && trailer !== nullDate) continue;
    const team = terms.readUInt32LE(at + 9), amount = terms.readUInt32LE(at + 17);
    if (team === 0 || team === 0xffffffff || amount === 0xffffffff) continue;
    const registered = packedDate(terms, at - 19);
    for (let clauses = 0; clauses <= 200 && at >= 66 + clauses * 29; clauses++) {
      const head = at - 66 - clauses * 29;
      const tagged = terms.readUInt16LE(head) === 0 && terms[head + 3] === 3 && terms.readUInt32LE(head + 4) === 4;
      if ((trailer === nullDate && !tagged) || (!tagged && terms.readBigUInt64LE(head + 20) !== 0xffffffffffffffffn) ||
          terms.readUInt32LE(head + 42) !== clauses) continue;
      const printed = packedDate(terms, head + 32), end = packedDate(terms, head + 28);
      const start = registered !== null && registered >= firstContractYear ? registered : printed;
      if (start === null || end === null || start < firstContractYear || start > today || (printed !== null && printed > today)) continue;
      if (end < today && !(amount === 0 && (end === 1900 * 512 + 1 || end === 1900 * 512 + 2))) continue;
      let valid = true;
      for (let i = 0; i < clauses; i++) if (terms[head + 46 + i * 29] !== 7) { valid = false; break; }
      if (!valid) continue;
      if (latest && latest.team !== team) return null;
      if (!latest || start > latest.start) latest = { team, start, wage: amount };
      else if (start === latest.start && amount !== latest.wage) latest.wage = null;
      break;
    }
  }
  return latest?.wage ?? null;
}


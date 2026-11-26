import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseSave } from "./reference/parser/index.ts";
import nations from "../native/parser/nations.json" with { type: "json" };

const file = join(process.env.FM_SAVELENS_27_FIXTURE_DIR || "tests/fixtures/private", "fmlens27-test-save.fm");
const folder = new URL("../players-crosscheck/", import.meta.url);
const attributes: Record<string, string> = {
  AerialAbility: "aerialReach", TendencyToPunch: "punching", Workrate: "workRate",
  Jumping: "jumpingReach", InjuryProness: "injuryProneness", Freekicks: "freeKickTaking",
  Longthrows: "longThrows", Professional: "professionalism",
};
const positions: Record<string, number> = {
  Goalkeeper: 0, DefenderLeft: 2, DefenderCentral: 3, DefenderRight: 4,
  DefensiveMidfielder: 5, MidfielderLeft: 6, MidfielderCentral: 7, MidfielderRight: 8,
  AttackingMidLeft: 9, AttackingMidCentral: 10, AttackingMidRight: 11, Striker: 12,
  WingBackLeft: 13, WingBackRight: 14,
};
const clubs: Record<number, string> = {
  2000198043: "Everton", 2000256231: "Barcelona", 28067800: "Everton",
  29221846: "Bayern München", 67228634: "Paris Saint-Germain",
  735216: "Al Nassr", 7458500: "Inter Miami",
};

test("FM27 save agrees with all seven supplied FMRTE exports", { skip: !existsSync(file) }, () => {
  const save = parseSave(file);
  assert.equal(save.formatVersion, "27.0.0+0");
  assert.equal(save.gameDate, "2026-07-18");
  assert.equal(save.players.length, 76618);
  assert.equal(new Set(save.players.map(p => p.id)).size, save.players.length);
  assert.equal(new Set(save.players.map(p => p.uid)).size, save.players.length);
  assert.equal(save.players.length, save.diagnostics.abilityBlocks);
  assert.equal(save.diagnostics.ambiguous + save.diagnostics.unbound, 0);
  // Compared by the verified public player ID with the separate fmsave reader.
  // Includes a parent-club contract, a renewal, and a not-yet-effective deal.
  const knownWages = new Map([[28067800, 270000], [29221846, 336825], [2000330201, 55], [2000256231, 343612]]);
  for (const [uid, wage] of knownWages) assert.equal(save.players.find(p => p.uid === uid)?.weeklyWage, wage);

  const files = readdirSync(folder).filter(name => name.endsWith(".json"));
  assert.equal(files.length, 7);
  for (const name of files) {
    // The FMRTE JSON stores preferred moves as a 64-bit integer, beyond Number precision.
    const ref = JSON.parse(readFileSync(new URL(name, folder), "utf8"), (key, value, context) =>
      key === "PreferredMoves" ? context.source : value);
    const p = save.players.find(p => p.uid === ref.Id);
    assert.ok(p, name);
    assert.equal(p.name, name.slice(name.indexOf("-") + 1, -5), name);
    assert.equal(p.club, clubs[p.uid], name);
    assert.equal(nations[p.nationId as keyof typeof nations], ref.Nation.Name, name);
    assert.equal(p.birthDate, ref.Born.slice(0, 10), name);
    for (const [key, field] of [
      ["ca", "CA"], ["pa", "PA"], ["homeReputation", "HomeReputation"],
      ["currentReputation", "CurrentReputation"], ["worldReputation", "WorldReputation"],
      ["askingPrice", "AskingPrice"], ["marketValue", "AskingPrice"],
    ] as const) assert.equal(p[key], ref[field], `${name} ${field}`);
    let count = 0;
    for (const group of ["GoalKeeper", "Mental", "Physical", "Hidden", "Technical", "Personality"]) {
      for (const [key, value] of Object.entries(ref[group + "Attributes"])) {
        if (key === "Id") continue;
        assert.equal(p.attributes[attributes[key] ?? key[0].toLowerCase() + key.slice(1)], value, `${name} ${key}`);
        count++;
      }
    }
    assert.equal(count, 62);
    for (const [key, index] of Object.entries(positions)) assert.equal(p.positionRatings[index], ref.Positions[key], `${name} ${key}`);
    assert.deepEqual(p.scoutingDetails, {
      height: ref.Height, condition: ref.Condition, matchSharpness: ref.MatchSharpness,
      jadedness: ref.Jadedness, morale: ref.Morale, preferredMoves: ref.PreferredMoves,
      international: { intCaps: ref.IntCaps, intGoals: ref.IntGoals, u21Caps: ref.U21Caps, u21Goals: ref.U21Goals },
    }, name);
  }
});

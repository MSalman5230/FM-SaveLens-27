import type { RoleDefinition } from "./scout-api.ts";
import { phaseLabel, roleLabel } from "./role-ratings.ts";

export type RoleFilterMatch = "and" | "or";
export type RoleRatingFilter = { match: RoleFilterMatch; minimums: Record<string, string> };

export function validRoleMinimum(value: string) {
  const score = Number(value);
  return value === "" || (value.trim() !== "" && Number.isFinite(score) && score >= 0 && score <= 100);
}

export function readRoleFilter(filters: Record<string, string>, roles: RoleDefinition[]): RoleRatingFilter {
  const match = filters.roleMatch === "or" ? "or" : "and";
  if (!filters.roleFilters) return { match, minimums: {} };
  try {
    const source: Record<string, unknown> = JSON.parse(filters.roleFilters);
    return {
      match,
      minimums: Object.fromEntries(roles.flatMap(({ id }) => {
        if (!Object.hasOwn(source, id)) return [];
        const value = source[id];
        return value === null || (typeof value === "number" && validRoleMinimum(String(value)))
          ? [[id, value === null ? "" : String(value)]]
          : [];
      })),
    };
  } catch {
    return { match, minimums: {} };
  }
}

export function replaceRoleFilter(filters: Record<string, string>, rule: RoleRatingFilter) {
  const entries = Object.entries(rule.minimums);
  return {
    ...filters,
    // A single role also drives the existing role-score sort and detail shortcut.
    role: entries.length === 1 ? entries[0][0] : "",
    roleMin: "",
    roleFilters: entries.length ? JSON.stringify(Object.fromEntries(entries.map(([id, min]) => [id, min === "" ? null : Number(min)]))) : "",
    roleMatch: entries.length ? rule.match : "",
  };
}

export function reconcileRoleFilter(filters: Record<string, string>, roles: RoleDefinition[]) {
  if (filters.roleFilters) return replaceRoleFilter(filters, readRoleFilter(filters, roles));
  if (roles.some(role => role.id === filters.role)) return filters;
  return { ...filters, role: "", roleMin: "" };
}

const positionGroups = [
  { label: "Goalkeepers", slots: ["GK"] },
  { label: "Central defenders", slots: ["DC", "SW"] },
  { label: "Full-backs and wing-backs", slots: ["DL", "DR", "WBL", "WBR"] },
  { label: "Defensive midfielders", slots: ["DM"] },
  { label: "Central midfielders", slots: ["MC"] },
  { label: "Attacking midfielders", slots: ["AMC"] },
  { label: "Wingers and wide midfielders", slots: ["ML", "MR", "AML", "AMR"] },
  { label: "Strikers", slots: ["ST"] },
] as const;

function legacyPosition(role: RoleDefinition): string {
  if (role.group === "Wide roles") return "ML";
  if (role.group === "Central and defensive midfielders") {
    return ["anchor", "bwm", "dlp", "dm", "hb", "reg", "rpm", "sv"].includes(role.role) ? "DM" : "MC";
  }
  if (role.group === "Attacking midfielders and forwards") return ["am", "eng", "ss", "t"].includes(role.role) ? "AMC" : "ST";
  return positionGroups.find(group => group.label === role.group)?.slots[0] ?? "";
}

export function roleFilterSections(roles: RoleDefinition[], search: string) {
  const searchText = (value: string) => value.toLocaleLowerCase().replace(/[-–—]/g, '');
  const words = searchText(search).trim().split(/\s+/);
  const phases = [
    { id: "ip", label: phaseLabel.ip },
    { id: "oop", label: phaseLabel.oop },
    { id: "legacy", label: "Legacy roles" },
  ] as const;
  return phases.filter(phase => roles.some(role => (role.phase ?? "legacy") === phase.id)).map(phase => {
    const members = roles.filter(role => (role.phase ?? "legacy") === phase.id);
    const groups = positionGroups.flatMap(({ label, slots }) => {
      const matching = members.filter(role => {
        const positions = role.positions?.length ? role.positions : [legacyPosition(role)];
        if (!slots.some(slot => positions.includes(slot))) return false;
        const text = searchText(`${roleLabel(role)} ${role.role} ${role.id} ${positions.join(" ")} ${label}`);
        return words.every(word => text.includes(word));
      });
      return matching.length ? [{ label, roles: matching }] : [];
    });
    return { ...phase, groups };
  });
}

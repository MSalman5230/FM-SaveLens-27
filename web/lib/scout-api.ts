export type Attribute = {
  key: string;
  label: string;
  group: string;
  inverted: boolean;
};
export type Option = { value: string; label: string; description?: string };
export type SaveFile = {
  id: string;
  name: string;
  size: number;
  modified: string;
  snapshotId: string;
  cached: boolean;
};
export type Job = {
  id: string;
  saveId: string;
  snapshotId: string;
  status: 'running' | 'complete' | 'error' | 'cancelled';
  progress: number;
  message: string;
  playerCount?: number;
};
export type Snapshot = {
  snapshotId: string;
  name: string;
  gameDate: string;
  sourceName: string;
  playerCount: number;
  stale: boolean;
  warnings: string[];
  clubs: { id: number; name: string }[];
  nations: { id: number; name: string }[];
  diagnostics: Record<string, number>;
};
export type Player = {
  id: number;
  uid: number;
  name: string;
  age: number;
  club: string | null;
  nationalities: string[];
  positions: string[];
  ca: number;
  pa: number;
  currentReputation: number | null;
  homeReputation: number | null;
  worldReputation: number | null;
  /** Whole save units. FMRTE AskingPrice matches marketValue. */
  askingPrice: number | null;
  marketValue: number | null;
  weeklyWage: number | null;
  roleRating?: number | null;
  roleScores?: Record<string, number | null>;
  bestRole?: { roleId: string; score: number } | null;
  ipFit?: number | null;
  oopFit?: number | null;
  attributes?: Record<string, number | null>;
};
export type RatingIdentity = { systemId: string; systemRevision: number };
export type ScoutingDetails = {
  morale: number | null;
  matchSharpness: number | null;
  jadedness: number | null;
  condition: number | null;
  height: number | null;
  preferredMoves: string | null;
  international: { intCaps: number; intGoals: number; u21Caps: number; u21Goals: number } | null;
};
export type Detail = Player & RatingIdentity & {
  fullName: string;
  birthDate: string;
  positionRatings: number[];
  attributes: Record<string, number | null>;
  roleRatings: RoleRating[];
  scoutingDetails?: ScoutingDetails;
};
export type RolePhase = 'ip' | 'oop';
export type RoleDefinition = {
  id: string;
  role: string;
  name: string;
  duty?: 'defend' | 'support' | 'attack' | 'stopper' | 'cover';
  phase?: RolePhase;
  positions?: string[];
  group: string;
  keyAttributes: string[];
  preferableAttributes: string[];
  source: string;
  sourceRole: string;
  weights?: Record<string, number>;
};
export type RoleRating = {
  roleId: string;
  score: number | null;
  missingAttributes: string[];
  components?: { testingScore: number; roleScore: number };
};
export type RoleCatalog = RatingIdentity & {
  systemName: string;
  builtIn: boolean;
  version: string;
  modelVersion: string;
  gameVersion: string;
  evidenceGameVersion?: string;
  keyWeight?: number;
  preferableWeight?: number;
  scale: number;
  sources: { id: string; title: string; url: string; accessed?: string }[];
  roles: RoleDefinition[];
};
export type RatingSystem = {
  id: string;
  name: string;
  revision: number;
  builtIn: boolean;
  roles: RoleDefinition[];
};
export type RatingSystems = {
  limits: { maxCustomSystems: number; maxRolesPerSystem: number };
  recovery?: { message: string };
  backupFilename?: string;
  activeSystemId: string;
  systems: (Omit<RatingSystem, 'roles'> & { roleCount: number; gameVersion?: string })[];
  catalog: RoleCatalog;
};
export type Results = RatingIdentity & {
  total: number;
  page: number;
  limit: number;
  players: Player[];
  reversePage?: Omit<Results, 'reversePage'>;
};
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set('Content-Type', 'application/json');
  const response = await fetch('/api' + path, { ...init, headers });
  const value = (await response.json()) as T & { error?: string };
  if (!response.ok)
    throw new ApiError(value.error || `Request failed (${response.status})`, response.status, (value as { code?: string }).code);
  return value;
}
export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) { super(message); this.status = status; this.code = code; }
}
export const date = (value: string) =>
  new Date(
    value.length === 10 ? value + 'T12:00:00' : value,
  ).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
export const size = (bytes: number) =>
  bytes >= 1e9
    ? `${(bytes / 1e9).toFixed(2)} GB`
    : `${(bytes / 1e6).toFixed(0)} MB`;

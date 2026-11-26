export const defaultToolbar = ['position', 'age', 'askingPriceMax', 'weeklyWageMax'];

export function clearClubOnSnapshotChange(filters: Record<string, string>, currentId: string | undefined, nextId: string) {
  // Club IDs are local to the imported database, not stable club UIDs.
  return currentId !== nextId && filters.club ? { ...filters, club: '' } : filters;
}
export const toolbarFields = [
  { id: 'position', label: 'Position', keys: ['position', 'positionMatch'] },
  { id: 'age', label: 'Age', keys: ['ageMin', 'ageMax'] },
  { id: 'askingPriceMax', label: 'Asking price', keys: ['askingPriceMax'] },
  { id: 'weeklyWageMax', label: 'Weekly wage', keywords: 'contract salary pay budget', keys: ['weeklyWageMax'] },
  { id: 'q', label: 'Name or player ID', keys: ['q'] },
  { id: 'club', label: 'Club', keys: ['club'] },
  { id: 'nation', label: 'Nationality', keywords: 'country nation', keys: ['nation'] },
  { id: 'ca', label: 'CA', keys: ['caMin', 'caMax'] },
  { id: 'pa', label: 'PA', keys: ['paMin', 'paMax'] },
  { id: 'role', label: 'Role rating', keywords: 'role fit', keys: ['role', 'roleMin', 'roleFilters', 'roleMatch'] },
].map(field => ({ ...field, group: 'Player filters' }));

export function normalizeToolbar(ids: unknown) {
  const allowed = new Set(toolbarFields.map(field => field.id));
  return [...new Set((Array.isArray(ids) ? ids : defaultToolbar).filter((id): id is string => typeof id === 'string' && allowed.has(id)))];
}

export function moveField(ids: string[], from: string, to: string) {
  const src = ids.indexOf(from), dest = ids.indexOf(to);
  if (src < 0 || dest < 0 || src === dest) return ids;
  const next = [...ids];
  next.splice(src, 1);
  next.splice(dest, 0, from);
  return next;
}

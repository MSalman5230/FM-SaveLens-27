export type AttributeRange = { min: string; max: string };
export type AttributeRanges = Record<string, AttributeRange>;

export function readAttributeRanges(filters: Record<string, string>, attributes: { key: string }[]): AttributeRanges {
  const ranges: AttributeRanges = {};
  for (const { key } of attributes) {
    const min = filters[`attr_${key}`] || '';
    const max = filters[`attr_${key}Max`] || '';
    if (min || max) ranges[key] = { min, max };
  }
  return ranges;
}

export function replaceAttributeRanges(filters: Record<string, string>, ranges: AttributeRanges) {
  const next = Object.fromEntries(Object.entries(filters).filter(([key]) => !key.startsWith('attr_')));
  for (const [key, { min, max }] of Object.entries(ranges)) {
    // Keep the existing minimum filter parameter for older clients.
    if (min) next[`attr_${key}`] = min;
    if (max) next[`attr_${key}Max`] = max;
  }
  return next;
}

export function attributeRangeError({ min, max }: AttributeRange): string | undefined {
  const valid = (value: string) => !value || (/^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 20);
  if (!valid(min) || !valid(max)) return 'Enter whole ratings from 1 to 20.';
  if (min && max && Number(min) > Number(max)) return 'Minimum must be at or below maximum.';
}

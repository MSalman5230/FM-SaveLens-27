const wholeNumber = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
const compactNumber = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });

export function formatReputation(value: number | null | undefined): string {
  return value != null && Number.isInteger(value) && value >= 0 && value <= 10000 ? wholeNumber.format(value) : '—';
}

/** The FM27 save's stored valuation, without an inferred currency. */
export function formatPlayerMoney(value: number | null | undefined): { text: string; title: string } {
  if (value == null || !Number.isSafeInteger(value) || value < 0) {
    return { text: '—', title: 'Stored value unavailable' };
  }
  const exact = wholeNumber.format(value);
  const unit = value >= 1e9 ? [1e9, 'B'] as const : value >= 1e6 ? [1e6, 'M'] as const : value >= 1e3 ? [1e3, 'K'] as const : null;
  return { text: unit ? `${compactNumber.format(value / unit[0])}${unit[1]}` : exact, title: `${exact} (save units)` };
}

export function formatWeeklyWage(value: number | null | undefined): { text: string; title: string } {
  const { text } = formatPlayerMoney(value);
  return { text, title: value == null || text === '—' ? 'Weekly wage unavailable' : `${wholeNumber.format(value)} per week (save units)` };
}

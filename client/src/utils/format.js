const currency = import.meta.env.VITE_CURRENCY ?? 'USD';
const moneyFormat = new Intl.NumberFormat(undefined, { style: 'currency', currency });
const numberFormat = new Intl.NumberFormat();
const dateFormat = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});

export const formatMoney = (cents) => moneyFormat.format(cents / 100);
export const formatNumber = (value) => numberFormat.format(value);
export const formatDate = (value) => dateFormat.format(new Date(value));
export const formatDelta = (delta) =>
  delta > 0 ? `+${formatNumber(delta)}` : formatNumber(delta).replace('-', '\u2212');

export const pluralise = (count, word) => `${formatNumber(count)} ${word}${count === 1 ? '' : 's'}`;

/** '19.9' -> 1990. Works on the text, because 19.99 * 100 is not exactly 1999. */
export function parseMoney(text) {
  const match = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
}

export const centsToInput = (cents) => (cents / 100).toFixed(2);

/** Returns null unless the text is a plain whole number, zero or above. */
export function parseWholeNumber(text) {
  return /^\d{1,9}$/.test(text.trim()) ? Number(text) : null;
}

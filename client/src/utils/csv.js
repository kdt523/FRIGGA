import { centsToInput } from './format.js';

function csvCell(value) {
  let text = String(value ?? '');
  // Spreadsheets run text that starts like a formula, so mark it as plain text.
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export const toCsv = (rows) => rows.map((row) => row.map(csvCell).join(',')).join('\r\n');

const REORDER_HEADER = [
  'Product',
  'SKU',
  'Supplier',
  'On hand',
  'Reorder level',
  'Days left',
  'Suggested order',
  'Est. cost',
];

/** Days left is blank when there are no recent sales to estimate from. */
export function reorderCsv(items) {
  const rows = items.map((item) => [
    item.name,
    item.sku,
    item.supplier,
    item.quantity,
    item.reorderLevel,
    item.quantity === 0 ? 0 : item.daysLeft,
    item.suggestedQuantity,
    Number(centsToInput(item.estimatedCostCents)),
  ]);
  return toCsv([REORDER_HEADER, ...rows]);
}

export function downloadCsv(filename, csv) {
  // The byte order mark makes Excel read accented characters correctly.
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  // Some browsers start the download after click() returns.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

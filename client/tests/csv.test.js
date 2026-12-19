import { expect, test } from 'vitest';
import { reorderCsv, toCsv } from '../src/utils/csv.js';

const item = {
  name: 'House Blend',
  sku: 'COF-1',
  supplier: 'Northside',
  quantity: 8,
  reorderLevel: 12,
  daysLeft: 5,
  suggestedQuantity: 40,
  estimatedCostCents: 46050,
};

test('reorderCsv writes a header and one row per product', () => {
  expect(reorderCsv([item]).split('\r\n')).toEqual([
    'Product,SKU,Supplier,On hand,Reorder level,Days left,Suggested order,Est. cost',
    'House Blend,COF-1,Northside,8,12,5,40,460.5',
  ]);
});

test('reorderCsv shows zero days when out of stock and blank when unknown', () => {
  const daysLeft = (changes) => reorderCsv([{ ...item, ...changes }]).split('\r\n')[1].split(',')[5];
  expect(daysLeft({ quantity: 0, daysLeft: null })).toBe('0');
  expect(daysLeft({ daysLeft: null })).toBe('');
});

test('toCsv quotes commas, quotes and line breaks', () => {
  expect(toCsv([['Tea, 50 bags', '12" tray', 'a\nb']])).toBe('"Tea, 50 bags","12"" tray","a\nb"');
});

test('toCsv neutralises formulas in text but leaves numbers alone', () => {
  expect(toCsv([['=1+1', '@x', -2]])).toBe("'=1+1,'@x,-2");
});

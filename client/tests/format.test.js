import { describe, expect, test } from 'vitest';
import { centsToInput, parseMoney, parseWholeNumber } from '../src/utils/format.js';
import { balanceAfter, stockStatus } from '../src/utils/stock.js';

describe('parseMoney', () => {
  test.each([
    ['19.99', 1999],
    ['19.9', 1990],
    [' 5 ', 500],
    ['0', 0],
    ['1.005', null],
    ['-1', null],
    ['1e3', null],
    ['', null],
  ])('%j becomes %j', (text, cents) => expect(parseMoney(text)).toBe(cents));

  test('reverses centsToInput', () => {
    for (const cents of [0, 5, 110, 1999, 123456]) {
      expect(parseMoney(centsToInput(cents))).toBe(cents);
    }
  });
});

test('parseWholeNumber accepts only plain whole numbers', () => {
  expect(parseWholeNumber('12')).toBe(12);
  for (const text of ['', '1.5', '-1', '1e2', 'abc']) expect(parseWholeNumber(text)).toBeNull();
});

test('stockStatus treats the reorder level itself as low', () => {
  expect(stockStatus({ quantity: 0, reorderLevel: 0 })).toBe('out');
  expect(stockStatus({ quantity: 5, reorderLevel: 5 })).toBe('low');
  expect(stockStatus({ quantity: 6, reorderLevel: 5 })).toBe('ok');
});

test('balanceAfter previews each movement type', () => {
  expect(balanceAfter(10, 'purchase', 4)).toBe(14);
  expect(balanceAfter(10, 'sale', 4)).toBe(6);
  expect(balanceAfter(10, 'count', 4)).toBe(4);
});

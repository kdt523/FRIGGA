import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY_MS, suggestReorder } from '../src/utils/reorder.js';

const now = new Date('2026-06-30T00:00:00Z');
const suggest = ({ ageDays = 90, ...input }) =>
  suggestReorder({ ...input, createdAt: new Date(now.getTime() - ageDays * DAY_MS), now });

test('covers 30 days of sales when sales are high', () => {
  const result = suggest({ quantity: 10, reorderLevel: 5, unitsSold: 60 });
  assert.deepEqual(result, { suggestedQuantity: 50, daysLeft: 5 });
});

test('falls back to twice the reorder level without sales', () => {
  const result = suggest({ quantity: 3, reorderLevel: 10, unitsSold: 0 });
  assert.deepEqual(result, { suggestedQuantity: 17, daysLeft: null });
});

test('averages a new product over at least seven days', () => {
  const result = suggest({ quantity: 0, reorderLevel: 0, unitsSold: 7, ageDays: 1 });
  assert.deepEqual(result, { suggestedQuantity: 30, daysLeft: 0 });
});

test('always suggests at least one unit', () => {
  const result = suggest({ quantity: 0, reorderLevel: 0, unitsSold: 0 });
  assert.equal(result.suggestedQuantity, 1);
});

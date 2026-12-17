export function stockStatus({ quantity, reorderLevel }) {
  if (quantity === 0) return 'out';
  return quantity <= reorderLevel ? 'low' : 'ok';
}

export const STATUS_LABELS = { ok: 'In stock', low: 'Low', out: 'Out of stock' };

export const MOVEMENT_LABELS = {
  opening: 'Opening stock',
  purchase: 'Received',
  sale: 'Sold',
  damage: 'Damaged',
  count: 'Stock count',
};

/** The balance a movement would leave. Mirrors the rule in the server's stockService. */
export function balanceAfter(current, type, quantity) {
  if (type === 'count') return quantity;
  return type === 'purchase' ? current + quantity : current - quantity;
}

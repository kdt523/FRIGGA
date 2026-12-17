export const SALES_WINDOW_DAYS = 30;
const MIN_WINDOW_DAYS = 7;
export const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Suggests how many units to buy. The target is whichever is larger:
 * twice the reorder level, or 30 days of sales at the recent average rate.
 *
 * New products are averaged over their age instead of the full window, with a
 * 7-day floor so one busy first day does not produce a huge order.
 */
export function suggestReorder({ quantity, reorderLevel, unitsSold, createdAt, now = new Date() }) {
  const ageDays = Math.floor((now - createdAt) / DAY_MS);
  const windowDays = Math.min(SALES_WINDOW_DAYS, Math.max(MIN_WINDOW_DAYS, ageDays));
  // Multiply before dividing so exact results do not pick up rounding errors.
  const monthlySales = Math.ceil((unitsSold * SALES_WINDOW_DAYS) / windowDays);
  const target = Math.max(reorderLevel * 2, monthlySales);

  return {
    suggestedQuantity: Math.max(target - quantity, 1),
    // null means nothing sold recently, so there is no meaningful estimate.
    daysLeft: unitsSold > 0 ? Math.floor((quantity * windowDays) / unitsSold) : null,
  };
}

import { formatNumber } from '../utils/format.js';
import { STATUS_LABELS, stockStatus } from '../utils/stock.js';

/**
 * Quantity with a gauge. The notch marks the reorder level and always sits a
 * third of the way along, so rows can be compared at a glance.
 */
export default function StockLevel({ quantity, reorderLevel }) {
  const status = stockStatus({ quantity, reorderLevel });
  const full = Math.max(reorderLevel * 3, 1);
  const percent = Math.min(100, (quantity / full) * 100);
  return (
    <div className={`stock-level is-${status}`}>
      <span className="stock-count">{formatNumber(quantity)}</span>
      <span className="gauge" aria-hidden="true">
        <span className="gauge-fill" style={{ width: `${percent}%` }} />
        {reorderLevel > 0 && <span className="gauge-notch" />}
      </span>
      <span className="stock-status">{STATUS_LABELS[status]}</span>
    </div>
  );
}

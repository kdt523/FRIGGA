import { Link } from 'react-router-dom';
import { ErrorMessage, Loading } from '../components/Feedback.jsx';
import MovementTable from '../components/MovementTable.jsx';
import StockLevel from '../components/StockLevel.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { downloadCsv, reorderCsv } from '../utils/csv.js';
import { formatMoney, formatNumber, pluralise } from '../utils/format.js';

export default function DashboardPage() {
  const { data, error, reload } = useFetch('/dashboard');
  if (error) return <ErrorMessage error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const { totals, reorder, recentMovements } = data;
  if (totals.products === 0 && recentMovements.length === 0) {
    return (
      <div className="empty">
        <h1>Start with your first product</h1>
        <p>Add what you stock, then record sales and deliveries as they happen.</p>
        <Link className="button button-primary" to="/products?add=1">
          Add a product
        </Link>
      </div>
    );
  }

  return (
    <>
      <h1>Overview</h1>
      <dl className="totals">
        <Total label="Stock value at cost" value={formatMoney(totals.stockValueCents)} />
        <Total label="Units on hand" value={formatNumber(totals.units)} />
        <Total label="Low" value={totals.lowStock} to="/products?status=low" tone="low" />
        <Total label="Out of stock" value={totals.outOfStock} to="/products?status=out" tone="out" />
      </dl>

      <section>
        <div className="page-head">
          <h2>Order next</h2>
          {reorder.length > 0 && (
            <button
              type="button"
              className="button"
              onClick={() => downloadCsv('order-next.csv', reorderCsv(reorder))}
            >
              Download CSV
            </button>
          )}
        </div>
        {reorder.length === 0 ? (
          <p className="muted">Nothing to order. Every product is above its reorder level.</p>
        ) : (
          <ReorderTable items={reorder} />
        )}
      </section>

      <section>
        <h2>Latest movements</h2>
        {recentMovements.length === 0 ? (
          <p className="muted">Sales, deliveries and counts will appear here.</p>
        ) : (
          <MovementTable movements={recentMovements} showProduct />
        )}
      </section>
    </>
  );
}

function Total({ label, value, to, tone }) {
  return (
    <div className={tone && value > 0 ? `is-${tone}` : undefined}>
      <dt>{label}</dt>
      <dd>{to ? <Link to={to}>{value}</Link> : value}</dd>
    </div>
  );
}

function daysLeftLabel({ quantity, daysLeft }) {
  if (quantity === 0) return 'None left';
  if (daysLeft === null) return 'No recent sales';
  return daysLeft === 0 ? 'Under a day' : `About ${pluralise(daysLeft, 'day')}`;
}

function ReorderTable({ items }) {
  const total = items.reduce((sum, item) => sum + item.estimatedCostCents, 0);
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">Product</th>
            <th scope="col">On hand</th>
            <th scope="col">Will last</th>
            <th scope="col" className="number">
              Suggested order
            </th>
            <th scope="col" className="number">
              Est. cost
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item._id}>
              <td>
                <Link to={`/products/${item._id}`}>{item.name}</Link>
                {item.supplier && <span className="note">{item.supplier}</span>}
              </td>
              <td>
                <StockLevel {...item} />
              </td>
              <td className="nowrap">{daysLeftLabel(item)}</td>
              <td className="number">{formatNumber(item.suggestedQuantity)}</td>
              <td className="number">{formatMoney(item.estimatedCostCents)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={4}>
              Total for {pluralise(items.length, 'product')}
            </th>
            <td className="number">{formatMoney(total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

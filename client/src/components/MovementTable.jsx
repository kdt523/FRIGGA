import { Link } from 'react-router-dom';
import { formatDate, formatDelta, formatNumber } from '../utils/format.js';
import { MOVEMENT_LABELS } from '../utils/stock.js';

export default function MovementTable({ movements, showProduct = false }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">When</th>
            {showProduct && <th scope="col">Product</th>}
            <th scope="col">Movement</th>
            <th scope="col" className="number">
              Change
            </th>
            <th scope="col" className="number">
              Balance
            </th>
          </tr>
        </thead>
        <tbody>
          {movements.map((movement) => (
            <tr key={movement._id}>
              <td className="muted nowrap">{formatDate(movement.createdAt)}</td>
              {showProduct && (
                <td>
                  <ProductName product={movement.product} />
                </td>
              )}
              <td>
                {MOVEMENT_LABELS[movement.type]}
                {movement.note && <span className="note">{movement.note}</span>}
              </td>
              <td className={`number ${movement.delta < 0 ? 'is-negative' : 'is-positive'}`}>
                {formatDelta(movement.delta)}
              </td>
              <td className="number">{formatNumber(movement.balanceAfter)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProductName({ product }) {
  if (product.archived) return <span className="muted">{product.name} (archived)</span>;
  return <Link to={`/products/${product._id}`}>{product.name}</Link>;
}

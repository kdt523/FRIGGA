import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ArchiveDialog from '../components/ArchiveDialog.jsx';
import { ErrorMessage, Loading } from '../components/Feedback.jsx';
import MovementForm from '../components/MovementForm.jsx';
import MovementTable from '../components/MovementTable.jsx';
import Pagination from '../components/Pagination.jsx';
import ProductDialog from '../components/ProductDialog.jsx';
import StockLevel from '../components/StockLevel.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { formatMoney, formatNumber } from '../utils/format.js';

export default function ProductPage() {
  const { id } = useParams();
  // The key resets the form and paging when moving between products.
  return <ProductDetails key={id} id={id} />;
}

function ProductDetails({ id }) {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null);
  const details = useFetch(`/products/${id}`);
  const history = useFetch(`/products/${id}/movements?page=${page}`);

  if (details.error?.status === 404) {
    return (
      <div className="empty">
        <h1>Product not found</h1>
        <p>It may have been archived.</p>
        <Link to="/products">Back to products</Link>
      </div>
    );
  }
  if (details.error) return <ErrorMessage error={details.error} onRetry={details.reload} />;
  if (!details.data) return <Loading />;

  const { product } = details.data;
  const closeDialog = () => setDialog(null);

  const handleRecorded = () => {
    details.reload();
    setPage(1);
    history.reload();
  };

  return (
    <>
      <p className="back">
        <Link to="/products">Products</Link>
      </p>
      <div className="page-head">
        <div>
          <h1>{product.name}</h1>
          <p className="muted">{product.sku}</p>
        </div>
        <div className="actions">
          <button type="button" className="button" onClick={() => setDialog('edit')}>
            Edit
          </button>
          <button type="button" className="button" onClick={() => setDialog('archive')}>
            Archive
          </button>
        </div>
      </div>

      <div className="product-layout">
        <div>
          <dl className="facts">
            <Fact label="On hand">
              <StockLevel {...product} />
            </Fact>
            <Fact label="Reorder level">{formatNumber(product.reorderLevel)}</Fact>
            <Fact label="Cost">{formatMoney(product.costCents)}</Fact>
            <Fact label="Price">{formatMoney(product.priceCents)}</Fact>
            <Fact label="Category">{product.category}</Fact>
            <Fact label="Supplier">{product.supplier || 'Not set'}</Fact>
          </dl>

          <h2>History</h2>
          {history.error && <ErrorMessage error={history.error} onRetry={history.reload} />}
          {!history.data && !history.error && <Loading />}
          {history.data?.total === 0 && <p className="muted">No movements recorded yet.</p>}
          {history.data?.total > 0 && (
            <>
              <MovementTable movements={history.data.items} />
              <Pagination page={history.data.page} pages={history.data.pages} onChange={setPage} />
            </>
          )}
        </div>
        <MovementForm product={product} onRecorded={handleRecorded} />
      </div>

      {dialog === 'edit' && (
        <ProductDialog
          product={product}
          onClose={closeDialog}
          onSaved={() => {
            closeDialog();
            details.reload();
          }}
        />
      )}
      {dialog === 'archive' && (
        <ArchiveDialog
          product={product}
          onClose={closeDialog}
          onArchived={() => navigate('/products', { replace: true })}
        />
      )}
    </>
  );
}

function Fact({ label, children }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

import { useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Field from '../components/Field.jsx';
import { ErrorMessage, Loading } from '../components/Feedback.jsx';
import Pagination from '../components/Pagination.jsx';
import ProductDialog from '../components/ProductDialog.jsx';
import StockLevel from '../components/StockLevel.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { formatMoney, pluralise } from '../utils/format.js';

const FILTERS = ['search', 'category', 'status', 'sort', 'page'];
const SEARCH_DELAY_MS = 250;

export default function ProductsPage() {
  // Filters live in the URL, so they survive a refresh and can be bookmarked.
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();

  const query = new URLSearchParams();
  for (const name of FILTERS) {
    if (params.get(name)) query.set(name, params.get(name));
  }
  const { data, error, loading, reload } = useFetch(`/products?${query}`);

  const updateParam = (name, value) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(name, value);
        else next.delete(name);
        // Any filter change makes the old page number meaningless.
        if (name !== 'page' && name !== 'add') next.delete('page');
        return next;
      },
      { replace: name !== 'page' },
    );

  const hasFilters = ['search', 'category', 'status'].some((name) => params.get(name));

  return (
    <>
      <div className="page-head">
        <h1>Products</h1>
        <button
          type="button"
          className="button button-primary"
          onClick={() => updateParam('add', '1')}
        >
          Add product
        </button>
      </div>

      <div className="filters">
        <SearchField
          search={params.get('search') ?? ''}
          onSearch={(value) => updateParam('search', value)}
        />
        <Field
          label="Category"
          value={params.get('category') ?? ''}
          onChange={(event) => updateParam('category', event.target.value)}
        >
          <option value="">All categories</option>
          {data?.categories.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </Field>
        <Field
          label="Stock"
          value={params.get('status') ?? ''}
          onChange={(event) => updateParam('status', event.target.value)}
        >
          <option value="">Any level</option>
          <option value="ok">In stock</option>
          <option value="low">Low</option>
          <option value="out">Out of stock</option>
        </Field>
        <Field
          label="Sort by"
          value={params.get('sort') ?? ''}
          onChange={(event) => updateParam('sort', event.target.value)}
        >
          <option value="">Name</option>
          <option value="quantity">Fewest units</option>
          <option value="-quantity">Most units</option>
          <option value="-updatedAt">Recently changed</option>
        </Field>
      </div>

      {error && <ErrorMessage error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && data.total === 0 && (
        <div className="empty">
          <p>{hasFilters ? 'No products match these filters.' : 'You have no products yet.'}</p>
          {hasFilters && (
            <button type="button" className="button" onClick={() => setParams({})}>
              Clear filters
            </button>
          )}
        </div>
      )}
      {data && data.total > 0 && (
        <div aria-busy={loading}>
          <p className="muted">{pluralise(data.total, 'product')}</p>
          <ProductTable products={data.items} />
          <Pagination
            page={data.page}
            pages={data.pages}
            onChange={(page) => updateParam('page', String(page))}
          />
        </div>
      )}

      {params.has('add') && (
        <ProductDialog
          categories={data?.categories}
          onClose={() => updateParam('add', '')}
          onSaved={(product) => navigate(`/products/${product._id}`)}
        />
      )}
    </>
  );
}

/** Waits for a pause in typing, so each keystroke does not send a request. */
function SearchField({ search, onSearch }) {
  const input = useRef(null);
  const timer = useRef(null);

  // Follow changes made elsewhere, such as clearing filters or going back,
  // but never overwrite text that is still being typed.
  useEffect(() => {
    if (timer.current === null && input.current.value.trim() !== search) {
      input.current.value = search;
    }
  }, [search]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const handleChange = (event) => {
    const text = event.target.value.trim();
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      onSearch(text);
    }, SEARCH_DELAY_MS);
  };

  return (
    <Field
      ref={input}
      label="Search"
      type="search"
      placeholder="Name, SKU or supplier"
      maxLength={120}
      defaultValue={search}
      onChange={handleChange}
    />
  );
}

function ProductTable({ products }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">Product</th>
            <th scope="col">Category</th>
            <th scope="col">On hand</th>
            <th scope="col" className="number">
              Cost
            </th>
            <th scope="col" className="number">
              Price
            </th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product._id}>
              <td>
                <Link to={`/products/${product._id}`}>{product.name}</Link>
                <span className="note">{product.sku}</span>
              </td>
              <td>{product.category}</td>
              <td>
                <StockLevel {...product} />
              </td>
              <td className="number">{formatMoney(product.costCents)}</td>
              <td className="number">{formatMoney(product.priceCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

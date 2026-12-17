import { useId } from 'react';
import { api, ApiError } from '../api/client.js';
import { useForm } from '../hooks/useForm.js';
import { centsToInput, parseMoney, parseWholeNumber } from '../utils/format.js';
import Dialog from './Dialog.jsx';
import Field from './Field.jsx';

const toFormValues = (product) => ({
  name: product?.name ?? '',
  sku: product?.sku ?? '',
  category: product?.category ?? '',
  supplier: product?.supplier ?? '',
  costCents: product ? centsToInput(product.costCents) : '',
  priceCents: product ? centsToInput(product.priceCents) : '',
  reorderLevel: String(product?.reorderLevel ?? ''),
  ...(!product && { openingQuantity: '0' }),
});

/** Converts the typed text to API values. The server still validates everything. */
function toPayload(values) {
  const payload = { ...values };
  const errors = {};
  const convert = (name, parse, message) => {
    if (!(name in values)) return;
    payload[name] = parse(values[name]);
    if (payload[name] === null) errors[name] = message;
  };
  convert('costCents', parseMoney, 'Enter an amount such as 12.50');
  convert('priceCents', parseMoney, 'Enter an amount such as 12.50');
  convert('reorderLevel', parseWholeNumber, 'Enter a whole number');
  convert('openingQuantity', parseWholeNumber, 'Enter a whole number');
  for (const name of ['name', 'sku', 'category']) {
    if (!values[name].trim()) errors[name] = 'This is required';
  }
  if (Object.keys(errors).length > 0) throw new ApiError(400, 'Check the fields', errors);
  return payload;
}

/** Adds a product, or edits one when `product` is given. */
export default function ProductDialog({ product, categories = [], onClose, onSaved }) {
  const listId = useId();
  const form = useForm(toFormValues(product), async (values) => {
    const payload = toPayload(values);
    const response = product
      ? await api.patch(`/products/${product._id}`, payload)
      : await api.post('/products', payload);
    onSaved(response.product);
  });

  return (
    <Dialog title={product ? 'Edit product' : 'Add product'} onClose={onClose}>
      <form onSubmit={form.handleSubmit} noValidate>
        <div className="form-grid">
          <Field label="Name" maxLength={120} {...form.field('name')} />
          <Field label="SKU" maxLength={40} {...form.field('sku')} />
          <Field label="Category" maxLength={60} list={listId} {...form.field('category')} />
          <Field label="Supplier (optional)" maxLength={120} {...form.field('supplier')} />
          <Field label="Cost per unit" inputMode="decimal" {...form.field('costCents')} />
          <Field label="Selling price" inputMode="decimal" {...form.field('priceCents')} />
          <Field
            label="Reorder level"
            inputMode="numeric"
            hint="Flagged as low at or below this"
            {...form.field('reorderLevel')}
          />
          {!product && (
            <Field label="Units in stock now" inputMode="numeric" {...form.field('openingQuantity')} />
          )}
        </div>
        <datalist id={listId}>
          {categories.map((category) => (
            <option key={category} value={category} />
          ))}
        </datalist>
        {form.formError && (
          <p className="form-error" role="alert">
            {form.formError}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" className="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button button-primary" disabled={form.submitting}>
            {form.submitting ? 'Saving…' : product ? 'Save changes' : 'Add product'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

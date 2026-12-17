import { api, ApiError } from '../api/client.js';
import { useForm } from '../hooks/useForm.js';
import { formatNumber, parseWholeNumber } from '../utils/format.js';
import { balanceAfter } from '../utils/stock.js';
import Field from './Field.jsx';

const ACTIONS = [
  { type: 'sale', label: 'Sell', quantityLabel: 'Units sold' },
  { type: 'purchase', label: 'Receive', quantityLabel: 'Units received' },
  { type: 'damage', label: 'Write off', quantityLabel: 'Units damaged or lost' },
  { type: 'count', label: 'Count', quantityLabel: 'Units counted on the shelf' },
];

const EMPTY = { type: 'sale', quantity: '', note: '' };

export default function MovementForm({ product, onRecorded }) {
  const form = useForm(EMPTY, async ({ type, quantity, note }, setValues) => {
    const units = parseWholeNumber(quantity);
    if (units === null) {
      throw new ApiError(400, 'Check the quantity', { quantity: 'Enter a whole number' });
    }
    await api.post(`/products/${product._id}/movements`, { type, quantity: units, note });
    setValues({ ...EMPTY, type });
    onRecorded();
  });

  const action = ACTIONS.find(({ type }) => type === form.values.type);
  const units = parseWholeNumber(form.values.quantity);
  const next = units === null ? null : balanceAfter(product.quantity, action.type, units);

  return (
    <form className="panel" onSubmit={form.handleSubmit} noValidate>
      <h2>Record a movement</h2>
      <fieldset className="segmented">
        <legend className="visually-hidden">Movement type</legend>
        {ACTIONS.map(({ type, label }) => (
          <label key={type}>
            <input
              type="radio"
              name="type"
              value={type}
              checked={form.values.type === type}
              onChange={() => form.setValue('type', type)}
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      <Field
        label={action.quantityLabel}
        inputMode="numeric"
        autoComplete="off"
        {...form.field('quantity')}
      />
      <Field
        label="Note (optional)"
        maxLength={200}
        placeholder="PO number, reason, customer"
        {...form.field('note')}
      />
      <p className="balance-preview" aria-live="polite">
        {next === null && `${formatNumber(product.quantity)} in stock now`}
        {next !== null && next < 0 && `Only ${formatNumber(product.quantity)} in stock`}
        {next !== null && next >= 0 && (
          <>
            {formatNumber(product.quantity)} in stock now, <strong>{formatNumber(next)}</strong> after
          </>
        )}
      </p>
      {form.formError && (
        <p className="form-error" role="alert">
          {form.formError}
        </p>
      )}
      <button type="submit" className="button button-primary" disabled={form.submitting}>
        {form.submitting ? 'Recording…' : 'Record movement'}
      </button>
    </form>
  );
}

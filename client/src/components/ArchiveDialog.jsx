import { api } from '../api/client.js';
import { useForm } from '../hooks/useForm.js';
import Dialog from './Dialog.jsx';

export default function ArchiveDialog({ product, onClose, onArchived }) {
  const form = useForm({}, async () => {
    await api.delete(`/products/${product._id}`);
    onArchived();
  });

  return (
    <Dialog title={`Archive ${product.name}?`} onClose={onClose}>
      <form onSubmit={form.handleSubmit}>
        <p>
          It leaves your product list and stock totals. Its past movements are kept, and the SKU can
          be used again. This cannot be undone in the app.
        </p>
        {form.formError && (
          <p className="form-error" role="alert">
            {form.formError}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" className="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button button-danger" disabled={form.submitting}>
            {form.submitting ? 'Archiving…' : 'Archive product'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

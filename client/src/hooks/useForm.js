import { useState } from 'react';

/**
 * Form state with per-field errors. `onSubmit(values, setValues)` may throw an ApiError,
 * whose messages are then shown next to the matching fields.
 */
export function useForm(initialValues, onSubmit) {
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const setValue = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setFormError('');
    setFieldErrors({});
    try {
      await onSubmit(values, setValues);
    } catch (error) {
      const fields = error.fields ?? {};
      setFieldErrors(fields);
      // Show the general message only when no visible field explains the problem.
      if (!Object.keys(fields).some((name) => name in values)) setFormError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const field = (name) => ({
    name,
    value: values[name],
    error: fieldErrors[name],
    onChange: (event) => setValue(name, event.target.value),
  });

  return { values, setValue, field, formError, submitting, handleSubmit };
}

import { useId } from 'react';

/** A labelled input, or a select when `children` are given, with its error linked for screen readers. */
export default function Field({ label, hint, error, children, ...inputProps }) {
  const id = useId();
  const message = error ?? hint;
  const shared = {
    ...inputProps,
    id,
    'aria-invalid': Boolean(error),
    'aria-describedby': message ? `${id}-message` : undefined,
  };
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children ? <select {...shared}>{children}</select> : <input {...shared} />}
      {message && (
        <p id={`${id}-message`} className={error ? 'field-error' : 'field-hint'}>
          {message}
        </p>
      )}
    </div>
  );
}

// Labelled form control with an inline error message wired up via
// aria-describedby / aria-invalid.
export default function Field({ id, label, error, optional = false, as = 'input', children, ...rest }) {
  const errorId = `${id}-error`;
  const common = {
    id,
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': error ? errorId : undefined,
    ...rest,
  };
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {optional && <span className="optional"> (optional)</span>}
      </label>
      {as === 'textarea' ? (
        <textarea {...common} />
      ) : as === 'select' ? (
        <select {...common}>{children}</select>
      ) : (
        <input {...common} />
      )}
      {error && (
        <p className="field-error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * A labelled input with an optional hint and error message,
 * wired up with the right accessibility attributes.
 */
export default function FormField({ id, label, error, hint, children, ...inputProps }) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;

  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children ?? (
        <input
          id={id}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={`field ${error ? 'border-chili' : ''}`}
          {...inputProps}
        />
      )}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-chili">
          {error}
        </p>
      )}
    </div>
  );
}

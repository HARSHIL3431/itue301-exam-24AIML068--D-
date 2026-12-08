export default function Input({
  label,
  id,
  error,
  rightElement,
  className = '',
  ...rest
}) {
  const inputId = id || rest.name;
  return (
    <div className="form-group">
      {label && (
        <label className="form-label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <div className={rightElement ? 'password-wrapper' : undefined}>
        <input
          id={inputId}
          className={`form-control ${error ? 'input-error' : ''} ${className}`.trim()}
          {...rest}
        />
        {rightElement}
      </div>
      {error && <span className="field-error-text">{error}</span>}
    </div>
  );
}

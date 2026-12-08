export default function Select({
  label,
  id,
  options = [],
  placeholder,
  error,
  className = '',
  ...rest
}) {
  const selectId = id || rest.name;
  return (
    <div className="form-group">
      {label && (
        <label className="form-label" htmlFor={selectId}>
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`form-control ${error ? 'input-error' : ''} ${className}`.trim()}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <span className="field-error-text">{error}</span>}
    </div>
  );
}

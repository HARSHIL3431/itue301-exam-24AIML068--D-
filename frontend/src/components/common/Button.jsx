export default function Button({
  children,
  variant = 'primary',
  size = '',
  type = 'button',
  className = '',
  ...rest
}) {
  const sizeClass = size === 'sm' ? 'btn-sm' : '';
  return (
    <button
      type={type}
      className={`btn btn-${variant} ${sizeClass} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}

export default function EmptyState({ title = 'No records found', description, action }) {
  return (
    <div className="empty-state card">
      <h3>{title}</h3>
      {description && <p className="page-subtitle" style={{ marginTop: '0.4rem' }}>{description}</p>}
      {action && <div style={{ marginTop: '1rem' }}>{action}</div>}
    </div>
  );
}

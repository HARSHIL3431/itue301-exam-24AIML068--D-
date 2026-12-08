import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="empty-state card" style={{ maxWidth: '520px', margin: '2rem auto' }}>
      <h1 className="page-title">404 — Page Not Found</h1>
      <p className="page-subtitle" style={{ margin: '0.75rem 0 1.25rem' }}>
        The page you requested does not exist on SwiftParcel.
      </p>
      <Link to="/" className="btn btn-primary">
        Return Home
      </Link>
    </div>
  );
}

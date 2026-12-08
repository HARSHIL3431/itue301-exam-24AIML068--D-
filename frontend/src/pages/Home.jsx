import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Button from '../components/common/Button';

export default function Home() {
  const [trackingId, setTrackingId] = useState('');
  const [trackError, setTrackError] = useState('');
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  function handleTrackSubmit(e) {
    e.preventDefault();
    const trimmed = trackingId.trim().toUpperCase();
    if (!trimmed) {
      setTrackError('Please enter a tracking ID (e.g., SP-...)');
      return;
    }
    setTrackError('');
    navigate(`/track?trackingId=${encodeURIComponent(trimmed)}`);
  }

  const primaryCtaPath = isAuthenticated
    ? user?.role === 'agent'
      ? '/agent'
      : '/book'
    : '/login';

  return (
    <div>
      <section className="hero">
        <h1>Fast, Reliable Courier Booking &amp; Live Tracking</h1>
        <p>
          SwiftParcel connects major courier hubs across India with transparent pricing,
          instant tracking IDs, and real-time shipment status updates from booking to doorstep delivery.
        </p>

        <form onSubmit={handleTrackSubmit} style={{ marginBottom: '1.25rem', maxWidth: '520px' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <input
              type="text"
              className="form-control"
              placeholder="Enter Tracking ID (e.g., SP-...)"
              value={trackingId}
              onChange={(e) => setTrackingId(e.target.value)}
              aria-label="Tracking ID"
              style={{ flex: 1, minWidth: '220px' }}
            />
            <Button type="submit" variant="accent">
              Track Parcel
            </Button>
          </div>
          {trackError && (
            <p style={{ color: '#fecaca', fontSize: '0.85rem', marginTop: '0.4rem' }}>{trackError}</p>
          )}
        </form>

        <div className="hero-actions">
          <Link to={primaryCtaPath} className="btn btn-outline" style={{ backgroundColor: '#ffffff', color: 'var(--color-primary)' }}>
            {user?.role === 'agent' ? 'Open Agent Panel' : 'Book a Parcel'}
          </Link>
          {!isAuthenticated && (
            <Link to="/register" className="btn btn-outline" style={{ color: '#ffffff', borderColor: 'rgba(255,255,255,0.5)' }}>
              Create Customer Account
            </Link>
          )}
        </div>
      </section>

      <section className="highlights-grid" aria-label="Service highlights">
        <div className="card">
          <h3>Standard &amp; Express Tiers</h3>
          <p className="page-subtitle">
            Flexible delivery speeds calculated transparently by parcel weight and service tier.
          </p>
        </div>
        <div className="card">
          <h3>Hub-to-Hub Network</h3>
          <p className="page-subtitle">
            Seamless routing across Ahmedabad, Mumbai, and Delhi regional logistics hubs.
          </p>
        </div>
        <div className="card">
          <h3>4-Stage Shipment Tracking</h3>
          <p className="page-subtitle">
            Follow every parcel from Booked to In Transit, Out for Delivery, and Delivered.
          </p>
        </div>
      </section>
    </div>
  );
}

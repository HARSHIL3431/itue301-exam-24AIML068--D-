import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { parcelService } from '../services/api';
import { getApiErrorMessage } from '../utils/apiError';
import DashboardLayout from '../components/layout/DashboardLayout';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import ParcelCard from '../components/parcels/ParcelCard';

export default function Dashboard() {
  const { user } = useAuth();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadParcels() {
      setLoading(true);
      setError('');
      try {
        const res = await parcelService.getMyParcels();
        if (active) {
          setParcels(res.data || []);
        }
      } catch (err) {
        if (active) {
          setError(
            getApiErrorMessage(err, 'Unable to load parcel summary from backend API right now.')
          );
          setParcels([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadParcels();
    return () => {
      active = false;
    };
  }, []);

  const totalParcels = parcels.length;
  const activeParcels = parcels.filter((p) =>
    ['Booked', 'In Transit', 'Out for Delivery'].includes(p.status)
  ).length;
  const deliveredParcels = parcels.filter((p) => p.status === 'Delivered').length;

  return (
    <DashboardLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome, {user?.name}</h1>
          <p className="page-subtitle">
            {user?.email} &bull; Account Role: {user?.role}
          </p>
        </div>
        <Link to="/book" className="btn btn-accent">
          + Book New Parcel
        </Link>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Parcels</div>
          <div className="stat-value">{loading ? '—' : totalParcels}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Shipments</div>
          <div className="stat-value">{loading ? '—' : activeParcels}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Delivered</div>
          <div className="stat-value">{loading ? '—' : deliveredParcels}</div>
        </div>
      </div>

      <h2 style={{ fontSize: '1.2rem', marginBottom: '0.85rem' }}>Recent Parcels</h2>
      {loading && <LoadingSpinner label="Loading recent parcels..." />}
      {!loading && error && <ErrorMessage message={error} />}
      {!loading && !error && parcels.length === 0 && (
        <EmptyState
          title="No parcels booked yet"
          description="Book your first parcel to generate a tracking ID and see live updates here."
          action={
            <Link to="/book" className="btn btn-primary">
              Book Parcel
            </Link>
          }
        />
      )}
      {!loading && !error && parcels.length > 0 && (
        <div className="cards-grid">
          {parcels.slice(0, 4).map((parcel) => (
            <ParcelCard key={parcel._id} parcel={parcel} />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

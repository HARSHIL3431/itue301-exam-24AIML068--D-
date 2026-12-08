import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { parcelService } from '../services/api';
import { PARCEL_STATUSES } from '../utils/pricing';
import DashboardLayout from '../components/layout/DashboardLayout';
import ParcelCard from '../components/parcels/ParcelCard';
import Button from '../components/common/Button';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';

const FILTER_OPTIONS = ['All', ...PARCEL_STATUSES];

export default function MyParcels() {
  const [statusFilter, setStatusFilter] = useState('All');
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const fetchParcels = useCallback(async (filter) => {
    setLoading(true);
    setError('');
    try {
      const res = await parcelService.getMyParcels(filter);
      setParcels(res.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to fetch parcels from backend API.'
      );
      setParcels([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchParcels(statusFilter);
  }, [statusFilter, fetchParcels]);

  async function handleCancel(parcelId) {
    setActionMessage('');
    setError('');
    try {
      await parcelService.cancelParcel(parcelId);
      setActionMessage('Parcel cancelled successfully.');
      fetchParcels(statusFilter);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel parcel.');
    }
  }

  return (
    <DashboardLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Parcels</h1>
          <p className="page-subtitle">View, filter, and cancel eligible booked shipments.</p>
        </div>
        <Link to="/book" className="btn btn-accent">
          + Book Parcel
        </Link>
      </div>

      <div className="filter-bar" role="group" aria-label="Filter parcels by status">
        {FILTER_OPTIONS.map((status) => (
          <Button
            key={status}
            size="sm"
            variant={statusFilter === status ? 'primary' : 'outline'}
            onClick={() => setStatusFilter(status)}
          >
            {status}
          </Button>
        ))}
      </div>

      {actionMessage && (
        <div className="alert alert-success" style={{ marginBottom: '1rem' }}>
          {actionMessage}
        </div>
      )}
      {error && (
        <div style={{ marginBottom: '1rem' }}>
          <ErrorMessage message={error} />
        </div>
      )}

      {loading && <LoadingSpinner label="Loading your parcels..." />}

      {!loading && !error && parcels.length === 0 && (
        <EmptyState
          title="No parcels match this view"
          description={
            statusFilter === 'All'
              ? 'You have not booked any parcels yet.'
              : `No parcels found with status "${statusFilter}".`
          }
          action={
            <Link to="/book" className="btn btn-primary">
              Book a Parcel
            </Link>
          }
        />
      )}

      {!loading && parcels.length > 0 && (
        <div className="cards-grid">
          {parcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              parcel={parcel}
              onCancel={handleCancel}
              actionSlot={
                <Link
                  to={`/track?trackingId=${encodeURIComponent(parcel.trackingId)}`}
                  className="btn btn-outline btn-sm"
                >
                  Track
                </Link>
              }
            />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

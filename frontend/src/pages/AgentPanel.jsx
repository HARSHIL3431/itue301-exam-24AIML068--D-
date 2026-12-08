import { useCallback, useEffect, useState } from 'react';
import { parcelService } from '../services/api';
import { NEXT_STATUS_MAP, PARCEL_STATUSES } from '../utils/pricing';
import DashboardLayout from '../components/layout/DashboardLayout';
import ParcelTable from '../components/parcels/ParcelTable';
import Button from '../components/common/Button';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';

const FILTER_OPTIONS = ['All', ...PARCEL_STATUSES];

export default function AgentPanel() {
  const [statusFilter, setStatusFilter] = useState('All');
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  const fetchAllParcels = useCallback(async (filter) => {
    setLoading(true);
    setError('');
    try {
      const res = await parcelService.getAllParcels(filter);
      setParcels(res.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to load parcels. Agent authentication and backend connection required.'
      );
      setParcels([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllParcels(statusFilter);
  }, [statusFilter, fetchAllParcels]);

  async function handleAdvanceStatus(parcel) {
    const nextStatus = NEXT_STATUS_MAP[parcel.status];
    if (!nextStatus) return;

    setUpdatingId(parcel._id);
    setError('');
    try {
      await parcelService.updateParcelStatus(parcel._id, nextStatus);
      await fetchAllParcels(statusFilter);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update parcel status.');
    } finally {
      setUpdatingId('');
    }
  }

  return (
    <DashboardLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Agent Operations Panel</h1>
          <p className="page-subtitle">
            Advance active shipments one step at a time: Booked &rarr; In Transit &rarr; Out for Delivery &rarr; Delivered.
          </p>
        </div>
      </div>

      <div className="filter-bar">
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

      {error && (
        <div style={{ marginBottom: '1rem' }}>
          <ErrorMessage message={error} />
        </div>
      )}

      {loading && <LoadingSpinner label="Loading shipments..." />}

      {!loading && !error && parcels.length === 0 && (
        <EmptyState
          title="No parcels available"
          description="Shipments booked by customers will appear here for status updates."
        />
      )}

      {!loading && parcels.length > 0 && (
        <ParcelTable
          parcels={parcels}
          renderActions={(parcel) => {
            const nextStatus = NEXT_STATUS_MAP[parcel.status];
            if (!nextStatus) {
              return <span style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>Finalized</span>;
            }
            return (
              <Button
                size="sm"
                variant="primary"
                disabled={updatingId === parcel._id}
                onClick={() => handleAdvanceStatus(parcel)}
              >
                {updatingId === parcel._id ? 'Updating...' : `Mark ${nextStatus}`}
              </Button>
            );
          }}
        />
      )}
    </DashboardLayout>
  );
}

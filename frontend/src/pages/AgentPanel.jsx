import { useCallback, useEffect, useState } from 'react';
import { parcelService } from '../services/api';
import { NEXT_STATUS_MAP, PARCEL_STATUSES } from '../utils/pricing';
import { getApiErrorMessage } from '../utils/apiError';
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
  const [actionMessage, setActionMessage] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  const fetchAllParcels = useCallback(async (filter) => {
    setLoading(true);
    setError('');
    try {
      const res = await parcelService.getAllParcels(filter);
      setParcels(res.data || []);
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          'Unable to load parcels. Agent authentication and backend connection required.'
        )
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
    setActionMessage('');
    try {
      await parcelService.updateParcelStatus(parcel._id, nextStatus);
      setActionMessage(`Updated ${parcel.trackingId} to "${nextStatus}".`);
      await fetchAllParcels(statusFilter);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update parcel status.'));
    } finally {
      setUpdatingId('');
    }
  }

  const totalCount = parcels.length;
  const activeCount = parcels.filter((p) =>
    ['Booked', 'In Transit', 'Out for Delivery'].includes(p.status)
  ).length;
  const deliveredCount = parcels.filter((p) => p.status === 'Delivered').length;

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

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Listed Shipments</div>
          <div className="stat-value">{loading ? '—' : totalCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{loading ? '—' : activeCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Delivered</div>
          <div className="stat-value">{loading ? '—' : deliveredCount}</div>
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
              return (
                <span style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
                  Finalized
                </span>
              );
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

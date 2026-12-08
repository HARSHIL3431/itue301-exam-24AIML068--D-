import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { parcelService } from '../services/api';
import { formatCurrency, formatDate } from '../utils/pricing';
import { getApiErrorMessage } from '../utils/apiError';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import StatusBadge from '../components/common/StatusBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';

export default function TrackParcel() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialId = searchParams.get('trackingId') || '';

  const [trackingInput, setTrackingInput] = useState(initialId);
  const [parcel, setParcel] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const lookupParcel = useCallback(async (id) => {
    const cleanId = id.trim().toUpperCase();
    if (!cleanId) return;

    setLoading(true);
    setError('');
    setParcel(null);
    try {
      const res = await parcelService.trackParcel(cleanId);
      setParcel(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to fetch parcel tracking details.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialId) {
      lookupParcel(initialId);
    }
  }, [initialId, lookupParcel]);

  function handleSubmit(e) {
    e.preventDefault();
    const cleanId = trackingInput.trim().toUpperCase();
    if (!cleanId) {
      setError('Please enter a valid tracking ID.');
      return;
    }
    setSearchParams({ trackingId: cleanId });
    lookupParcel(cleanId);
  }

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Track Your Parcel</h1>
          <p className="page-subtitle">
            Enter your SwiftParcel tracking ID to view live shipment status.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '220px' }}>
            <Input
              label="Tracking ID"
              name="trackingId"
              value={trackingInput}
              onChange={(e) => setTrackingInput(e.target.value)}
              placeholder="e.g., SP-MXEGT6ND-EE1223"
              required
            />
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? 'Searching...' : 'Search'}
          </Button>
        </div>
      </form>

      {loading && <LoadingSpinner label="Searching parcel status..." />}
      {!loading && error && <ErrorMessage message={error} />}

      {!loading && parcel && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h2>{parcel.trackingId}</h2>
            <StatusBadge status={parcel.status} />
          </div>

          <div className="form-grid-2" style={{ fontSize: '0.95rem' }}>
            <div>
              <p>
                <strong>Recipient:</strong> {parcel.recipientName}
              </p>
              <p>
                <strong>Service Type:</strong> {parcel.serviceType}
              </p>
              <p>
                <strong>Weight:</strong> {parcel.weightKg} kg
              </p>
              <p>
                <strong>Charge:</strong> {formatCurrency(parcel.charge)}
              </p>
            </div>
            <div>
              <p>
                <strong>Origin Hub:</strong> {parcel.originHub?.name} ({parcel.originHub?.code})
              </p>
              <p>
                <strong>Destination Hub:</strong> {parcel.destinationHub?.name} (
                {parcel.destinationHub?.code})
              </p>
              <p>
                <strong>Booked On:</strong> {formatDate(parcel.createdAt)}
              </p>
              <p>
                <strong>Last Updated:</strong> {formatDate(parcel.updatedAt)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

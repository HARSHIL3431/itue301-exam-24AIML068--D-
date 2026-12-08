import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';
import { formatCurrency, formatDate } from '../../utils/pricing';

export default function ParcelCard({ parcel, onCancel, actionSlot }) {
  const originLabel = parcel.originHub?.name
    ? `${parcel.originHub.name} (${parcel.originHub.code || ''})`
    : 'Origin Hub';
  const destLabel = parcel.destinationHub?.name
    ? `${parcel.destinationHub.name} (${parcel.destinationHub.code || ''})`
    : 'Destination Hub';

  return (
    <article className="card" data-testid="parcel-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
        <strong>{parcel.trackingId}</strong>
        <StatusBadge status={parcel.status} />
      </div>

      <div style={{ fontSize: '0.92rem', display: 'grid', gap: '0.35rem' }}>
        <p>
          <strong>Recipient:</strong> {parcel.recipientName} ({parcel.recipientPhone})
        </p>
        <p>
          <strong>Route:</strong> {originLabel} &rarr; {destLabel}
        </p>
        <p>
          <strong>Service:</strong> {parcel.serviceType} &bull; <strong>Weight:</strong> {parcel.weightKg} kg
        </p>
        <p>
          <strong>Charge:</strong> {formatCurrency(parcel.charge)} &bull; <strong>Booked:</strong>{' '}
          {formatDate(parcel.createdAt)}
        </p>
      </div>

      {(onCancel || actionSlot) && (
        <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {onCancel && parcel.status === 'Booked' && (
            <Button variant="danger" size="sm" onClick={() => onCancel(parcel._id)}>
              Cancel Parcel
            </Button>
          )}
          {actionSlot}
        </div>
      )}
    </article>
  );
}

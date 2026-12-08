import StatusBadge from '../common/StatusBadge';
import { formatCurrency, formatDate } from '../../utils/pricing';

export default function ParcelTable({ parcels = [], renderActions }) {
  return (
    <div className="card table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            <th>Tracking ID</th>
            <th>Recipient</th>
            <th>Origin &rarr; Destination</th>
            <th>Weight</th>
            <th>Service</th>
            <th>Charge</th>
            <th>Status</th>
            <th>Date</th>
            {renderActions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {parcels.map((parcel) => (
            <tr key={parcel._id || parcel.trackingId}>
              <td>
                <strong>{parcel.trackingId}</strong>
              </td>
              <td>
                {parcel.recipientName}
                {parcel.customer?.name && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                    Customer: {parcel.customer.name}
                  </div>
                )}
              </td>
              <td>
                {parcel.originHub?.code || parcel.originHub?.name || '—'} &rarr;{' '}
                {parcel.destinationHub?.code || parcel.destinationHub?.name || '—'}
              </td>
              <td>{parcel.weightKg} kg</td>
              <td>{parcel.serviceType}</td>
              <td>{formatCurrency(parcel.charge)}</td>
              <td>
                <StatusBadge status={parcel.status} />
              </td>
              <td>{formatDate(parcel.createdAt)}</td>
              {renderActions && <td>{renderActions(parcel)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

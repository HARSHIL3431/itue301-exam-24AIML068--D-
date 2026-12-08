const STATUS_CLASS_MAP = {
  Booked: 'badge-booked',
  'In Transit': 'badge-transit',
  'Out for Delivery': 'badge-delivery',
  Delivered: 'badge-delivered',
  Cancelled: 'badge-cancelled',
};

export default function StatusBadge({ status }) {
  const badgeClass = STATUS_CLASS_MAP[status] || 'badge-booked';
  return <span className={`badge ${badgeClass}`}>{status || 'Unknown'}</span>;
}

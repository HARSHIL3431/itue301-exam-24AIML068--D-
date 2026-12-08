export const PARCEL_STATUSES = [
  'Booked',
  'In Transit',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export const NEXT_STATUS_MAP = {
  Booked: 'In Transit',
  'In Transit': 'Out for Delivery',
  'Out for Delivery': 'Delivered',
};

/**
 * Client-side estimate matching the backend pricing formula for UI preview only.
 * Authoritative charges are always calculated independently on the backend.
 */
export function estimateParcelCharge(weightKg, serviceType = 'Standard') {
  const weight = Number(weightKg);
  if (!Number.isFinite(weight) || weight <= 0) {
    return 0;
  }
  const base = 50 + 20 * weight;
  const total = serviceType === 'Express' ? base * 1.5 : base;
  return Math.round(total * 100) / 100;
}

export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return `₹${num.toFixed(2)}`;
}

export function formatDate(dateString) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

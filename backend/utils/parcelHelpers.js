const NEXT_PARCEL_STATUS = {
  Booked: 'In Transit',
  'In Transit': 'Out for Delivery',
  'Out for Delivery': 'Delivered',
};

/**
 * Calculates parcel charge independently on the backend.
 * Standard: 50 + (20 * weightKg)
 * Express:  (50 + (20 * weightKg)) * 1.5
 */
function calculateParcelCharge(weightKg, serviceType) {
  const weight = Number(weightKg);
  if (!Number.isFinite(weight) || weight < 0.1) {
    throw new Error('Weight must be a valid number of at least 0.1 kg');
  }

  const baseCharge = 50 + 20 * weight;
  if (serviceType === 'Express') {
    return Math.round(baseCharge * 1.5 * 100) / 100;
  }
  if (serviceType === 'Standard') {
    return Math.round(baseCharge * 100) / 100;
  }

  throw new Error('Service type must be Standard or Express');
}

function getNextAllowedStatus(currentStatus) {
  return NEXT_PARCEL_STATUS[currentStatus] || null;
}

module.exports = {
  NEXT_PARCEL_STATUS,
  calculateParcelCharge,
  getNextAllowedStatus,
};

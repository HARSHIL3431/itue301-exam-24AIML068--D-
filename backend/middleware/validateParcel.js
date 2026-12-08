const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

function validateParcel(req, res, next) {
  const {
    originHub,
    destinationHub,
    recipientName,
    recipientPhone,
    deliveryAddress,
    weightKg,
    serviceType,
  } = req.body;

  const errors = [];

  if (!originHub || !mongoose.Types.ObjectId.isValid(originHub)) {
    errors.push('Valid originHub ID is required');
  }
  if (!destinationHub || !mongoose.Types.ObjectId.isValid(destinationHub)) {
    errors.push('Valid destinationHub ID is required');
  }
  if (originHub && destinationHub && String(originHub) === String(destinationHub)) {
    errors.push('Origin hub and destination hub must be different');
  }
  if (!recipientName || typeof recipientName !== 'string' || recipientName.trim().length < 2) {
    errors.push('Recipient name is required (min 2 characters)');
  }
  if (!recipientPhone || !/^[0-9+\-\s]{7,15}$/.test(String(recipientPhone).trim())) {
    errors.push('Valid recipient phone number is required');
  }
  if (!deliveryAddress || typeof deliveryAddress !== 'string' || deliveryAddress.trim().length < 5) {
    errors.push('Delivery address is required (min 5 characters)');
  }

  const numericWeight = Number(weightKg);
  if (!Number.isFinite(numericWeight) || numericWeight < 0.1 || numericWeight > 1000) {
    errors.push('weightKg must be a number between 0.1 and 1000');
  }

  if (!['Standard', 'Express'].includes(serviceType)) {
    errors.push('serviceType must be Standard or Express');
  }

  if (errors.length > 0) {
    return next(new AppError(errors.join('; '), 400));
  }

  next();
}

module.exports = validateParcel;

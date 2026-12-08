const crypto = require('crypto');
const mongoose = require('mongoose');

const PARCEL_STATUSES = ['Booked', 'In Transit', 'Out for Delivery', 'Delivered', 'Cancelled'];
const SERVICE_TYPES = ['Standard', 'Express'];

function generateTrackingId() {
  const timePart = Date.now().toString(36).toUpperCase();
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SP-${timePart}-${randomPart}`;
}

const parcelSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: [true, 'Tracking ID is required'],
      unique: true,
      uppercase: true,
      trim: true,
      default: generateTrackingId,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer reference is required'],
    },
    originHub: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hub',
      required: [true, 'Origin hub reference is required'],
    },
    destinationHub: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hub',
      required: [true, 'Destination hub reference is required'],
    },
    recipientName: {
      type: String,
      required: [true, 'Recipient name is required'],
      trim: true,
      maxlength: [100, 'Recipient name cannot exceed 100 characters'],
    },
    recipientPhone: {
      type: String,
      required: [true, 'Recipient phone is required'],
      trim: true,
      match: [/^[0-9+\-\s]{7,15}$/, 'Please provide a valid recipient phone number'],
    },
    deliveryAddress: {
      type: String,
      required: [true, 'Delivery address is required'],
      trim: true,
      maxlength: [300, 'Delivery address cannot exceed 300 characters'],
    },
    weightKg: {
      type: Number,
      required: [true, 'Parcel weight in kg is required'],
      min: [0.1, 'Weight must be at least 0.1 kg'],
      max: [1000, 'Weight cannot exceed 1000 kg'],
    },
    serviceType: {
      type: String,
      required: [true, 'Service type is required'],
      enum: {
        values: SERVICE_TYPES,
        message: 'Service type must be Standard or Express',
      },
      default: 'Standard',
    },
    charge: {
      type: Number,
      required: [true, 'Parcel charge is required'],
      min: [0, 'Charge cannot be negative'],
    },
    status: {
      type: String,
      enum: {
        values: PARCEL_STATUSES,
        message: 'Invalid parcel status',
      },
      default: 'Booked',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to optimize customer parcel queries filtered by status and sorted by creation date
parcelSchema.index({ customer: 1, status: 1, createdAt: -1 });

parcelSchema.statics.PARCEL_STATUSES = PARCEL_STATUSES;
parcelSchema.statics.SERVICE_TYPES = SERVICE_TYPES;

module.exports = mongoose.model('Parcel', parcelSchema);

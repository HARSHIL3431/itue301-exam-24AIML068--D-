const mongoose = require('mongoose');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const AppError = require('../utils/AppError');
const { calculateParcelCharge, getNextAllowedStatus } = require('../utils/parcelHelpers');
const { getOrLoad, invalidate, sendCached } = require('../services/responseCache');
const { notifyParcelBookedAfterResponse } = require('../events/notificationEmitter');

async function createParcel(req, res, next) {
  try {
    const {
      originHub,
      destinationHub,
      recipientName,
      recipientPhone,
      deliveryAddress,
      weightKg,
      serviceType,
    } = req.body;

    const [origin, destination] = await Promise.all([
      Hub.findById(originHub),
      Hub.findById(destinationHub),
    ]);

    if (!origin || !origin.isActive) {
      return next(new AppError('Origin hub not found or inactive', 400));
    }
    if (!destination || !destination.isActive) {
      return next(new AppError('Destination hub not found or inactive', 400));
    }

    const weight = Number(weightKg);
    const charge = calculateParcelCharge(weight, serviceType);

    const parcel = await Parcel.create({
      customer: req.user._id,
      originHub: origin._id,
      destinationHub: destination._id,
      recipientName: recipientName.trim(),
      recipientPhone: String(recipientPhone).trim(),
      deliveryAddress: deliveryAddress.trim(),
      weightKg: weight,
      serviceType,
      charge,
      status: 'Booked',
    });

    await parcel.populate([
      { path: 'originHub', select: 'name code city' },
      { path: 'destinationHub', select: 'name code city' },
    ]);

    invalidate('parcels:');
    notifyParcelBookedAfterResponse(res, parcel);
    console.log(`Parcel saved successfully: ${parcel.trackingId}`);

    res.status(201).json({
      success: true,
      message: 'Parcel booked successfully',
      data: parcel,
    });
  } catch (error) {
    next(error);
  }
}

async function getMyParcels(req, res, next) {
  try {
    const filter = { customer: req.user._id };

    if (req.query.status) {
      if (!Parcel.PARCEL_STATUSES.includes(req.query.status)) {
        return next(new AppError('Invalid parcel status filter', 400));
      }
      filter.status = req.query.status;
    }

    const key = `parcels:customer:${req.user._id}:${req.query.status || 'all'}`;
    const result = await getOrLoad(key, async () => ({
      success: true,
      message: 'Parcels fetched successfully',
      data: await Parcel.find(filter)
        .populate('originHub', 'name code city')
        .populate('destinationHub', 'name code city')
        .sort({ createdAt: -1 })
        .lean(),
    }));
    sendCached(res, result, { body: result.value });
  } catch (error) {
    next(error);
  }
}

async function getAllParcels(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) {
      if (!Parcel.PARCEL_STATUSES.includes(req.query.status)) {
        return next(new AppError('Invalid parcel status filter', 400));
      }
      filter.status = req.query.status;
    }

    const key = `parcels:agent:${req.query.status || 'all'}`;
    const result = await getOrLoad(key, async () => ({
      success: true,
      message: 'All parcels fetched successfully',
      data: await Parcel.find(filter)
        .populate('customer', 'name email')
        .populate('originHub', 'name code city')
        .populate('destinationHub', 'name code city')
        .sort({ createdAt: -1 })
        .lean(),
    }));
    sendCached(res, result, { body: result.value });
  } catch (error) {
    next(error);
  }
}

async function trackParcel(req, res, next) {
  try {
    const trackingId = String(req.params.trackingId || '').trim().toUpperCase();
    if (!trackingId) {
      return next(new AppError('Tracking ID is required', 400));
    }

    const result = await getOrLoad(`parcels:tracking:${trackingId}`, async () => {
      const parcel = await Parcel.findOne({ trackingId })
        .populate('originHub', 'name code city')
        .populate('destinationHub', 'name code city')
        .lean();

      if (!parcel) throw new AppError('Parcel not found', 404);
      return {
        success: true,
        message: 'Parcel tracking details fetched successfully',
        data: {
          trackingId: parcel.trackingId,
          status: parcel.status,
          serviceType: parcel.serviceType,
          weightKg: parcel.weightKg,
          charge: parcel.charge,
          recipientName: parcel.recipientName,
          originHub: parcel.originHub,
          destinationHub: parcel.destinationHub,
          createdAt: parcel.createdAt,
          updatedAt: parcel.updatedAt,
        },
      };
    });

    sendCached(res, result, { body: result.value });
  } catch (error) {
    next(error);
  }
}

async function cancelParcel(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid parcel ID', 400));
    }

    const parcel = await Parcel.findById(id);
    if (!parcel) {
      return next(new AppError('Parcel not found', 404));
    }

    if (String(parcel.customer) !== String(req.user._id)) {
      return next(new AppError('You are not authorized to cancel this parcel', 403));
    }

    if (parcel.status !== 'Booked') {
      return next(new AppError('Only booked parcels can be cancelled', 400));
    }

    parcel.status = 'Cancelled';
    await parcel.save();
    invalidate('parcels:');

    await parcel.populate([
      { path: 'originHub', select: 'name code city' },
      { path: 'destinationHub', select: 'name code city' },
    ]);

    res.status(200).json({
      success: true,
      message: 'Parcel cancelled successfully',
      data: parcel,
    });
  } catch (error) {
    next(error);
  }
}

async function updateParcelStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid parcel ID', 400));
    }

    if (!status || !Parcel.PARCEL_STATUSES.includes(status)) {
      return next(new AppError('Valid target status is required', 400));
    }

    const parcel = await Parcel.findById(id);
    if (!parcel) {
      return next(new AppError('Parcel not found', 404));
    }

    const expectedNext = getNextAllowedStatus(parcel.status);
    if (!expectedNext || status !== expectedNext) {
      return next(
        new AppError(
          `Invalid status transition from "${parcel.status}" to "${status}".${
            expectedNext ? ` Expected next status: "${expectedNext}".` : ''
          }`,
          400
        )
      );
    }

    parcel.status = expectedNext;
    await parcel.save();
    invalidate('parcels:');

    await parcel.populate([
      { path: 'customer', select: 'name email' },
      { path: 'originHub', select: 'name code city' },
      { path: 'destinationHub', select: 'name code city' },
    ]);

    res.status(200).json({
      success: true,
      message: 'Parcel status updated successfully',
      data: parcel,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createParcel,
  getMyParcels,
  getAllParcels,
  trackParcel,
  cancelParcel,
  updateParcelStatus,
};

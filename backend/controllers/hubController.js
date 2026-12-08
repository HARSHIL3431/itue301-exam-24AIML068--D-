const mongoose = require('mongoose');
const Hub = require('../models/Hub');
const AppError = require('../utils/AppError');
const { getOrLoad, invalidate, sendCached } = require('../services/responseCache');

async function getHubs(req, res, next) {
  try {
    const filter = req.query.includeInactive === 'true' ? {} : { isActive: true };
    const key = `hubs:${req.query.includeInactive === 'true' ? 'all' : 'active'}`;
    const result = await getOrLoad(key, async () => ({
      success: true,
      message: 'Hubs fetched successfully',
      data: await Hub.find(filter).sort({ name: 1 }),
    }));
    sendCached(res, result, { body: result.value });
  } catch (error) {
    next(error);
  }
}

async function updateHub(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid hub ID', 400));
    }

    const allowedFields = ['name', 'city', 'state', 'address', 'isActive'];
    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return next(new AppError('Provide at least one valid hub field to update', 400));
    }

    const updatedHub = await Hub.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!updatedHub) {
      return next(new AppError('Hub not found', 404));
    }

    invalidate('hubs:');
    invalidate('parcels:'); // Parcel responses contain populated hub details.

    res.status(200).json({
      success: true,
      message: 'Hub updated successfully',
      data: updatedHub,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getHubs,
  updateHub,
};

const express = require('express');
const {
  createParcel,
  getMyParcels,
  getAllParcels,
  trackParcel,
  cancelParcel,
  updateParcelStatus,
} = require('../controllers/parcelController');
const { authGuard, authorize } = require('../middleware/authMiddleware');
const validateParcel = require('../middleware/validateParcel');

const router = express.Router();

router.get('/track/:trackingId', trackParcel);
router.get('/my', authGuard, authorize('customer'), getMyParcels);
router.get('/', authGuard, authorize('agent'), getAllParcels);
router.post('/', authGuard, authorize('customer'), validateParcel, createParcel);
router.patch('/:id/cancel', authGuard, authorize('customer'), cancelParcel);
router.patch('/:id/status', authGuard, authorize('agent'), updateParcelStatus);

module.exports = router;

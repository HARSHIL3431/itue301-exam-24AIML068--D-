const express = require('express');
const { getHubs, updateHub } = require('../controllers/hubController');
const { authGuard, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', getHubs);
router.patch('/:id', authGuard, authorize('agent'), updateHub);

module.exports = router;

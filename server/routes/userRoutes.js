const express = require('express');
const router = express.Router();
const { updateOnlineStatus } = require('../controllers/userController');
const { protect, authorize } = require('../config/authMiddleware');

router.put('/status', protect, authorize('staff'), updateOnlineStatus);

module.exports = router;


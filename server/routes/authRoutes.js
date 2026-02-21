const express = require('express');
const router = express.Router();
const { login, register, sendCredentials, sendOTP, verifyOTP, addPaymentMethod, getPaymentMethods, removePaymentMethod } = require('../controllers/authController');
const { protect } = require('../config/authMiddleware');

router.post('/login', login);
router.post('/register', register);
router.post('/send-credentials', sendCredentials);
router.post('/send-otp', sendOTP);
router.post('/verify-otp', verifyOTP);

// Payment Methods
router.route('/payment-methods')
  .get(protect, getPaymentMethods)
  .post(protect, addPaymentMethod);

router.delete('/payment-methods/:id', protect, removePaymentMethod);

module.exports = router;

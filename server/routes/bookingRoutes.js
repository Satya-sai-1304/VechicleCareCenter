const express = require('express');
const router = express.Router();
const { getBookings, createBooking, updateBookingStatus, getUserBookings, assignBooking, respondToAssignment, updateBookingImage, getMerchantBookings } = require('../controllers/bookingController');
const { protect, authorize } = require('../config/authMiddleware');

router.use(protect);

router.route('/')
  .get(getBookings)
  .post(createBooking);

router.route('/user/:userId')
  .get(getUserBookings);

router.route('/merchant')
  .get(authorize('merchant'), getMerchantBookings);

router.route('/:id/status')
  .put(authorize('staff'), updateBookingStatus);

router.route('/:id/images')
  .put(updateBookingImage);

router.route('/:id/assign')
  .put(assignBooking);

router.route('/:id/respond')
  .put(respondToAssignment);

module.exports = router;

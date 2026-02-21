const Booking = require('../models/Booking');
const User = require('../models/User');
const ServiceCenter = require('../models/ServiceCenter');

const isMerchantAssignedToBooking = async (booking, userId) => {
  if (!booking || !userId) return false;
  const idStr = userId.toString();

  if (booking.assignedMerchantId) {
    return booking.assignedMerchantId.toString() === idStr;
  }

  if (booking.merchantId && booking.merchantId.toString() === idStr) {
    return true;
  }

  if (booking.assignedCenterId) {
    const center = await ServiceCenter.findById(booking.assignedCenterId).select('merchant');
    if (center && center.merchant && center.merchant.toString() === idStr) {
      return true;
    }
  }

  return false;
};

exports.getBookings = async (req, res) => {
  try {
    let query;
    if (req.user.role === 'admin') {
      query = Booking.find();
    } else if (req.user.role === 'customer') {
      query = Booking.find({ customer: req.user.id });
    } else if (req.user.role === 'staff') {
      query = Booking.find({ assignedStaffId: req.user.id });
    } else if (req.user.role === 'merchant') {
      query = Booking.find({
        $or: [
          { assignedMerchantId: req.user.id },
          { merchantId: req.user.id }
        ]
      });
    } else {
      query = Booking.find({ customer: req.user.id });
    }

    query = query
      .populate('customer', 'name email')
      .populate('assignedStaffId', 'name email')
      .populate('assignedTechnicianId', 'name email')
      .populate('assignedCenterId', 'name')
      .populate('merchantId', 'name')
      .populate('assignedMerchantId', 'name email');

    const bookings = await query;
    res.status(200).json({ success: true, count: bookings.length, data: bookings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getUserBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ customer: req.params.userId })
      .populate('assignedStaffId', 'name email')
      .populate('assignedTechnicianId', 'name email')
      .populate('assignedCenterId', 'name')
      .populate('merchantId', 'name');
    res.status(200).json({ success: true, count: bookings.length, data: bookings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const WORKFLOW_STATUSES = [
  'CREATED',
  'ASSIGNED_TO_STAFF',
  'STAFF_ACCEPTED',
  'VEHICLE_PICKED',
  'REACHED_MERCHANT',
  'HANDED_OVER_TO_MERCHANT',
  'WAITING_FOR_MERCHANT',
  'MERCHANT_ACCEPTED',
  'SERVICE_STARTED',
  'IN_PROGRESS',
  'SERVICE_COMPLETED',
  'READY_FOR_DELIVERY',
  'DELIVERED',
  'Closed',
  'REJECTED'
];

const VALID_TRANSITIONS = {
  staff: {
    ASSIGNED_TO_STAFF: 'STAFF_ACCEPTED',
    STAFF_ACCEPTED: 'VEHICLE_PICKED',
    VEHICLE_PICKED: 'REACHED_MERCHANT',
    REACHED_MERCHANT: 'HANDED_OVER_TO_MERCHANT'
  }
};

const LEGACY_TO_NORMALIZED_STATUS = {
  Created: 'CREATED',
  Assigned: 'ASSIGNED_TO_STAFF',
  Accepted: 'STAFF_ACCEPTED',
  'Vehicle Picked': 'VEHICLE_PICKED',
  'Reached Merchant': 'REACHED_MERCHANT',
  'Vehicle At Merchant': 'HANDED_OVER_TO_MERCHANT',
  'Service In Progress': 'IN_PROGRESS',
  Completed: 'DELIVERED'
};

const normalizeStatus = (status) => {
  if (!status) return status;
  return LEGACY_TO_NORMALIZED_STATUS[status] || status;
};

// @desc    Create a booking
// @route   POST /api/bookings
// @access  Private
exports.createBooking = async (req, res) => {
  try {
    req.body.customer = req.user.id;

    const pickup = req.body.pickupLocation || {};
    if (
      typeof pickup.latitude === 'number' &&
      typeof pickup.longitude === 'number' &&
      !req.body.customerLocation
    ) {
      req.body.customerLocation = {
        type: 'Point',
        coordinates: [pickup.longitude, pickup.latitude]
      };
    }

    const booking = await Booking.create({
      ...req.body,
      status: 'CREATED',
      trackingStep: 0,
      staffStatus: 'none',
      merchantStatus: 'Pending Acceptance',
      workflowStage: 'PICKUP'
    });
    res.status(201).json(booking);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMerchantBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      $or: [
        { assignedMerchantId: req.user.id },
        { merchantId: req.user.id }
      ]
    })
      .populate('customer', 'name email')
      .populate('assignedStaffId', 'name email')
      .populate('assignedTechnicianId', 'name email')
      .populate('assignedCenterId', 'name')
      .populate('merchantId', 'name')
      .populate('assignedMerchantId', 'name email');

    if (bookings.length > 0) {
      console.log('Booking merchantId:', bookings[0].merchantId);
      console.log('Booking assignedMerchantId:', bookings[0].assignedMerchantId);
      console.log('Logged merchant:', req.user.id);
    }

    res.status(200).json({ success: true, count: bookings.length, data: bookings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMerchantOrders = async (req, res) => {
  try {
    const merchantId = req.user && req.user.id ? req.user.id.toString() : null;

    if (!merchantId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const centers = await ServiceCenter.find({ merchant: merchantId }).select('_id');
    const centerIds = centers.map((c) => c._id);

    const baseConditions = [
      { assignedMerchantId: merchantId },
      { merchantId: merchantId },
      {
        assignedCenterId: { $in: centerIds },
        $or: [
          { assignedMerchantId: null },
          { assignedMerchantId: { $exists: false } }
        ]
      }
    ];

    const query = { $or: baseConditions };

    if (req.query.merchantStatus) {
      query.merchantStatus = req.query.merchantStatus;
    }

    const bookings = await Booking.find(query)
      .populate('customer', 'name email')
      .populate('assignedStaffId', 'name email')
      .populate('assignedTechnicianId', 'name email')
      .populate('assignedCenterId', 'name')
      .populate('merchantId', 'name')
      .populate('assignedMerchantId', 'name email');

    res.status(200).json({ success: true, count: bookings.length, data: bookings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update booking workflow status (staff only)
// @route   PUT /api/bookings/:id/status
// @access  Private/Staff
exports.updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const normalizedStatus = normalizeStatus(status);

    if (!normalizedStatus || !WORKFLOW_STATUSES.includes(normalizedStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid status value' });
    }

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const role = req.user && req.user.role;

    if (!role || !VALID_TRANSITIONS[role]) {
      return res.status(403).json({ success: false, message: 'User role is not allowed to update booking status' });
    }

    const currentStatusRaw = booking.status || 'CREATED';
    const currentStatus = normalizeStatus(currentStatusRaw) || 'CREATED';
    const allowedNextStatus = VALID_TRANSITIONS[role][currentStatus];

    if (!allowedNextStatus || allowedNextStatus !== normalizedStatus) {
      return res.status(400).json({ success: false, message: 'Invalid status transition for this role' });
    }

    const nextIndex = WORKFLOW_STATUSES.indexOf(normalizedStatus);

    let nextStatusValue = status;

    if (normalizedStatus === 'VEHICLE_PICKED') {
      booking.workflowStage = 'PICKUP';
    } else if (normalizedStatus === 'REACHED_MERCHANT') {
      booking.workflowStage = 'AT_MERCHANT';
    } else if (normalizedStatus === 'HANDED_OVER_TO_MERCHANT') {
      booking.workflowStage = 'AT_MERCHANT';
      booking.merchantStatus = 'Pending Acceptance';
      booking.staffStatus = 'completed';
      nextStatusValue = 'WAITING_FOR_MERCHANT';
    }

    booking.status = nextStatusValue;
    if (nextIndex !== -1) {
      booking.trackingStep = nextIndex;
    }
    booking.actionBy = req.user && req.user.id ? req.user.id : booking.actionBy;
    booking.updatedAt = new Date();
    const updatedBooking = await booking.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('bookingStatusUpdated', updatedBooking);

      if (normalizedStatus === 'HANDED_OVER_TO_MERCHANT') {
        const merchantId =
          (updatedBooking.assignedMerchantId && updatedBooking.assignedMerchantId.toString()) ||
          (updatedBooking.merchantId && updatedBooking.merchantId.toString());

        if (merchantId) {
          io.to(merchantId).emit('merchantBookingAssigned', updatedBooking);
        }
      }
    }

    res.status(200).json({ success: true, data: updatedBooking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update/add an image for a booking
// @route   PUT /api/bookings/:id/images
// @access  Private
exports.updateBookingImage = async (req, res) => {
  try {
    const { type, image } = req.body;
    const validTypes = ['before', 'after', 'pickup', 'inspection', 'service', 'delivery'];

    if (!type || !validTypes.includes(type)) {
      return res.status(400).json({ success: false, message: 'Invalid image type' });
    }
    if (!image || typeof image !== 'string') {
      return res.status(400).json({ success: false, message: 'Image data is required' });
    }

    const updates = {};
    updates[`images.${type}`] = image;
    updates.actionBy = req.user && req.user.id ? req.user.id : undefined;
    updates.updatedAt = new Date();

    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      updates,
      { returnDocument: "after", runValidators: true }
    );

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('bookingStatusUpdated', booking);
    }

    res.status(200).json({ success: true, data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.assignBooking = async (req, res) => {
  try {
    const updates = {};
    const {
      assignedStaffId: legacyStaffId,
      assignedCenterId: legacyCenterId,
      assignedTechnicianId: legacyTechnicianId,
      assignedMerchantId: legacyAssignedMerchantId,
      storeId,
      pickupDriverId,
      technicianId,
      merchantId: directMerchantId
    } = req.body;

    const effectiveStaffId =
      pickupDriverId !== undefined ? pickupDriverId : legacyStaffId;
    const effectiveCenterId =
      storeId !== undefined ? storeId : legacyCenterId;
    const effectiveTechnicianId =
      technicianId !== undefined ? technicianId : legacyTechnicianId;

    let effectiveAssignedMerchantId =
      directMerchantId !== undefined ? directMerchantId : legacyAssignedMerchantId;

    console.log('assignBooking request body:', req.body);

    if (effectiveStaffId !== undefined) {
      updates.assignedStaffId = effectiveStaffId || null;
      updates.staffStatus = effectiveStaffId ? 'pending' : 'none';
    }
    if (effectiveCenterId !== undefined) {
      updates.assignedCenterId = effectiveCenterId || null;
      updates.merchantStatus = effectiveCenterId ? 'Pending Acceptance' : 'Pending Acceptance';
      if (effectiveCenterId) {
        const center = await ServiceCenter.findById(effectiveCenterId).select('merchant');
        if (center && center.merchant) {
          updates.merchantId = center.merchant;
          if (!effectiveAssignedMerchantId) {
            effectiveAssignedMerchantId = center.merchant;
          }
        }
      }
    }
    if (effectiveTechnicianId !== undefined) {
      updates.assignedTechnicianId = effectiveTechnicianId || null;
    }
    if (effectiveAssignedMerchantId !== undefined) {
      updates.assignedMerchantId = effectiveAssignedMerchantId || null;
    }

    if (effectiveStaffId || effectiveCenterId || effectiveTechnicianId) {
      updates.status = 'Assigned';
      updates.trackingStep = WORKFLOW_STATUSES.indexOf('ASSIGNED_TO_STAFF');
    }

    updates.actionBy = req.user && req.user.id ? req.user.id : undefined;
    updates.updatedAt = new Date();

    console.log('assignBooking updates to apply:', updates);

    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      updates,
      { returnDocument: "after", runValidators: true }
    );

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    console.log('assignBooking updated booking:', booking);

    const io = req.app.get('io');
    if (io) {
      io.emit('bookingStatusUpdated', booking);
    }

    res.status(200).json({ success: true, data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Staff/Merchant responds to assignment
// @route   PUT /api/bookings/:id/respond
// @access  Private
exports.respondToAssignment = async (req, res) => {
  try {
    const { role, response } = req.body;
    const updates = {};

    if (role === 'staff') {
      updates.staffStatus = response;
    } else if (role === 'merchant') {
      updates.merchantStatus = response;
    } else {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }

    updates.actionBy = req.user && req.user.id ? req.user.id : undefined;
    updates.updatedAt = new Date();

    let booking = await Booking.findByIdAndUpdate(
      req.params.id,
      updates,
      { returnDocument: "after", runValidators: true }
    );

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.staffStatus === 'accepted') {
      booking = await Booking.findByIdAndUpdate(
        req.params.id,
        {
          status: 'Accepted',
          trackingStep: WORKFLOW_STATUSES.indexOf('STAFF_ACCEPTED'),
          actionBy: req.user && req.user.id ? req.user.id : booking.actionBy,
          updatedAt: new Date()
        },
        { returnDocument: "after" }
      );
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('bookingStatusUpdated', booking);
    }

    res.status(200).json({ success: true, data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.merchantAcceptBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('customer', 'name email')
      .populate('assignedStaffId', 'name email')
      .populate('assignedTechnicianId', 'name email')
      .populate('assignedCenterId', 'name')
      .populate('merchantId', 'name');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const merchantAssigned = await isMerchantAssignedToBooking(booking, req.user.id);

    if (!merchantAssigned) {
      return res.status(403).json({ success: false, message: 'Merchant is not assigned to this booking' });
    }

    if (booking.merchantStatus !== 'Pending Acceptance') {
      return res.status(400).json({ success: false, message: 'Booking is not awaiting merchant acceptance' });
    }

    booking.merchantStatus = 'Accepted';
    booking.actionBy = req.user && req.user.id ? req.user.id : booking.actionBy;
    booking.updatedAt = new Date();

    const acceptedIndex = WORKFLOW_STATUSES.indexOf('MERCHANT_ACCEPTED');
    if (acceptedIndex !== -1) {
      booking.trackingStep = acceptedIndex;
    }

    const updatedBooking = await booking.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('bookingStatusUpdated', updatedBooking);
    }

    res.status(200).json({ success: true, data: updatedBooking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.merchantStartBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('customer', 'name email')
      .populate('assignedStaffId', 'name email')
      .populate('assignedTechnicianId', 'name email')
      .populate('assignedCenterId', 'name')
      .populate('merchantId', 'name');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const merchantAssigned = await isMerchantAssignedToBooking(booking, req.user.id);

    if (!merchantAssigned) {
      return res.status(403).json({ success: false, message: 'Merchant is not assigned to this booking' });
    }

    if (booking.merchantStatus !== 'Accepted') {
      return res.status(400).json({ success: false, message: 'Booking is not in accepted state' });
    }

    booking.merchantStatus = 'In Progress';
    booking.actionBy = req.user && req.user.id ? req.user.id : booking.actionBy;
    booking.updatedAt = new Date();

    const startedIndex = WORKFLOW_STATUSES.indexOf('SERVICE_STARTED');
    if (startedIndex !== -1) {
      booking.trackingStep = startedIndex;
    }

    const updatedBooking = await booking.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('bookingStatusUpdated', updatedBooking);
    }

    res.status(200).json({ success: true, data: updatedBooking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.merchantUpdateBooking = async (req, res) => {
  try {
    const { notes, additionalCharges, finalAmount, imageUrl } = req.body;

    const booking = await Booking.findById(req.params.id)
      .populate('customer', 'name email')
      .populate('assignedStaffId', 'name email')
      .populate('assignedTechnicianId', 'name email')
      .populate('assignedCenterId', 'name')
      .populate('merchantId', 'name');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const merchantAssigned = await isMerchantAssignedToBooking(booking, req.user.id);

    if (!merchantAssigned) {
      return res.status(403).json({ success: false, message: 'Merchant is not assigned to this booking' });
    }

    if (typeof notes === 'string') {
      booking.merchantNotes = notes;
    }
    if (typeof additionalCharges === 'number') {
      booking.merchantAdditionalCharges = additionalCharges;
    }
    if (typeof finalAmount === 'number') {
      booking.merchantFinalAmount = finalAmount;
    }
    if (imageUrl && typeof imageUrl === 'string') {
      if (!Array.isArray(booking.merchantImages)) {
        booking.merchantImages = [];
      }
      booking.merchantImages.push(imageUrl);
    }

    booking.actionBy = req.user && req.user.id ? req.user.id : booking.actionBy;
    booking.updatedAt = new Date();

    const updatedBooking = await booking.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('bookingStatusUpdated', updatedBooking);
    }

    res.status(200).json({ success: true, data: updatedBooking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.merchantMarkReadyForDelivery = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('customer', 'name email')
      .populate('assignedStaffId', 'name email')
      .populate('assignedTechnicianId', 'name email')
      .populate('assignedCenterId', 'name')
      .populate('merchantId', 'name');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const merchantAssigned = await isMerchantAssignedToBooking(booking, req.user.id);

    if (!merchantAssigned) {
      return res.status(403).json({ success: false, message: 'Merchant is not assigned to this booking' });
    }

    if (booking.merchantStatus !== 'In Progress') {
      return res.status(400).json({ success: false, message: 'Booking is not in progress' });
    }

    booking.merchantStatus = 'Ready for Delivery';
    booking.actionBy = req.user && req.user.id ? req.user.id : booking.actionBy;
    booking.updatedAt = new Date();

    const readyIndex = WORKFLOW_STATUSES.indexOf('READY_FOR_DELIVERY');
    if (readyIndex !== -1) {
      booking.trackingStep = readyIndex;
    }

    const updatedBooking = await booking.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('bookingStatusUpdated', updatedBooking);
    }

    res.status(200).json({ success: true, data: updatedBooking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.merchantCompleteBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('customer', 'name email')
      .populate('assignedStaffId', 'name email')
      .populate('assignedTechnicianId', 'name email')
      .populate('assignedCenterId', 'name')
      .populate('merchantId', 'name');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const merchantAssigned = await isMerchantAssignedToBooking(booking, req.user.id);

    if (!merchantAssigned) {
      return res.status(403).json({ success: false, message: 'Merchant is not assigned to this booking' });
    }

    if (booking.merchantStatus !== 'Ready for Delivery') {
      return res.status(400).json({ success: false, message: 'Booking is not ready for delivery' });
    }

    booking.merchantStatus = 'Completed';
    booking.status = 'Closed';
    const closedIndex = WORKFLOW_STATUSES.indexOf('Closed');
    if (closedIndex !== -1) {
      booking.trackingStep = closedIndex;
    }

    booking.actionBy = req.user && req.user.id ? req.user.id : booking.actionBy;
    booking.updatedAt = new Date();

    const updatedBooking = await booking.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('bookingStatusUpdated', updatedBooking);
    }

    res.status(200).json({ success: true, data: updatedBooking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.staffCompleteBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('customer', 'name email')
      .populate('assignedStaffId', 'name email')
      .populate('assignedTechnicianId', 'name email')
      .populate('assignedCenterId', 'name')
      .populate('merchantId', 'name');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (!req.user || req.user.role !== 'staff') {
      return res.status(403).json({ success: false, message: 'Only staff can complete bookings' });
    }

    const { merchantId } = req.body;

    if (!merchantId) {
      return res.status(400).json({ success: false, message: 'merchantId is required when completing booking' });
    }

    booking.assignedMerchantId = merchantId;
    booking.merchantId = merchantId;
    booking.status = 'WAITING_FOR_MERCHANT';
    booking.merchantStatus = 'Pending Acceptance';

    const statusIndex = WORKFLOW_STATUSES.indexOf('WAITING_FOR_MERCHANT');
    if (statusIndex !== -1) {
      booking.trackingStep = statusIndex;
    }

    booking.actionBy = req.user && req.user.id ? req.user.id : booking.actionBy;
    booking.updatedAt = new Date();

    const updatedBooking = await booking.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('bookingStatusUpdated', updatedBooking);
    }

    res.status(200).json({ success: true, data: updatedBooking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

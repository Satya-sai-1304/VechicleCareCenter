const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  customerName: {
    type: String,
    required: true
  },
  service: {
    type: String,
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  date: {
    type: String,
    required: true
  },
  slot: {
    type: String,
    required: true
  },
  vehicleNumber: {
    type: String,
    required: false
  },
  paymentMethodId: {
    type: String,
    required: true
  },
  pickupLocation: {
    address: {
      type: String
    },
    lat: {
      type: Number
    },
    lng: {
      type: Number
    }
  },
  customerLocation: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      default: undefined
    }
  },
  status: {
    type: String,
    enum: [
      // Legacy statuses
      'Created',
      'Assigned',
      'Accepted',
      'Vehicle Picked',
      'Reached Merchant',
      'Vehicle At Merchant',
      'Service In Progress',
      'Completed',
      'WAITING_FOR_MERCHANT',
      'Closed',
      // New normalized workflow statuses
      'CREATED',
      'ASSIGNED_TO_STAFF',
      'STAFF_ACCEPTED',
      'VEHICLE_PICKED',
      'REACHED_MERCHANT',
      'HANDED_OVER_TO_MERCHANT',
      'MERCHANT_ACCEPTED',
      'SERVICE_STARTED',
      'IN_PROGRESS',
      'SERVICE_COMPLETED',
      'READY_FOR_DELIVERY',
      'DELIVERED',
      'REJECTED'
    ],
    default: 'CREATED'
  },
  trackingStep: {
    type: Number,
    default: 0
  },
  assignedStaffId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  assignedTechnicianId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  assignedCenterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ServiceCenter'
  },
  merchantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  assignedMerchantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  staffStatus: {
    type: String,
    enum: ['none', 'pending', 'accepted', 'rejected', 'completed'],
    default: 'none'
  },
  merchantStatus: {
    type: String,
    enum: ['Pending Acceptance', 'Accepted', 'In Progress', 'Ready for Delivery', 'Completed'],
    default: 'Pending Acceptance'
  },
  workflowStage: {
    type: String,
    enum: ['PICKUP', 'AT_MERCHANT', 'SERVICE', 'DELIVERY', 'COMPLETED'],
    default: 'PICKUP'
  },
  merchantImages: [
    {
      type: String
    }
  ],
  merchantNotes: {
    type: String
  },
  merchantAdditionalCharges: {
    type: Number,
    default: 0
  },
  merchantFinalAmount: {
    type: Number
  },
  images: {
    before: String,
    after: String,
    pickup: String,
    inspection: String,
    service: String,
    delivery: String
  },
  actionBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Booking', bookingSchema);

const mongoose = require('mongoose');

const serviceCenterSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  address: {
    type: String
  },
  location: {
    type: String,
    required: true
  },
  latitude: {
    type: Number
  },
  longitude: {
    type: Number
  },
  locationPoint: {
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
  contact: {
    type: String,
    required: true
  },
  image: {
    type: String
  },
  rating: {
    type: Number,
    default: 0
  },
  services: [String],
  merchant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  staff: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  ],
  technicians: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  ],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

serviceCenterSchema.index({ locationPoint: '2dsphere' });

module.exports = mongoose.model('ServiceCenter', serviceCenterSchema);

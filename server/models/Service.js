const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  price: {
    type: String,
    required: true
  },
  icon: {
    type: String, // lucide-react icon name or identifier
    required: true
  },
  category: {
    type: String,
    enum: ['Maintenance', 'Body Shop', 'Insurance', 'Battery', 'Tire', 'Car Wash'],
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Service', serviceSchema);

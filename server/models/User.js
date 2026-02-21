const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a name']
  },
  email: {
    type: String,
    required: [true, 'Please add an email'],
    unique: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please add a valid email'
    ]
  },
  phone: {
    type: String
  },
  role: {
    type: String,
    enum: ['admin', 'customer', 'staff', 'merchant'],
    default: 'customer'
  },
  // Sub-role for staff users (Driver, Technician, etc.)
  staffRole: {
    type: String,
    enum: ['Manager', 'Driver', 'Technician', 'Support'],
    required: false
  },
  // Type for merchant users (Workshop, Dealer, Agent)
  merchantType: {
    type: String,
    enum: ['Workshop', 'Dealer', 'Agent'],
    required: false
  },
  password: {
    type: String,
    required: [true, 'Please add a password'],
    minlength: 6,
    select: false
  },
  approved: {
    type: Boolean,
    default: false
  },
  latitude: {
    type: Number
  },
  longitude: {
    type: Number
  },
  isOnline: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['online', 'offline'],
    default: 'offline'
  },
  paymentMethods: [
    {
      type: { type: String, default: 'Credit Card' },
      last4: String,
      expiry: String,
      holder: String,
      isDefault: { type: Boolean, default: false }
    }
  ],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Encrypt password using bcrypt
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Match user entered password to hashed password in database
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);

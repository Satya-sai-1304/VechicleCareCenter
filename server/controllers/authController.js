const { sendCredentialsEmail, sendAdminConfirmationEmail, sendOTPEmail } = require('../mail');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

// In-memory store for OTPs (In production, use Redis or a database)
const otpStore = new Map();

// @desc    Register user
// @route   POST /api/register
// @access  Public
exports.register = async (req, res) => {
  const { name, email, password, role, phone, staffRole } = req.body;

  try {
    // Check if user already exists
    let user = await User.findOne({ email });

    if (user) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }

    // Create user
    // For customers, we auto-approve. For others, they might need approval.
    const approved = role === 'customer' || req.body.approved === true;

    // Map optional sub-roles/types based on main role
    const extraFields = {};
    if (role === 'staff' && staffRole) {
      extraFields.staffRole = staffRole;
    }
    // For historical reasons, the admin form sends merchant type via 'staffRole'
    if (role === 'merchant') {
      if (req.body.merchantType) extraFields.merchantType = req.body.merchantType;
      else if (staffRole) extraFields.merchantType = staffRole;
    }
    if (phone) extraFields.phone = phone;
    if (req.body.status) extraFields.status = req.body.status;

    user = await User.create({
      name,
      email,
      password,
      role: role || 'customer',
      approved,
      ...extraFields
    });

    // If registered by admin (approved=true) and not a customer, send credentials email
    if (approved && role && role !== 'customer') {
      try {
        await sendCredentialsEmail(name, email, password, role);
        await sendAdminConfirmationEmail(name, email, password, role);
      } catch (mailError) {
        console.error('Error sending emails during registration:', mailError);
        // We don't fail registration if email fails, but we log it
      }
    }

    // Create token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRE
    });

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        approved: user.approved,
        staffRole: user.staffRole,
        merchantType: user.merchantType,
        phone: user.phone,
        status: user.status,
        isOnline: user.isOnline
      },
      message: role === 'customer' ? 'Signup successful. You can now login.' : 'Signup successful. Waiting for admin approval.'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Login user
// @route   POST /api/login
// @access  Public
exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Please provide email and password' });
  }

  try {
    // Check for user
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check if password matches
    const isMatch = await user.matchPassword(password);

    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check if user is approved
    if (!user.approved && user.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Your account is pending approval. Please wait for an administrator to approve your account.' 
      });
    }

    // Create token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRE
    });

    // Remove password from output
    user.password = undefined;

    res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        approved: user.approved,
        staffRole: user.staffRole,
        merchantType: user.merchantType,
        phone: user.phone,
        status: user.status,
        isOnline: user.isOnline
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Send credentials to staff/merchant
// @route   POST /api/send-credentials
// @access  Public (Should be Admin in real app)
exports.sendCredentials = async (req, res) => {
  const { name, email, password, role } = req.body;
  
  if (!name || !email || !password || !role) {
    return res.status(400).json({ success: false, message: 'Missing required fields' });
  }

  // Send to staff/merchant
  const result = await sendCredentialsEmail(name, email, password, role);
  
  if (result.success) {
    // Send confirmation to admin
    await sendAdminConfirmationEmail(name, email, password, role);
    res.json({ success: true, message: 'Emails sent successfully' });
  } else {
    res.status(500).json({ success: false, message: result.error });
  }
};

// @desc    Send OTP for password reset
// @route   POST /api/send-otp
// @access  Public
exports.sendOTP = async (req, res) => {
  const { email, name } = req.body;
  
  if (!email) {
    return res.status(400).json({ success: false, message: 'Email is required' });
  }

  // Generate 6-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  
  // Store OTP with 10-minute expiry
  otpStore.set(email, {
    otp,
    expires: Date.now() + 10 * 60 * 1000 // 10 minutes
  });

  const result = await sendOTPEmail(name || 'User', email, otp);
  
  if (result.success) {
    res.json({ success: true, message: 'OTP sent successfully' });
  } else {
    res.status(500).json({ success: false, message: result.error });
  }
};

// @desc    Verify OTP
// @route   POST /api/verify-otp
// @access  Public
exports.verifyOTP = (req, res) => {
  const { email, otp } = req.body;
  
  if (!email || !otp) {
    return res.status(400).json({ success: false, message: 'Email and OTP are required' });
  }

  const storedData = otpStore.get(email);
  
  if (!storedData) {
    return res.status(400).json({ success: false, message: 'No OTP found for this email' });
  }

  if (Date.now() > storedData.expires) {
    otpStore.delete(email);
    return res.status(400).json({ success: false, message: 'OTP has expired' });
  }

  if (storedData.otp === otp) {
    otpStore.delete(email); // Delete after successful verification
    res.json({ success: true, message: 'OTP verified successfully' });
  } else {
    res.status(400).json({ success: false, message: 'Invalid OTP' });
  }
};

// @desc    Add payment method
// @route   POST /api/auth/payment-methods
// @access  Private
exports.addPaymentMethod = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { type, last4, expiry, holder } = req.body;

    // We allow duplicates as per user request
    const newMethod = {
      type: type || 'Credit Card',
      last4,
      expiry,
      holder,
      isDefault: user.paymentMethods.length === 0 // Set as default if it's the first one
    };

    user.paymentMethods.push(newMethod);
    await user.save();

    // Transform _id to id for frontend compatibility
    const paymentMethods = user.paymentMethods.map(method => ({
      ...method.toObject(),
      id: method._id
    }));

    res.status(200).json({
      success: true,
      data: paymentMethods
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get payment methods
// @route   GET /api/auth/payment-methods
// @access  Private
exports.getPaymentMethods = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Transform _id to id for frontend compatibility
    const paymentMethods = user.paymentMethods.map(method => ({
      ...method.toObject(),
      id: method._id
    }));

    res.status(200).json({
      success: true,
      data: paymentMethods
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Remove payment method
// @route   DELETE /api/auth/payment-methods/:id
// @access  Private
exports.removePaymentMethod = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.paymentMethods = user.paymentMethods.filter(
      (method) => method._id.toString() !== req.params.id
    );

    // If we removed the default one, set the first one as default
    if (user.paymentMethods.length > 0 && !user.paymentMethods.some(m => m.isDefault)) {
      user.paymentMethods[0].isDefault = true;
    }

    await user.save();

    // Transform _id to id for frontend compatibility
    const paymentMethods = user.paymentMethods.map(method => ({
      ...method.toObject(),
      id: method._id
    }));

    res.status(200).json({
      success: true,
      data: paymentMethods
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

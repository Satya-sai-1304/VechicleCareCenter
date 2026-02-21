const User = require('../models/User');

exports.updateOnlineStatus = async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'staff') {
      return res.status(403).json({ success: false, message: 'Only staff can update status' });
    }

    const { isOnline } = req.body;

    if (typeof isOnline !== 'boolean') {
      return res.status(400).json({ success: false, message: 'isOnline must be a boolean' });
    }

    const status = isOnline ? 'online' : 'offline';

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { isOnline, status },
      { returnDocument: "after", runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({
      success: true,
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


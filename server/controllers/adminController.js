const User = require('../models/User');
const ServiceCenter = require('../models/ServiceCenter');

exports.getUsers = async (req, res) => {
  try {
    const users = await User.find();
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateUserStatus = async (req, res) => {
  try {
    const { approved } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { approved },
      { returnDocument: "after", runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getServiceCenters = async (req, res) => {
  try {
    const centers = await ServiceCenter.find()
      .populate('merchant staff technicians', '-password');
    res.status(200).json({ success: true, data: centers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createServiceCenter = async (req, res) => {
  try {
    const payload = { ...req.body };
    if (!payload.location && payload.address) {
      payload.location = payload.address;
    }
    if (typeof payload.latitude === 'number' && typeof payload.longitude === 'number') {
      payload.locationPoint = {
        type: 'Point',
        coordinates: [payload.longitude, payload.latitude]
      };
    }
    const center = await ServiceCenter.create(payload);
    const populated = await ServiceCenter.findById(center._id)
      .populate('merchant staff technicians', '-password');
    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateServiceCenter = async (req, res) => {
  try {
    const payload = { ...req.body };
    if (!payload.location && payload.address) {
      payload.location = payload.address;
    }
    if (typeof payload.latitude === 'number' && typeof payload.longitude === 'number') {
      payload.locationPoint = {
        type: 'Point',
        coordinates: [payload.longitude, payload.latitude]
      };
    }
    const center = await ServiceCenter.findByIdAndUpdate(
      req.params.id,
      payload,
      { new: true, runValidators: true }
    ).populate('merchant staff technicians', '-password');

    if (!center) {
      return res.status(404).json({ success: false, message: 'Service center not found' });
    }

    res.status(200).json({ success: true, data: center });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getNearestServiceCenters = async (req, res) => {
  try {
    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);
    const radiusKm = req.query.radiusKm ? parseFloat(req.query.radiusKm) : 10;

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ success: false, message: 'lat and lng are required query params' });
    }

    const maxDistance = Number.isFinite(radiusKm) ? radiusKm * 1000 : 10000;

    const centers = await ServiceCenter.aggregate([
      {
        $geoNear: {
          near: {
            type: 'Point',
            coordinates: [lng, lat]
          },
          distanceField: 'distanceMeters',
          spherical: true,
          maxDistance
        }
      }
    ]);

    res.status(200).json({
      success: true,
      count: centers.length,
      data: centers.map((c) => ({
        ...c,
        distanceKm: c.distanceMeters / 1000
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

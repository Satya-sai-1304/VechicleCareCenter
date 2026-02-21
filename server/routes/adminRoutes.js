const express = require('express');
const router = express.Router();
const { 
  getUsers, 
  updateUserStatus, 
  getServiceCenters, 
  createServiceCenter,
  updateServiceCenter,
  getNearestServiceCenters
} = require('../controllers/adminController');
const { protect, authorize } = require('../config/authMiddleware');

router.use(protect);
router.use(authorize('admin'));

router.get('/users', getUsers);
router.put('/users/:id/approve', updateUserStatus);
router.get('/service-centers', getServiceCenters);
router.post('/service-centers', createServiceCenter);
router.put('/service-centers/:id', updateServiceCenter);
router.get('/service-centers/near', getNearestServiceCenters);

module.exports = router;

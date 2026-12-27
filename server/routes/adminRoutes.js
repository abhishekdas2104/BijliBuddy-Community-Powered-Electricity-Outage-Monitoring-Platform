const express = require('express');
const {
  getDashboardStats,
  getAnalytics,
  getUsers,
  updateUserStatusOrRole,
  verifyReport,
  assignStaffToIncident
} = require('../controllers/adminController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/stats', getDashboardStats);
router.get('/analytics', getAnalytics);
router.get('/users', getUsers);
router.patch('/users/:id', updateUserStatusOrRole);
router.patch('/reports/:id/verify', verifyReport);
router.patch('/incidents/:id/assign', assignStaffToIncident);

module.exports = router;

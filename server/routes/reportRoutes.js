const express = require('express');
const {
  createReport,
  getMyReports,
  getAllReports,
  getReportById
} = require('../controllers/reportController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { uploadReportPhoto } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.post('/', protect, uploadReportPhoto.single('photo'), createReport);
router.get('/my', protect, getMyReports);
router.get('/', protect, authorizeRoles('admin', 'field_staff', 'resident'), getAllReports);
router.get('/:id', protect, getReportById);

module.exports = router;

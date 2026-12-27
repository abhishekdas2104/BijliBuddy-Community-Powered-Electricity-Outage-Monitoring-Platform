const express = require('express');
const {
  getPublicSummary,
  getAllIncidents,
  getNearbyIncidents,
  getIncidentById,
  confirmIncident,
  removeConfirmation,
  updateIncidentProgress,
  getAssignedIncidents,
  mergeIncidents
} = require('../controllers/incidentController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/public-summary', getPublicSummary);
router.get('/nearby', getNearbyIncidents);
router.get('/assigned/me', protect, authorizeRoles('field_staff', 'admin'), getAssignedIncidents);
router.post('/merge', protect, authorizeRoles('admin'), mergeIncidents);

router.get('/', getAllIncidents);
router.get('/:id', getIncidentById);
router.post('/:id/confirm', protect, confirmIncident);
router.delete('/:id/confirm', protect, removeConfirmation);
router.patch('/:id/progress', protect, authorizeRoles('field_staff', 'admin'), updateIncidentProgress);

module.exports = router;

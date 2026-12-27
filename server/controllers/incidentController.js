const Incident = require('../models/Incident');
const Report = require('../models/Report');
const IncidentUpdate = require('../models/IncidentUpdate');
const Notification = require('../models/Notification');
const User = require('../models/User');

async function notifyIncidentSubscribers(incident, title, message, actorId, io) {
  const reports = await Report.find({ incident: incident._id }).select('submittedBy');
  const recipientIds = new Set();

  for (const rpt of reports) {
    recipientIds.add(rpt.submittedBy.toString());
  }
  for (const userId of incident.confirmations) {
    recipientIds.add(userId.toString());
  }
  if (actorId) {
    recipientIds.delete(actorId.toString());
  }

  for (const recipientId of recipientIds) {
    const notification = await Notification.create({
      user: recipientId,
      title,
      message,
      relatedIncident: incident._id
    });

    if (io) {
      io.to(`user:${recipientId}`).emit('notification:new', notification);
    }
  }
}

async function getPublicSummary(req, res, next) {
  try {
    const activeIncidents = await Incident.countDocuments({ status: { $ne: 'Resolved' } });
    const resolvedIncidents = await Incident.countDocuments({ status: 'Resolved' });
    const totalReports = await Report.countDocuments();
    const localities = await Incident.distinct('locality');

    const recentIncidents = await Incident.find()
      .select('incidentId title category locality city status confirmations createdAt updatedAt estimatedRestoration')
      .sort({ createdAt: -1 })
      .limit(5);

    return res.status(200).json({
      stats: {
        activeIncidents,
        affectedLocalities: localities.length,
        communityReports: totalReports,
        resolvedIncidents
      },
      recentIncidents
    });
  } catch (error) {
    next(error);
  }
}

async function getAllIncidents(req, res, next) {
  try {
    const { status, category, locality, search } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      if (status === 'active') {
        filter.status = { $ne: 'Resolved' };
      } else {
        filter.status = status;
      }
    }

    if (category && category !== 'all') {
      filter.category = category;
    }

    if (locality && locality !== 'all') {
      filter.locality = new RegExp(locality.trim(), 'i');
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { incidentId: regex },
        { title: regex },
        { locality: regex },
        { address: regex },
        { category: regex }
      ];
    }

    const incidents = await Incident.find(filter)
      .populate('assignedStaff', 'name phone unitCode')
      .sort({ createdAt: -1 });

    return res.status(200).json({ incidents });
  } catch (error) {
    next(error);
  }
}

async function getNearbyIncidents(req, res, next) {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radiusKm = Number(req.query.radiusKm) || 5;

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return res.status(400).json({ message: 'Valid lat and lng query parameters are required.' });
    }

    const allIncidents = await Incident.find().populate('assignedStaff', 'name unitCode');
    const nearby = allIncidents.filter((incident) => {
      const dLat = (incident.coordinates.lat - lat) * 111;
      const dLng = (incident.coordinates.lng - lng) * 111 * Math.cos((lat * Math.PI) / 180);
      const distance = Math.sqrt(dLat * dLat + dLng * dLng);
      return distance <= radiusKm;
    });

    return res.status(200).json({ incidents: nearby });
  } catch (error) {
    next(error);
  }
}

async function getIncidentById(req, res, next) {
  try {
    const incident = await Incident.findById(req.params.id)
      .populate('assignedStaff', 'name email phone unitCode')
      .populate({
        path: 'reports',
        select: 'reportId category description address locality photoUrl createdAt submittedBy',
        populate: { path: 'submittedBy', select: 'name locality' }
      });

    if (!incident) {
      return res.status(404).json({ message: 'Incident not found.' });
    }

    const updates = await IncidentUpdate.find({ incident: incident._id }).sort({ createdAt: 1 });

    return res.status(200).json({ incident, updates });
  } catch (error) {
    next(error);
  }
}

async function confirmIncident(req, res, next) {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ message: 'Incident not found.' });
    }

    if (incident.status === 'Resolved') {
      return res.status(400).json({ message: 'Cannot confirm an incident that is already resolved.' });
    }

    const alreadyConfirmed = incident.confirmations.some(
      (userId) => userId.toString() === req.user._id.toString()
    );

    if (alreadyConfirmed) {
      return res.status(400).json({ message: 'You have already confirmed this incident.' });
    }

    incident.confirmations.push(req.user._id);
    const previousStatus = incident.status;

    if (incident.status === 'Reported' && incident.confirmations.length >= 2) {
      incident.status = 'Community Confirmed';
      incident.statusHistory.push({
        status: 'Community Confirmed',
        note: `Confirmed by ${incident.confirmations.length} community members.`
      });
    }

    await incident.save();

    await IncidentUpdate.create({
      incident: incident._id,
      updatedBy: req.user._id,
      authorName: req.user.name,
      authorRole: 'Resident',
      title: 'Community confirmation received',
      description: `${req.user.name} confirmed experiencing this outage (${incident.confirmations.length} total confirmations).`,
      previousStatus,
      newStatus: incident.status
    });

    const io = req.app.get('io');
    await notifyIncidentSubscribers(
      incident,
      `New confirmation on ${incident.incidentId}`,
      `Another resident confirmed the issue in ${incident.locality}. Total confirmations: ${incident.confirmations.length}.`,
      req.user._id,
      io
    );

    if (io) {
      io.emit('incident:updated', { incidentId: incident._id, code: incident.incidentId });
    }

    return res.status(200).json({
      message: 'Incident confirmation recorded.',
      incident
    });
  } catch (error) {
    next(error);
  }
}

async function removeConfirmation(req, res, next) {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ message: 'Incident not found.' });
    }

    const beforeCount = incident.confirmations.length;
    incident.confirmations = incident.confirmations.filter(
      (userId) => userId.toString() !== req.user._id.toString()
    );

    if (incident.confirmations.length === beforeCount) {
      return res.status(400).json({ message: 'You have not confirmed this incident.' });
    }

    await incident.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('incident:updated', { incidentId: incident._id, code: incident.incidentId });
    }

    return res.status(200).json({
      message: 'Confirmation removed.',
      incident
    });
  } catch (error) {
    next(error);
  }
}

async function updateIncidentProgress(req, res, next) {
  try {
    const { status, title, description, estimatedRestoration, priority } = req.body;
    const incident = await Incident.findById(req.params.id);

    if (!incident) {
      return res.status(404).json({ message: 'Incident not found.' });
    }

    // Field staff may only update incidents assigned to them
    if (req.user.role === 'field_staff') {
      const assignedId = incident.assignedStaff ? incident.assignedStaff.toString() : '';
      if (assignedId !== req.user._id.toString()) {
        return res.status(403).json({
          message: 'You can only update incidents assigned to you.'
        });
      }
    }

    const previousStatus = incident.status;
    if (status) {
      incident.status = status;
      if (status === 'Resolved' && !incident.resolvedAt) {
        incident.resolvedAt = new Date();
      } else if (status !== 'Resolved') {
        incident.resolvedAt = null;
      }

      if (status !== previousStatus) {
        incident.statusHistory.push({
          status,
          note: description || title || `Status changed to ${status}`
        });
      }
    }

    if (typeof estimatedRestoration === 'string') {
      incident.estimatedRestoration = estimatedRestoration.trim();
    }

    if (priority && req.user.role === 'admin') {
      incident.priority = priority;
    }

    if (req.user.role === 'admin') {
      incident.isVerified = true;
    }

    await incident.save();

    const roleLabel = req.user.role === 'admin' ? 'Administrator' : 'Field Staff';
    await IncidentUpdate.create({
      incident: incident._id,
      updatedBy: req.user._id,
      authorName: req.user.name,
      authorRole: roleLabel,
      title: (title && title.trim()) || `Status updated to ${incident.status}`,
      description:
        (description && description.trim()) ||
        `Updated incident progress. Current status: ${incident.status}.`,
      previousStatus,
      newStatus: incident.status
    });

    const io = req.app.get('io');
    await notifyIncidentSubscribers(
      incident,
      `${incident.incidentId} • ${incident.status}`,
      `${roleLabel} ${req.user.name} posted an update for ${incident.locality}: ${
        (description && description.trim()) || incident.status
      }`,
      req.user._id,
      io
    );

    if (io) {
      io.emit('incident:updated', { incidentId: incident._id, code: incident.incidentId });
    }

    const updatedIncident = await Incident.findById(incident._id).populate(
      'assignedStaff',
      'name email phone unitCode'
    );
    const updates = await IncidentUpdate.find({ incident: incident._id }).sort({ createdAt: 1 });

    return res.status(200).json({
      message: 'Incident updated successfully.',
      incident: updatedIncident,
      updates
    });
  } catch (error) {
    next(error);
  }
}

async function getAssignedIncidents(req, res, next) {
  try {
    const filter = req.user.role === 'admin' ? {} : { assignedStaff: req.user._id };

    const incidents = await Incident.find(filter)
      .populate('assignedStaff', 'name unitCode phone')
      .populate('reports', 'reportId description photoUrl address createdAt')
      .sort({ updatedAt: -1 });

    return res.status(200).json({ incidents });
  } catch (error) {
    next(error);
  }
}

async function mergeIncidents(req, res, next) {
  try {
    const { targetIncidentId, sourceIncidentId } = req.body;

    if (!targetIncidentId || !sourceIncidentId) {
      return res.status(400).json({ message: 'Both target and source incident IDs are required.' });
    }

    if (targetIncidentId === sourceIncidentId) {
      return res.status(400).json({ message: 'Target and source incidents must be different.' });
    }

    const target = await Incident.findById(targetIncidentId);
    const source = await Incident.findById(sourceIncidentId);

    if (!target || !source) {
      return res.status(404).json({ message: 'One or both incidents were not found.' });
    }

    // Re-link source reports to target incident
    await Report.updateMany({ incident: source._id }, { $set: { incident: target._id } });

    const existingReportIds = new Set(target.reports.map((id) => id.toString()));
    for (const rptId of source.reports) {
      if (!existingReportIds.has(rptId.toString())) {
        target.reports.push(rptId);
      }
    }

    const existingConfirms = new Set(target.confirmations.map((id) => id.toString()));
    for (const userId of source.confirmations) {
      if (!existingConfirms.has(userId.toString())) {
        target.confirmations.push(userId);
      }
    }

    target.isVerified = true;
    await target.save();

    await IncidentUpdate.updateMany(
      { incident: source._id },
      { $set: { incident: target._id } }
    );

    await Notification.updateMany(
      { relatedIncident: source._id },
      { $set: { relatedIncident: target._id } }
    );

    await IncidentUpdate.create({
      incident: target._id,
      updatedBy: req.user._id,
      authorName: req.user.name,
      authorRole: 'Administrator',
      title: `Merged duplicate incident ${source.incidentId}`,
      description: `Administrator merged ${source.incidentId} (${source.reports.length} reports) into ${target.incidentId}.`,
      previousStatus: target.status,
      newStatus: target.status
    });

    await Incident.findByIdAndDelete(source._id);

    const io = req.app.get('io');
    if (io) {
      io.emit('incident:updated', { incidentId: target._id, code: target.incidentId });
    }

    return res.status(200).json({
      message: `Merged ${source.incidentId} into ${target.incidentId}.`,
      incident: target
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getPublicSummary,
  getAllIncidents,
  getNearbyIncidents,
  getIncidentById,
  confirmIncident,
  removeConfirmation,
  updateIncidentProgress,
  getAssignedIncidents,
  mergeIncidents
};

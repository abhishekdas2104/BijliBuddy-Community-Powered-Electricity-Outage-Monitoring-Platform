const Report = require('../models/Report');
const Incident = require('../models/Incident');
const IncidentUpdate = require('../models/IncidentUpdate');
const Notification = require('../models/Notification');

// Approximate distance in km using simple equirectangular projection for local city matching
function getApproximateDistanceKm(lat1, lng1, lat2, lng2) {
  const latDiff = (lat2 - lat1) * 111;
  const lngDiff = (lng2 - lng1) * 111 * Math.cos((lat1 * Math.PI) / 180);
  return Math.sqrt(latDiff * latDiff + lngDiff * lngDiff);
}

function getPriorityForCategory(category) {
  if (category === 'Fallen electricity wire' || category === 'Electrical hazard') {
    return 'Critical';
  }
  if (category === 'Complete power outage' || category === 'Transformer problem') {
    return 'High';
  }
  return 'Medium';
}

async function generateReferenceId(prefix, Model, fieldName) {
  const count = await Model.countDocuments();
  let number = 1001 + count;
  let candidate = `${prefix}-${number}`;

  // Ensure uniqueness even if records were deleted or merged
  while (await Model.exists({ [fieldName]: candidate })) {
    number += 1;
    candidate = `${prefix}-${number}`;
  }
  return candidate;
}

async function findMatchingActiveIncident(city, locality, category, lat, lng) {
  const cutoffTime = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const activeIncidents = await Incident.find({
    status: { $ne: 'Resolved' },
    category,
    createdAt: { $gte: cutoffTime }
  });

  const normalizedLocality = locality.trim().toLowerCase();
  const normalizedCity = city.trim().toLowerCase();

  for (const incident of activeIncidents) {
    const sameLocality =
      incident.locality.trim().toLowerCase() === normalizedLocality &&
      incident.city.trim().toLowerCase() === normalizedCity;

    const distanceKm = getApproximateDistanceKm(
      incident.coordinates.lat,
      incident.coordinates.lng,
      lat,
      lng
    );

    if (sameLocality || distanceKm <= 1.2) {
      return incident;
    }
  }

  return null;
}

async function createReport(req, res, next) {
  try {
    const { category, city, locality, address, description, lat, lng } = req.body;

    if (!category || !city || !locality || !address || !description) {
      return res.status(400).json({ message: 'Please complete all required report fields.' });
    }

    if (description.trim().length < 10) {
      return res.status(400).json({ message: 'Description must be at least 10 characters long.' });
    }

    const parsedLat = Number(lat);
    const parsedLng = Number(lng);
    if (Number.isNaN(parsedLat) || Number.isNaN(parsedLng)) {
      return res.status(400).json({ message: 'Please select a valid location on the map.' });
    }

    const reportId = await generateReferenceId('RPT-BB', Report, 'reportId');
    const photoUrl = req.file ? `/uploads/${req.file.filename}` : '';

    const report = await Report.create({
      reportId,
      submittedBy: req.user._id,
      category,
      description: description.trim(),
      city: city.trim(),
      locality: locality.trim(),
      address: address.trim(),
      coordinates: { lat: parsedLat, lng: parsedLng },
      photoUrl
    });

    // Group into an existing active incident or create a new one
    let incident = await findMatchingActiveIncident(city, locality, category, parsedLat, parsedLng);
    let groupedIntoExisting = false;

    if (incident) {
      groupedIntoExisting = true;
      incident.reports.push(report._id);

      const alreadyConfirmed = incident.confirmations.some(
        (userId) => userId.toString() === req.user._id.toString()
      );
      if (!alreadyConfirmed) {
        incident.confirmations.push(req.user._id);
      }

      if (incident.status === 'Reported' && incident.confirmations.length >= 2) {
        incident.status = 'Community Confirmed';
        incident.statusHistory.push({
          status: 'Community Confirmed',
          note: 'Multiple nearby residents reported the same issue.'
        });
      }

      await incident.save();

      await IncidentUpdate.create({
        incident: incident._id,
        updatedBy: req.user._id,
        authorName: req.user.name,
        authorRole: 'Resident',
        title: 'Additional resident report linked',
        description: `Report ${report.reportId} from ${locality.trim()} was grouped into this active incident.`,
        previousStatus: incident.status,
        newStatus: incident.status
      });
    } else {
      const incidentId = await generateReferenceId('INC-BB', Incident, 'incidentId');
      incident = await Incident.create({
        incidentId,
        title: `${category} — ${locality.trim()}`,
        category,
        description: description.trim(),
        city: city.trim(),
        locality: locality.trim(),
        address: address.trim(),
        coordinates: { lat: parsedLat, lng: parsedLng },
        reports: [report._id],
        confirmations: [req.user._id],
        priority: getPriorityForCategory(category),
        status: 'Reported',
        statusHistory: [
          {
            status: 'Reported',
            note: `Initial community report (${report.reportId}) submitted.`
          }
        ]
      });

      await IncidentUpdate.create({
        incident: incident._id,
        updatedBy: req.user._id,
        authorName: req.user.name,
        authorRole: 'Resident',
        title: 'Incident reported by resident',
        description: description.trim(),
        previousStatus: '',
        newStatus: 'Reported'
      });
    }

    report.incident = incident._id;
    await report.save();

    const notification = await Notification.create({
      user: req.user._id,
      title: groupedIntoExisting
        ? `Report linked to ${incident.incidentId}`
        : `New incident ${incident.incidentId} created`,
      message: groupedIntoExisting
        ? `Your report ${report.reportId} was grouped with an active ${incident.category.toLowerCase()} incident in ${incident.locality}.`
        : `Your report ${report.reportId} has been logged for ${incident.locality}.`,
      relatedIncident: incident._id
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('incident:updated', { incidentId: incident._id, code: incident.incidentId });
      io.to(`user:${req.user._id}`).emit('notification:new', notification);
    }

    const populatedReport = await Report.findById(report._id).populate(
      'incident',
      'incidentId title status locality category confirmations'
    );

    return res.status(201).json({
      message: groupedIntoExisting
        ? `Report submitted and grouped into existing incident ${incident.incidentId}.`
        : `Report submitted and new incident ${incident.incidentId} created.`,
      groupedIntoExisting,
      report: populatedReport,
      incident
    });
  } catch (error) {
    next(error);
  }
}

async function getMyReports(req, res, next) {
  try {
    const reports = await Report.find({ submittedBy: req.user._id })
      .populate('incident', 'incidentId title status locality category confirmations estimatedRestoration')
      .sort({ createdAt: -1 });

    return res.status(200).json({ reports });
  } catch (error) {
    next(error);
  }
}

async function getAllReports(req, res, next) {
  try {
    const filter = {};
    if (req.user.role === 'resident') {
      filter.submittedBy = req.user._id;
    }

    const reports = await Report.find(filter)
      .populate('submittedBy', 'name email locality')
      .populate('incident', 'incidentId title status')
      .sort({ createdAt: -1 });

    return res.status(200).json({ reports });
  } catch (error) {
    next(error);
  }
}

async function getReportById(req, res, next) {
  try {
    const report = await Report.findById(req.params.id)
      .populate('submittedBy', 'name email locality')
      .populate('incident', 'incidentId title status locality category');

    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    const isOwner = report.submittedBy._id.toString() === req.user._id.toString();
    if (req.user.role === 'resident' && !isOwner) {
      return res.status(403).json({ message: 'You can only view your own reports.' });
    }

    return res.status(200).json({ report });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createReport,
  getMyReports,
  getAllReports,
  getReportById
};

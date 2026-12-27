const User = require('../models/User');
const Report = require('../models/Report');
const Incident = require('../models/Incident');
const IncidentUpdate = require('../models/IncidentUpdate');
const Notification = require('../models/Notification');

async function getDashboardStats(req, res, next) {
  try {
    const totalReports = await Report.countDocuments();
    const activeIncidents = await Incident.countDocuments({ status: { $ne: 'Resolved' } });
    const pendingVerification = await Incident.countDocuments({ isVerified: false });
    const resolvedList = await Incident.find({ status: 'Resolved', resolvedAt: { $ne: null } }).select(
      'createdAt resolvedAt'
    );

    let avgResolutionMinutes = 0;
    if (resolvedList.length > 0) {
      let totalMinutes = 0;
      for (const item of resolvedList) {
        const diffMs = new Date(item.resolvedAt) - new Date(item.createdAt);
        totalMinutes += Math.max(15, Math.round(diffMs / 60000));
      }
      avgResolutionMinutes = Math.round(totalMinutes / resolvedList.length);
    }

    const recentActivity = await IncidentUpdate.find()
      .populate('incident', 'incidentId locality status')
      .sort({ createdAt: -1 })
      .limit(12);

    return res.status(200).json({
      stats: {
        totalReports,
        activeIncidents,
        pendingVerification,
        resolvedIncidents: resolvedList.length,
        avgResolutionMinutes
      },
      recentActivity
    });
  } catch (error) {
    next(error);
  }
}

async function getAnalytics(req, res, next) {
  try {
    const incidents = await Incident.find().sort({ createdAt: 1 });
    const reports = await Report.find().sort({ createdAt: 1 });

    // 1. Outage reports over time (last 7 days)
    const dayMap = new Map();
    for (let i = 6; i >= 0; i -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const label = date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      dayMap.set(label, { date: label, reports: 0, resolved: 0 });
    }

    for (const rpt of reports) {
      const label = new Date(rpt.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short'
      });
      if (dayMap.has(label)) {
        dayMap.get(label).reports += 1;
      }
    }

    for (const inc of incidents) {
      if (inc.status === 'Resolved') {
        const refDate = inc.resolvedAt || inc.updatedAt;
        const label = new Date(refDate).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short'
        });
        if (dayMap.has(label)) {
          dayMap.get(label).resolved += 1;
        }
      }
    }

    // 2. Locality-wise incidents
    const localityCounts = {};
    const categoryCounts = {};
    let activeCount = 0;
    let resolvedCount = 0;
    const durationTrends = [];

    for (const inc of incidents) {
      localityCounts[inc.locality] = (localityCounts[inc.locality] || 0) + 1;
      categoryCounts[inc.category] = (categoryCounts[inc.category] || 0) + 1;

      if (inc.status === 'Resolved') {
        resolvedCount += 1;
        const end = inc.resolvedAt ? new Date(inc.resolvedAt) : new Date(inc.updatedAt);
        const mins = Math.max(15, Math.round((end - new Date(inc.createdAt)) / 60000));
        durationTrends.push({
          incidentId: inc.incidentId,
          locality: inc.locality,
          minutes: mins
        });
      } else {
        activeCount += 1;
      }
    }

    const byLocality = Object.entries(localityCounts).map(([locality, count]) => ({
      locality,
      count
    }));

    const byCategory = Object.entries(categoryCounts).map(([category, count]) => ({
      category,
      count
    }));

    const statusSplit = [
      { name: 'Active', value: activeCount },
      { name: 'Resolved', value: resolvedCount }
    ];

    return res.status(200).json({
      reportsOverTime: Array.from(dayMap.values()),
      byLocality,
      byCategory,
      statusSplit,
      durationTrends
    });
  } catch (error) {
    next(error);
  }
}

async function getUsers(req, res, next) {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    return res.status(200).json({ users });
  } catch (error) {
    next(error);
  }
}

async function updateUserStatusOrRole(req, res, next) {
  try {
    const { role, isActive } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (role && ['resident', 'field_staff', 'admin'].includes(role)) {
      user.role = role;
    }

    if (typeof isActive === 'boolean') {
      user.isActive = isActive;
    }

    await user.save();
    return res.status(200).json({ message: 'User updated successfully.', user });
  } catch (error) {
    next(error);
  }
}

async function verifyReport(req, res, next) {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    report.isVerified = true;
    await report.save();

    if (report.incident) {
      const incident = await Incident.findById(report.incident);
      if (incident) {
        incident.isVerified = true;
        await incident.save();

        await IncidentUpdate.create({
          incident: incident._id,
          updatedBy: req.user._id,
          authorName: req.user.name,
          authorRole: 'Administrator',
          title: `Report ${report.reportId} verified`,
          description: `Administrator reviewed and verified community report ${report.reportId}.`,
          previousStatus: incident.status,
          newStatus: incident.status
        });
      }
    }

    return res.status(200).json({ message: 'Report verified.', report });
  } catch (error) {
    next(error);
  }
}

async function assignStaffToIncident(req, res, next) {
  try {
    const { staffId } = req.body;
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ message: 'Incident not found.' });
    }

    const staffUser = await User.findById(staffId);
    if (!staffUser || staffUser.role !== 'field_staff') {
      return res.status(400).json({ message: 'Please select a valid field staff member.' });
    }

    const previousStatus = incident.status;
    incident.assignedStaff = staffUser._id;
    incident.isVerified = true;
    if (incident.status === 'Reported' || incident.status === 'Community Confirmed') {
      incident.status = 'Under Investigation';
      incident.statusHistory.push({
        status: 'Under Investigation',
        note: `Assigned to field staff ${staffUser.name}`
      });
    }

    await incident.save();

    await IncidentUpdate.create({
      incident: incident._id,
      updatedBy: req.user._id,
      authorName: req.user.name,
      authorRole: 'Administrator',
      title: `Assigned to ${staffUser.name}`,
      description: `Administrator verified ${incident.incidentId} and dispatched ${staffUser.name} (${staffUser.unitCode || 'Field Unit'}).`,
      previousStatus,
      newStatus: incident.status
    });

    await Notification.create({
      user: staffUser._id,
      title: `Assigned to ${incident.incidentId}`,
      message: `You have been assigned to ${incident.category} in ${incident.locality} (${incident.address}).`,
      relatedIncident: incident._id
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('incident:updated', { incidentId: incident._id, code: incident.incidentId });
      io.to(`user:${staffUser._id}`).emit('notification:new', {
        title: `Assigned to ${incident.incidentId}`
      });
    }

    const populated = await Incident.findById(incident._id).populate(
      'assignedStaff',
      'name email phone unitCode'
    );

    return res.status(200).json({
      message: `Assigned ${staffUser.name} to ${incident.incidentId}.`,
      incident: populated
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getDashboardStats,
  getAnalytics,
  getUsers,
  updateUserStatusOrRole,
  verifyReport,
  assignStaffToIncident
};

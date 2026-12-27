const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const connectDatabase = require('../config/db');
const User = require('../models/User');
const Report = require('../models/Report');
const Incident = require('../models/Incident');
const IncidentUpdate = require('../models/IncidentUpdate');
const Notification = require('../models/Notification');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

async function seedDatabase() {
  const forceReset = process.argv.includes('--force');
  await connectDatabase();

  const existingUsers = await User.countDocuments();
  const existingIncidents = await Incident.countDocuments();

  if (!forceReset && (existingUsers > 0 || existingIncidents > 0)) {
    console.log(
      'Database already contains records. Skipping seed to preserve existing data. Run with --force to reset.'
    );
    await mongoose.disconnect();
    return;
  }

  if (forceReset) {
    await Promise.all([
      User.deleteMany({}),
      Report.deleteMany({}),
      Incident.deleteMany({}),
      IncidentUpdate.deleteMany({}),
      Notification.deleteMany({})
    ]);
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('Password@123', salt);

  const users = await User.insertMany([
    {
      name: 'Ananya Sharma',
      email: 'ananya@bijlibuddy.in',
      phone: '9876501001',
      passwordHash,
      role: 'resident',
      city: 'Ludhiana',
      locality: 'Model Town'
    },
    {
      name: 'Rohit Verma',
      email: 'rohit@bijlibuddy.in',
      phone: '9876501002',
      passwordHash,
      role: 'resident',
      city: 'Ludhiana',
      locality: 'Sarabha Nagar'
    },
    {
      name: 'Simran Kaur',
      email: 'simran@bijlibuddy.in',
      phone: '9876501003',
      passwordHash,
      role: 'resident',
      city: 'Ludhiana',
      locality: 'Dugri'
    },
    {
      name: 'Amanpreet Gill',
      email: 'aman@bijlibuddy.in',
      phone: '9876501004',
      passwordHash,
      role: 'resident',
      city: 'Ludhiana',
      locality: 'Civil Lines'
    },
    {
      name: 'Neha Malhotra',
      email: 'neha@bijlibuddy.in',
      phone: '9876501005',
      passwordHash,
      role: 'resident',
      city: 'Ludhiana',
      locality: 'Ferozepur Road'
    },
    {
      name: 'Rajesh Nair',
      email: 'rajesh.staff@bijlibuddy.in',
      phone: '9876502001',
      passwordHash,
      role: 'field_staff',
      city: 'Ludhiana',
      locality: 'Model Town',
      unitCode: 'LDH-E01'
    },
    {
      name: 'Gurpreet Singh',
      email: 'gurpreet.staff@bijlibuddy.in',
      phone: '9876502002',
      passwordHash,
      role: 'field_staff',
      city: 'Ludhiana',
      locality: 'Civil Lines',
      unitCode: 'LDH-W02'
    },
    {
      name: 'Vikram Deshmukh',
      email: 'admin@bijlibuddy.in',
      phone: '9876503001',
      passwordHash,
      role: 'admin',
      city: 'Ludhiana',
      locality: 'Civil Lines'
    }
  ]);

  const [ananya, rohit, simran, aman, neha, rajesh, gurpreet, admin] = users;

  const incidentsData = [
    {
      incidentId: 'INC-BB-1001',
      title: 'Complete power outage — Model Town Extension',
      category: 'Complete power outage',
      description:
        'Full power cut across Model Town Block C and nearby lanes after a loud feeder breaker trip.',
      city: 'Ludhiana',
      locality: 'Model Town',
      address: 'Block C, Near Gol Market, Model Town',
      feederCode: 'LDH-MT-F04',
      coordinates: { lat: 30.8856, lng: 75.8442 },
      confirmations: [ananya._id, rohit._id, simran._id, aman._id],
      assignedStaff: rajesh._id,
      priority: 'High',
      isVerified: true,
      status: 'Work in Progress',
      estimatedRestoration: 'Today, 05:30 PM (Estimate)',
      createdAt: hoursAgo(4),
      updatedAt: hoursAgo(1),
      statusHistory: [
        { status: 'Reported', changedAt: hoursAgo(4), note: 'Initial report submitted by Ananya Sharma' },
        { status: 'Community Confirmed', changedAt: hoursAgo(3.5), note: 'Confirmed by 4 nearby residents' },
        { status: 'Under Investigation', changedAt: hoursAgo(2.5), note: 'Assigned to Rajesh Nair (LDH-E01)' },
        { status: 'Work in Progress', changedAt: hoursAgo(1), note: 'Replacing damaged 11kV drop-out fuse' }
      ]
    },
    {
      incidentId: 'INC-BB-1002',
      title: 'Transformer problem — Sarabha Nagar Main Market',
      category: 'Transformer problem',
      description:
        'Sparking and heavy humming reported at the pole-mounted distribution transformer near Kipps Market.',
      city: 'Ludhiana',
      locality: 'Sarabha Nagar',
      address: 'Opposite Kipps Market Gate 2, Sarabha Nagar',
      feederCode: 'LDH-SN-F02',
      coordinates: { lat: 30.8891, lng: 75.8225 },
      confirmations: [rohit._id, ananya._id, neha._id],
      assignedStaff: gurpreet._id,
      priority: 'High',
      isVerified: true,
      status: 'Under Investigation',
      estimatedRestoration: 'Today, 06:45 PM (Estimate)',
      createdAt: hoursAgo(6),
      updatedAt: hoursAgo(2),
      statusHistory: [
        { status: 'Reported', changedAt: hoursAgo(6), note: 'Initial transformer fault reported' },
        { status: 'Community Confirmed', changedAt: hoursAgo(5), note: 'Confirmed by local shopkeepers and residents' },
        { status: 'Under Investigation', changedAt: hoursAgo(2), note: 'Gurpreet Singh inspecting bushing assembly' }
      ]
    },
    {
      incidentId: 'INC-BB-1003',
      title: 'Voltage fluctuation — Dugri Phase II',
      category: 'Voltage fluctuation',
      description:
        'Severe low voltage and flickering lights across Phase II residential streets since morning.',
      city: 'Ludhiana',
      locality: 'Dugri',
      address: 'Street 7, Dugri Phase II',
      feederCode: 'LDH-DG-F09',
      coordinates: { lat: 30.8698, lng: 75.8463 },
      confirmations: [simran._id, ananya._id, aman._id],
      assignedStaff: null,
      priority: 'Medium',
      isVerified: false,
      status: 'Community Confirmed',
      estimatedRestoration: 'Pending crew inspection',
      createdAt: hoursAgo(8),
      updatedAt: hoursAgo(5),
      statusHistory: [
        { status: 'Reported', changedAt: hoursAgo(8), note: 'Reported by Simran Kaur' },
        { status: 'Community Confirmed', changedAt: hoursAgo(5), note: '3 residents confirmed voltage drop' }
      ]
    },
    {
      incidentId: 'INC-BB-1004',
      title: 'Fallen electricity wire — Civil Lines Park Road',
      category: 'Fallen electricity wire',
      description:
        'Overhead service cable snapped near a roadside tree branch. Residents advised to maintain 10m clearance.',
      city: 'Ludhiana',
      locality: 'Civil Lines',
      address: 'Near Rose Garden Corner, Civil Lines',
      feederCode: 'LDH-CL-F01',
      coordinates: { lat: 30.9126, lng: 75.8339 },
      confirmations: [aman._id],
      assignedStaff: gurpreet._id,
      priority: 'Critical',
      isVerified: true,
      status: 'Reported',
      estimatedRestoration: 'Emergency crew dispatched (Estimate ~2h)',
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(2),
      statusHistory: [
        { status: 'Reported', changedAt: hoursAgo(2), note: 'Safety hazard reported near Rose Garden' }
      ]
    },
    {
      incidentId: 'INC-BB-1005',
      title: 'Complete power outage — Ferozepur Road Sector',
      category: 'Complete power outage',
      description:
        'Morning feeder outage affecting residential apartments near Aarti Chowk.',
      city: 'Ludhiana',
      locality: 'Ferozepur Road',
      address: 'Near Aarti Chowk, Ferozepur Road',
      feederCode: 'LDH-FR-F06',
      coordinates: { lat: 30.8935, lng: 75.8021 },
      confirmations: [neha._id, rohit._id, simran._id],
      assignedStaff: rajesh._id,
      priority: 'High',
      isVerified: true,
      status: 'Resolved',
      estimatedRestoration: 'Restored',
      resolvedAt: hoursAgo(22),
      createdAt: hoursAgo(26),
      updatedAt: hoursAgo(22),
      statusHistory: [
        { status: 'Reported', changedAt: hoursAgo(26), note: 'Reported by Neha Malhotra' },
        { status: 'Under Investigation', changedAt: hoursAgo(25), note: 'Feeder breaker check started' },
        { status: 'Work in Progress', changedAt: hoursAgo(23.5), note: 'Jumper cable repair underway' },
        { status: 'Resolved', changedAt: hoursAgo(22), note: 'Supply restored and voltage verified' }
      ]
    },
    {
      incidentId: 'INC-BB-1006',
      title: 'Transformer maintenance issue — Model Town Block A',
      category: 'Transformer problem',
      description:
        'Oil leakage and overheating noticed on Block A distribution transformer requiring load balancing.',
      city: 'Ludhiana',
      locality: 'Model Town',
      address: 'Block A Park Lane, Model Town',
      feederCode: 'LDH-MT-F02',
      coordinates: { lat: 30.8832, lng: 75.8405 },
      confirmations: [ananya._id, aman._id],
      assignedStaff: rajesh._id,
      priority: 'High',
      isVerified: true,
      status: 'Work in Progress',
      estimatedRestoration: 'Today, 07:15 PM (Estimate)',
      createdAt: hoursAgo(10),
      updatedAt: hoursAgo(3),
      statusHistory: [
        { status: 'Reported', changedAt: hoursAgo(10), note: 'Transformer oil leak reported' },
        { status: 'Under Investigation', changedAt: hoursAgo(8), note: 'Assigned to Rajesh Nair' },
        { status: 'Work in Progress', changedAt: hoursAgo(3), note: 'Gasket seal and oil top-up in progress' }
      ]
    },
    {
      incidentId: 'INC-BB-1007',
      title: 'Locality power interruption — Dugri Urban Estate',
      category: 'Complete power outage',
      description:
        'Sudden supply interruption across Phase I residential blocks in Dugri.',
      city: 'Ludhiana',
      locality: 'Dugri',
      address: 'Phase I Market Lane, Dugri',
      feederCode: 'LDH-DG-F03',
      coordinates: { lat: 30.8738, lng: 75.8495 },
      confirmations: [simran._id],
      assignedStaff: null,
      priority: 'Medium',
      isVerified: false,
      status: 'Reported',
      estimatedRestoration: 'Awaiting assessment',
      createdAt: hoursAgo(1.5),
      updatedAt: hoursAgo(1.5),
      statusHistory: [
        { status: 'Reported', changedAt: hoursAgo(1.5), note: 'Initial report submitted' }
      ]
    },
    {
      incidentId: 'INC-BB-1008',
      title: 'Voltage fluctuation — Sarabha Nagar Block J',
      category: 'Voltage fluctuation',
      description:
        'Evening phase imbalance causing unstable voltage in Block J homes.',
      city: 'Ludhiana',
      locality: 'Sarabha Nagar',
      address: 'Block J, Sarabha Nagar',
      feederCode: 'LDH-SN-F05',
      coordinates: { lat: 30.8869, lng: 75.8185 },
      confirmations: [rohit._id, neha._id],
      assignedStaff: gurpreet._id,
      priority: 'Medium',
      isVerified: true,
      status: 'Resolved',
      estimatedRestoration: 'Restored',
      resolvedAt: hoursAgo(46),
      createdAt: hoursAgo(49),
      updatedAt: hoursAgo(46),
      statusHistory: [
        { status: 'Reported', changedAt: hoursAgo(49), note: 'Voltage surge reported' },
        { status: 'Work in Progress', changedAt: hoursAgo(47.5), note: 'Loose neutral terminal tightened' },
        { status: 'Resolved', changedAt: hoursAgo(46), note: 'Normal 230V supply confirmed' }
      ]
    }
  ];

  const incidents = await Incident.insertMany(incidentsData);
  const [inc1, inc2, inc3, inc4, inc5, inc6, inc7, inc8] = incidents;

  const reportsData = [
    {
      reportId: 'RPT-BB-1001',
      submittedBy: ananya._id,
      category: 'Complete power outage',
      description: 'No electricity in Model Town Block C since 1:00 PM after a loud spark on the main pole.',
      city: 'Ludhiana',
      locality: 'Model Town',
      address: 'House 42, Block C, Model Town',
      coordinates: { lat: 30.8856, lng: 75.8442 },
      photoUrl: '/images/transformer-fault.jpg',
      incident: inc1._id,
      isVerified: true,
      createdAt: hoursAgo(4)
    },
    {
      reportId: 'RPT-BB-1002',
      submittedBy: rohit._id,
      category: 'Complete power outage',
      description: 'Entire street near Gol Market has no power supply.',
      city: 'Ludhiana',
      locality: 'Model Town',
      address: 'Shop 11, Gol Market, Model Town',
      coordinates: { lat: 30.8859, lng: 75.8447 },
      incident: inc1._id,
      isVerified: true,
      createdAt: hoursAgo(3.8)
    },
    {
      reportId: 'RPT-BB-1003',
      submittedBy: simran._id,
      category: 'Complete power outage',
      description: 'Confirming power cut in Model Town Block C lane 3.',
      city: 'Ludhiana',
      locality: 'Model Town',
      address: 'Lane 3, Block C, Model Town',
      coordinates: { lat: 30.8852, lng: 75.8439 },
      incident: inc1._id,
      isVerified: true,
      createdAt: hoursAgo(3.5)
    },
    {
      reportId: 'RPT-BB-1004',
      submittedBy: rohit._id,
      category: 'Transformer problem',
      description: 'Pole transformer near Kipps Market is sparking intermittently and humming loudly.',
      city: 'Ludhiana',
      locality: 'Sarabha Nagar',
      address: 'Opposite Kipps Market Gate 2, Sarabha Nagar',
      coordinates: { lat: 30.8891, lng: 75.8225 },
      photoUrl: '/images/transformer-fault.jpg',
      incident: inc2._id,
      isVerified: true,
      createdAt: hoursAgo(6)
    },
    {
      reportId: 'RPT-BB-1005',
      submittedBy: neha._id,
      category: 'Transformer problem',
      description: 'Smoke smell noticed near Sarabha Nagar main market transformer.',
      city: 'Ludhiana',
      locality: 'Sarabha Nagar',
      address: 'Block B, Sarabha Nagar',
      coordinates: { lat: 30.8894, lng: 75.8229 },
      incident: inc2._id,
      isVerified: true,
      createdAt: hoursAgo(5.4)
    },
    {
      reportId: 'RPT-BB-1006',
      submittedBy: simran._id,
      category: 'Voltage fluctuation',
      description: 'Lights keep dimming and stabilizers are tripping continuously in Dugri Phase II.',
      city: 'Ludhiana',
      locality: 'Dugri',
      address: 'Street 7, Dugri Phase II',
      coordinates: { lat: 30.8698, lng: 75.8463 },
      incident: inc3._id,
      isVerified: false,
      createdAt: hoursAgo(8)
    },
    {
      reportId: 'RPT-BB-1007',
      submittedBy: aman._id,
      category: 'Voltage fluctuation',
      description: 'Measured low voltage around 180V in Dugri Phase II.',
      city: 'Ludhiana',
      locality: 'Dugri',
      address: 'Street 9, Dugri Phase II',
      coordinates: { lat: 30.8701, lng: 75.8466 },
      incident: inc3._id,
      isVerified: false,
      createdAt: hoursAgo(6.5)
    },
    {
      reportId: 'RPT-BB-1008',
      submittedBy: aman._id,
      category: 'Fallen electricity wire',
      description: 'Snapped overhead wire hanging near Rose Garden sidewalk. Cordoned off by neighbours.',
      city: 'Ludhiana',
      locality: 'Civil Lines',
      address: 'Rose Garden Corner, Civil Lines',
      coordinates: { lat: 30.9126, lng: 75.8339 },
      photoUrl: '/images/fallen-wire.jpg',
      incident: inc4._id,
      isVerified: true,
      createdAt: hoursAgo(2)
    },
    {
      reportId: 'RPT-BB-1009',
      submittedBy: neha._id,
      category: 'Complete power outage',
      description: 'Power outage near Aarti Chowk residential towers.',
      city: 'Ludhiana',
      locality: 'Ferozepur Road',
      address: 'Aarti Chowk, Ferozepur Road',
      coordinates: { lat: 30.8935, lng: 75.8021 },
      incident: inc5._id,
      isVerified: true,
      createdAt: hoursAgo(26)
    },
    {
      reportId: 'RPT-BB-1010',
      submittedBy: ananya._id,
      category: 'Transformer problem',
      description: 'Oil dripping from Block A transformer near park.',
      city: 'Ludhiana',
      locality: 'Model Town',
      address: 'Block A Park Lane, Model Town',
      coordinates: { lat: 30.8832, lng: 75.8405 },
      incident: inc6._id,
      isVerified: true,
      createdAt: hoursAgo(10)
    },
    {
      reportId: 'RPT-BB-1011',
      submittedBy: simran._id,
      category: 'Complete power outage',
      description: 'Power went out suddenly in Dugri Phase I market lane.',
      city: 'Ludhiana',
      locality: 'Dugri',
      address: 'Phase I Market Lane, Dugri',
      coordinates: { lat: 30.8738, lng: 75.8495 },
      incident: inc7._id,
      isVerified: false,
      createdAt: hoursAgo(1.5)
    },
    {
      reportId: 'RPT-BB-1012',
      submittedBy: rohit._id,
      category: 'Voltage fluctuation',
      description: 'Voltage spikes observed across Block J houses.',
      city: 'Ludhiana',
      locality: 'Sarabha Nagar',
      address: 'Block J, Sarabha Nagar',
      coordinates: { lat: 30.8869, lng: 75.8185 },
      incident: inc8._id,
      isVerified: true,
      createdAt: hoursAgo(49)
    }
  ];

  const reports = await Report.insertMany(reportsData);

  // Link reports back to incidents
  inc1.reports = [reports[0]._id, reports[1]._id, reports[2]._id];
  inc2.reports = [reports[3]._id, reports[4]._id];
  inc3.reports = [reports[5]._id, reports[6]._id];
  inc4.reports = [reports[7]._id];
  inc5.reports = [reports[8]._id];
  inc6.reports = [reports[9]._id];
  inc7.reports = [reports[10]._id];
  inc8.reports = [reports[11]._id];
  await Promise.all([
    inc1.save(),
    inc2.save(),
    inc3.save(),
    inc4.save(),
    inc5.save(),
    inc6.save(),
    inc7.save(),
    inc8.save()
  ]);

  await IncidentUpdate.insertMany([
    {
      incident: inc1._id,
      updatedBy: ananya._id,
      authorName: ananya.name,
      authorRole: 'Resident',
      title: 'Incident reported by resident',
      description: 'Reported complete power outage in Model Town Block C.',
      previousStatus: '',
      newStatus: 'Reported',
      createdAt: hoursAgo(4)
    },
    {
      incident: inc1._id,
      updatedBy: rohit._id,
      authorName: rohit.name,
      authorRole: 'Resident',
      title: 'Community confirmation threshold reached',
      description: '3 nearby reports grouped and 4 residents confirmed outage.',
      previousStatus: 'Reported',
      newStatus: 'Community Confirmed',
      createdAt: hoursAgo(3.5)
    },
    {
      incident: inc1._id,
      updatedBy: admin._id,
      authorName: admin.name,
      authorRole: 'Administrator',
      title: 'Verified & assigned to Rajesh Nair',
      description: 'Administrator verified incident cluster and dispatched Field Unit LDH-E01.',
      previousStatus: 'Community Confirmed',
      newStatus: 'Under Investigation',
      createdAt: hoursAgo(2.5)
    },
    {
      incident: inc1._id,
      updatedBy: rajesh._id,
      authorName: rajesh.name,
      authorRole: 'Field Staff',
      title: 'Fuse assembly replacement underway',
      description: 'Isolated 11kV drop-out fuse on Pole #14. Replacement bushing being fitted.',
      previousStatus: 'Under Investigation',
      newStatus: 'Work in Progress',
      createdAt: hoursAgo(1)
    },
    {
      incident: inc2._id,
      updatedBy: admin._id,
      authorName: admin.name,
      authorRole: 'Administrator',
      title: 'Dispatched Field Unit LDH-W02',
      description: 'Gurpreet Singh assigned to inspect Kipps Market transformer.',
      previousStatus: 'Community Confirmed',
      newStatus: 'Under Investigation',
      createdAt: hoursAgo(2)
    },
    {
      incident: inc5._id,
      updatedBy: rajesh._id,
      authorName: rajesh.name,
      authorRole: 'Field Staff',
      title: 'Power supply restored',
      description: 'Jumper cable replaced and 230V supply verified across Aarti Chowk.',
      previousStatus: 'Work in Progress',
      newStatus: 'Resolved',
      createdAt: hoursAgo(22)
    },
    {
      incident: inc8._id,
      updatedBy: gurpreet._id,
      authorName: gurpreet.name,
      authorRole: 'Field Staff',
      title: 'Neutral connection stabilized',
      description: 'Tightened loose neutral terminal; normal voltage restored.',
      previousStatus: 'Work in Progress',
      newStatus: 'Resolved',
      createdAt: hoursAgo(46)
    }
  ]);

  await Notification.insertMany([
    {
      user: ananya._id,
      title: 'INC-BB-1001 • Work in Progress',
      message: 'Field Staff Rajesh Nair is replacing the damaged fuse in Model Town. Est. restoration: Today, 05:30 PM.',
      relatedIncident: inc1._id,
      isRead: false,
      createdAt: hoursAgo(1)
    },
    {
      user: ananya._id,
      title: 'Community confirmations on INC-BB-1001',
      message: '3 neighbouring residents confirmed the power outage in Model Town Block C.',
      relatedIncident: inc1._id,
      isRead: true,
      createdAt: hoursAgo(3.5)
    },
    {
      user: rohit._id,
      title: 'INC-BB-1002 • Under Investigation',
      message: 'Field Unit LDH-W02 is inspecting the Sarabha Nagar Main Market transformer.',
      relatedIncident: inc2._id,
      isRead: false,
      createdAt: hoursAgo(2)
    },
    {
      user: simran._id,
      title: 'INC-BB-1003 • Community Confirmed',
      message: 'Your Dugri Phase II voltage fluctuation report has been confirmed by 3 residents.',
      relatedIncident: inc3._id,
      isRead: false,
      createdAt: hoursAgo(5)
    },
    {
      user: neha._id,
      title: 'INC-BB-1005 • Resolved',
      message: 'The power outage near Aarti Chowk, Ferozepur Road has been marked as resolved.',
      relatedIncident: inc5._id,
      isRead: false,
      createdAt: hoursAgo(22)
    }
  ]);

  console.log('Seed completed successfully: 8 users, 8 incidents, 12 reports, timeline updates, and notifications.');
  await mongoose.disconnect();
}

seedDatabase().catch((error) => {
  console.error('Seed failed:', error.message);
  process.exit(1);
});

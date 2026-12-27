const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema(
  {
    incidentId: {
      type: String,
      required: true,
      unique: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      required: true,
      enum: [
        'Complete power outage',
        'Voltage fluctuation',
        'Transformer problem',
        'Fallen electricity wire',
        'Electrical hazard',
        'Other electricity-related problem'
      ]
    },
    description: {
      type: String,
      required: true,
      trim: true
    },
    city: {
      type: String,
      required: true,
      trim: true,
      default: 'Ludhiana'
    },
    locality: {
      type: String,
      required: true,
      trim: true
    },
    address: {
      type: String,
      required: true,
      trim: true
    },
    feederCode: {
      type: String,
      trim: true,
      default: ''
    },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true }
    },
    reports: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Report'
      }
    ],
    confirmations: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    assignedStaff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium'
    },
    isVerified: {
      type: Boolean,
      default: false
    },
    status: {
      type: String,
      enum: [
        'Reported',
        'Community Confirmed',
        'Under Investigation',
        'Work in Progress',
        'Resolved'
      ],
      default: 'Reported'
    },
    estimatedRestoration: {
      type: String,
      default: ''
    },
    resolvedAt: {
      type: Date,
      default: null
    },
    statusHistory: [
      {
        status: { type: String, required: true },
        changedAt: { type: Date, default: Date.now },
        note: { type: String, default: '' }
      }
    ]
  },
  { timestamps: true }
);

incidentSchema.index({ locality: 1, status: 1 });
incidentSchema.index({ category: 1, createdAt: -1 });
incidentSchema.index({ assignedStaff: 1, status: 1 });

module.exports = mongoose.model('Incident', incidentSchema);

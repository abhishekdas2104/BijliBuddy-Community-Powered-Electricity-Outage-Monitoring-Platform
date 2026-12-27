const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    reportId: {
      type: String,
      required: true,
      unique: true
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    category: {
      type: String,
      required: [true, 'Issue category is required'],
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
      required: [true, 'Description is required'],
      trim: true
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      default: 'Ludhiana'
    },
    locality: {
      type: String,
      required: [true, 'Locality is required'],
      trim: true
    },
    address: {
      type: String,
      required: [true, 'Address or landmark is required'],
      trim: true
    },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true }
    },
    photoUrl: {
      type: String,
      default: ''
    },
    incident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      default: null
    },
    isVerified: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

reportSchema.index({ submittedBy: 1, createdAt: -1 });
reportSchema.index({ locality: 1, category: 1 });

module.exports = mongoose.model('Report', reportSchema);

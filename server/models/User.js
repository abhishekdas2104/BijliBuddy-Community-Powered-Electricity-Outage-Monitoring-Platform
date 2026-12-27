const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    role: {
      type: String,
      enum: ['resident', 'field_staff', 'admin'],
      default: 'resident'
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
    unitCode: {
      type: String,
      trim: true,
      default: ''
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

userSchema.index({ role: 1, locality: 1 });

module.exports = mongoose.model('User', userSchema);

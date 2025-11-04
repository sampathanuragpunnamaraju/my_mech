const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const VehicleSubSchema = new Schema({
  type: {
    type: String,
    enum: ['2W', '4W'],
    required: true
  },
  name: {
    type: String,
    required: true
  },
  company: {
    type: String,
    required: true
  },
  color: String,
  number: {
    type: String,
    required: true,
    uppercase: true
  },
  isLocked: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

const CustomerSchema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    required: true
  },
  passwordHash: {
    type: String,
    required: true
  },
  location: {
    address: String,
    city: String,
    pincode: String,
    coords: {
      type: [Number],
      default: [0, 0]
    }
  },
  vehicles: [VehicleSubSchema],
  role: {
    type: String,
    default: 'customer',
    immutable: true
  }
}, {
  timestamps: true
});

CustomerSchema.index({ email: 1 });

module.exports = mongoose.model('Customer', CustomerSchema);

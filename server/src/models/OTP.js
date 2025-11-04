const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const OTPSchema = new Schema({
  serviceRequestId: {
    type: Schema.Types.ObjectId,
    ref: 'ServiceRequest',
    required: true
  },
  customerId: {
    type: Schema.Types.ObjectId,
    ref: 'Customer',
    required: true
  },
  garageId: {
    type: Schema.Types.ObjectId,
    ref: 'Garage'
  },
  otpHash: {
    type: String,
    required: true
  },
  expiresAt: {
    type: Date,
    required: true
  },
  attempts: {
    type: Number,
    default: 0
  },
  verified: {
    type: Boolean,
    default: false
  },
  verifiedAt: Date
}, {
  timestamps: true
});

// TTL index to auto-delete expired OTPs
OTPSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
OTPSchema.index({ serviceRequestId: 1 });

module.exports = mongoose.model('OTP', OTPSchema);

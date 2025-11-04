const mongoose = require('mongoose');
const { Schema } = mongoose;

/* -----------------------------------------
   Vehicle Subdocument Schema
------------------------------------------ */
const VehicleSchema = new Schema({
  vehicleId: { type: Schema.Types.ObjectId, required: true },
  type: { type: String, required: true }, // e.g., car, bike, etc.
  name: String,
  company: String,
  color: String,
  number: { type: String, required: true } // registration number
}, { _id: false });

/* -----------------------------------------
   Service Request Schema
------------------------------------------ */
const ServiceRequestSchema = new Schema({
  // 🔹 Customer Details
  customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
  customerName: { type: String, required: true },
  customerPhone: { type: String, required: true },

  // 🔹 Vehicle Info
  vehicle: { type: VehicleSchema, required: true },

  // 🔹 Services Requested
  serviceTypes: [{
    type: String,
    required: true,
    enum: [
      'car-wash',
      'tire-change',
      'engine-repair',
      'oil-check',
      'full-checkup',
      'battery-change',
      'paint-job',
      'dent-removal',
      'vehicle-cleaning',
      'vehicle-inspection',
      'vehicle-maintenance'
    ]
  }],

  // 🔹 Mode: On-spot or Slot
  mode: { type: String, enum: ['on-spot', 'slot'], required: true },
  scheduledAt: Date, // for slot bookings

  // 🔹 Location Info
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }, // [lng, lat]
    address: { type: String, required: true }
  },

  // 🔹 Garage Selection & Approval Flow
  nearbyGarages: [{ type: Schema.Types.ObjectId, ref: 'Garage' }], // found from map logic
  selectedGarageId: { type: Schema.Types.ObjectId, ref: 'Garage' }, // customer-chosen garage
  selectedAt: Date, // when garage selected
  approvedAt: Date, // when garage approves

  // 🔹 OTP Handling
  otp: String,
  otpExpiresAt: Date,

  // 🔹 Status Lifecycle
  status: {
    type: String,
    enum: [
      'Pending Garage Selection',
      'Pending Garage Approval',
      'Garage Approved',
      'In Progress',
      'Completed',
      'Rejected',
      'Cancelled'
    ],
    default: 'Pending Garage Selection'
  },

  // 🔹 Issue/Problem Description
  issue: { type: String, default: '' },

  // 🔹 Payment Info
  payment: {
    method: { type: String, enum: ['cash', 'card', 'online', 'upi'] },
    paid: { type: Boolean, default: false },
    amount: Number,
    txnId: String,
    date: { type: Date, default: Date.now }
  },

  // 🔹 Completion Data
  completionNotes: String,
  completionImages: [String],
  completedAt: Date,

  // 🔹 Customer Review
  review: {
    rating: { type: Number, min: 1, max: 5 },
    text: String,
    createdAt: Date
  }

}, { timestamps: true });

/* -----------------------------------------
   Indexes for Performance
------------------------------------------ */
ServiceRequestSchema.index({ location: '2dsphere' });
ServiceRequestSchema.index({ customerId: 1, status: 1 });
ServiceRequestSchema.index({ selectedGarageId: 1, status: 1 });
ServiceRequestSchema.index({ status: 1 });

/* -----------------------------------------
   Status Transition Logging
------------------------------------------ */
ServiceRequestSchema.pre('save', function(next) {
  if (this.isModified('status')) {
    try {
      console.log('[ServiceRequest]', String(this._id), 'status ->', this.status);
    } catch (_) {}
  }
  next();
});

/* -----------------------------------------
   Export Model
------------------------------------------ */
module.exports = mongoose.model('ServiceRequest', ServiceRequestSchema);

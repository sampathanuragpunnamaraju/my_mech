const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['2W', '4W'],
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    company: {
      type: String,
      required: true,
      trim: true,
    },
    number: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    color: {
      type: String,
      trim: true,
    },
    year: {
      type: Number,
      min: 1900,
      max: new Date().getFullYear() + 1,
    },
    fuelType: {
      type: String,
      enum: ['Petrol', 'Diesel', 'Electric', 'Hybrid', 'CNG'],
    },
    isLocked: {
      type: Boolean,
      default: false,
      comment: 'Locked when vehicle is in an active service request',
    },
    activeServiceRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ServiceRequest',
      default: null,
    },
    lastServiceDate: {
      type: Date,
    },
    totalServices: {
      type: Number,
      default: 0,
    },
    notes: {
      type: String,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient queries
vehicleSchema.index({ customerId: 1, createdAt: -1 });
vehicleSchema.index({ number: 1 }, { unique: true });
vehicleSchema.index({ isLocked: 1 });

// Virtual for service history
vehicleSchema.virtual('serviceHistory', {
  ref: 'ServiceRequest',
  localField: '_id',
  foreignField: 'vehicle.vehicleId',
});

// Pre-save middleware to ensure vehicle number is uppercase
vehicleSchema.pre('save', function (next) {
  if (this.number) {
    this.number = this.number.toUpperCase().replace(/\s+/g, '');
  }
  next();
});

// Instance method to lock vehicle
vehicleSchema.methods.lock = function (serviceRequestId) {
  this.isLocked = true;
  this.activeServiceRequestId = serviceRequestId;
  return this.save();
};

// Instance method to unlock vehicle
vehicleSchema.methods.unlock = function () {
  this.isLocked = false;
  this.activeServiceRequestId = null;
  this.lastServiceDate = new Date();
  this.totalServices += 1;
  return this.save();
};

// Static method to find available vehicles for a customer
vehicleSchema.statics.findAvailableByCustomer = function (customerId) {
  return this.find({ customerId, isLocked: false }).sort({ createdAt: -1 });
};

// Static method to find all vehicles by customer
vehicleSchema.statics.findByCustomer = function (customerId) {
  return this.find({ customerId }).sort({ createdAt: -1 });
};

const Vehicle = mongoose.model('Vehicle', vehicleSchema);

module.exports = Vehicle;

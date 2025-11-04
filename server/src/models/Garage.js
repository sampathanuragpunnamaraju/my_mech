const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const ServiceSchema = new Schema({
  key: {
    type: String,
    required: true
  },
  label: {
    type: String,
    required: true
  },
  basePrice: {
    type: Number,
    default: 0
  },
  durationMin: {
    type: Number,
    default: 30
  }
});

const ReviewSchema = new Schema({
  customerId: {
    type: Schema.Types.ObjectId,
    ref: 'Customer'
  },
  customerName: String,
  rating: {
    type: Number,
    min: 1,
    max: 5,
    required: true
  },
  text: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const GarageSchema = new Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    match: /^G\d{6}$/,
    uppercase: true
  },
  passwordHash: {
    type: String,
    required: true
  },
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
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      default: [0, 0]
    },
    address: String
  },
  address: {
    city: {
      type: String,
      required: true
    },
    state: {
      type: String,
      required: true
    },
    pincode: {
      type: String,
      required: true
    },
    landmark: String
  },
  services: [ServiceSchema],
  vehicleTypes: [{
    type: String,
    enum: ['2W', '4W']
  }],
  serviceModes: [{
    type: String,
    enum: ['on-spot', 'slot', 'both']
  }],
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected'],
    default: 'Pending'
  },
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  totalReviews: {
    type: Number,
    default: 0
  },
  reviews: [ReviewSchema],
  rejectionReason: String
}, {
  timestamps: true
});

// Create 2dsphere index for geospatial queries
GarageSchema.index({ location: '2dsphere' });
GarageSchema.index({ status: 1 });
GarageSchema.index({ 'address.city': 1, 'address.pincode': 1 });

module.exports = mongoose.model('Garage', GarageSchema);

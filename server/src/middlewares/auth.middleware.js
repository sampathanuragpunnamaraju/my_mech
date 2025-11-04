const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const Garage = require('../models/Garage');
const Customer = require('../models/Customer');

// Verify JWT token
exports.verifyToken = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'Access denied. No token provided.' 
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ 
      success: false, 
      message: 'Invalid or expired token.' 
    });
  }
};

// Role-based access control
exports.requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Authentication required.' 
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied. Insufficient permissions.' 
      });
    }

    next();
  };
};

// Check if garage is approved
exports.requireApprovedGarage = async (req, res, next) => {
  try {
    if (req.user.role !== 'garage') {
      return next();
    }

    const garage = await Garage.findById(req.user.id);
    
    if (!garage) {
      return res.status(404).json({ 
        success: false, 
        message: 'Garage not found.' 
      });
    }

    if (garage.status !== 'Approved') {
      return res.status(403).json({ 
        success: false, 
        message: 'Your garage registration is pending approval.',
        status: garage.status
      });
    }

    next();
  } catch (error) {
    return res.status(500).json({ 
      success: false, 
      message: 'Server error.' 
    });
  }
};

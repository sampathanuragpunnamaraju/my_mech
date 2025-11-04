const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { TOKEN_SECRET } = process.env;

/**
 * Authentication middleware to verify JWT token and attach user to request
 * @param {Array} roles - Array of allowed roles (e.g., ['customer', 'garage', 'admin'])
 * @returns {Function} Express middleware function
 */
const auth = (roles = []) => {
  return async (req, res, next) => {
    try {
      // Get token from header
      const token = req.header('Authorization')?.replace('Bearer ', '');
      
      if (!token) {
        return res.status(401).json({ 
          success: false, 
          message: 'No token, authorization denied' 
        });
      }

      // Verify token
      const decoded = jwt.verify(token, TOKEN_SECRET);
      
      // Check if user still exists
      const user = await User.findById(decoded.userId);
      if (!user) {
        return res.status(401).json({ 
          success: false, 
          message: 'User not found' 
        });
      }

      // Check if user has required role
      if (roles.length > 0 && !roles.includes(user.role)) {
        return res.status(403).json({ 
          success: false, 
          message: 'Not authorized to access this route' 
        });
      }

      // Attach user to request object
      req.user = user;
      next();
    } catch (error) {
      console.error('Auth middleware error:', error.message);
      
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({ 
          success: false, 
          message: 'Invalid token' 
        });
      }
      
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({ 
          success: false, 
          message: 'Token expired' 
        });
      }
      
      res.status(500).json({ 
        success: false, 
        message: 'Server error during authentication' 
      });
    }
  };
};

module.exports = auth;

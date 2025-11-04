const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const Garage = require('../models/Garage');
const Customer = require('../models/Customer');
const { sendWelcomeEmail } = require('../services/email.service');

// Generate JWT token
const generateToken = (user, role) => {
  return jwt.sign(
    { id: user._id, role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// Register user
exports.register = async (req, res) => {
  try {
    const { role, name, email, phone, password, ...otherData } = req.body;

    // Validate required fields
    if (!role || !name || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    let user;
    let Model;

    switch (role) {
      case 'admin':
        Model = Admin;
        user = new Admin({ name, email, phone, passwordHash });
        break;
      
      case 'customer':
        Model = Customer;
        user = new Customer({ 
          name, 
          email, 
          phone, 
          passwordHash,
          location: otherData.location || {}
        });
        break;
      
      case 'garage':
        return res.status(400).json({
          success: false,
          message: 'Please use /api/garage/register for garage registration'
        });
      
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid role'
        });
    }

    // Check if user already exists
    const existingUser = await Model.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    await user.save();

    // Send welcome email (async, don't wait)
    sendWelcomeEmail(email, name, role).catch(err => 
      console.error('Failed to send welcome email:', err)
    );

    const token = generateToken(user, role);

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Registration failed'
    });
  }
};

// Login user
exports.login = async (req, res) => {
  try {
    const { email, password, role } = req.body;
    console.log('Login attempt:', { email, role, hasPassword: !!password });
    console.log('Request body:', req.body);

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    let user;
    let userRole;

    // If role is specified, search in that collection only
    if (role) {
      const Model = role === 'admin' ? Admin : role === 'garage' ? Garage : Customer;
      user = await Model.findOne({ email });
      userRole = role;
    } else {
      // Search across all collections
      user = await Admin.findOne({ email });
      if (user) userRole = 'admin';
      
      if (!user) {
        user = await Garage.findOne({ email });
        if (user) userRole = 'garage';
      }
      
      if (!user) {
        user = await Customer.findOne({ email });
        if (user) userRole = 'customer';
      }
    }

    if (!user) {
      console.log('User not found for email:', email);
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    console.log('User found:', { id: user._id, email: user.email, role: userRole });

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    console.log('Password validation:', isPasswordValid);
    
    if (!isPasswordValid) {
      console.log('Password mismatch for user:', email);
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check garage status
    if (userRole === 'garage') {
      if (user.status === 'Rejected') {
        return res.status(403).json({
          success: false,
          message: 'Your garage registration has been rejected. Please contact support.'
        });
      }
      if (user.status !== 'Approved') {
        return res.status(403).json({
          success: false,
          message: 'Your garage is not yet approved by admin.'
        });
      }
    }

    const token = generateToken(user, userRole);

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: userRole,
        ...(userRole === 'garage' && { 
          status: user.status,
          username: user.username 
        })
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed'
    });
  }
};

// Get current user profile
exports.me = async (req, res) => {
  try {
    const { id, role } = req.user;
    
    let user;
    const Model = role === 'admin' ? Admin : role === 'garage' ? Garage : Customer;
    user = await Model.findById(id).select('-passwordHash');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user: {
        ...user.toObject(),
        role
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch profile'
    });
  }
};

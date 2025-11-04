const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Garage = require('../models/Garage');
const ServiceRequest = require('../models/ServiceRequest');
const { validateOTP } = require('../services/otp.service');

// Generate JWT token
const generateToken = (user, role) => {
  return jwt.sign(
    { id: user._id, role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// ===== Aliases to match requested controller names (spec compliance) =====
// Step 3: Garage approves → Garage Approved
exports.garageApproveRequest = async (req, res) => {
  return exports.approveServiceRequest
    ? exports.approveServiceRequest(req, res)
    : exports.approveRequest(req, res);
};

// Step 5: Garage completes service → Completed
exports.completeService = async (req, res) => {
  return exports.markServiceComplete
    ? exports.markServiceComplete(req, res)
    : exports.markServiceCompleted(req, res);
};

// Register garage (3-step form)
exports.registerGarage = async (req, res) => {
  try {
    const {
      // Step 1: Account Info
      username,
      password,
      name,
      email,
      phone,
      // Step 2: Location Info
      city,
      state,
      pincode,
      landmark,
      longitude,
      latitude,
      // Step 3: Service Info
      vehicleTypes,
      services,
      serviceModes
    } = req.body;

    // Validate username format (G + 6 digits)
    if (!username || !/^G\d{6}$/.test(username.toUpperCase())) {
      return res.status(400).json({
        success: false,
        message: 'Username must start with G followed by 6 digits (e.g., G123456)'
      });
    }

    // Check if username or email already exists
    const existingGarage = await Garage.findOne({
      $or: [
        { username: username.toUpperCase() },
        { email: email.toLowerCase() }
      ]
    });

    if (existingGarage) {
      return res.status(400).json({
        success: false,
        message: existingGarage.username === username.toUpperCase()
          ? 'Username already exists'
          : 'Email already exists'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create garage
    const garage = new Garage({
      username: username.toUpperCase(),
      passwordHash,
      name,
      email: email.toLowerCase(),
      phone,
      address: {
        city,
        state,
        pincode,
        landmark
      },
      location: {
        type: 'Point',
        coordinates: [parseFloat(longitude) || 0, parseFloat(latitude) || 0],
        address: `${landmark ? landmark + ', ' : ''}${city}, ${state} - ${pincode}`
      },
      vehicleTypes: vehicleTypes || [],
      services: services || [],
      serviceModes: serviceModes || [],
      status: 'Pending'
    });

    await garage.save();

    const token = generateToken(garage, 'garage');

    res.status(201).json({
      success: true,
      message: 'Garage registered successfully. Awaiting admin approval.',
      token,
      garage: {
        id: garage._id,
        username: garage.username,
        name: garage.name,
        email: garage.email,
        status: garage.status
      }
    });
  } catch (error) {
    console.error('Garage registration error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Garage registration failed'
    });
  }
};

// Get garage profile
exports.getGarageProfile = async (req, res) => {
  try {
    const garageId = req.params.id || req.user.id;
    const garage = await Garage.findById(garageId).select('-passwordHash');

    if (!garage) {
      return res.status(404).json({
        success: false,
        message: 'Garage not found'
      });
    }

    res.json({
      success: true,
      garage
    });
  } catch (error) {
    console.error('Get garage profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch garage profile'
    });
  }
};

// Update garage profile
exports.updateProfile = async (req, res) => {
  try {
    const garageId = req.user.id;
    const updates = req.body;

    // Prevent updating certain fields
    delete updates.username;
    delete updates.passwordHash;
    delete updates.status;
    delete updates.rating;
    delete updates.reviews;

    const garage = await Garage.findByIdAndUpdate(
      garageId,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-passwordHash');

    if (!garage) {
      return res.status(404).json({
        success: false,
        message: 'Garage not found'
      });
    }

    res.json({
      success: true,
      message: 'Profile updated successfully',
      garage
    });
  } catch (error) {
    console.error('Update garage profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile'
    });
  }
};

// Get assigned service requests - UPDATED FOR NEW STATUS FLOW
exports.getAssignedRequests = async (req, res) => {
  try {
    const garageId = req.user.id;
    const { status } = req.query;

    const query = { selectedGarageId: garageId };

    if (status) {
      query.status = status;
    } else {
      query.status = { 
        $in: [
          'Pending Garage Approval',
          'Garage Approved',
          'In Progress',
          'Completed'
        ]
      };
    }

    const requests = await ServiceRequest.find(query)
      .populate('customerId', 'name phone email')
      .populate('selectedGarageId', 'name')
      .sort({ selectedAt: -1, createdAt: -1 });

    console.log(`Garage ${garageId} assigned requests:`, {
      count: requests.length,
      statuses: requests.map(r => r.status)
    });

    res.json({
      success: true,
      count: requests.length,
      requests
    });
  } catch (error) {
    console.error('Get assigned requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch assigned requests'
    });
  }
};

// Get all requests (for garage dashboard)
exports.getAllRequests = async (req, res) => {
  try {
    const garageId = req.user.id;

    const pendingApproval = await ServiceRequest.find({
      selectedGarageId: garageId,
      status: 'Pending Garage Approval'
    }).populate('customerId', 'name phone email');

    const approved = await ServiceRequest.find({
      selectedGarageId: garageId,
      status: 'Garage Approved'
    }).populate('customerId', 'name phone email');

    const inProgress = await ServiceRequest.find({
      selectedGarageId: garageId,
      status: 'In Progress'
    }).populate('customerId', 'name phone email');

    const completed = await ServiceRequest.find({
      selectedGarageId: garageId,
      status: 'Completed'
    }).populate('customerId', 'name phone email').limit(20);

    res.json({
      success: true,
      data: {
        pendingApproval,
        approved,
        inProgress,
        completed
      }
    });
  } catch (error) {
    console.error('Get all requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch requests'
    });
  }
};

// Enter OTP to start service
exports.enterOTP = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { otp } = req.body;
    const garageId = req.user.id;

    if (!otp) {
      return res.status(400).json({
        success: false,
        message: 'Please provide OTP'
      });
    }

    const request = await ServiceRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    if (request.assignedGarageId.toString() !== garageId) {
      return res.status(403).json({
        success: false,
        message: 'This request is not assigned to you'
      });
    }

    if (request.status !== 'Assigned') {
      return res.status(400).json({
        success: false,
        message: 'Invalid request status'
      });
    }

    // Validate OTP
    const otpValidation = await validateOTP(requestId, otp);

    if (!otpValidation.valid) {
      return res.status(400).json({
        success: false,
        message: otpValidation.message,
        attemptsRemaining: otpValidation.attemptsRemaining
      });
    }

    // Update request status to InProgress
    request.status = 'InProgress';
    request.otpId = otpValidation.otpId;
    await request.save();

    res.json({
      success: true,
      message: 'OTP verified successfully. Service started.',
      request
    });
  } catch (error) {
    console.error('Enter OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify OTP'
    });
  }
};

// Mark service as complete
exports.markComplete = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { notes, images } = req.body;
    const garageId = req.user.id;

    const request = await ServiceRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    if (request.assignedGarageId.toString() !== garageId) {
      return res.status(403).json({
        success: false,
        message: 'This request is not assigned to you'
      });
    }

    if (request.status !== 'InProgress') {
      return res.status(400).json({
        success: false,
        message: 'Service must be in progress to mark as complete'
      });
    }

    request.status = 'Completed';
    request.completionNotes = notes || '';
    request.completionImages = images || [];
    await request.save();

    res.json({
      success: true,
      message: 'Service marked as completed',
      request
    });
  } catch (error) {
    console.error('Mark complete error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark service as complete'
    });
  }
};

// Search nearby garages (public endpoint)
exports.searchGarages = async (req, res) => {
  try {
    const { longitude, latitude, radius, vehicleType, serviceType } = req.query;

    if (!longitude || !latitude) {
      return res.status(400).json({
        success: false,
        message: 'Please provide longitude and latitude'
      });
    }

    const maxDistance = parseInt(radius) || parseInt(process.env.DEFAULT_SEARCH_RADIUS_METERS) || 5000;

    const query = {
      status: 'Approved',
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)]
          },
          $maxDistance: maxDistance
        }
      }
    };

    if (vehicleType) {
      query.vehicleTypes = vehicleType;
    }

    if (serviceType) {
      query['services.key'] = serviceType;
    }

    const garages = await Garage.find(query)
      .select('-passwordHash -reviews')
      .limit(10);

    res.json({
      success: true,
      count: garages.length,
      garages
    });
  } catch (error) {
    console.error('Search garages error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search garages'
    });
  }
};

// Enter OTP to start service - NEW ENDPOINT
exports.enterOTP = async (req, res) => {
  try {
    const garageId = req.user.id;
    const { requestId } = req.params;
    const { otp } = req.body;

    console.log('Garage entering OTP:', { garageId, requestId, hasOtp: !!otp });

    if (!otp) {
      return res.status(400).json({
        success: false,
        message: 'Please provide OTP'
      });
    }

    const request = await ServiceRequest.findById(requestId)
      .populate('otpId');
    
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    if (request.selectedGarageId.toString() !== garageId) {
      return res.status(403).json({
        success: false,
        message: 'This request is not assigned to your garage'
      });
    }

    if (request.status !== 'Awaiting Garage Verification') {
      return res.status(400).json({
        success: false,
        message: 'Invalid request status for OTP verification'
      });
    }

    if (!request.otpId) {
      return res.status(400).json({
        success: false,
        message: 'No OTP generated for this request'
      });
    }

    // Validate OTP
    const isValidOTP = await validateOTP(request.otpId._id, otp);
    
    if (!isValidOTP.success) {
      console.log('OTP validation failed:', isValidOTP.message);
      return res.status(400).json({
        success: false,
        message: isValidOTP.message,
        attemptsRemaining: isValidOTP.attemptsRemaining
      });
    }

    // OTP is valid - start service
    request.status = 'In Service';
    request.assignedGarageId = garageId;
    await request.save();

    console.log('OTP verified successfully, service started:', requestId);

    // Emit socket events
    const io = req.app.get('io');
    if (io) {
      io.to(`customer-${request.customerId}`).emit('request:inservice', {
        requestId: request._id
      });
      console.log(`Emitted request:inservice to customer-${request.customerId}`);
      
      io.to('admin-room').emit('request:inservice', {
        requestId: request._id,
        garageId
      });
      console.log('Emitted request:inservice to admin-room');
    }

    res.json({
      success: true
    });
  } catch (error) {
    console.error('Enter OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify OTP'
    });
  }
};

// Complete service - NEW ENDPOINT
exports.completeService = async (req, res) => {
  try {
    const garageId = req.user.id;
    const { requestId } = req.params;
    const { notes, photos } = req.body;

    const request = await ServiceRequest.findById(requestId);
    
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    if (request.assignedGarageId.toString() !== garageId) {
      return res.status(403).json({
        success: false,
        message: 'This request is not assigned to your garage'
      });
    }

    if (request.status !== 'In Service') {
      return res.status(400).json({
        success: false,
        message: 'Service is not in progress'
      });
    }

    // Complete service
    request.status = 'Completed';
    request.completionNotes = notes;
    request.completionImages = photos || [];
    await request.save();

    // Unlock vehicle
    const Customer = require('../models/Customer');
    const customer = await Customer.findById(request.customerId);
    if (customer) {
      const vehicle = customer.vehicles.id(request.vehicle.vehicleId);
      if (vehicle) {
        vehicle.isLocked = false;
        await customer.save();
      }
    }

    // Emit socket events
    const io = req.app.get('io');
    if (io) {
      io.to(`customer_${request.customerId}`).emit('request:completed', {
        requestId: request._id,
        message: 'Service has been completed'
      });
      
      io.to('admin').emit('request:completed', {
        requestId: request._id,
        garageId,
        message: 'Service completed'
      });
    }

    res.json({
      success: true,
      message: 'Service completed successfully',
      request
    });
  } catch (error) {
    console.error('Complete service error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to complete service'
    });
  }
};

// Get pending requests for garage approval workflow
exports.getPendingRequests = async (req, res) => {
  try {
    const garageId = req.user.id;

    const requests = await ServiceRequest.find({
      selectedGarageId: garageId,
      status: 'Pending Garage Approval'
    })
    .populate('customerId', 'name phone email')
    .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: requests.length,
      requests
    });
  } catch (error) {
    console.error('Get pending requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending requests'
    });
  }
};

// Approve service request - NEW GARAGE APPROVAL WORKFLOW
exports.approveRequest = async (req, res) => {
  try {
    const garageId = req.user.id;
    const { requestId } = req.params;

    const request = await ServiceRequest.findById(requestId)
      .populate('customerId', 'name phone email');
    
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    if (request.selectedGarageId.toString() !== garageId) {
      return res.status(403).json({
        success: false,
        message: 'This request is not assigned to your garage'
      });
    }

    if (request.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: 'Request is not in pending status'
      });
    }

    // Get garage details
    const Garage = require('../models/Garage');
    const garage = await Garage.findById(garageId);
    
    if (!garage) {
      return res.status(404).json({
        success: false,
        message: 'Garage not found'
      });
    }

    // Update request status to "Approved by Garage"
    request.status = 'Approved by Garage';
    await request.save();

    // Generate and send OTP
    const { generateAndSendOtp } = require('../services/otp.service');
    const otpResult = await generateAndSendOtp(
      request._id,
      request.customerId,
      garage
    );

    console.log('Request approved by garage:', requestId);

    // Emit socket events
    const io = req.app.get('io');
    if (io) {
      // Notify customer
      io.to(`customer-${request.customerId._id}`).emit('request:approved', {
        requestId: request._id,
        message: 'Garage approved your request. OTP has been sent to your registered number.'
      });
      
      // Notify admin
      io.to('admin-room').emit('request:approved', {
        requestId: request._id,
        garageId
      });
    }

    res.json({
      success: true,
      message: 'Request approved. OTP has been sent to customer and garage.',
      otpId: otpResult.otpId
    });
  } catch (error) {
    console.error('Approve request error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to approve request'
    });
  }
};

// Reject service request
exports.rejectRequest = async (req, res) => {
  try {
    const garageId = req.user.id;
    const { requestId } = req.params;
    const { reason } = req.body;

    const request = await ServiceRequest.findById(requestId)
      .populate('customerId', 'name phone email');
    
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    if (request.selectedGarageId.toString() !== garageId) {
      return res.status(403).json({
        success: false,
        message: 'This request is not assigned to your garage'
      });
    }

    if (request.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: 'Request is not in pending status'
      });
    }

    // Update request status to "Rejected"
    request.status = 'Rejected';
    request.rejectionReason = reason || 'No reason provided';
    await request.save();

    console.log('Request rejected by garage:', requestId);

    // Emit socket events
    const io = req.app.get('io');
    if (io) {
      // Notify customer
      io.to(`customer-${request.customerId._id}`).emit('request:rejected', {
        requestId: request._id,
        reason: request.rejectionReason
      });
      
      // Notify admin
      io.to('admin-room').emit('request:rejected', {
        requestId: request._id,
        garageId
      });
    }

    res.json({
      success: true,
      message: 'Request rejected successfully'
    });
  } catch (error) {
    console.error('Reject request error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reject request'
    });
  }
};

// Verify OTP for garage approval workflow
exports.verifyApprovalOTP = async (req, res) => {
  try {
    const garageId = req.user.id;
    const { requestId } = req.params;
    const { otp } = req.body;

    if (!otp) {
      return res.status(400).json({
        success: false,
        message: 'OTP is required'
      });
    }

    const request = await ServiceRequest.findById(requestId)
      .populate('customerId', 'name phone email');
    
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    if (request.selectedGarageId.toString() !== garageId) {
      return res.status(403).json({
        success: false,
        message: 'This request is not assigned to your garage'
      });
    }

    if (request.status !== 'Approved by Garage') {
      return res.status(400).json({
        success: false,
        message: 'Request is not in approved status'
      });
    }

    // Validate OTP
    const { validateOTP } = require('../services/otp.service');
    const otpResult = await validateOTP(request._id, otp);
    
    if (!otpResult.valid) {
      return res.status(400).json({
        success: false,
        message: otpResult.message,
        attemptsRemaining: otpResult.attemptsRemaining
      });
    }

    // Update request status to "Verified"
    request.status = 'Verified';
    request.otpId = otpResult.otpId;
    await request.save();

    console.log('OTP verified for garage approval:', requestId);

    // Emit socket events
    const io = req.app.get('io');
    if (io) {
      // Notify customer
      io.to(`customer-${request.customerId._id}`).emit('request:verified', {
        requestId: request._id,
        message: 'OTP verified successfully. Service will begin shortly.'
      });
      
      // Notify admin
      io.to('admin-room').emit('request:verified', {
        requestId: request._id,
        garageId
      });
    }

    res.json({
      success: true,
      message: 'OTP verified successfully. Request is now verified.'
    });
  } catch (error) {
    console.error('Verify approval OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify OTP'
    });
  }
};

// Mark service as completed - NEW SERVICE COMPLETION WORKFLOW
exports.markServiceCompleted = async (req, res) => {
  try {
    const garageId = req.user.id;
    const { requestId } = req.params;
    const { notes, images } = req.body;

    const request = await ServiceRequest.findById(requestId)
      .populate('customerId', 'name phone email');
    
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    if (request.selectedGarageId.toString() !== garageId) {
      return res.status(403).json({
        success: false,
        message: 'This request is not assigned to your garage'
      });
    }

    if (request.status !== 'Verified') {
      return res.status(400).json({
        success: false,
        message: 'Request must be verified before marking as completed'
      });
    }

    // Update request status to "Service Completed"
    request.status = 'Service Completed';
    request.completionNotes = notes || 'Service completed successfully';
    request.completionImages = images || [];
    await request.save();

    console.log('Service marked as completed:', requestId);

    // Emit socket events
    const io = req.app.get('io');
    if (io) {
      // Notify customer
      io.to(`customer-${request.customerId._id}`).emit('service:completed', {
        requestId: request._id,
        message: 'Service completed! Please proceed with payment and review.'
      });
      
      // Notify admin
      io.to('admin-room').emit('service:completed', {
        requestId: request._id,
        garageId
      });
    }

    res.json({
      success: true,
      message: 'Service marked as completed successfully'
    });
  } catch (error) {
    console.error('Mark service completed error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark service as completed'
    });
  }
};

// STEP 3: Garage approves service request - NEW WORKFLOW
exports.approveServiceRequest = async (req, res) => {
  try {
    const garageId = req.user.id;
    const { requestId } = req.params;

    console.log('Step 3: Garage approving request:', { garageId, requestId });

    // Find the service request
    const request = await ServiceRequest.findById(requestId)
      .populate('customerId', 'name phone email');

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    // Validate that this garage is selected for this request
    if (request.selectedGarageId.toString() !== garageId) {
      return res.status(403).json({
        success: false,
        message: 'This request is not assigned to your garage'
      });
    }

    // Validate current status
    if (request.status !== 'Pending Garage Approval') {
      return res.status(400).json({
        success: false,
        message: `Cannot approve request with status: ${request.status}`
      });
    }

    // STEP 3: Update status to "Garage Approved" and trigger OTP generation
    request.status = 'Garage Approved';
    request.approvedAt = new Date();
    await request.save();

    console.log('Step 3 Complete - Request approved by garage:', {
      requestId,
      garageId,
      customerName: request.customerId.name,
      status: request.status
    });

    // STEP 4: Auto-generate OTP (5 minutes expiry)
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiresAt = new Date();
    otpExpiresAt.setMinutes(otpExpiresAt.getMinutes() + 5);

    request.otp = otp;
    request.otpExpiresAt = otpExpiresAt;
    await request.save();

    console.log('Step 4 Auto-triggered - OTP generated:', {
      requestId,
      otp: process.env.NODE_ENV === 'development' ? otp : '******',
      expiresAt: otpExpiresAt
    });

    // Emit socket events
    const io = req.app.get('io');
    if (io) {
      // Notify customer about approval and OTP
      io.to(`customer-${request.customerId._id}`).emit('request:approved', {
        requestId: request._id,
        status: request.status,
        otp: process.env.NODE_ENV === 'development' ? otp : undefined,
        message: 'Your service request has been approved! Please verify the OTP to start service.'
      });

      // Notify admin about the approval
      io.to('admin-room').emit('request:approved', {
        requestId: request._id,
        garageId,
        customerName: request.customerId.name,
        status: request.status
      });
    }

    res.json({
      success: true,
      message: 'Service request approved successfully. OTP sent to customer.',
      data: {
        requestId: request._id,
        status: request.status,
        otp: process.env.NODE_ENV === 'development' ? otp : undefined,
        otpExpiresAt
      }
    });

  } catch (error) {
    console.error('Step 3 Error - Approve service request:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to approve service request'
    });
  }
};

// STEP 6: Garage marks service as completed - NEW WORKFLOW
exports.markServiceComplete = async (req, res) => {
  try {
    const garageId = req.user.id;
    const { requestId } = req.params;
    const { notes } = req.body;

    console.log('Step 6: Garage marking service as completed:', { garageId, requestId });

    // Find the service request
    const request = await ServiceRequest.findById(requestId)
      .populate('customerId', 'name phone email')
      .populate('selectedGarageId', 'name phone address');

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    // Validate that this garage is handling this request
    if (request.selectedGarageId._id.toString() !== garageId) {
      return res.status(403).json({
        success: false,
        message: 'This request is not assigned to your garage'
      });
    }

    // Validate current status
    if (request.status !== 'In Progress') {
      return res.status(400).json({
        success: false,
        message: `Cannot complete request with status: ${request.status}`
      });
    }

    // STEP 6: Update status to "Completed"
    request.status = 'Completed';
    request.completedAt = new Date();
    if (notes) {
      request.completionNotes = notes;
    }
    await request.save();

    console.log('Step 6 Complete - Service marked as completed:', {
      requestId,
      garageId,
      customerName: request.customerId.name,
      status: request.status,
      completedAt: request.completedAt
    });

    // Emit socket events
    const io = req.app.get('io');
    if (io) {
      // Notify customer about service completion
      io.to(`customer-${request.customerId._id}`).emit('service:completed', {
        requestId: request._id,
        status: request.status,
        garageName: request.selectedGarageId.name,
        completedAt: request.completedAt,
        message: 'Your service has been completed! You can now proceed with payment and review.'
      });

      // Notify admin
      io.to('admin-room').emit('service:completed', {
        requestId: request._id,
        customerId: request.customerId._id,
        garageId,
        status: request.status,
        completedAt: request.completedAt
      });
    }

    res.json({
      success: true,
      message: 'Service marked as completed successfully',
      data: {
        requestId: request._id,
        status: request.status,
        completedAt: request.completedAt
      }
    });

  } catch (error) {
    console.error('Step 6 Error - Mark service complete:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark service as completed'
    });
  }
};

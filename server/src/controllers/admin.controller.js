const Garage = require('../models/Garage');
const ServiceRequest = require('../models/ServiceRequest');
const Customer = require('../models/Customer');
const { generateOTP } = require('../services/otp.service');
const { sendGarageApprovalEmail } = require('../services/email.service');
const { sendGarageApprovalSMS, sendOTPSMS } = require('../services/sms.service');

// Get dashboard statistics
exports.getDashboardStats = async (req, res) => {
  try {
    const pendingGarages = await Garage.countDocuments({ status: 'Pending' });
    const approvedGarages = await Garage.countDocuments({ status: 'Approved' });
    const totalCustomers = await Customer.countDocuments();
    
    const pendingRequests = await ServiceRequest.countDocuments({ 
      status: 'Pending'
    });
    const pendingAdminApproval = await ServiceRequest.countDocuments({ 
      status: 'Pending Admin Approval' 
    });
    const awaitingGarageVerification = await ServiceRequest.countDocuments({ 
      status: 'Awaiting Garage Verification' 
    });
    const inServiceRequests = await ServiceRequest.countDocuments({ status: 'In Service' });
    const completedRequests = await ServiceRequest.countDocuments({ status: 'Completed' });

    res.json({
      success: true,
      stats: {
        garages: {
          pending: pendingGarages,
          approved: approvedGarages,
          total: pendingGarages + approvedGarages
        },
        customers: totalCustomers,
        requests: {
          pending: pendingRequests,
          pendingAdminApproval: pendingAdminApproval,
          awaitingGarageVerification: awaitingGarageVerification,
          inService: inServiceRequests,
          completed: completedRequests,
          total: pendingRequests + pendingAdminApproval + awaitingGarageVerification + inServiceRequests + completedRequests
        }
      }
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard statistics'
    });
  }
};

// Send OTP after garage approval (Spec: Admin triggers OTP post-approval)
exports.adminSendOtp = async (req, res) => {
  try {
    const { id: requestId } = req.params;

    const request = await ServiceRequest.findById(requestId)
      .populate('customerId', 'name phone')
      .populate('selectedGarageId', 'name phone');

    if (!request) {
      return res.status(404).json({ success: false, message: 'Service request not found' });
    }

    if (request.status !== 'Garage Approved') {
      return res.status(400).json({ success: false, message: 'Request must be Garage Approved before sending OTP' });
    }

    if (!request.selectedGarageId) {
      return res.status(400).json({ success: false, message: 'No garage selected for this request' });
    }

    const otp = generateOTP();
    const expiryMinutes = parseInt(process.env.OTP_EXPIRY_MINUTES || '5', 10);
    request.otp = otp;
    request.otpExpiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);
    await request.save();

    const { sendOTPSMS } = require('../services/sms.service');
    // Send to customer
    if (request.customerId?.phone) {
      sendOTPSMS(request.customerId.phone, otp, request.customerId.name)
        .catch(err => console.error('Failed to send OTP SMS to customer:', err));
    }
    // Optionally notify garage
    if (request.selectedGarageId?.phone) {
      sendOTPSMS(request.selectedGarageId.phone, otp, request.selectedGarageId.name)
        .catch(err => console.error('Failed to send OTP SMS to garage:', err));
    }

    // Socket notifications
    const io = req.app.get('io');
    if (io) {
      io.to(`customer-${request.customerId._id}`).emit('otp:sent', { requestId: request._id, expiresAt: request.otpExpiresAt });
      io.to(`garage-${request.selectedGarageId._id}`).emit('otp:sent', { requestId: request._id, expiresAt: request.otpExpiresAt });
    }

    return res.json({
      success: true,
      message: 'OTP sent successfully',
      data: {
        requestId: request._id,
        expiresAt: request.otpExpiresAt,
        otp: process.env.NODE_ENV === 'development' ? otp : undefined
      }
    });
  } catch (error) {
    console.error('Admin send OTP error:', error);
    return res.status(500).json({ success: false, message: 'Failed to send OTP' });
  }
};

// Get all garages with filtering
exports.getGarages = async (req, res) => {
  try {
    const { status, city, search } = req.query;
    
    const query = {};
    if (status) query.status = status;
    if (city) query['address.city'] = new RegExp(city, 'i');
    if (search) {
      query.$or = [
        { name: new RegExp(search, 'i') },
        { username: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') }
      ];
    }

    const garages = await Garage.find(query)
      .select('-passwordHash')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: garages.length,
      garages
    });
  } catch (error) {
    console.error('Get garages error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch garages'
    });
  }
};

// Get single garage details
exports.getGarageDetails = async (req, res) => {
  try {
    const { garageId } = req.params;
    
    const garage = await Garage.findById(garageId).select('-passwordHash');
    if (!garage) {
      return res.status(404).json({
        success: false,
        message: 'Garage not found'
      });
    }

    // Get garage statistics
    const totalRequests = await ServiceRequest.countDocuments({ assignedGarageId: garageId });
    const completedRequests = await ServiceRequest.countDocuments({ 
      assignedGarageId: garageId,
      status: 'Completed'
    });

    res.json({
      success: true,
      garage,
      stats: {
        totalRequests,
        completedRequests
      }
    });
  } catch (error) {
    console.error('Get garage details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch garage details'
    });
  }
};

// Approve or reject garage
exports.updateGarageStatus = async (req, res) => {
  try {
    const { garageId } = req.params;
    const { approved, reason } = req.body;

    const garage = await Garage.findById(garageId);
    if (!garage) {
      return res.status(404).json({
        success: false,
        message: 'Garage not found'
      });
    }

    if (garage.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: 'Garage has already been reviewed'
      });
    }

    garage.status = approved ? 'Approved' : 'Rejected';
    if (!approved && reason) {
      garage.rejectionReason = reason;
    }
    await garage.save();

    // Send notification email and SMS (async)
    sendGarageApprovalEmail(garage.email, garage.name, approved, reason)
      .catch(err => console.error('Failed to send approval email:', err));
    
    sendGarageApprovalSMS(garage.phone, garage.name, approved)
      .catch(err => console.error('Failed to send approval SMS:', err));

    res.json({
      success: true,
      message: `Garage ${approved ? 'approved' : 'rejected'} successfully`,
      garage
    });
  } catch (error) {
    console.error('Update garage status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update garage status'
    });
  }
};

// Get all service requests
exports.getServiceRequests = async (req, res) => {
  try {
    const { status, customerId, garageId } = req.query;

    const query = {};
    if (status) query.status = status;
    if (customerId) query.customerId = customerId;
    if (garageId) query.selectedGarageId = garageId;

    const requests = await ServiceRequest.find(query)
      .populate('customerId', 'name phone email')
      .populate('selectedGarageId', 'name phone email address')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: requests.length,
      requests
    });
  } catch (error) {
    console.error('Get service requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch service requests'
    });
  }
};

// Get single service request details
exports.getRequestDetails = async (req, res) => {
  try {
    const { requestId } = req.params;
    
    const request = await ServiceRequest.findById(requestId)
      .populate('customerId', 'name phone email location')
      .populate('assignedGarageId', 'name phone email address location')
      .populate('selectedGarageId', 'name phone email address');

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    res.json({
      success: true,
      request
    });
  } catch (error) {
    console.error('Get request details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch request details'
    });
  }
};

// Assign garage to service request and send OTP
exports.assignGarage = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { garageId } = req.body;

    const request = await ServiceRequest.findById(requestId)
      .populate('customerId', 'name phone email');
    
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    if (request.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: 'Request has already been processed'
      });
    }

    const garage = await Garage.findById(garageId);
    if (!garage) {
      return res.status(404).json({
        success: false,
        message: 'Garage not found'
      });
    }

    if (garage.status !== 'Approved') {
      return res.status(400).json({
        success: false,
        message: 'Garage is not approved'
      });
    }

    // Generate and send OTP
    const otp = generateOTP();
    const otpRecord = await createOTPRecord(requestId, request.customerId._id, otp);

    // Update request
    request.assignedGarageId = garageId;
    request.assignedGarageName = garage.name;
    request.status = 'Assigned';
    request.otpId = otpRecord._id;
    await request.save();

    // Send OTP to customer
    sendOTPSMS(request.customerId.phone, otp, request.customerId.name)
      .catch(err => console.error('Failed to send OTP SMS:', err));

    res.json({
      success: true,
      message: 'Garage assigned and OTP sent to customer',
      request,
      otp: process.env.NODE_ENV === 'development' ? otp : undefined // Only in dev
    });
  } catch (error) {
    console.error('Assign garage error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to assign garage'
    });
  }
};

// Send top 3 garages to customer - NEW FLOW
exports.sendTopGarages = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { garageIds } = req.body;

    console.log('Sending top 3 garages:', { requestId, garageIds });

    if (!garageIds || !Array.isArray(garageIds) || garageIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide garageIds array with garage IDs'
      });
    }

    const request = await ServiceRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    if (request.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: 'Request is not in pending status'
      });
    }

    // Fetch garage details with distance calculation
    const [longitude, latitude] = request.location.coordinates;
    
    const garageDetails = await Garage.find({ _id: { $in: garageIds } })
      .select('businessName address rating services location phone email');

    const candidateGarages = garageDetails.map(garage => {
      // Calculate distance
      const garageCoords = garage.location.coordinates;
      const distance = calculateDistance(latitude, longitude, garageCoords[1], garageCoords[0]);
      
      return {
        garageId: garage._id,
        garageName: garage.businessName,
        distanceMeters: Math.round(distance * 1000),
        estimatedPrice: garage.services?.find(s => request.serviceTypes.includes(s.key))?.basePrice || 500,
        rating: garage.rating || 4.0,
        address: garage.address,
        phone: garage.phone,
        email: garage.email
      };
    });

    // Update request with candidate garages
    request.candidateGarages = candidateGarages;
    request.status = 'CandidateSent';
    await request.save();

    console.log('Updated request with candidates:', candidateGarages.length);

    // Emit socket event to specific customer room
    const io = req.app.get('io');
    if (io) {
      io.to(`customer-${request.customerId}`).emit('request:candidates', {
        requestId: request._id,
        garages: candidateGarages
      });
      console.log(`Emitted request:candidates to customer-${request.customerId}`);
    }

    res.json({
      success: true
    });
  } catch (error) {
    console.error('Send top garages error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send top garages'
    });
  }
};

// Helper function to calculate distance
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the Earth in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// Generate OTP for selected garage - NEW ENDPOINT
exports.generateOTP = async (req, res) => {
  try {
    const { requestId } = req.params;

    const request = await ServiceRequest.findById(requestId)
      .populate('customerId', 'name phone email');
    
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    if (request.status !== 'Pending Admin Approval') {
      return res.status(400).json({
        success: false,
        message: 'Request is not in Pending Admin Approval status'
      });
    }

    if (!request.selectedGarageId) {
      return res.status(400).json({
        success: false,
        message: 'No garage selected for this request'
      });
    }

    // Generate and store OTP
    const otp = generateOTP();
    const otpRecord = await createOTPRecord(requestId, request.customerId._id, otp);

    request.otpId = otpRecord._id;
    request.status = 'Awaiting Garage Verification';
    await request.save();

    // Send OTP to customer
    const { sendOTPSMS } = require('../services/sms.service');
    sendOTPSMS(request.customerId.phone, otp, request.customerId.name)
      .catch(err => console.error('Failed to send OTP SMS:', err));

    console.log('OTP generated for request:', requestId, 'OTP (dev only):', process.env.NODE_ENV === 'development' ? otp : '[HIDDEN]');

    // Emit socket events
    const io = req.app.get('io');
    if (io) {
      // Notify customer
      io.to(`customer-${request.customerId._id}`).emit('otp:sent', {
        requestId: request._id
      });
      console.log(`Emitted otp:sent to customer-${request.customerId._id}`);
      
      // Notify selected garage
      io.to(`garage-${request.selectedGarageId}`).emit('otp:required', {
        requestId: request._id
      });
      console.log(`Emitted otp:required to garage-${request.selectedGarageId}`);
    }

    res.json({
      success: true
    });
  } catch (error) {
    console.error('Generate OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate OTP'
    });
  }
};

// Mark request as completed (admin confirmation)
exports.markRequestComplete = async (req, res) => {
  try {
    const { requestId } = req.params;

    const request = await ServiceRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    if (request.status !== 'Completed') {
      request.status = 'Completed';
      await request.save();
    }

    // Unlock vehicle
    const customer = await Customer.findById(request.customerId);
    if (customer) {
      const vehicle = customer.vehicles.id(request.vehicle.vehicleId);
      if (vehicle) {
        vehicle.isLocked = false;
        await customer.save();
      }
    }

    res.json({
      success: true,
      message: 'Request marked as completed',
      request
    });
  } catch (error) {
    console.error('Mark request complete error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark request as complete'
    });
  }
};

// Get all customers
exports.getCustomers = async (req, res) => {
  try {
    const { search } = req.query;
    
    const query = {};
    if (search) {
      query.$or = [
        { name: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') },
        { phone: new RegExp(search, 'i') }
      ];
    }

    const customers = await Customer.find(query)
      .select('-passwordHash')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: customers.length,
      customers
    });
  } catch (error) {
    console.error('Get customers error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch customers'
    });
  }
};

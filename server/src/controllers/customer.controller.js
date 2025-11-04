const Customer = require('../models/Customer');
const ServiceRequest = require('../models/ServiceRequest');
const Garage = require('../models/Garage');
const { findNearbyGarages } = require('../utils/geo.util');

// STEP 1: Customer requests service - NEW WORKFLOW
exports.createServiceRequest = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { 
      vehicleDetails, 
      serviceType, 
      location, 
      description,
      mode = 'on-spot'
    } = req.body;

    console.log('Step 1: Customer creating service request:', {
      customerId,
      serviceType,
      location: location?.address,
      mode
    });

    // Validate required fields
    if (!vehicleDetails || !serviceType || !location) {
      return res.status(400).json({
        success: false,
        message: 'Please provide vehicle details, service type, and location'
      });
    }

    // Get customer details
    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    // Find nearby garages (top 3)
    const nearbyGarages = await Garage.find({
      status: 'Approved',
      // Add location-based filtering here if needed
    })
    .limit(3)
    .select('_id name address phone rating');

    if (nearbyGarages.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No approved garages found in your area'
      });
    }

    console.log('Found nearby garages:', nearbyGarages.map(g => ({ id: g._id, name: g.name })));

    // Create service request with nearby garages
    const serviceRequest = new ServiceRequest({
      customerId,
      customerName: customer.name,
      customerPhone: customer.phone,
      vehicle: vehiclePayload,
      serviceTypes: Array.isArray(serviceType) ? serviceType : [serviceType],
      location: {
        type: 'Point',
        coordinates: location.coordinates || [0, 0],
        address: location.address,
        city: location.city || '',
        pincode: location.pincode || ''
      },
      mode,
      description: description || '',
      nearbyGarages: nearbyGarages.map(g => g._id),
      status: 'Pending Garage Selection'
    });

    await serviceRequest.save();

    // Populate nearby garages for response
    await serviceRequest.populate('nearbyGarages', 'name address phone rating');

    console.log('Step 1 Complete: Service request created with ID:', serviceRequest._id);

    res.status(201).json({
      success: true,
      message: 'Service request created successfully',
      data: {
        requestId: serviceRequest._id,
        status: serviceRequest.status,
        nearbyGarages: serviceRequest.nearbyGarages.map(garage => ({
          id: garage._id,
          name: garage.name,
          address: garage.address,
          phone: garage.phone,
          rating: garage.rating
        }))
      }
    });

  } catch (error) {
    console.error('Step 1 Error - Create service request:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create service request'
    });
  }
};

// Add vehicle
exports.addVehicle = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { type, name, company, color, number } = req.body;

    if (!type || !name || !company || !number) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required vehicle details'
      });
    }

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    const vehicle = {
      type,
      name,
      company,
      color,
      number: number.toUpperCase()
    };

    customer.vehicles.push(vehicle);
    await customer.save();

    const addedVehicle = customer.vehicles[customer.vehicles.length - 1];

    res.status(201).json({
      success: true,
      message: 'Vehicle added successfully',
      vehicle: addedVehicle
    });
  } catch (error) {
    console.error('Add vehicle error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add vehicle'
    });
  }
};

// Get all vehicles
exports.getVehicles = async (req, res) => {
  try {
    const customerId = req.user.id;
    const customer = await Customer.findById(customerId).select('vehicles');

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    res.json({
      success: true,
      vehicles: customer.vehicles
    });
  } catch (error) {
    console.error('Get vehicles error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch vehicles'
    });
  }
};

// Update vehicle
exports.updateVehicle = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { vehicleId } = req.params;
    const updates = req.body;

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    const vehicle = customer.vehicles.id(vehicleId);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    // Check if vehicle is locked (in active service)
    if (vehicle.isLocked) {
      return res.status(400).json({
        success: false,
        message: 'Cannot update vehicle while it is in an active service request'
      });
    }

    // Update fields
    Object.keys(updates).forEach(key => {
      if (key !== '_id' && key !== 'isLocked') {
        vehicle[key] = updates[key];
      }
    });

    await customer.save();

    res.json({
      success: true,
      message: 'Vehicle updated successfully',
      vehicle
    });
  } catch (error) {
    console.error('Update vehicle error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update vehicle'
    });
  }
};

// Delete vehicle
exports.deleteVehicle = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { vehicleId } = req.params;

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    const vehicle = customer.vehicles.id(vehicleId);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    // Check if vehicle is locked
    if (vehicle.isLocked) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete vehicle while it is in an active service request'
      });
    }

    // Check if vehicle is in any active requests
    const activeRequest = await ServiceRequest.findOne({
      customerId,
      'vehicle.vehicleId': vehicleId,
      status: { $in: ['Pending', 'AwaitingCustomerSelection', 'Assigned', 'InProgress'] }
    });

    if (activeRequest) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete vehicle with active service requests'
      });
    }

    vehicle.deleteOne();
    await customer.save();

    res.json({
      success: true,
      message: 'Vehicle deleted successfully'
    });
  } catch (error) {
    console.error('Delete vehicle error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete vehicle'
    });
  }
};

// Find nearby garages - NEW ENDPOINT
exports.findGarages = async (req, res) => {
  try {
    const { longitude, latitude } = req.query;

    console.log('Finding garages for coordinates:', { longitude, latitude });

    if (!longitude || !latitude) {
      return res.status(400).json({
        success: false,
        message: 'Please provide longitude and latitude'
      });
    }

    // Validate coordinates
    const { validateCoordinates } = require('../utils/geo.util');
    if (!validateCoordinates(parseFloat(longitude), parseFloat(latitude))) {
      return res.status(400).json({
        success: false,
        message: 'Invalid coordinates provided'
      });
    }

    const Garage = require('../models/Garage');
    
    // Find nearby approved garages within 10km
    const nearbyGarages = await Garage.find({
      status: 'Approved',
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)]
          },
          $maxDistance: 10000 // 10km radius
        }
      }
    }).limit(10);

    console.log('Found nearby garages:', nearbyGarages.length);

    // Calculate distances and format response
    const { calculateDistance } = require('../utils/geo.util');
    const garagesWithDistance = nearbyGarages.map(garage => {
      const distance = calculateDistance(
        parseFloat(latitude), parseFloat(longitude),
        garage.location.coordinates[1], garage.location.coordinates[0]
      );
      
      // Format address as string
      const addressString = typeof garage.address === 'string' 
        ? garage.address 
        : `${garage.address?.city || ''}, ${garage.address?.state || ''} ${garage.address?.pincode || ''}`.trim();

      return {
        _id: garage._id,
        businessName: garage.businessName || garage.name,
        address: addressString,
        phone: garage.phone,
        email: garage.email,
        rating: garage.rating || 4.0,
        services: garage.services,
        distanceMeters: Math.round(distance),
        distanceKm: (distance / 1000).toFixed(2),
        estimatedPrice: 500, // Can be calculated based on service type
        location: garage.location
      };
    });

    res.json({
      success: true,
      count: garagesWithDistance.length,
      garages: garagesWithDistance
    });
  } catch (error) {
    console.error('Find garages error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to find nearby garages'
    });
  }
};

// Create service request - UPDATED VERSION (Step 2 of flow)
exports.createServiceRequest = async (req, res) => {
  try {
    const customerId = req.user.id;
    const {
      garageId,
      vehicleId,
      serviceType,
      mode,
      scheduledAt,
      location,
      issue
    } = req.body;

    console.log('Creating service request:', {
      customerId,
      garageId,
      vehicleId,
      serviceType,
      mode,
      location,
      issue: issue ? issue.substring(0, 50) + '...' : 'No issue specified'
    });

    // Validate required fields
    if (!garageId || !vehicleId || !serviceType || !mode || !location) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields: garageId, vehicleId, serviceType, mode, location'
      });
    }

    // Validate issue length if provided
    if (issue && issue.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Issue description cannot exceed 500 characters'
      });
    }

    // Extract coordinates from location
    let longitude, latitude;
    if (location.coordinates && Array.isArray(location.coordinates)) {
      [longitude, latitude] = location.coordinates;
    } else if (location.longitude && location.latitude) {
      longitude = location.longitude;
      latitude = location.latitude;
    } else {
      return res.status(400).json({
        success: false,
        message: 'Please provide location coordinates (either coordinates array or longitude/latitude)'
      });
    }

    // Validate location data
    if (!longitude || !latitude || !location.address) {
      return res.status(400).json({
        success: false,
        message: 'Please provide complete location information (coordinates and address)'
      });
    }

    // Validate coordinates
    const { validateCoordinates } = require('../utils/geo.util');
    if (!validateCoordinates(longitude, latitude)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid coordinates provided'
      });
    }

    // Get customer and vehicle details
    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    // Find the vehicle in customer's vehicles
    const vehicle = customer.vehicles.id(vehicleId);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    // Verify garage exists and is approved
    const Garage = require('../models/Garage');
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
        message: 'Selected garage is not approved'
      });
    }

    // Create service request with "Pending Admin Approval" status
    const serviceRequest = await ServiceRequest.create({
      customerId,
      customerName: customer.name,
      customerPhone: customer.phone,
      vehicle: {
        vehicleId: vehicle._id,
        type: vehicle.type,
        name: vehicle.name,
        company: vehicle.company,
        color: vehicle.color,
        number: vehicle.number
      },
      serviceTypes: Array.isArray(serviceType) ? serviceType : [serviceType],
      mode,
      scheduledAt: mode === 'slot' ? scheduledAt : undefined,
      location: {
        type: 'Point',
        coordinates: [longitude, latitude],
        address: location.address
      },
      selectedGarageId: garageId,
      assignedGarageName: garage.businessName || garage.name,
      status: 'Pending Admin Approval', // New status as per flow
      issue: issue || ''
    });

    console.log('Service request created with Pending Admin Approval status:', serviceRequest._id);

    // Notify admin about new request awaiting approval
    const io = req.app.get('io');
    if (io) {
      io.to('admin-room').emit('admin:new-request', {
        requestId: serviceRequest._id,
        customerId,
        customerName: customer.name,
        serviceTypes: serviceRequest.serviceTypes,
        location: serviceRequest.location,
        vehicle: serviceRequest.vehicle,
        selectedGarageName: garage.businessName || garage.name,
        mode: serviceRequest.mode,
        scheduledAt: serviceRequest.scheduledAt,
        issue: serviceRequest.issue,
        createdAt: serviceRequest.createdAt
      });
      console.log('Emitted admin:new-request to admin-room');
    }

    res.status(201).json({
      success: true,
      message: 'Service request created successfully. Awaiting admin approval.',
      requestId: serviceRequest._id,
      status: 'Pending Admin Approval',
      selectedGarage: {
        _id: garage._id,
        businessName: garage.businessName || garage.name,
        address: garage.address
      }
    });
  } catch (error) {
    console.error('Create service request error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create service request'
    });
  }
};

// Pay for completed service - NEW PAYMENT WORKFLOW
exports.payForService = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { requestId } = req.params;
    const { amount, method, txnId } = req.body;

    if (!amount || !method) {
      return res.status(400).json({
        success: false,
        message: 'Amount and payment method are required'
      });
    }

    const request = await ServiceRequest.findById(requestId);
    
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    if (request.customerId.toString() !== customerId) {
      return res.status(403).json({
        success: false,
        message: 'This request does not belong to you'
      });
    }

    if (request.status !== 'Completed') {
      return res.status(400).json({
        success: false,
        message: 'Service must be completed before payment'
      });
    }

    // Update payment information
    request.payment = {
      amount: parseFloat(amount),
      method,
      txnId: txnId || `TXN_${Date.now()}`,
      paid: true,
      date: new Date()
    };
    request.status = 'Paid';
    await request.save();

    console.log('Payment completed for request:', requestId);

    // Emit socket events
    const io = req.app.get('io');
    if (io) {
      // Notify garage
      io.to(`garage-${request.selectedGarageId}`).emit('payment:completed', {
        requestId: request._id,
        amount: request.payment.amount,
        method: request.payment.method
      });
      
      // Notify admin
      io.to('admin-room').emit('payment:completed', {
        requestId: request._id,
        customerId,
        amount: request.payment.amount
      });
    }

    res.json({
      success: true,
      message: 'Payment completed successfully',
      payment: request.payment
    });
  } catch (error) {
    console.error('Payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process payment'
    });
  }
};

// Submit review for completed service - NEW REVIEW WORKFLOW
exports.reviewService = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { requestId } = req.params;
    const { rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      });
    }

    const request = await ServiceRequest.findById(requestId);
    
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    if (request.customerId.toString() !== customerId) {
      return res.status(403).json({
        success: false,
        message: 'This request does not belong to you'
      });
    }

    if (request.status !== 'Paid') {
      return res.status(400).json({
        success: false,
        message: 'Service must be paid before submitting review'
      });
    }

    // Update review information
    request.review = {
      rating: parseInt(rating),
      text: comment || '',
      createdAt: new Date()
    };
    await request.save();

    console.log('Review submitted for request:', requestId);

    // Update garage rating (optional - can be implemented later)
    // const Garage = require('../models/Garage');
    // await updateGarageRating(request.selectedGarageId, rating);

    // Emit socket events
    const io = req.app.get('io');
    if (io) {
      // Notify garage
      io.to(`garage-${request.selectedGarageId}`).emit('review:submitted', {
        requestId: request._id,
        rating: request.review.rating,
        comment: request.review.text
      });
      
      // Notify admin
      io.to('admin-room').emit('review:submitted', {
        requestId: request._id,
        customerId,
        rating: request.review.rating
      });
    }

    res.json({
      success: true,
      message: 'Review submitted successfully',
      review: request.review
    });
  } catch (error) {
    console.error('Review submission error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit review'
    });
  }
};

// STEP 5: Customer verifies OTP - NEW WORKFLOW
exports.verifyOTP = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { requestId, otp } = req.body;

    console.log('Step 5: Customer verifying OTP:', { customerId, requestId, otp: '******' });

    if (!requestId || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Please provide requestId and OTP'
      });
    }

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

    // Validate customer ownership
    if (request.customerId._id.toString() !== customerId) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized access to this request'
      });
    }

    // Validate current status
    if (request.status !== 'Garage Approved') {
      return res.status(400).json({
        success: false,
        message: `Cannot verify OTP for request with status: ${request.status}`
      });
    }

    // Check if OTP exists and is not expired
    if (!request.otp) {
      return res.status(400).json({
        success: false,
        message: 'No OTP found for this request'
      });
    }

    if (new Date() > request.otpExpiresAt) {
      return res.status(400).json({
        success: false,
        message: 'OTP has expired. Please request a new one.'
      });
    }

    // Verify OTP
    if (request.otp !== otp) {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP. Please try again.'
      });
    }

    // STEP 5: Update status to "In Progress"
    request.status = 'In Progress';
    request.otp = null; // Clear OTP after successful verification
    request.otpExpiresAt = null;
    await request.save();

    console.log('Step 5 Complete - OTP verified, service started:', {
      requestId,
      customerId,
      garageId: request.selectedGarageId._id,
      status: request.status
    });

    // Emit socket events
    const io = req.app.get('io');
    if (io) {
      // Notify garage that service can start
      io.to(`garage-${request.selectedGarageId._id}`).emit('service:started', {
        requestId: request._id,
        customerName: request.customerId.name,
        status: request.status,
        message: 'Customer verified OTP. Service can now begin.'
      });

      // Notify admin
      io.to('admin-room').emit('service:started', {
        requestId: request._id,
        customerId,
        garageId: request.selectedGarageId._id,
        status: request.status
      });
    }

    res.json({
      success: true,
      message: 'OTP verified successfully. Service has started!',
      data: {
        requestId: request._id,
        status: request.status,
        garageName: request.selectedGarageId.name
      }
    });

  } catch (error) {
    console.error('Step 5 Error - OTP verification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify OTP'
    });
  }
};

// Select garage from candidates - UPDATED FOR DYNAMIC ASSIGNMENT
exports.selectGarage = async (req, res) => {
  try {
    const customerId = req.user.id;
    const requestId = req.params.requestId || req.params.id;
    const { selectedGarageId } = req.body;

    if (!selectedGarageId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide selectedGarageId'
      });
    }

    // Validate garage exists and is approved
    const garage = await Garage.findById(selectedGarageId);
    if (!garage) {
      return res.status(404).json({
        success: false,
        message: 'Selected garage not found'
      });
    }

    if (garage.status !== 'Approved') {
      return res.status(400).json({
        success: false,
        message: 'Selected garage is not approved'
      });
    }

    // Find and validate service request
    const request = await ServiceRequest.findById(requestId)
      .populate('customerId', 'name phone email');
    
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    if (request.customerId._id.toString() !== customerId) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized access to this request'
      });
    }

    // STEP 2: Update request with selected garage
    request.selectedGarageId = selectedGarageId;
    request.status = 'Pending Garage Approval';
    request.selectedAt = new Date();
    await request.save();

    // Populate the request with garage and customer info for socket event
    const populatedRequest = await ServiceRequest.findById(requestId)
      .populate('customerId', 'name phone email')
      .populate('selectedGarageId', 'name phone address')
      .lean();

    console.log('Step 2 Complete - Garage selected:', { 
      requestId, 
      selectedGarageId, 
      garageName: populatedRequest.selectedGarageId.name,
      customerName: request.customerId.name,
      status: request.status
    });

    // Emit socket event to the selected garage
    const io = req.app.get('io');
    if (io) {
      // Notify the selected garage
      io.to(`garage-${selectedGarageId}`).emit('garage:new-assignment', {
        request: {
          _id: populatedRequest._id,
          customerName: populatedRequest.customerId.name,
          customerPhone: populatedRequest.customerId.phone,
          serviceTypes: populatedRequest.serviceTypes,
          vehicle: populatedRequest.vehicle,
          location: populatedRequest.location,
          mode: populatedRequest.mode,
          status: populatedRequest.status,
          selectedAt: populatedRequest.selectedAt,
          createdAt: populatedRequest.createdAt
        }
      });
      
      // Notify admin
      io.to('admin-room').emit('admin:request-selected', {
        requestId: populatedRequest._id,
        selectedGarageId,
        garageName: populatedRequest.selectedGarageId.name,
        customerName: populatedRequest.customerId.name,
        status: populatedRequest.status
      });
      
      console.log('Socket events emitted:', {
        garage: `garage-${selectedGarageId}`,
        admin: 'admin-room'
      });
    }

    res.json({
      success: true,
      request: {
        _id: populatedRequest._id,
        status: populatedRequest.status,
        selectedGarageId: populatedRequest.selectedGarageId._id,
        garageName: populatedRequest.selectedGarageId.name,
        selectedAt: populatedRequest.selectedAt
      }
    });
  } catch (error) {
    console.error('Select garage error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to select garage'
    });
  }
};

// Create service request (Step 1): returns nearby garages and sets status to Pending Garage Selection
exports.createRequestWithNearby = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { vehicleDetails, serviceType, location, description, mode = 'on-spot' } = req.body;

    if (!vehicleDetails || !serviceType || !location) {
      return res.status(400).json({
        success: false,
        message: 'Please provide vehicle details, service type, and location'
      });
    }

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    // Normalize vehicle payload
    const v = vehicleDetails || {};
    let vehicleId = v.vehicleId || v._id || v.id;
    let vehicleNumber = v.number || v.registrationNumber || v.regNumber;

    // If vehicleId not provided, try to resolve by number from customer's saved vehicles
    let matchedVehicle = null;
    if (Array.isArray(customer.vehicles)) {
      if (!vehicleId && vehicleNumber) {
        matchedVehicle = customer.vehicles.find(
          (veh) => (veh.number || '').toUpperCase() === String(vehicleNumber).toUpperCase()
        );
        if (matchedVehicle) {
          vehicleId = matchedVehicle._id;
        }
      }
      // If vehicleId provided, hydrate from customer's saved vehicles
      if (!matchedVehicle && vehicleId) {
        matchedVehicle = customer.vehicles.find(
          (veh) => String(veh._id) === String(vehicleId)
        );
      }
    }

    if (!vehicleId) {
      return res.status(400).json({
        success: false,
        message: 'vehicleDetails.vehicleId is required (or provide number matching a saved vehicle)'
      });
    }

    const vehiclePayload = {
      vehicleId,
      type: v.type || v.vehicleType || matchedVehicle?.type || 'car',
      name: v.name || v.model || matchedVehicle?.name || '',
      company: v.company || v.make || matchedVehicle?.company || '',
      color: v.color || matchedVehicle?.color || '',
      number: vehicleNumber || matchedVehicle?.number || ''
    };

    if (!vehiclePayload.number) {
      return res.status(400).json({
        success: false,
        message: 'vehicleDetails.number is required (registration number)'
      });
    }

    const nearbyGarages = await Garage.find({ status: 'Approved' })
      .limit(3)
      .select('_id name address phone rating');

    if (nearbyGarages.length === 0) {
      return res.status(404).json({ success: false, message: 'No approved garages found in your area' });
    }

    const serviceRequest = new ServiceRequest({
      customerId,
      customerName: customer.name,
      customerPhone: customer.phone,
      vehicle: vehiclePayload,
      serviceTypes: Array.isArray(serviceType) ? serviceType : [serviceType],
      location: {
        type: 'Point',
        coordinates: location.coordinates || [0, 0],
        address: location.address,
        city: location.city || '',
        pincode: location.pincode || ''
      },
      mode,
      description: description || '',
      nearbyGarages: nearbyGarages.map(g => g._id),
      status: 'Pending Garage Selection'
    });

    await serviceRequest.save();
    await serviceRequest.populate('nearbyGarages', 'name address phone rating');

    return res.status(201).json({
      success: true,
      message: 'Service request created successfully',
      data: {
        requestId: serviceRequest._id,
        status: serviceRequest.status,
        nearbyGarages: serviceRequest.nearbyGarages.map(garage => ({
          id: garage._id,
          name: garage.name,
          address: garage.address,
          phone: garage.phone,
          rating: garage.rating
        }))
      }
    });
  } catch (error) {
    console.error('Create request with nearby error:', error);
    return res.status(500).json({ success: false, message: 'Failed to create service request' });
  }
};

// Simple review endpoint for POST /api/reviews with body { serviceRequestId, rating, comment }
exports.createReview = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { serviceRequestId, rating, comment } = req.body;

    if (!serviceRequestId || !rating) {
      return res.status(400).json({ success: false, message: 'serviceRequestId and rating are required' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5' });
    }

    const request = await ServiceRequest.findById(serviceRequestId);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Service request not found' });
    }

    if (request.customerId.toString() !== customerId) {
      return res.status(403).json({ success: false, message: 'This request does not belong to you' });
    }

    if (!['Completed', 'Service Completed', 'Paid'].includes(request.status)) {
      return res.status(400).json({ success: false, message: 'Service must be completed or paid before review' });
    }

    request.review = {
      rating: parseInt(rating),
      text: comment || '',
      createdAt: new Date()
    };
    await request.save();

    return res.json({ success: true, message: 'Review submitted successfully', review: request.review });
  } catch (error) {
    console.error('Create review error:', error);
    return res.status(500).json({ success: false, message: 'Failed to submit review' });
  }
};

// Get customer's service requests
exports.getServiceRequests = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { status } = req.query;

    const query = { customerId };
    if (status) {
      query.status = status;
    }

    const requests = await ServiceRequest.find(query)
      .populate('selectedGarageId', 'name phone email address rating')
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

// Get single service request
exports.getServiceRequest = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { requestId } = req.params;

    const request = await ServiceRequest.findById(requestId)
      .populate('selectedGarageId', 'name phone email address rating');

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    if (request.customerId.toString() !== customerId) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    res.json({
      success: true,
      request
    });
  } catch (error) {
    console.error('Get service request error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch service request'
    });
  }
};

// Submit review for completed service
exports.submitReview = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { requestId } = req.params;
    const { rating, text } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid rating (1-5)'
      });
    }

    const request = await ServiceRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    if (request.customerId.toString() !== customerId) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    if (request.status !== 'Completed') {
      return res.status(400).json({
        success: false,
        message: 'Can only review completed services'
      });
    }

    if (request.review) {
      return res.status(400).json({
        success: false,
        message: 'Review already submitted'
      });
    }

    // Add review to request
    request.review = {
      rating,
      text,
      createdAt: new Date()
    };
    await request.save();

    // Add review to garage and update rating
    const garage = await Garage.findById(request.assignedGarageId);
    if (garage) {
      const customer = await Customer.findById(customerId);
      
      garage.reviews.push({
        customerId,
        customerName: customer.name,
        rating,
        text,
        createdAt: new Date()
      });

      // Recalculate average rating
      const totalRating = garage.reviews.reduce((sum, r) => sum + r.rating, 0);
      garage.rating = totalRating / garage.reviews.length;
      garage.totalReviews = garage.reviews.length;

      await garage.save();
    }

    res.json({
      success: true,
      message: 'Review submitted successfully',
      review: request.review
    });
  } catch (error) {
    console.error('Submit review error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit review'
    });
  }
};

// Cancel service request
exports.cancelRequest = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { requestId } = req.params;

    const request = await ServiceRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found'
      });
    }

    if (request.customerId.toString() !== customerId) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    if (request.status === 'InProgress' || request.status === 'Completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel service that is in progress or completed'
      });
    }

    request.status = 'Cancelled';
    await request.save();

    // Unlock vehicle
    const customer = await Customer.findById(customerId);
    const vehicle = customer.vehicles.id(request.vehicle.vehicleId);
    if (vehicle) {
      vehicle.isLocked = false;
      await customer.save();
    }

    res.json({
      success: true,
      message: 'Service request cancelled',
      request
    });
  } catch (error) {
    console.error('Cancel request error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel request'
    });
  }
};

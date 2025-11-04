const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customer.controller');
const { verifyToken, requireRole } = require('../middlewares/auth.middleware');

// All routes require authentication and customer role
router.use(verifyToken, requireRole('customer'));

// Vehicle management
router.get('/vehicles', customerController.getVehicles);
router.post('/vehicles', customerController.addVehicle);
router.put('/vehicles/:vehicleId', customerController.updateVehicle);
router.delete('/vehicles/:vehicleId', customerController.deleteVehicle);

// Service requests - NEW FLOW
router.get('/find-garages', customerController.findGarages);
router.post('/requests', customerController.createServiceRequest);
router.get('/requests', customerController.getServiceRequests);
router.get('/requests/:requestId', customerController.getServiceRequest);
router.post('/requests/:requestId/select-garage', customerController.selectGarage);
router.post('/requests/:requestId/cancel', customerController.cancelRequest);
router.patch('/requests/:requestId/pay', customerController.payForService);
router.post('/requests/:requestId/review', customerController.reviewService);
router.post('/requests/:requestId/review', customerController.submitReview);

// NEW WORKFLOW - Step 5: OTP verification
router.post('/verify-otp', customerController.verifyOTP);

module.exports = router;

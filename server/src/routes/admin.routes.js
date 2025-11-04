const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { verifyToken, requireRole } = require('../middlewares/auth.middleware');

// All routes require authentication and admin role
router.use(verifyToken, requireRole('admin'));

// Dashboard
router.get('/dashboard/stats', adminController.getDashboardStats);

// Garage management
router.get('/garages', adminController.getGarages);
router.get('/garages/:garageId', adminController.getGarageDetails);
router.post('/garages/:garageId/status', adminController.updateGarageStatus);

// Service request management
router.get('/requests', adminController.getServiceRequests);
router.get('/requests/:requestId', adminController.getRequestDetails);
router.post('/requests/:requestId/assign', adminController.assignGarage);
router.post('/requests/:requestId/send-top3', adminController.sendTopGarages);
router.post('/requests/:requestId/generate-otp', adminController.generateOTP);
router.post('/requests/:requestId/complete', adminController.markRequestComplete);
// Spec: Admin sends OTP after garage approval
router.post('/requests/:id/send-otp', adminController.adminSendOtp);

// Customer management
router.get('/customers', adminController.getCustomers);

module.exports = router;

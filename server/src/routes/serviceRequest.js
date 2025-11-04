const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customer.controller');
const garageController = require('../controllers/garage.controller');
const adminController = require('../controllers/admin.controller');
const { verifyToken, requireRole } = require('../middlewares/auth.middleware');

// ===== CONSOLIDATED SERVICE REQUEST ROUTES =====
// Complete end-to-end workflow routes

// 1. Customer creates service request and finds nearby garages
router.get('/customer/find-garages', verifyToken, requireRole('customer'), customerController.findGarages);
router.post('/customer/requests', verifyToken, requireRole('customer'), customerController.createServiceRequest);

// 2. Garage approval workflow
router.get('/garage/pending-requests', verifyToken, requireRole('garage'), garageController.getPendingRequests);
router.patch('/garage/requests/:requestId/approve', verifyToken, requireRole('garage'), garageController.approveRequest);
router.patch('/garage/requests/:requestId/reject', verifyToken, requireRole('garage'), garageController.rejectRequest);

// 3. OTP verification workflow
router.post('/garage/requests/:requestId/verify-otp', verifyToken, requireRole('garage'), garageController.verifyApprovalOTP);

// 4. Admin OTP generation (existing admin flow)
router.post('/admin/requests/:requestId/generate-otp', verifyToken, requireRole('admin'), adminController.generateOTP);

// 5. Service completion workflow
router.patch('/garage/requests/:requestId/mark-completed', verifyToken, requireRole('garage'), garageController.markServiceCompleted);

// 6. Payment and review workflow
router.patch('/customer/requests/:requestId/pay', verifyToken, requireRole('customer'), customerController.payForService);
router.post('/customer/requests/:requestId/review', verifyToken, requireRole('customer'), customerController.reviewService);

// 7. General request management
router.get('/customer/requests', verifyToken, requireRole('customer'), customerController.getServiceRequests);
router.get('/admin/requests', verifyToken, requireRole('admin'), adminController.getServiceRequests);
router.get('/garage/requests', verifyToken, requireRole('garage'), garageController.getAllRequests);

// Legacy admin routes for backward compatibility
router.post('/admin/requests/:requestId/send-top3', verifyToken, requireRole('admin'), adminController.sendTopGarages);

// Legacy customer garage selection
router.post('/customer/requests/:requestId/select-garage', verifyToken, requireRole('customer'), customerController.selectGarage);

// Legacy OTP routes (now handled by controllers)
// router.post('/admin/requests/:requestId/send-otp', verifyToken, requireRole('admin'), adminController.sendOTP);

// Legacy garage OTP verification (now handled by existing garage routes)
router.post('/garage/requests/:requestId/enter-otp', verifyToken, requireRole('garage'), garageController.enterOTP);

// Legacy service completion (now handled by new workflow)
router.post('/garage/requests/:requestId/complete', verifyToken, requireRole('garage'), garageController.completeService);

// Get individual request details
router.get('/customer/requests/:requestId', verifyToken, requireRole('customer'), customerController.getServiceRequest);
router.get('/admin/requests/:requestId', verifyToken, requireRole('admin'), adminController.getRequestDetails);

// Cancel request
router.post('/customer/requests/:requestId/cancel', verifyToken, requireRole('customer'), customerController.cancelRequest);

module.exports = router;
router.post('/service-requests', verifyToken, requireRole('customer'), customerController.createRequestWithNearby);
// Spec alias: Step 1
router.post('/service-requests/step1', verifyToken, requireRole('customer'), customerController.createRequestWithNearby);
// Spec alias: Step 2 (POST)
router.post('/service-requests/:id/select-garage', verifyToken, requireRole('customer'), (req, res) => {
  // normalize param id
  req.params.requestId = req.params.id;
  return customerController.selectGarage(req, res);
});
// Keep existing PUT alias
router.put('/service-requests/:id/select-garage', verifyToken, requireRole('customer'), (req, res) => {
  req.params.requestId = req.params.id;
  return customerController.selectGarage(req, res);
});
// Spec alias: Step 3 (PATCH /garage/.../approve)
router.patch('/garage/requests/:id/approve', verifyToken, requireRole('garage'), (req, res) => {
  req.params.requestId = req.params.id;
  return (garageController.garageApproveRequest || garageController.approveServiceRequest || garageController.approveRequest)(req, res);
});
// Keep existing route
router.put('/service-requests/:id/garage-approve', verifyToken, requireRole('garage'), (req, res) => {
  req.params.requestId = req.params.id;
  return (garageController.approveServiceRequest || garageController.approveRequest)(req, res);
});
// Spec alias: Step 4 (POST /service-requests/:id/verify-otp)
router.post('/service-requests/:id/verify-otp', verifyToken, requireRole('customer'), (req, res) => {
  if (!req.body.requestId) req.body.requestId = req.params.id;
  return customerController.verifyOTP(req, res);
});
// Keep existing route
router.post('/service/verify-otp', verifyToken, requireRole('customer'), customerController.verifyOTP);
// Spec alias: Step 5 (PATCH /garage/.../complete)
router.patch('/garage/requests/:id/complete', verifyToken, requireRole('garage'), (req, res) => {
  req.params.requestId = req.params.id;
  return (garageController.completeService || garageController.markServiceComplete || garageController.markServiceCompleted)(req, res);
});
// Keep existing route
router.put('/service-requests/:id/mark-complete', verifyToken, requireRole('garage'), (req, res) => {
  req.params.requestId = req.params.id;
  return (garageController.markServiceComplete || garageController.markServiceCompleted)(req, res);
});
// Spec alias: Step 6 (payment)
router.post('/service-requests/:id/payment', verifyToken, requireRole('customer'), (req, res) => {
  req.params.requestId = req.params.id;
  return customerController.payForService(req, res);
});
// Spec alias: Step 7 (review)
router.post('/service-requests/:id/review', verifyToken, requireRole('customer'), (req, res) => {
  req.params.requestId = req.params.id;
  return customerController.reviewService(req, res);
});
// Keep existing review route
router.post('/reviews', verifyToken, requireRole('customer'), customerController.createReview);
router.get('/service-requests/garage/:garageId', verifyToken, requireRole('garage'), async (req, res) => {
  try {
    // Enforce that garages can only fetch their own id
    const garageId = req.params.garageId;
    if (garageId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
    return garageController.getAllRequests(req, res);
  } catch (e) {
    return res.status(500).json({ success: false, message: 'Failed to fetch garage requests' });
  }
});

const express = require('express');
const router = express.Router();
const garageController = require('../controllers/garage.controller');
const { verifyToken, requireRole, requireApprovedGarage } = require('../middlewares/auth.middleware');

// Public routes
router.post('/register', garageController.registerGarage);
router.get('/search', garageController.searchGarages);

// Protected routes (garage only)
router.get('/profile', verifyToken, requireRole('garage'), garageController.getGarageProfile);
router.get('/profile/:id', garageController.getGarageProfile);
router.put('/profile', verifyToken, requireRole('garage'), requireApprovedGarage, garageController.updateProfile);

router.get('/requests', verifyToken, requireRole('garage'), requireApprovedGarage, garageController.getAllRequests);
router.get('/assigned', verifyToken, requireRole('garage'), requireApprovedGarage, garageController.getAssignedRequests);

// Garage approval workflow routes
router.get('/pending-requests', verifyToken, requireRole('garage'), requireApprovedGarage, garageController.getPendingRequests);
router.patch('/requests/:requestId/approve', verifyToken, requireRole('garage'), requireApprovedGarage, garageController.approveRequest);
router.patch('/requests/:requestId/reject', verifyToken, requireRole('garage'), requireApprovedGarage, garageController.rejectRequest);
router.post('/requests/:requestId/verify-otp', verifyToken, requireRole('garage'), requireApprovedGarage, garageController.verifyApprovalOTP);
router.patch('/requests/:requestId/mark-completed', verifyToken, requireRole('garage'), requireApprovedGarage, garageController.markServiceCompleted);

// NEW WORKFLOW - Step 3: Garage approval
router.patch('/requests/:requestId/garage-approve', verifyToken, requireRole('garage'), requireApprovedGarage, garageController.approveServiceRequest);

router.post('/requests/:requestId/enter-otp', verifyToken, requireRole('garage'), requireApprovedGarage, garageController.enterOTP);
router.post('/requests/:requestId/complete', verifyToken, requireRole('garage'), requireApprovedGarage, garageController.completeService);

module.exports = router;

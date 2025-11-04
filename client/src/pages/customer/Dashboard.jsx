import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Car, Plus, Clock, CheckCircle, XCircle, Key, ThumbsUp, CreditCard, Star } from 'lucide-react';
import { setVehicles, setRequests } from '../../store/slices/customerSlice';
import { customerService } from '../../services/customerService';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const CustomerDashboard = () => {
  console.log('CustomerDashboard component rendered');
  const dispatch = useDispatch();
  const { vehicles, requests } = useSelector((state) => state.customer);
  const { user } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(true);
  
  // Payment and review modals
  const [paymentModal, setPaymentModal] = useState({ open: false, request: null });
  const [reviewModal, setReviewModal] = useState({ open: false, request: null });
  const [paymentData, setPaymentData] = useState({ amount: '', method: 'cash' });
  const [reviewData, setReviewData] = useState({ rating: 5, comment: '' });
  
  // NEW WORKFLOW - OTP verification modal
  const [otpModal, setOtpModal] = useState({ open: false, request: null });
  const [otpData, setOtpData] = useState({ otp: '', loading: false });
  
  console.log('CustomerDashboard state:', { user, vehicles, requests, loading });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      console.log('Fetching dashboard data...');
      const [vehiclesRes, requestsRes] = await Promise.all([
        customerService.getVehicles(),
        customerService.getServiceRequests(),
      ]);
      
      console.log('Vehicles response:', vehiclesRes);
      console.log('Requests response:', requestsRes);
      
      dispatch(setVehicles(vehiclesRes.vehicles || []));
      dispatch(setRequests(requestsRes.requests || []));
    } catch (error) {
      console.error('Dashboard data fetch error:', error);
      toast.error('Failed to load dashboard data: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      'Pending Garage Selection': { variant: 'info', label: 'Select Garage' },
      'Pending Garage Approval': { variant: 'warning', label: 'Pending Garage Approval' },
      'Garage Approved': { variant: 'success', label: 'Garage Approved' },
      'In Progress': { variant: 'info', label: 'In Progress' },
      'Completed': { variant: 'success', label: 'Completed' },
      'Paid': { variant: 'info', label: 'Paid - Pending Review' },
      Cancelled: { variant: 'danger', label: 'Cancelled' },
      Rejected: { variant: 'danger', label: 'Rejected' },
    };
    
    const config = statusMap[status] || { variant: 'default', label: status };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  // Payment and review handlers
  const handlePayment = async () => {
    try {
      await customerService.payForService(paymentModal.request._id, paymentData);
      toast.success('Payment completed successfully!');
      setPaymentModal({ open: false, request: null });
      setPaymentData({ amount: '', method: 'cash' });
      fetchData();
      // Show review modal after payment
      setReviewModal({ open: true, request: paymentModal.request });
    } catch (error) {
      toast.error('Payment failed. Please try again.');
    }
  };

  const handleSubmitReview = async () => {
    try {
      await customerService.reviewService(reviewModal.request._id, reviewData);
      toast.success('Review submitted successfully!');
      setReviewModal({ open: false, request: null });
      setReviewData({ rating: 5, comment: '' });
      fetchData();
    } catch (error) {
      toast.error('Failed to submit review');
    }
  };

  // STEP 5: Handle OTP verification - NEW WORKFLOW
  const handleVerifyOTP = async () => {
    if (!otpData.otp || otpData.otp.length !== 6) {
      toast.error('Please enter a valid 6-digit OTP');
      return;
    }

    setOtpData(prev => ({ ...prev, loading: true }));

    try {
      console.log('Step 5: Verifying OTP for request:', otpModal.request._id);
      
      const response = await customerService.verifyOTP(otpModal.request._id, otpData.otp);
      
      if (response.success) {
        toast.success('OTP verified successfully! Service has started.');
        console.log('Step 5 Complete:', response.data);
        
        setOtpModal({ open: false, request: null });
        setOtpData({ otp: '', loading: false });
        fetchData(); // Refresh requests
      } else {
        throw new Error(response.message);
      }
    } catch (error) {
      console.error('Step 5 Error:', error);
      toast.error('Failed to verify OTP: ' + (error.response?.data?.message || error.message));
    } finally {
      setOtpData(prev => ({ ...prev, loading: false }));
    }
  };

  const handleOpenOTPModal = (request) => {
    setOtpModal({ open: true, request });
    setOtpData({ otp: '', loading: false });
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  const activeRequests = requests.filter(r => 
    ['Pending Garage Selection', 'Pending Garage Approval', 'Garage Approved', 'In Progress'].includes(r.status)
  );
  const completedRequests = requests.filter(r => 
    ['Completed'].includes(r.status)
  );
  const rejectedRequests = requests.filter(r => 
    ['Cancelled', 'Rejected'].includes(r.status)
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Welcome back, {user?.name}!
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage your vehicles and service requests
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Total Vehicles</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">{vehicles.length}</p>
              </div>
              <Car className="w-12 h-12 text-primary-600 dark:text-primary-400" />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Active Requests</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">{activeRequests.length}</p>
              </div>
              <Clock className="w-12 h-12 text-yellow-600 dark:text-yellow-400" />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Completed</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">{completedRequests.length}</p>
              </div>
              <CheckCircle className="w-12 h-12 text-green-600 dark:text-green-400" />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Total Requests</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">{requests.length}</p>
              </div>
              <CheckCircle className="w-12 h-12 text-blue-600 dark:text-blue-400" />
            </div>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Link to="/customer/request-service">
            <Card hover className="cursor-pointer">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-primary-100 dark:bg-primary-900 rounded-lg">
                  <Plus className="w-8 h-8 text-primary-600 dark:text-primary-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Request Service
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Book a new service for your vehicle
                  </p>
                </div>
              </div>
            </Card>
          </Link>

          <Link to="/customer/vehicles">
            <Card hover className="cursor-pointer">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
                  <Car className="w-8 h-8 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Manage Vehicles
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Add or update your vehicles
                  </p>
                </div>
              </div>
            </Card>
          </Link>
        </div>

        {/* Active Requests */}
        {activeRequests.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Active Service Requests
            </h2>
            <div className="space-y-4">
              {activeRequests.map((request) => (
                <Card key={request._id} hover>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {request.serviceTypes ? 
                            (Array.isArray(request.serviceTypes) ? 
                              request.serviceTypes.join(', ').replace(/-/g, ' ').toUpperCase() :
                              request.serviceTypes.replace(/-/g, ' ').toUpperCase()
                            ) : 
                            'Service Request'
                          }
                        </h3>
                        {getStatusBadge(request.status)}
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                        Vehicle: {request.vehicle?.name || 'N/A'} ({request.vehicle?.number || 'N/A'})
                      </p>
                      {request.assignedGarageName && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Garage: {request.assignedGarageName}
                        </p>
                      )}
                      
                      {/* Special messages for garage approval workflow */}
                      {request.status === 'Garage Approved' && (
                        <div className="mt-2 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <ThumbsUp className="w-4 h-4 text-green-600" />
                              <p className="text-sm text-green-800 dark:text-green-200 font-medium">
                                Garage approved your request! Please verify the OTP to start.
                              </p>
                            </div>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleOpenOTPModal(request)}
                              className="flex items-center space-x-1"
                            >
                              <Key className="w-4 h-4" />
                              <span>Verify OTP</span>
                            </Button>
                          </div>
                        </div>
                      )}
                      
                      {request.status === 'In Progress' && (
                        <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                          <div className="flex items-center space-x-2">
                            <Key className="w-4 h-4 text-blue-600" />
                            <p className="text-sm text-blue-800 dark:text-blue-200 font-medium">
                              OTP verified successfully! Service is now in progress.
                            </p>
                          </div>
                        </div>
                      )}
                      
                      {request.status === 'Completed' && (
                        <div className="mt-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <CheckCircle className="w-4 h-4 text-yellow-600" />
                              <p className="text-sm text-yellow-800 dark:text-yellow-200 font-medium">
                                Service completed! Please proceed with payment.
                              </p>
                            </div>
                            <Button
                              variant="warning"
                              size="sm"
                              onClick={() => {
                                setPaymentData({ amount: '1200', method: 'cash' }); // Default amount
                                setPaymentModal({ open: true, request });
                              }}
                              className="flex items-center space-x-1"
                            >
                              <CreditCard className="w-4 h-4" />
                              <span>Pay Now</span>
                            </Button>
                          </div>
                        </div>
                      )}
                      
                      {request.status === 'Paid' && !request.review && (
                        <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <CreditCard className="w-4 h-4 text-blue-600" />
                              <p className="text-sm text-blue-800 dark:text-blue-200 font-medium">
                                Payment completed! Please rate your experience.
                              </p>
                            </div>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => setReviewModal({ open: true, request })}
                              className="flex items-center space-x-1"
                            >
                              <Star className="w-4 h-4" />
                              <span>Add Review</span>
                            </Button>
                          </div>
                        </div>
                      )}
                      
                      {request.status === 'Rejected' && request.rejectionReason && (
                        <div className="mt-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                          <div className="flex items-center space-x-2">
                            <XCircle className="w-4 h-4 text-red-600" />
                            <div>
                              <p className="text-sm text-red-800 dark:text-red-200 font-medium">
                                Request rejected by garage
                              </p>
                              <p className="text-xs text-red-600 dark:text-red-300 mt-1">
                                Reason: {request.rejectionReason}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {new Date(request.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Recent Vehicles */}
        {vehicles.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Your Vehicles
              </h2>
              <Link to="/customer/vehicles">
                <Button variant="ghost" size="sm">
                  View All
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {vehicles.slice(0, 3).map((vehicle) => (
                <Card key={vehicle._id}>
                  <div className="flex items-center space-x-3">
                    <Car className="w-10 h-10 text-gray-400" />
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">
                        {vehicle.name}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {vehicle.number}
                      </p>
                      <Badge variant="default" size="sm">
                        {vehicle.type}
                      </Badge>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {vehicles.length === 0 && requests.length === 0 && (
          <Card className="text-center py-12">
            <Car className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              Get Started with FixMate
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Add your first vehicle to start booking services
            </p>
            <Link to="/customer/vehicles">
              <Button variant="primary" icon={Plus}>
                Add Vehicle
              </Button>
            </Link>
          </Card>
        )}

        {/* Payment Modal */}
        <Modal
          isOpen={paymentModal.open}
          onClose={() => setPaymentModal({ open: false, request: null })}
          title="Complete Payment"
        >
          <div className="space-y-4">
            <p className="text-gray-600 dark:text-gray-400">
              Service has been completed. Please proceed with payment.
            </p>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Amount
              </label>
              <Input
                type="number"
                placeholder="Enter amount"
                value={paymentData.amount}
                onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })}
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Payment Method
              </label>
              <select
                value={paymentData.method}
                onChange={(e) => setPaymentData({ ...paymentData, method: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              >
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="upi">UPI</option>
                <option value="online">Online</option>
              </select>
            </div>
            
            <div className="flex space-x-3">
              <Button
                variant="secondary"
                onClick={() => setPaymentModal({ open: false, request: null })}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handlePayment}
                className="flex-1"
                disabled={!paymentData.amount}
              >
                Pay Now
              </Button>
            </div>
          </div>
        </Modal>

        {/* Review Modal */}
        <Modal
          isOpen={reviewModal.open}
          onClose={() => setReviewModal({ open: false, request: null })}
          title="Rate Your Experience"
        >
          <div className="space-y-4">
            <p className="text-gray-600 dark:text-gray-400">
              How was your service experience?
            </p>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Rating
              </label>
              <div className="flex space-x-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setReviewData({ ...reviewData, rating: star })}
                    className={`p-1 ${star <= reviewData.rating ? 'text-yellow-400' : 'text-gray-300'}`}
                  >
                    <Star className="w-6 h-6 fill-current" />
                  </button>
                ))}
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Comment (Optional)
              </label>
              <textarea
                placeholder="Share your experience..."
                value={reviewData.comment}
                onChange={(e) => setReviewData({ ...reviewData, comment: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                rows={3}
              />
            </div>
            
            <div className="flex space-x-3">
              <Button
                variant="secondary"
                onClick={() => setReviewModal({ open: false, request: null })}
                className="flex-1"
              >
                Skip
              </Button>
              <Button
                variant="primary"
                onClick={handleSubmitReview}
                className="flex-1"
              >
                Submit Review
              </Button>
            </div>
          </div>
        </Modal>

        {/* OTP Verification Modal - NEW WORKFLOW */}
        <Modal
          isOpen={otpModal.open}
          onClose={() => setOtpModal({ open: false, request: null })}
          title="Verify OTP"
        >
          <div className="space-y-4">
            <p className="text-gray-600 dark:text-gray-400">
              Your garage has approved the service request! Please enter the 6-digit OTP to start the service.
            </p>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Enter OTP
              </label>
              <Input
                type="text"
                placeholder="Enter 6-digit OTP"
                value={otpData.otp}
                onChange={(e) => setOtpData({ ...otpData, otp: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                maxLength={6}
                className="text-center text-lg font-mono"
              />
            </div>
            
            <div className="flex space-x-3">
              <Button
                variant="secondary"
                onClick={() => setOtpModal({ open: false, request: null })}
                className="flex-1"
                disabled={otpData.loading}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleVerifyOTP}
                className="flex-1"
                disabled={otpData.loading || otpData.otp.length !== 6}
              >
                {otpData.loading ? 'Verifying...' : 'Verify OTP'}
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </div>
  );
};

export default CustomerDashboard;

import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Clock, CheckCircle, XCircle, AlertCircle, MapPin, Key, ThumbsUp, ThumbsDown } from 'lucide-react';
import { setAssignedRequests, setInProgressRequests, setCompletedRequests } from '../../store/slices/garageSlice';
import { garageService } from '../../services/garageService';
import socketService from '../../services/socketService';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const GarageDashboard = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { assignedRequests, inProgressRequests, completedRequests } = useSelector((state) => state.garage);
  const [loading, setLoading] = useState(true);
  const [otpModal, setOtpModal] = useState({ open: false, requestId: null });
  const [otp, setOtp] = useState('');
  
  // New state for garage approval workflow
  const [pendingRequests, setPendingRequests] = useState([]);
  const [verifiedRequests, setVerifiedRequests] = useState([]);
  const [approvalOtpModal, setApprovalOtpModal] = useState({ open: false, requestId: null });
  const [approvalOtp, setApprovalOtp] = useState('');

  useEffect(() => {
    // Only proceed if user exists and is a garage
    if (!user || user.role !== 'garage') {
      console.log('User not ready or not a garage:', user);
      return;
    }

    // If garage is pending approval, show message but don't fetch requests
    if (user.status === 'Pending') {
      setLoading(false);
      return;
    }

    console.log('Garage Dashboard: Initializing for garage ID:', user.id);
    
    // Fetch initial data
    fetchRequests();
    
    // Setup socket connection for real-time updates
    if (user.id) {
      console.log('Setting up socket for garage:', user.id);
      
      // Join garage room for real-time assignment notifications
      socketService.emit('joinRoom', { role: 'garage', id: user.id });
      
      // Listen for new assignments
      socketService.on('garage:new-assignment', handleNewAssignment);
      
      // Listen for status updates
      socketService.on('garage:status-update', handleStatusUpdate);
      
      console.log('Garage dashboard socket listeners setup for garage:', user.id);
    }
    
    // Cleanup socket listeners on unmount
    return () => {
      if (user?.id) {
        socketService.off('garage:new-assignment', handleNewAssignment);
        socketService.off('garage:status-update', handleStatusUpdate);
        console.log('Garage dashboard socket listeners cleaned up');
      }
    };
  }, [user?.id, user?.status]);

  // Handle new assignment from socket
  const handleNewAssignment = (data) => {
    console.log('New assignment received:', data);
    
    if (data.request) {
      // Add to assigned requests
      dispatch(setAssignedRequests(prev => [data.request, ...prev]));
      
      // Show notification
      toast.success(`New service request assigned from ${data.request.customerName}!`);
      
      // Refresh the full list to get accurate counts
      fetchRequests();
    }
  };

  // Handle status updates from socket
  const handleStatusUpdate = (data) => {
    console.log('Status update received:', data);
    
    // Refresh requests to get updated counts and statuses
    fetchRequests();
    
    // Show notification if needed
    if (data.message) {
      toast.info(data.message);
    }
  };

  const fetchRequests = async () => {
    if (!user?.id) {
      console.log('No user ID available for fetching requests');
      setLoading(false);
      return;
    }

    console.log('Fetching requests for garage:', user.id);
    setLoading(true);
    
    try {
      // Fetch assigned requests (including selected by customer)
      console.log('Calling getAssignedRequests...');
      const assignedResponse = await garageService.getAssignedRequests();
      console.log('Assigned requests response:', assignedResponse);
      
      const assignedRequests = assignedResponse.requests || [];
      dispatch(setAssignedRequests(assignedRequests));
      
      // Categorize requests by status for counts
      const inProgressRequests = assignedRequests.filter(req => 
        ['In Progress'].includes(req.status)
      );
      const completedRequests = assignedRequests.filter(req => 
        ['Completed', 'Paid'].includes(req.status)
      );
      
      dispatch(setInProgressRequests(inProgressRequests));
      dispatch(setCompletedRequests(completedRequests));
      
      // Fetch pending requests for approval workflow
      console.log('Calling getPendingRequests...');
      const pendingResponse = await garageService.getPendingRequests();
      console.log('Pending requests response:', pendingResponse);
      setPendingRequests(pendingResponse.requests || []);
      
      // Fetch verified requests ready for service completion
      console.log('Calling getVerifiedRequests...');
      const verifiedResponse = await garageService.getVerifiedRequests();
      console.log('Verified requests response:', verifiedResponse);
      setVerifiedRequests(verifiedResponse.requests || []);
      
      console.log('Dashboard data loaded:', {
        assigned: assignedRequests.length,
        inProgress: inProgressRequests.length,
        completed: completedRequests.length,
        pending: pendingResponse.requests?.length || 0,
        verified: verifiedResponse.requests?.length || 0
      });
      
    } catch (error) {
      console.error('Error fetching requests:', error);
      
      // Handle specific error cases
      if (error.response?.status === 403) {
        console.log('Garage not approved, cannot fetch requests');
        toast.error('Your garage registration is pending approval');
      } else if (error.response?.status === 404) {
        toast.error('Garage not found');
      } else {
        toast.error('Failed to load requests: ' + (error.response?.data?.message || error.message));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEnterOTP = async () => {
    if (!otp || otp.length !== 6) {
      toast.error('Please enter a valid 6-digit OTP');
      return;
    }

    try {
      await garageService.enterOTP(otpModal.requestId, otp);
      toast.success('Service started successfully!');
      setOtpModal({ open: false, requestId: null });
      setOtp('');
      fetchRequests();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid OTP');
    }
  };

  const handleComplete = async (requestId) => {
    if (!confirm('Mark this service as completed?')) return;

    try {
      await garageService.markComplete(requestId, {
        notes: 'Service completed successfully',
      });
      toast.success('Service marked as completed');
      fetchRequests();
    } catch (error) {
      toast.error('Failed to mark as complete');
    }
  };

  // New handlers for garage approval workflow
  const handleApproveRequest = async (requestId) => {
    try {
      await garageService.approveRequest(requestId);
      toast.success('Request approved! OTP has been sent to customer and garage.');
      fetchRequests();
      // Show OTP modal for verification
      setApprovalOtpModal({ open: true, requestId });
    } catch (error) {
      toast.error('Failed to approve request');
    }
  };

  const handleRejectRequest = async (requestId) => {
    const reason = prompt('Please provide a reason for rejection:');
    if (!reason) return;

    try {
      await garageService.rejectRequest(requestId, { reason });
      toast.success('Request rejected successfully');
      fetchRequests();
    } catch (error) {
      toast.error('Failed to reject request');
    }
  };

  const handleVerifyApprovalOTP = async () => {
    if (!approvalOtp || approvalOtp.length !== 6) {
      toast.error('Please enter a valid 6-digit OTP');
      return;
    }

    try {
      await garageService.verifyApprovalOTP(approvalOtpModal.requestId, { otp: approvalOtp });
      toast.success('OTP verified successfully! Request is now verified.');
      setApprovalOtpModal({ open: false, requestId: null });
      setApprovalOtp('');
      fetchRequests();
    } catch (error) {
      toast.error('Failed to verify OTP');
    }
  };

  // STEP 3: Handle garage approval - NEW WORKFLOW
  const handleApproveServiceRequest = async (requestId) => {
    try {
      console.log('Step 3: Approving service request:', requestId);
      
      const response = await garageService.approveServiceRequest(requestId);
      
      if (response.success) {
        toast.success('Service request approved! OTP sent to customer.');
        console.log('Step 3 Complete:', response.data);
        fetchRequests(); // Refresh the list
      } else {
        throw new Error(response.message);
      }
    } catch (error) {
      console.error('Step 3 Error:', error);
      toast.error('Failed to approve service request: ' + (error.response?.data?.message || error.message));
    }
  };

  // Mark service as completed - NEW SERVICE COMPLETION WORKFLOW
  const handleMarkCompleted = async (requestId) => {
    try {
      await garageService.markServiceCompleted(requestId, {
        notes: 'Service completed successfully'
      });
      toast.success('Service marked as completed!');
      fetchRequests();
    } catch (error) {
      toast.error('Failed to mark service as completed');
    }
  };

  if (user?.status === 'Pending') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
        <Card className="max-w-md text-center">
          <AlertCircle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Registration Under Review
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Your garage registration is pending admin approval. You will be notified once approved.
          </p>
          <Badge variant="warning">Status: Pending</Badge>
        </Card>
      </div>
    );
  }

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
          Garage Dashboard
        </h1>

        {/* Debug Info (remove in production) */}
        {process.env.NODE_ENV === 'development' && (
          <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900 rounded-lg">
            <p className="text-sm text-blue-800 dark:text-blue-200">
              <strong>Debug Info:</strong> User ID: {user?.id} | Status: {user?.status} | Role: {user?.role}
            </p>
          </div>
        )}

        {/* Dashboard Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Assigned Requests</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {assignedRequests.length}
                </p>
              </div>
              <Clock className="w-12 h-12 text-yellow-600" />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">In Progress</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {inProgressRequests.length}
                </p>
              </div>
              <AlertCircle className="w-12 h-12 text-blue-600" />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Completed</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {completedRequests.length}
                </p>
              </div>
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>
          </Card>
        </div>

        {/* Assigned Requests */}
        {assignedRequests.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Assigned Requests ({assignedRequests.length})
            </h2>
            <div className="space-y-4">
              {assignedRequests.map((request) => (
                <Card key={request._id}>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {request.serviceTypes?.join(', ').replace(/-/g, ' ').toUpperCase() || 'Service Request'}
                        </h3>
                        <Badge variant={
                          request.status === 'Pending Garage Approval' ? 'warning' :
                          request.status === 'Garage Approved' ? 'success' :
                          request.status === 'In Progress' ? 'info' : 'default'
                        }>
                          {request.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Customer: {request.customerName} | {request.customerPhone}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Vehicle: {request.vehicle?.name} ({request.vehicle?.number})
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Location: {request.location?.address}
                      </p>
                      {request.selectedAt && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Selected: {new Date(request.selectedAt).toLocaleString()}
                        </p>
                      )}
                    </div>
                    
                    {/* Action Buttons for NEW WORKFLOW */}
                    <div className="ml-4 flex flex-col space-y-2">
                      {request.status === 'Pending Garage Approval' && (
                        <Button
                          variant="success"
                          size="sm"
                          onClick={() => handleApproveServiceRequest(request._id)}
                          className="flex items-center space-x-1"
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>Approve</span>
                        </Button>
                      )}
                      
                      {request.status === 'Garage Approved' && (
                        <div className="text-sm text-green-600 dark:text-green-400 font-medium">
                          ✅ Approved - Customer verifying OTP
                        </div>
                      )}
                      
                      {request.status === 'In Progress' && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleMarkCompleted(request._id)}
                          className="flex items-center space-x-1"
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>Mark Complete</span>
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* No Requests Message */}
        {assignedRequests.length === 0 && pendingRequests.length === 0 && verifiedRequests.length === 0 && !loading && (
          <div className="text-center py-12">
            <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              No Service Requests Yet
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              When customers select your garage for service, requests will appear here.
            </p>
          </div>
        )}

        {/* Pending Requests for Approval */}
        {pendingRequests.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Pending Approval ({pendingRequests.length})
            </h2>
            <div className="grid gap-4">
              {pendingRequests.map((request) => (
                <Card key={request._id} className="border-l-4 border-l-blue-500">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {request.serviceTypes?.join(', ') || 'Service Request'}
                        </h3>
                        <Badge variant="info">Pending</Badge>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600 dark:text-gray-400">
                        <div>
                          <p><strong>Customer:</strong> {request.customerId?.name || 'Unknown'}</p>
                          <p><strong>Phone:</strong> {request.customerId?.phone || 'No phone'}</p>
                          <p><strong>Vehicle:</strong> {request.vehicle?.name} ({request.vehicle?.number})</p>
                        </div>
                        <div>
                          <div className="flex items-start space-x-2">
                            <MapPin className="w-4 h-4 mt-0.5 text-gray-400" />
                            <p>{request.location?.address || 'No address'}</p>
                          </div>
                          <p><strong>Mode:</strong> {request.mode === 'on-spot' ? 'On-Spot Service' : 'Slot Booking'}</p>
                          <p><strong>Created:</strong> {new Date(request.createdAt).toLocaleString()}</p>
                        </div>
                      </div>
                      
                      {request.issue && (
                        <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <p className="text-sm"><strong>Issue:</strong> {request.issue}</p>
                        </div>
                      )}
                    </div>
                    
                    <div className="ml-4 flex space-x-2">
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => handleApproveRequest(request._id)}
                        className="flex items-center space-x-1"
                      >
                        <ThumbsUp className="w-4 h-4" />
                        <span>Approve</span>
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleRejectRequest(request._id)}
                        className="flex items-center space-x-1"
                      >
                        <ThumbsDown className="w-4 h-4" />
                        <span>Reject</span>
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Verified Requests Ready for Service Completion */}
        {verifiedRequests.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Ready for Service ({verifiedRequests.length})
            </h2>
            <div className="grid gap-4">
              {verifiedRequests.map((request) => (
                <Card key={request._id} className="border-l-4 border-l-green-500">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {request.serviceTypes?.join(', ') || 'Service Request'}
                        </h3>
                        <Badge variant="success">Verified</Badge>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600 dark:text-gray-400">
                        <div>
                          <p><strong>Customer:</strong> {request.customerId?.name || 'Unknown'}</p>
                          <p><strong>Phone:</strong> {request.customerId?.phone || 'No phone'}</p>
                          <p><strong>Vehicle:</strong> {request.vehicle?.name} ({request.vehicle?.number})</p>
                        </div>
                        <div>
                          <div className="flex items-start space-x-2">
                            <MapPin className="w-4 h-4 mt-0.5 text-gray-400" />
                            <p>{request.location?.address || 'No address'}</p>
                          </div>
                          <p><strong>Mode:</strong> {request.mode === 'on-spot' ? 'On-Spot Service' : 'Slot Booking'}</p>
                          <p><strong>Verified:</strong> {new Date(request.updatedAt).toLocaleString()}</p>
                        </div>
                      </div>
                      
                      {request.issue && (
                        <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <p className="text-sm"><strong>Issue:</strong> {request.issue}</p>
                        </div>
                      )}
                    </div>
                    
                    <div className="ml-4">
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => handleMarkCompleted(request._id)}
                        className="flex items-center space-x-1"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>Mark Completed</span>
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Assigned</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {assignedRequests.length}
                </p>
              </div>
              <Clock className="w-12 h-12 text-yellow-600" />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">In Progress</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {inProgressRequests.length}
                </p>
              </div>
              <AlertCircle className="w-12 h-12 text-blue-600" />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Completed</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {completedRequests.length}
                </p>
              </div>
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>
          </Card>
        </div>

        {/* Assigned Requests */}
        {assignedRequests.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Assigned Requests
            </h2>
            <div className="space-y-4">
              {assignedRequests.map((request) => (
                <Card key={request._id}>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {request.serviceTypes?.join(', ').replace(/-/g, ' ').toUpperCase() || 'Service Request'}
                        </h3>
                        <Badge variant={
                          request.status === 'AwaitingGarageApproval' ? 'warning' :
                          request.status === 'SelectedByCustomer' ? 'info' :
                          request.status === 'Assigned' ? 'primary' : 'default'
                        }>
                          {request.status === 'AwaitingGarageApproval' ? 'Awaiting Approval' :
                           request.status === 'SelectedByCustomer' ? 'Selected by Customer' :
                           request.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Customer: {request.customerName} | {request.customerPhone}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Vehicle: {request.vehicle.name} ({request.vehicle.number})
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Location: {request.location.address}
                      </p>
                    </div>
                    <Button
                      variant="primary"
                      onClick={() => setOtpModal({ open: true, requestId: request._id })}
                    >
                      Enter OTP
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* In Progress */}
        {inProgressRequests.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              In Progress
            </h2>
            <div className="space-y-4">
              {inProgressRequests.map((request) => (
                <Card key={request._id}>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {request.serviceType.replace(/-/g, ' ').toUpperCase()}
                        </h3>
                        <Badge variant="info">In Progress</Badge>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Customer: {request.customerName}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Vehicle: {request.vehicle.name} ({request.vehicle.number})
                      </p>
                    </div>
                    <Button
                      variant="success"
                      onClick={() => handleComplete(request._id)}
                    >
                      Mark Complete
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {assignedRequests.length === 0 && inProgressRequests.length === 0 && (
          <Card className="text-center py-12">
            <Clock className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No Active Requests
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              New service requests will appear here when assigned by admin
            </p>
          </Card>
        )}

        {/* OTP Modal */}
        <Modal
          isOpen={otpModal.open}
          onClose={() => setOtpModal({ open: false, requestId: null })}
          title="Enter Customer OTP"
        >
          <div className="space-y-4">
            <p className="text-gray-600 dark:text-gray-400">
              Ask the customer for their 6-digit OTP to start the service.
            </p>
            <Input
              label="OTP"
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="123456"
              maxLength={6}
            />
            <div className="flex space-x-3">
              <Button
                variant="secondary"
                onClick={() => setOtpModal({ open: false, requestId: null })}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleEnterOTP}
                className="flex-1"
              >
                Verify & Start
              </Button>
            </div>
          </div>
        </Modal>

        {/* Approval OTP Modal */}
        <Modal
          isOpen={approvalOtpModal.open}
          onClose={() => setApprovalOtpModal({ open: false, requestId: null })}
          title="Verify Approval OTP"
        >
          <div className="space-y-4">
            <p className="text-gray-600 dark:text-gray-400">
              Enter the 6-digit OTP that was sent to the customer to verify the approval.
            </p>
            <Input
              type="text"
              placeholder="Enter 6-digit OTP"
              value={approvalOtp}
              onChange={(e) => setApprovalOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              maxLength={6}
            />
            <div className="flex space-x-3">
              <Button
                variant="secondary"
                onClick={() => setApprovalOtpModal({ open: false, requestId: null })}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleVerifyApprovalOTP}
                className="flex-1"
                disabled={approvalOtp.length !== 6}
              >
                Verify OTP
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </div>
  );
};

export default GarageDashboard;

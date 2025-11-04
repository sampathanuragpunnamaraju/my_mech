import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Send, Key, CheckCircle } from 'lucide-react';
import { setRequests, updateRequest } from '../../store/slices/adminSlice';
import { adminService } from '../../services/adminService';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const RequestManagement = () => {
  const dispatch = useDispatch();
  const { requests } = useSelector((state) => state.admin);
  const { user, token } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(true);
  const [assignModal, setAssignModal] = useState({ open: false, request: null });
  const [nearbyGarages, setNearbyGarages] = useState([]);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const response = await adminService.getServiceRequests();
      dispatch(setRequests(response.requests || []));
    } catch (error) {
      console.error('Failed to load requests:', error);
      toast.error('Failed to load requests');
    } finally {
      setLoading(false);
    }
  };

  const handleAssignGarage = async (requestId, garageId) => {
    try {
      const response = await adminService.assignGarage(requestId, garageId);
      dispatch(updateRequest(response.request));
      toast.success('Garage assigned and OTP sent to customer');
      setAssignModal({ open: false, request: null });
      fetchRequests();
    } catch (error) {
      toast.error('Failed to assign garage');
    }
  };

  const handleGenerateOTP = async (requestId) => {
    try {
      console.log('Generating OTP for request ID:', requestId);
      
      // Find the request to debug
      const request = requestsArray.find(r => r._id === requestId);
      console.log('Request data:', request);
      console.log('Request status:', request?.status);
      console.log('Selected garage ID:', request?.selectedGarageId);
      
      await adminService.generateOTP(requestId);
      toast.success('OTP generated and sent to customer and garage!');
      fetchRequests(); // Refresh the list
    } catch (error) {
      console.error('Generate OTP error:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      
      const errorMessage = error.response?.data?.message || 'Failed to generate OTP';
      toast.error(errorMessage);
    }
  };

  const handleSendOTP = async (requestId) => {
    try {
      await adminService.sendOTP(requestId);
      toast.success('OTP sent to customer');
    } catch (error) {
      toast.error('Failed to send OTP');
    }
  };

  const handleMarkComplete = async (requestId) => {
    if (!confirm('Mark this request as completed?')) return;

    try {
      const response = await adminService.markRequestComplete(requestId);
      dispatch(updateRequest(response.request));
      toast.success('Request marked as completed');
    } catch (error) {
      toast.error('Failed to mark as complete');
    }
  };

  const openAssignModal = async (request) => {
    setAssignModal({ open: true, request });
    // In a real app, fetch nearby garages based on request location
    setNearbyGarages(request.candidateGarages || []);
  };

  const getStatusBadge = (status) => {
    const variants = {
      'Pending': 'warning',
      'Pending Admin Approval': 'danger',
      'Awaiting Garage Verification': 'info',
      'In Service': 'primary',
      'Completed': 'success',
      'Cancelled': 'danger',
    };
    return <Badge variant={variants[status] || 'default'}>{status}</Badge>;
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  // Ensure requests is an array
  const requestsArray = Array.isArray(requests) ? requests : [];

  const pendingApprovalRequests = requestsArray.filter(r => r.status === 'Pending Admin Approval');
  const awaitingOTPRequests = requestsArray.filter(r => r.status === 'Awaiting Garage Verification');
  const activeRequests = requestsArray.filter(r => r.status === 'In Service');
  const completedRequests = requestsArray.filter(r => r.status === 'Completed');

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
          Request Management
        </h1>

        {/* Pending Admin Approval Requests */}
        {pendingApprovalRequests.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Pending Admin Approval ({pendingApprovalRequests.length})
            </h2>
            <div className="space-y-4">
              {pendingApprovalRequests.map((request) => (
                <Card key={request._id}>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {request.serviceTypes?.join(', ') || 'Service Request'}
                        </h3>
                        {getStatusBadge(request.status)}
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Customer: {request.customerName || 'Unknown'} | {request.customerPhone || 'No phone'}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Vehicle: {request.vehicle?.name || 'Unknown'} ({request.vehicle?.number || 'No number'})
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Location: {request.location?.address || 'No address'}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Selected Garage: {request.assignedGarageName}
                      </p>
                      {request.issue && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Issue: {request.issue}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={Key}
                      onClick={() => handleGenerateOTP(request._id)}
                    >
                      Generate OTP
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Awaiting OTP Requests */}
        {awaitingOTPRequests.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Awaiting Garage Verification ({awaitingOTPRequests.length})
            </h2>
            <div className="space-y-4">
              {awaitingOTPRequests.map((request) => (
                <Card key={request._id}>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {request.serviceTypes?.join(', ') || 'Service Request'}
                        </h3>
                        {getStatusBadge(request.status)}
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Customer: {request.customerName || 'Unknown'} | {request.customerPhone || 'No phone'}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Vehicle: {request.vehicle?.name || 'Unknown'} ({request.vehicle?.number || 'No number'})
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Garage: {request.assignedGarageName || 'No garage assigned'}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        OTP Sent: {new Date(request.updatedAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm text-blue-600 dark:text-blue-400 font-medium">
                        Waiting for garage to enter OTP
                      </p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* In Service Requests */}
        {activeRequests.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              In Service ({activeRequests.length})
            </h2>
            <div className="space-y-4">
              {activeRequests.map((request) => (
                <Card key={request._id}>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {request.serviceTypes?.join(', ') || 'Service Request'}
                        </h3>
                        {getStatusBadge(request.status)}
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Customer: {request.customerName || 'Unknown'} | {request.customerPhone || 'No phone'}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Vehicle: {request.vehicle?.name || 'Unknown'} ({request.vehicle?.number || 'No number'})
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Garage: {request.assignedGarageName || 'No garage assigned'}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Started: {new Date(request.updatedAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm text-green-600 dark:text-green-400 font-medium">
                        Service in progress
                      </p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Completed Requests */}
        {completedRequests.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Completed Requests ({completedRequests.length})
            </h2>
            <div className="space-y-4">
              {completedRequests.map((request) => (
                <Card key={request._id}>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {request.serviceTypes?.join(', ') || 'Service Request'}
                        </h3>
                        {getStatusBadge(request.status)}
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Customer: {request.customerName || 'Unknown'} | {request.customerPhone || 'No phone'}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Vehicle: {request.vehicle?.name || 'Unknown'} ({request.vehicle?.number || 'No number'})
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Garage: {request.assignedGarageName || 'No garage assigned'}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Completed: {new Date(request.updatedAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm text-green-600 dark:text-green-400 font-medium">
                        ✓ Completed
                      </p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Show message if no requests */}
        {requestsArray.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 dark:text-gray-400">No service requests found.</p>
          </div>
        )}

        {/* Assign Garage Modal */}
        <Modal
          isOpen={assignModal.open}
          onClose={() => setAssignModal({ open: false, request: null })}
          title="Assign Garage"
          size="lg"
        >
          {assignModal.request && (
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                  Request Details
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Service: {assignModal.request.serviceTypes?.join(', ') || 'Service Request'}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Customer: {assignModal.request.customerName || 'Unknown'}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Location: {assignModal.request.location?.address || 'No address'}
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
                  Nearby Garages ({nearbyGarages.length})
                </h3>
                {nearbyGarages.length > 0 ? (
                  <div className="space-y-2">
                    {nearbyGarages.map((garage) => (
                      <div
                        key={garage._id}
                        className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg"
                      >
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">
                            {garage.name}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            Distance: {garage.distance?.toFixed(2)} km | Rating: {garage.rating?.toFixed(1)}
                          </p>
                        </div>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleAssignGarage(assignModal.request._id, garage._id)}
                        >
                          Assign
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 dark:text-gray-400 text-center py-4">
                    No nearby garages found
                  </p>
                )}
              </div>
            </div>
          )}
        </Modal>
      </div>
    </div>
  );
};

export default RequestManagement;

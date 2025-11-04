import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Wrench, Users, Clock, CheckCircle, AlertCircle, Bell, Key } from 'lucide-react';
import { setStats } from '../../store/slices/adminSlice';
import { adminService } from '../../services/adminService';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const AdminDashboard = () => {
  const dispatch = useDispatch();
  const { stats } = useSelector((state) => state.admin);
  const [loading, setLoading] = useState(true);
  const [approvedRequests, setApprovedRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);

  useEffect(() => {
    fetchStats();
    fetchApprovedRequests();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await adminService.getDashboardStats();
      dispatch(setStats(response.stats));
    } catch (error) {
      toast.error('Failed to load statistics');
    } finally {
      setLoading(false);
    }
  };

  const fetchApprovedRequests = async () => {
    try {
      setLoadingRequests(true);
      const response = await adminService.getServiceRequests({ status: 'Garage Approved' });
      setApprovedRequests(response.requests || []);
    } catch (error) {
      console.error('Failed to load approved requests:', error);
    } finally {
      setLoadingRequests(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
          Admin Dashboard
        </h1>

        {/* Garage Approved Requests (Awaiting Customer OTP) */}
        {approvedRequests.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center">
                <Bell className="w-5 h-5 mr-2 text-blue-500" />
                Garage Approved (Awaiting OTP Verification)
                <Badge variant="info" className="ml-2">
                  {approvedRequests.length}
                </Badge>
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={fetchApprovedRequests}
                disabled={loadingRequests}
              >
                {loadingRequests ? 'Refreshing...' : 'Refresh'}
              </Button>
            </div>
            
            <div className="grid gap-4">
              {approvedRequests.map((request) => (
                <Card key={request._id} className="border-l-4 border-l-yellow-500">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {request.customerName}
                        </h3>
                        <Badge variant="success">Garage Approved</Badge>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600 dark:text-gray-400">
                        <div>
                          <p><strong>Vehicle:</strong> {request.vehicle?.name} ({request.vehicle?.number})</p>
                          <p><strong>Service:</strong> {request.serviceTypes?.join(', ')}</p>
                          <p><strong>Mode:</strong> {request.mode === 'on-spot' ? 'On-Spot Service' : 'Slot Booking'}</p>
                        </div>
                        <div>
                          <p><strong>Selected Garage:</strong> {request.assignedGarageName || request.selectedGarageId?.name}</p>
                          <p><strong>Location:</strong> {request.location?.address}</p>
                          <p><strong>Created:</strong> {new Date(request.createdAt).toLocaleString()}</p>
                        </div>
                      </div>
                      
                      {request.issue && (
                        <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <p className="text-sm"><strong>Issue:</strong> {request.issue}</p>
                        </div>
                      )}
                    </div>
                    {/* Admin is passive here; no actions */}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Garage Stats */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Garage Statistics
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Pending Approval</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">
                    {stats?.garages?.pending || 0}
                  </p>
                </div>
                <AlertCircle className="w-12 h-12 text-yellow-600" />
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Approved Garages</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">
                    {stats?.garages?.approved || 0}
                  </p>
                </div>
                <Wrench className="w-12 h-12 text-green-600" />
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Total Garages</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">
                    {stats?.garages?.total || 0}
                  </p>
                </div>
                <Wrench className="w-12 h-12 text-primary-600" />
              </div>
            </Card>
          </div>
        </div>

        {/* Request Stats */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Service Request Statistics
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Pending</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">
                    {stats?.requests?.pending || 0}
                  </p>
                </div>
                <Clock className="w-12 h-12 text-gray-600" />
              </div>
            </Card>

            <Card className="border-l-4 border-l-yellow-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Admin Approval</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">
                    {stats?.requests?.pendingAdminApproval || 0}
                  </p>
                </div>
                <Bell className="w-12 h-12 text-yellow-600" />
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Awaiting OTP</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">
                    {stats?.requests?.awaitingGarageVerification || 0}
                  </p>
                </div>
                <Key className="w-12 h-12 text-blue-600" />
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">In Service</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">
                    {stats?.requests?.inService || 0}
                  </p>
                </div>
                <Wrench className="w-12 h-12 text-orange-600" />
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Completed</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">
                    {stats?.requests?.completed || 0}
                  </p>
                </div>
                <CheckCircle className="w-12 h-12 text-green-600" />
              </div>
            </Card>
          </div>
        </div>

        {/* Customer Stats */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Customer Statistics
          </h2>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Total Customers</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {stats?.customers || 0}
                </p>
              </div>
              <Users className="w-12 h-12 text-primary-600" />
            </div>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link to="/admin/garages">
            <Card hover className="cursor-pointer">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-primary-100 dark:bg-primary-900 rounded-lg">
                  <Wrench className="w-8 h-8 text-primary-600 dark:text-primary-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Manage Garages
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Review and approve garage registrations
                  </p>
                </div>
              </div>
            </Card>
          </Link>

          <Link to="/admin/requests">
            <Card hover className="cursor-pointer">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
                  <Clock className="w-8 h-8 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Manage Requests
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Assign garages and monitor service requests
                  </p>
                </div>
              </div>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;

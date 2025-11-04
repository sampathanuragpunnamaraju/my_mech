import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle, XCircle, Eye } from 'lucide-react';
import { setGarages, setPendingGarages, updateGarage } from '../../store/slices/adminSlice';
import { adminService } from '../../services/adminService';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import toast from 'react-hot-toast';

const GarageManagement = () => {
  const dispatch = useDispatch();
  const { garages, pendingGarages } = useSelector((state) => state.admin);
  const [loading, setLoading] = useState(true);
  const [selectedGarage, setSelectedGarage] = useState(null);
  const [detailsModal, setDetailsModal] = useState(false);

  useEffect(() => {
    fetchGarages();
  }, []);

  const fetchGarages = async () => {
    try {
      const [allRes, pendingRes] = await Promise.all([
        adminService.getGarages(),
        adminService.getGarages({ status: 'Pending' }),
      ]);
      dispatch(setGarages(allRes.garages || []));
      dispatch(setPendingGarages(pendingRes.garages || []));
    } catch (error) {
      toast.error('Failed to load garages');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (garageId) => {
    try {
      const response = await adminService.updateGarageStatus(garageId, {
        approved: true,
      });
      dispatch(updateGarage(response.garage));
      toast.success('Garage approved successfully');
    } catch (error) {
      toast.error('Failed to approve garage');
    }
  };

  const handleReject = async (garageId) => {
    if (!confirm('Are you sure you want to reject this garage?')) return;

    try {
      const response = await adminService.updateGarageStatus(garageId, {
        approved: false,
        reason: 'Does not meet requirements',
      });
      dispatch(updateGarage(response.garage));
      toast.success('Garage rejected');
    } catch (error) {
      toast.error('Failed to reject garage');
    }
  };

  const viewDetails = async (garageId) => {
    try {
      const response = await adminService.getGarageDetails(garageId);
      setSelectedGarage(response.garage);
      setDetailsModal(true);
    } catch (error) {
      toast.error('Failed to load garage details');
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
          Garage Management
        </h1>

        {/* Pending Approvals */}
        {pendingGarages.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Pending Approvals ({pendingGarages.length})
            </h2>
            <div className="space-y-4">
              {pendingGarages.map((garage) => (
                <Card key={garage._id}>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {garage.name}
                        </h3>
                        <Badge variant="warning">Pending</Badge>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Username: {garage.username}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Location: {garage.address?.city}, {garage.address?.state}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Services: {garage.services?.length || 0} | Vehicle Types: {garage.vehicleTypes?.join(', ')}
                      </p>
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={Eye}
                        onClick={() => viewDetails(garage._id)}
                      >
                        View
                      </Button>
                      <Button
                        variant="success"
                        size="sm"
                        icon={CheckCircle}
                        onClick={() => handleApprove(garage._id)}
                      >
                        Approve
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        icon={XCircle}
                        onClick={() => handleReject(garage._id)}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* All Garages */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            All Garages ({garages.length})
          </h2>
          <div className="space-y-4">
            {garages.map((garage) => (
              <Card key={garage._id}>
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {garage.name}
                      </h3>
                      <Badge
                        variant={
                          garage.status === 'Approved'
                            ? 'success'
                            : garage.status === 'Rejected'
                            ? 'danger'
                            : 'warning'
                        }
                      >
                        {garage.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Username: {garage.username} | Email: {garage.email}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Rating: {garage.rating?.toFixed(1) || 'N/A'} ({garage.totalReviews || 0} reviews)
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Eye}
                    onClick={() => viewDetails(garage._id)}
                  >
                    View Details
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Details Modal */}
        <Modal
          isOpen={detailsModal}
          onClose={() => setDetailsModal(false)}
          title="Garage Details"
          size="lg"
        >
          {selectedGarage && (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                  Basic Information
                </h3>
                <div className="space-y-1 text-sm">
                  <p><span className="text-gray-600 dark:text-gray-400">Name:</span> {selectedGarage.name}</p>
                  <p><span className="text-gray-600 dark:text-gray-400">Username:</span> {selectedGarage.username}</p>
                  <p><span className="text-gray-600 dark:text-gray-400">Email:</span> {selectedGarage.email}</p>
                  <p><span className="text-gray-600 dark:text-gray-400">Phone:</span> {selectedGarage.phone}</p>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                  Location
                </h3>
                <p className="text-sm text-gray-900 dark:text-white">
                  {selectedGarage.address?.landmark && `${selectedGarage.address.landmark}, `}
                  {selectedGarage.address?.city}, {selectedGarage.address?.state} - {selectedGarage.address?.pincode}
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                  Services
                </h3>
                <div className="flex flex-wrap gap-2">
                  {selectedGarage.services?.map((service, index) => (
                    <Badge key={index} variant="primary">
                      {service.label}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Vehicle Types
                  </h3>
                  <div className="flex gap-2">
                    {selectedGarage.vehicleTypes?.map((type, index) => (
                      <Badge key={index}>{type}</Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Service Modes
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedGarage.serviceModes?.map((mode, index) => (
                      <Badge key={index} variant="info">
                        {mode}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </div>
  );
};

export default GarageManagement;

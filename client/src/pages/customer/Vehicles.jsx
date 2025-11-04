import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Car, Plus, Edit, Trash2 } from 'lucide-react';
import { setVehicles, addVehicle as addVehicleAction, removeVehicle } from '../../store/slices/customerSlice';
import { customerService } from '../../services/customerService';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const Vehicles = () => {
  const dispatch = useDispatch();
  const { vehicles } = useSelector((state) => state.customer);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    type: '2W',
    name: '',
    company: '',
    color: '',
    number: '',
  });

  useEffect(() => {
    fetchVehicles();
  }, []);

  const fetchVehicles = async () => {
    try {
      const response = await customerService.getVehicles();
      dispatch(setVehicles(response.vehicles || []));
    } catch (error) {
      toast.error('Failed to load vehicles');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const response = await customerService.addVehicle(formData);
      dispatch(addVehicleAction(response.vehicle));
      toast.success('Vehicle added successfully');
      setIsModalOpen(false);
      setFormData({
        type: '2W',
        name: '',
        company: '',
        color: '',
        number: '',
      });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add vehicle');
    }
  };

  const handleDelete = async (vehicleId) => {
    if (!confirm('Are you sure you want to delete this vehicle?')) return;

    try {
      await customerService.deleteVehicle(vehicleId);
      dispatch(removeVehicle(vehicleId));
      toast.success('Vehicle deleted successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete vehicle');
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              My Vehicles
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Manage your registered vehicles
            </p>
          </div>
          <Button
            variant="primary"
            icon={Plus}
            onClick={() => setIsModalOpen(true)}
          >
            Add Vehicle
          </Button>
        </div>

        {/* Vehicles Grid */}
        {vehicles.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {vehicles.map((vehicle) => (
              <Card key={vehicle._id} hover>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-3 bg-primary-100 dark:bg-primary-900 rounded-lg">
                      <Car className="w-8 h-8 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {vehicle.name}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {vehicle.company}
                      </p>
                    </div>
                  </div>
                  <Badge variant={vehicle.type === '2W' ? 'info' : 'primary'}>
                    {vehicle.type}
                  </Badge>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Number:</span>
                    <span className="font-semibold text-gray-900 dark:text-white">
                      {vehicle.number}
                    </span>
                  </div>
                  {vehicle.color && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Color:</span>
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {vehicle.color}
                      </span>
                    </div>
                  )}
                  {vehicle.isLocked && (
                    <Badge variant="warning" size="sm">
                      In Active Service
                    </Badge>
                  )}
                </div>

                <div className="flex space-x-2">
                  <Button
                    variant="danger"
                    size="sm"
                    icon={Trash2}
                    onClick={() => handleDelete(vehicle._id)}
                    disabled={vehicle.isLocked}
                    className="flex-1"
                  >
                    Delete
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="text-center py-12">
            <Car className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No Vehicles Yet
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Add your first vehicle to start booking services
            </p>
            <Button
              variant="primary"
              icon={Plus}
              onClick={() => setIsModalOpen(true)}
            >
              Add Vehicle
            </Button>
          </Card>
        )}

        {/* Add Vehicle Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Add New Vehicle"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Vehicle Type
              </label>
              <select
                name="type"
                value={formData.type}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-4 py-2.5 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              >
                <option value="2W">Two Wheeler (2W)</option>
                <option value="4W">Four Wheeler (4W)</option>
              </select>
            </div>

            <Input
              label="Vehicle Name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="e.g., Honda City"
              required
            />

            <Input
              label="Company/Brand"
              name="company"
              value={formData.company}
              onChange={handleChange}
              placeholder="e.g., Honda"
              required
            />

            <Input
              label="Color"
              name="color"
              value={formData.color}
              onChange={handleChange}
              placeholder="e.g., Red"
            />

            <Input
              label="Vehicle Number"
              name="number"
              value={formData.number}
              onChange={handleChange}
              placeholder="e.g., MH01AB1234"
              required
            />

            <div className="flex space-x-3 pt-4">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setIsModalOpen(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" className="flex-1">
                Add Vehicle
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
};

export default Vehicles;

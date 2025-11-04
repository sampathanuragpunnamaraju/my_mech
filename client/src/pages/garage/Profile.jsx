import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { MapPin, Phone, Mail, Wrench, Star } from 'lucide-react';
import { garageService } from '../../services/garageService';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const GarageProfile = () => {
  const { user } = useSelector((state) => state.auth);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await garageService.getProfile();
      setProfile(response.garage);
    } catch (error) {
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  const getStatusBadge = (status) => {
    const variants = {
      Pending: 'warning',
      Approved: 'success',
      Rejected: 'danger',
    };
    return <Badge variant={variants[status] || 'default'}>{status}</Badge>;
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
          Garage Profile
        </h1>

        {/* Status Banner */}
        <Card className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Registration Status
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                {profile?.status === 'Pending' && 'Your registration is under admin review'}
                {profile?.status === 'Approved' && 'Your garage is approved and active'}
                {profile?.status === 'Rejected' && 'Your registration was rejected'}
              </p>
            </div>
            {getStatusBadge(profile?.status)}
          </div>
        </Card>

        {/* Basic Info */}
        <Card className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Basic Information
          </h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400">Username:</span>
              <span className="font-semibold text-gray-900 dark:text-white">
                {profile?.username}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400">Garage Name:</span>
              <span className="font-semibold text-gray-900 dark:text-white">
                {profile?.name}
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <Mail className="w-5 h-5 text-gray-400" />
              <span className="text-gray-900 dark:text-white">{profile?.email}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Phone className="w-5 h-5 text-gray-400" />
              <span className="text-gray-900 dark:text-white">{profile?.phone}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Star className="w-5 h-5 text-yellow-500" />
              <span className="text-gray-900 dark:text-white">
                Rating: {profile?.rating?.toFixed(1) || 'N/A'} ({profile?.totalReviews || 0} reviews)
              </span>
            </div>
          </div>
        </Card>

        {/* Location */}
        <Card className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
            <MapPin className="w-5 h-5 mr-2" />
            Location
          </h2>
          <div className="space-y-2">
            <p className="text-gray-900 dark:text-white">
              {profile?.address?.landmark && `${profile.address.landmark}, `}
              {profile?.address?.city}, {profile?.address?.state}
            </p>
            <p className="text-gray-600 dark:text-gray-400">
              Pincode: {profile?.address?.pincode}
            </p>
          </div>
        </Card>

        {/* Services */}
        <Card className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
            <Wrench className="w-5 h-5 mr-2" />
            Services Offered
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {profile?.services?.map((service, index) => (
              <div
                key={index}
                className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"
              >
                <p className="font-medium text-gray-900 dark:text-white text-sm">
                  {service.label}
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  ₹{service.basePrice}
                </p>
              </div>
            ))}
          </div>
        </Card>

        {/* Vehicle Types & Modes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
              Vehicle Types
            </h3>
            <div className="flex space-x-2">
              {profile?.vehicleTypes?.map((type, index) => (
                <Badge key={index} variant="primary">
                  {type}
                </Badge>
              ))}
            </div>
          </Card>

          <Card>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
              Service Modes
            </h3>
            <div className="flex flex-wrap gap-2">
              {profile?.serviceModes?.map((mode, index) => (
                <Badge key={index} variant="info">
                  {mode === 'on-spot' ? 'On-Spot' : mode === 'slot' ? 'Slot Booking' : 'Both'}
                </Badge>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default GarageProfile;

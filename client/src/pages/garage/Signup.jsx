import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { User, Mail, Phone, Lock, MapPin, Wrench, ArrowRight, ArrowLeft } from 'lucide-react';
import { loginSuccess } from '../../store/slices/authSlice';
import { garageService } from '../../services/garageService';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import toast from 'react-hot-toast';

const GarageSignup = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    // Step 1: Account Info
    username: '',
    password: '',
    confirmPassword: '',
    name: '',
    email: '',
    phone: '',
    // Step 2: Location Info
    city: '',
    state: '',
    pincode: '',
    landmark: '',
    longitude: '',
    latitude: '',
    // Step 3: Service Info
    vehicleTypes: [],
    services: [],
    serviceModes: [],
  });

  const serviceOptions = [
    { key: 'car-wash', label: 'Car Wash', basePrice: 500 },
    { key: 'tire-change', label: 'Tire Change', basePrice: 1000 },
    { key: 'engine-repair', label: 'Engine Repair', basePrice: 5000 },
    { key: 'oil-check', label: 'Oil Check', basePrice: 800 },
    { key: 'full-checkup', label: 'Full Checkup', basePrice: 2000 },
    { key: 'battery-change', label: 'Battery Change', basePrice: 3000 },
    { key: 'paint-job', label: 'Paint Job', basePrice: 10000 },
    { key: 'dent-removal', label: 'Dent Removal', basePrice: 2500 },
  ];

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleCheckbox = (field, value) => {
    const current = formData[field];
    if (current.includes(value)) {
      setFormData({
        ...formData,
        [field]: current.filter((v) => v !== value),
      });
    } else {
      setFormData({
        ...formData,
        [field]: [...current, value],
      });
    }
  };

  const handleServiceToggle = (serviceKey) => {
    const service = serviceOptions.find(s => s.key === serviceKey);
    const existing = formData.services.find(s => s.key === serviceKey);
    
    if (existing) {
      setFormData({
        ...formData,
        services: formData.services.filter(s => s.key !== serviceKey),
      });
    } else {
      setFormData({
        ...formData,
        services: [...formData.services, {
          key: service.key,
          label: service.label,
          basePrice: service.basePrice,
          durationMin: 60,
        }],
      });
    }
  };

  const handleNext = () => {
    if (step === 1) {
      if (!formData.username || !formData.password || !formData.name || !formData.email || !formData.phone) {
        toast.error('Please fill all required fields');
        return;
      }
      if (!/^G\d{6}$/.test(formData.username.toUpperCase())) {
        toast.error('Username must be G followed by 6 digits (e.g., G123456)');
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        toast.error('Passwords do not match');
        return;
      }
      if (formData.password.length < 6) {
        toast.error('Password must be at least 6 characters');
        return;
      }
    }
    
    if (step === 2) {
      if (!formData.city || !formData.state || !formData.pincode) {
        toast.error('Please fill all location fields');
        return;
      }
    }
    
    setStep(step + 1);
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const getCurrentLocation = () => {
    // Check if there's already manually entered data
    const hasExistingData = formData.city || formData.state || formData.pincode || 
                           formData.landmark || formData.longitude || formData.latitude;
    
    if (hasExistingData) {
      const confirmOverwrite = window.confirm(
        'You have already entered location data. Do you want to overwrite it with your current location?'
      );
      if (!confirmOverwrite) {
        return;
      }
    }

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const latitude = position.coords.latitude;
          const longitude = position.coords.longitude;
          try {
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=en`
            );
            const data = await response.json();
            // Extract address components
            const address = data.address || {};
            const landmark = address.road || address.neighbourhood || address.suburb || '';
            setFormData({
              ...formData,
              longitude: longitude.toString(),
              latitude: latitude.toString(),
              city: address.city || address.town || address.village || '',
              state: address.state || '',
              pincode: address.postcode || '',
              landmark: landmark,
            });
            toast.success('Location and address auto-filled');
          } catch (err) {
            setFormData({
              ...formData,
              longitude: longitude.toString(),
              latitude: latitude.toString(),
            });
            toast.success('Location captured, but failed to get address');
          }
        },
        () => toast.error('Failed to get location')
      );
    } else {
      toast.error('Geolocation is not supported by your browser');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.vehicleTypes.length === 0) {
      toast.error('Please select at least one vehicle type');
      return;
    }
    if (formData.services.length === 0) {
      toast.error('Please select at least one service');
      return;
    }
    if (formData.serviceModes.length === 0) {
      toast.error('Please select at least one service mode');
      return;
    }

    setLoading(true);

    try {
      const { confirmPassword, ...registerData } = formData;
      const response = await garageService.register(registerData);
      dispatch(loginSuccess(response));
      toast.success('Registration successful! Awaiting admin approval.');
      navigate('/garage/profile');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-blue-100 dark:from-gray-900 dark:to-gray-800 py-8">
      <div className="max-w-3xl mx-auto px-4">
        {/* Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center flex-1">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                    s <= step
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-500'
                  }`}
                >
                  {s}
                </div>
                {s < 3 && (
                  <div
                    className={`flex-1 h-1 mx-2 ${
                      s < step ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        <Card>
          <div className="text-center mb-6">
            <Wrench className="w-12 h-12 text-primary-600 mx-auto mb-3" />
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Garage Registration
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-2">
              Step {step} of 3
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            {/* Step 1: Account Info */}
            {step === 1 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                  Account Information
                </h2>
                
                <Input
                  label="Username (G + 6 digits)"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="G123456"
                  icon={User}
                  required
                />

                <Input
                  label="Garage Name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="ABC Auto Service"
                  required
                />

                <Input
                  label="Email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="garage@example.com"
                  icon={Mail}
                  required
                />

                <Input
                  label="Phone"
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+1 234 567 8900"
                  icon={Phone}
                  required
                />

                <Input
                  label="Password"
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  icon={Lock}
                  required
                />

                <Input
                  label="Confirm Password"
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="••••••••"
                  icon={Lock}
                  required
                />
              </div>
            )}

            {/* Step 2: Location Info */}
            {step === 2 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                  Location Information
                </h2>

                <Input
                  label="City"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="Bangalore"
                  required
                />

                <Input
                  label="State"
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  placeholder="Karnataka"
                  required
                />

                <Input
                  label="Pincode"
                  name="pincode"
                  value={formData.pincode}
                  onChange={handleChange}
                  placeholder="560001"
                  required
                />

                <Input
                  label="Landmark"
                  name="landmark"
                  value={formData.landmark}
                  onChange={handleChange}
                  placeholder="Near City Mall"
                />

                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Longitude"
                    name="longitude"
                    value={formData.longitude}
                    onChange={handleChange}
                    placeholder="77.5946"
                  />
                  <Input
                    label="Latitude"
                    name="latitude"
                    value={formData.latitude}
                    onChange={handleChange}
                    placeholder="12.9716"
                  />
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={getCurrentLocation}
                  className="w-full"
                  icon={MapPin}
                >
                  Use Current Location
                </Button>
              </div>
            )}

            {/* Step 3: Service Info */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                    Vehicle Types
                  </h3>
                  <div className="flex space-x-4">
                    {['2W', '4W'].map((type) => (
                      <label key={type} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.vehicleTypes.includes(type)}
                          onChange={() => handleCheckbox('vehicleTypes', type)}
                          className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
                        />
                        <span className="text-gray-900 dark:text-white">{type}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                    Services Offered
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {serviceOptions.map((service) => (
                      <label key={service.key} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.services.some(s => s.key === service.key)}
                          onChange={() => handleServiceToggle(service.key)}
                          className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
                        />
                        <span className="text-sm text-gray-900 dark:text-white">{service.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                    Service Modes
                  </h3>
                  <div className="space-y-2">
                    {[
                      { value: 'on-spot', label: 'On-Spot (Visit Customer)' },
                      { value: 'slot', label: 'Slot Booking (At Garage)' },
                      { value: 'both', label: 'Both' },
                    ].map((mode) => (
                      <label key={mode.value} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.serviceModes.includes(mode.value)}
                          onChange={() => handleCheckbox('serviceModes', mode.value)}
                          className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
                        />
                        <span className="text-gray-900 dark:text-white">{mode.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Navigation */}
            <div className="flex justify-between mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
              {step > 1 && (
                <Button type="button" variant="outline" onClick={handleBack} icon={ArrowLeft}>
                  Back
                </Button>
              )}
              <div className="ml-auto">
                {step < 3 ? (
                  <Button type="button" variant="primary" onClick={handleNext}>
                    Next
                    <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                ) : (
                  <Button type="submit" variant="primary" loading={loading}>
                    Submit Registration
                  </Button>
                )}
              </div>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default GarageSignup;

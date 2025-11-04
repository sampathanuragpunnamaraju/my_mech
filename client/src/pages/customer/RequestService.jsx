import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { 
  Car, Wrench, MapPin, Calendar, CheckCircle, ArrowRight, ArrowLeft, 
  Loader2, Star, X, Check, Clock, AlertCircle, CheckCircle2, MapPin as MapPinIcon
} from 'lucide-react';
import { setVehicles, addRequest } from '../../store/slices/customerSlice';
import { customerService } from '../../services/customerService';
import socketService from '../../services/socketService';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const RequestService = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { vehicles } = useSelector((state) => state.customer);
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [nearbyGarages, setNearbyGarages] = useState([]);
  const [locationLoading, setLocationLoading] = useState(false);
  const [waitingForGarages, setWaitingForGarages] = useState(false);
  const [requestId, setRequestId] = useState(null);
  
  const [formData, setFormData] = useState({
    vehicleId: '',
    serviceTypes: [],
    mode: '',
    scheduledAt: '',
    location: {
      longitude: null,
      latitude: null,
      address: '',
      city: '',
      pincode: ''
    },
    issue: '', // Added issue field
    selectedGarageId: '',
    requestId: '',
  });
  
  const [candidateGarages, setCandidateGarages] = useState([]);
  const [requestStatus, setRequestStatus] = useState('draft');
  const [otpStatus, setOtpStatus] = useState({ sent: false, verified: false, attempts: 0 });
  const [selectedGarage, setSelectedGarage] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [phoneNumber, setPhoneNumber] = useState('1234567890'); // Default placeholder

  const serviceTypes = [
    { key: 'car-wash', label: 'Car Wash', icon: '🚿', price: 500, duration: '30 min' },
    { key: 'tire-change', label: 'Tire Change', icon: '🛞', price: 300, duration: '45 min' },
    { key: 'engine-repair', label: 'Engine Repair', icon: '🔧', price: 2000, duration: '2-4 hours' },
    { key: 'oil-check', label: 'Oil Change', icon: '🛢️', price: 1200, duration: '45 min' },
    { key: 'full-checkup', label: 'Full Checkup', icon: '🔍', price: 800, duration: '1 hour' },
    { key: 'battery-change', label: 'Battery', icon: '🔋', price: 2500, duration: '30 min' },
    { key: 'paint-job', label: 'Paint Job', icon: '🎨', price: 5000, duration: '1-2 days' },
    { key: 'dent-removal', label: 'Dent Removal', icon: '🔨', price: 1500, duration: '2-4 hours' },
    { key: 'vehicle-cleaning', label: 'Deep Cleaning', icon: '✨', price: 1000, duration: '1-2 hours' },
    { key: 'vehicle-inspection', label: 'Inspection', icon: '📋', price: 600, duration: '1 hour' },
    { key: 'vehicle-maintenance', label: 'Maintenance', icon: '⚙️', price: 1800, duration: '2-3 hours' },
  ];

  // Toggle service selection
  const toggleService = (serviceKey) => {
    setFormData(prev => {
      const newServiceTypes = prev.serviceTypes.includes(serviceKey)
        ? prev.serviceTypes.filter(s => s !== serviceKey)
        : [...prev.serviceTypes, serviceKey];
      
      if (newServiceTypes.length > 5) {
        toast.error('You can select up to 5 services at a time');
        return prev;
      }
      
      return { ...prev, serviceTypes: newServiceTypes };
    });
  };
  
  const clearServices = () => {
    setFormData(prev => ({ ...prev, serviceTypes: [] }));
  };

  useEffect(() => {
    fetchVehicles();
    
    const handleCandidates = (data) => {
      if (data.requestId === requestId) {
        setNearbyGarages(data.garages);
        setWaitingForGarages(false);
        setStep(5);
        toast.success('Top garages found! Please select one.');
      }
    };

    const handleOTPSent = (data) => {
      if (data.requestId === requestId) {
        setStep(6);
        toast.success('OTP has been sent to your phone');
      }
    };

    const handleInProgress = (data) => {
      if (data.requestId === requestId) {
        setStep(7);
        toast.success('Service has started!');
      }
    };

    const handleCompleted = (data) => {
      if (data.requestId === requestId) {
        toast.success('Service completed successfully!');
        navigate('/customer/dashboard');
      }
    };

    socketService.on('request:candidates', handleCandidates);
    socketService.on('otp:sent', handleOTPSent);
    socketService.on('request:inservice', handleInProgress);
    socketService.on('request:completed', handleCompleted);

    return () => {
      socketService.off('request:candidates', handleCandidates);
      socketService.off('otp:sent', handleOTPSent);
      socketService.off('request:inservice', handleInProgress);
      socketService.off('request:completed', handleCompleted);
    };
  }, [requestId, navigate]);

  useEffect(() => {
    getCurrentLocation();
  }, []);

  const fetchVehicles = async () => {
    try {
      const response = await customerService.getVehicles();
      dispatch(setVehicles(response.vehicles || []));
    } catch (error) {
      toast.error('Failed to load vehicles');
    }
  };

  const getAddressFromCoordinates = async (latitude, longitude) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1&accept-language=en`
      );
      const data = await response.json();
      
      if (data.display_name) {
        return data.display_name;
      }
      return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
    } catch (error) {
      console.error('Reverse geocoding failed:', error);
      return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
    }
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }

    setLocationLoading(true);
    
    const options = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    };

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        try {
          const address = await getAddressFromCoordinates(latitude, longitude);
          
          setFormData(prev => ({
            ...prev,
            location: { latitude, longitude, address },
          }));
          
          toast.success('Location captured successfully!');
        } catch (error) {
          setFormData(prev => ({
            ...prev,
            location: {
              latitude,
              longitude,
              address: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
            },
          }));
          
          toast.success('Location captured (coordinates only)');
        } finally {
          setLocationLoading(false);
        }
      },
      (error) => {
        setLocationLoading(false);
        
        let errorMessage = 'Failed to get your location';
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location permission denied. Please enable location access.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information unavailable. Please try again.';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out. Please try again.';
            break;
          default:
            errorMessage = 'An unknown error occurred while getting location.';
        }
        
        toast.error(errorMessage);
      },
      options
    );
  };

  const handleNext = () => {
    try {
      switch(step) {
        case 1:
          if (!formData.vehicleId) {
            toast.error('Please select a vehicle');
            return;
          }
          break;
          
        case 2:
          if (!formData.serviceTypes || !Array.isArray(formData.serviceTypes)) {
            toast.error('Error: Service selection is invalid');
            return;
          }
          if (formData.serviceTypes.length === 0) {
            toast.error('Please select at least one service');
            return;
          }
          if (formData.serviceTypes.length > 5) {
            toast.error('You can select up to 5 services at a time');
            return;
          }
          break;
          
        case 3:
          if (!formData.mode) {
            toast.error('Please select a service mode');
            return;
          }
          if (formData.mode === 'slot' && !formData.scheduledAt) {
            toast.error('Please select a date and time for your slot');
            return;
          }
          break;
          
        case 4:
          if (!formData.location?.address) {
            toast.error('Please enter your location or use current location');
            return;
          }
          break;
      }
      
      setStep(step + 1);
      
    } catch (error) {
      console.error('Error in handleNext:', error);
      toast.error('An error occurred. Please try again.');
    }
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setInterval(() => {
        setCountdown(prev => prev - 1);
      }, 1000);
    } else if (countdown === 0 && otpStatus.sent) {
      toast.error('OTP has expired. Please request a new one.');
      setOtpStatus(prev => ({ ...prev, sent: false }));
    }
    return () => clearInterval(timer);
  }, [countdown, otpStatus.sent]);

  const handleSubmit = async () => {
    const finalAddress = formData.location.address ||
      `${formData.location.latitude.toFixed(6)}, ${formData.location.longitude.toFixed(6)}`;

    setLoading(true);
    setWaitingForGarages(true);

    try {
      console.log('STEP 1: Creating service request with nearby garages...');
      
      // Get selected vehicle details
      const selectedVehicle = vehicles.find(v => v._id === formData.vehicleId);
      if (!selectedVehicle) {
        throw new Error('Please select a vehicle');
      }

      // Prepare request data for new workflow
      const requestData = {
        vehicleDetails: {
          _id: selectedVehicle._id,
          type: selectedVehicle.type,
          name: selectedVehicle.name,
          company: selectedVehicle.company,
          color: selectedVehicle.color,
          number: selectedVehicle.number
        },
        serviceType: formData.serviceTypes,
        location: {
          coordinates: [formData.location.longitude, formData.location.latitude],
          address: finalAddress,
          city: formData.location.city || '',
          pincode: formData.location.pincode || ''
        },
        description: formData.description || '',
        mode: formData.mode || 'on-spot'
      };

      console.log('Step 1 Request Data:', requestData);

      // STEP 1: Create service request (backend finds nearby garages)
      const response = await customerService.createServiceRequest(requestData);

      console.log('Step 1 Response:', response);

      if (response.success) {
        // Store request ID and nearby garages
        setRequestId(response.data.requestId);
        setNearbyGarages(response.data.nearbyGarages);
        setWaitingForGarages(false);
        setStep(5); // Move to garage selection step
        
        toast.success(`Service request created! Found ${response.data.nearbyGarages.length} nearby garages.`);
        
        console.log('Step 1 Complete - Request ID:', response.data.requestId);
        console.log('Nearby Garages:', response.data.nearbyGarages);
      } else {
        throw new Error(response.message || 'Failed to create service request');
      }
    } catch (error) {
      console.error('Step 1 Error:', error);
      setWaitingForGarages(false);

      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        'Failed to create service request. Please try again.';

      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // STEP 2: Handle garage selection - Update existing request
  const handleGarageSelection = async (garage) => {
    setSelectedGarage(garage);
    setLoading(true);

    try {
      console.log('STEP 2: Customer selecting garage...', {
        requestId,
        selectedGarageId: garage.id,
        garageName: garage.name
      });

      if (!requestId) {
        throw new Error('No request ID found. Please start over.');
      }

      // STEP 2: Update existing request with selected garage
      const response = await customerService.selectGarage(requestId, garage.id);

      console.log('Step 2 Response:', response);

      if (response.success) {
        console.log('Step 2 Complete - Garage selected:', garage.name);
        
        // Move to waiting for garage approval step
        setStep(6);
        toast.success(`Garage selected: ${garage.name}. Waiting for garage approval.`);
      } else {
        throw new Error(response.message || 'Failed to select garage');
      }
    } catch (error) {
      console.error('Step 2 Error:', error);
      
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        'Failed to select garage. Please try again.';

      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const selectedVehicle = vehicles.find(v => v._id === formData.vehicleId);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Location Status Banner */}
        {locationLoading && (
          <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <div className="flex items-center space-x-3">
              <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
              <p className="text-sm text-blue-900 dark:text-blue-100">
                Getting your location...
              </p>
            </div>
          </div>
        )}

        {formData.location.latitude && formData.location.longitude && (
          <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-2 flex-1">
                <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-green-900 dark:text-green-100">
                    Location Captured
                  </p>
                  <p className="text-xs text-green-700 dark:text-green-300 mt-1">
                    📍 {formData.location.address || `${formData.location.latitude.toFixed(6)}, ${formData.location.longitude.toFixed(6)}`}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={getCurrentLocation}
                className="ml-2"
              >
                <MapPin className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {!locationLoading && !formData.location.latitude && (
          <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-yellow-900 dark:text-yellow-100">
                  Location not captured
                </p>
                <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-1">
                  Please allow location access or click the button to retry
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={getCurrentLocation}
                className="ml-2"
              >
                <MapPin className="w-4 h-4 mr-1" />
                Retry
              </Button>
            </div>
          </div>
        )}

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {[1, 2, 3, 4].map((s) => (
              <div key={s} className="flex items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all ${
                    s <= step
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-500'
                  }`}
                >
                  {s < step ? <CheckCircle className="w-6 h-6" /> : s}
                </div>
                {s < 4 && (
                  <div
                    className={`w-full h-1 mx-2 transition-all ${
                      s < step ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-2 text-sm">
            <span className={step >= 1 ? 'text-primary-600 font-medium' : 'text-gray-500'}>
              Vehicle
            </span>
            <span className={step >= 2 ? 'text-primary-600 font-medium' : 'text-gray-500'}>
              Service
            </span>
            <span className={step >= 3 ? 'text-primary-600 font-medium' : 'text-gray-500'}>
              Mode
            </span>
            <span className={step >= 4 ? 'text-primary-600 font-medium' : 'text-gray-500'}>
              Review
            </span>
          </div>
        </div>

        <Card>
          {/* Step 1: Select Vehicle */}
          {step === 1 && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                Select Vehicle
              </h2>
              {vehicles.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {vehicles.filter(v => !v.isLocked).map((vehicle) => (
                    <div
                      key={vehicle._id}
                      onClick={() => setFormData({ ...formData, vehicleId: vehicle._id })}
                      className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                        formData.vehicleId === vehicle._id
                          ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/20'
                          : 'border-gray-200 dark:border-gray-700 hover:border-primary-300'
                      }`}
                    >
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
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    No vehicles available. Please add a vehicle first.
                  </p>
                  <Button onClick={() => navigate('/customer/vehicles')}>
                    Add Vehicle
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Select Service */}
          {step === 2 && (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Select Service Type
                </h2>
                {formData.serviceTypes.length > 0 && (
                  <button
                    type="button"
                    onClick={clearServices}
                    className="text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 flex items-center"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Clear Selection
                  </button>
                )}
              </div>
              
              <div className="mb-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {formData.serviceTypes.length} service{formData.serviceTypes.length !== 1 ? 's' : ''} selected
                  </span>
                  <span className="text-sm font-medium text-primary-600 dark:text-primary-400">
                    Max 5 services
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary-600 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, (formData.serviceTypes.length / 5) * 100)}%` }}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {serviceTypes.map((service) => (
                  <div
                    key={service.key}
                    onClick={() => toggleService(service.key)}
                    className={`group relative p-4 border-2 rounded-lg cursor-pointer transition-all text-center ${
                      formData.serviceTypes.includes(service.key)
                        ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/20 ring-2 ring-primary-200 dark:ring-primary-800'
                        : 'border-gray-200 dark:border-gray-700 hover:border-primary-300 hover:ring-1 hover:ring-primary-100 dark:hover:ring-primary-900/50'
                    }`}
                  >
                    {formData.serviceTypes.includes(service.key) && (
                      <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-primary-600 flex items-center justify-center">
                        <Check className="w-4 h-4 text-white" />
                      </div>
                    )}
                    <div className="flex flex-col items-center">
                      <div className="text-4xl mb-2 w-full flex justify-center">
                        {service.icon}
                      </div>
                      <p className="font-medium text-gray-900 dark:text-white text-sm group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                        {service.label}
                      </p>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {service.duration}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Select Mode */}
          {step === 3 && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                Choose Service Mode
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div
                  onClick={() => setFormData({ ...formData, mode: 'on-spot' })}
                  className={`p-6 border-2 rounded-lg cursor-pointer transition-all ${
                    formData.mode === 'on-spot'
                      ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-primary-300'
                  }`}
                >
                  <MapPin className="w-12 h-12 text-primary-600 mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    On-Spot Service
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    Mechanic will come to your location
                  </p>
                </div>

                <div
                  onClick={() => setFormData({ ...formData, mode: 'slot' })}
                  className={`p-6 border-2 rounded-lg cursor-pointer transition-all ${
                    formData.mode === 'slot'
                      ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-primary-300'
                  }`}
                >
                  <Calendar className="w-12 h-12 text-primary-600 mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    Slot Booking
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    Book a time slot at the garage
                  </p>
                </div>
              </div>

              {formData.mode === 'slot' && (
                <div className="mt-6">
                  <Input
                    label="Select Date & Time"
                    type="datetime-local"
                    value={formData.scheduledAt}
                    onChange={(e) =>
                      setFormData({ ...formData, scheduledAt: e.target.value })
                    }
                    min={new Date().toISOString().slice(0, 16)}
                  />
                </div>
              )}
            </div>
          )}

          {/* Step 4: Review & Submit */}
          {step === 4 && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                Review Your Request
              </h2>
              
              <div className="space-y-6">
                <div className="p-6 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <CheckCircle className="w-5 h-5 mr-2 text-green-600" />
                    Request Summary
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <span className="text-gray-600 dark:text-gray-400">Vehicle:</span>
                      <div className="text-right">
                        <p className="font-medium text-gray-900 dark:text-white">
                          {selectedVehicle?.name}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {selectedVehicle?.number} • {selectedVehicle?.type}
                        </p>
                      </div>
                    </div>
                    
                    <div className="border-t border-gray-200 dark:border-gray-700 pt-3"></div>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-medium text-gray-700 dark:text-gray-300">Selected Services</h4>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {formData.serviceTypes.length} service{formData.serviceTypes.length !== 1 ? 's' : ''} selected
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300"
                        >
                          Edit
                        </button>
                      </div>
                      
                      {formData.serviceTypes.length === 0 ? (
                        <div className="text-center py-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <p className="text-gray-500 dark:text-gray-400">No services selected</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {formData.serviceTypes.map((serviceKey, index) => {
                            const service = serviceTypes.find(s => s.key === serviceKey);
                            const servicePrice = service?.price ? `₹${service.price}` : 'Price on request';
                            
                            return service ? (
                              <div 
                                key={`${service.key}-${index}`}
                                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"
                              >
                                <div className="flex items-center">
                                  <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 mr-3">
                                    {service.icon}
                                  </div>
                                  <div>
                                    <p className="font-medium text-gray-900 dark:text-white">
                                      {service.label}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                      {service.duration}
                                    </p>
                                  </div>
                                </div>
                                <span className="font-medium text-gray-900 dark:text-white">
                                  {servicePrice}
                                </span>
                              </div>
                            ) : null;
                          })}
                          
                          <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                            <div className="flex justify-between items-center font-medium text-gray-900 dark:text-white">
                              <span>Estimated Total:</span>
                              <span>₹{formData.serviceTypes.reduce((total, serviceKey) => {
                                const service = serviceTypes.find(s => s.key === serviceKey);
                                return total + (service?.price || 0);
                              }, 0)}</span>
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 text-right">
                              *Final price may vary based on vehicle condition
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                    
                    <div className="border-t border-gray-200 dark:border-gray-700 pt-3"></div>
                    
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Mode:</span>
                      <span className="font-medium text-gray-900 dark:text-white">
                        {formData.mode === 'on-spot' ? '📍 On-Spot Service' : '📅 Slot Booking'}
                      </span>
                    </div>
                    
                    {formData.mode === 'slot' && formData.scheduledAt && (
                      <>
                        <div className="border-t border-gray-200 dark:border-gray-700 pt-3"></div>
                        <div className="flex justify-between">
                          <span className="text-gray-600 dark:text-gray-400">Scheduled:</span>
                          <span className="font-medium text-gray-900 dark:text-white">
                            {new Date(formData.scheduledAt).toLocaleString('en-IN', {
                              dateStyle: 'medium',
                              timeStyle: 'short'
                            })}
                          </span>
                        </div>
                      </>
                    )}
                    
                    <div className="border-t border-gray-200 dark:border-gray-700 pt-3"></div>
                    
                    <div className="flex justify-between items-start">
                      <span className="text-gray-600 dark:text-gray-400">Location:</span>
                      <div className="text-right max-w-xs">
                        <p className="font-medium text-gray-900 dark:text-white text-sm">
                          {formData.location.address}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                          {formData.location.latitude?.toFixed(6)}, {formData.location.longitude?.toFixed(6)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Issue/Description Section */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-gray-900 dark:text-white flex items-center">
                    <AlertCircle className="w-5 h-5 mr-2 text-blue-600" />
                    Describe Your Issue (Optional)
                  </h3>
                  <textarea
                    value={formData.issue}
                    onChange={(e) => setFormData({ ...formData, issue: e.target.value })}
                    placeholder="Describe the issue with your vehicle or any specific requirements..."
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
                    rows={4}
                    maxLength={500}
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {formData.issue.length}/500 characters
                  </p>
                </div>

                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                        Need to change location?
                      </p>
                      <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                        Click the button in the banner above to update your location
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 5: Waiting for Garages or Garage Selection */}
          {step === 5 && (
            <div>
              {waitingForGarages ? (
                <div className="text-center py-12">
                  <Loader2 className="w-12 h-12 text-primary-600 mx-auto mb-4 animate-spin" />
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    Finding Nearby Garages
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400">
                    Searching for approved garages within 10km of your location...
                  </p>
                </div>
              ) : (
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                    Select a Garage
                  </h2>
                  {nearbyGarages.length > 0 ? (
                    <div className="space-y-4">
                      {nearbyGarages.map((garage) => {
                        const gid = garage.id || garage._id;
                        const gname = garage.name || garage.businessName || 'Garage';
                        const addr = typeof garage.address === 'string'
                          ? garage.address
                          : [garage.address?.street, garage.address?.city, garage.address?.state, garage.address?.pincode, garage.address?.landmark]
                              .filter(Boolean)
                              .join(', ');
                        const ratingText = typeof garage.rating === 'number' ? garage.rating.toFixed(1) : (garage.rating || '4.0');
                        return (
                        <div
                          key={gid}
                          onClick={() => handleGarageSelection({ ...garage, id: gid, name: gname })}
                          className="p-6 border-2 border-gray-200 dark:border-gray-700 rounded-lg hover:border-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 cursor-pointer transition-all"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                                {gname}
                              </h3>
                              <div className="space-y-1 text-sm">
                                <div className="flex items-center text-gray-600 dark:text-gray-400">
                                  <span className="mr-2">📍</span>
                                  <span className="truncate">{addr}</span>
                                </div>
                                <div className="flex items-center text-gray-600 dark:text-gray-400">
                                  <span className="mr-2">💰</span>
                                  <span>Estimated: {garage.estimatedPrice ? `₹${garage.estimatedPrice}` : 'Price on request'}</span>
                                </div>
                                <div className="flex items-center text-gray-600 dark:text-gray-400">
                                  <Star className="w-4 h-4 mr-2 fill-yellow-400 text-yellow-400" />
                                  <span>{ratingText} rating</span>
                                </div>
                                {garage.phone && (
                                  <div className="flex items-center text-gray-600 dark:text-gray-400">
                                    <span className="mr-2">📞</span>
                                    <span>{garage.phone}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                            <ArrowRight className="w-5 h-5 text-gray-400" />
                          </div>
                        </div>
                        );
                      })}
                      
                      <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                        <Button
                          variant="outline"
                          onClick={() => {
                            toast.success('Request submitted! Admin will assign a garage.');
                            navigate('/customer/dashboard');
                          }}
                          className="w-full"
                        >
                          Skip Selection - Let Admin Assign
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-gray-600 dark:text-gray-400 mb-4">
                        No garages found nearby. Admin will assign one manually.
                      </p>
                      <Button onClick={() => navigate('/customer/dashboard')}>
                        Go to Dashboard
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Step 6: Pending Admin Approval */}
          {step === 6 && (
            <div className="text-center py-12">
              <Clock className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Request Submitted Successfully!
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Selected Garage: {selectedGarage?.businessName}
              </p>
              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 mb-4">
                <p className="text-yellow-800 dark:text-yellow-200 font-medium">
                  Status: Pending Admin Approval
                </p>
                <p className="text-yellow-700 dark:text-yellow-300 text-sm mt-1">
                  Your request is being reviewed by our admin team. You'll be notified once approved.
                </p>
              </div>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                Request ID: {requestId}
              </p>
            </div>
          )}

          {/* Step 7: Service In Progress */}
          {step === 7 && (
            <div className="text-center py-12">
              <Wrench className="w-16 h-16 text-blue-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Service In Progress
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                {selectedGarage?.garageName} is working on your vehicle
              </p>
              <p className="text-gray-600 dark:text-gray-400">
                You'll be notified when the service is completed.
              </p>
            </div>
          )}

          {/* Navigation Buttons */}
          {step <= 4 && (
            <div className="flex justify-between mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
              {step > 1 && (
                <Button variant="outline" onClick={handleBack}>
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back
                </Button>
              )}
              <div className="ml-auto">
                {step < 4 ? (
                  <Button variant="primary" onClick={handleNext}>
                    Next
                    <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    onClick={handleSubmit}
                    disabled={loading || !formData.location.latitude || !formData.location.longitude}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Submit Request
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default RequestService;
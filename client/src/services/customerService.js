import api from './api';

export const customerService = {
  // Vehicle management
  getVehicles: async () => {
    const response = await api.get('/customer/vehicles');
    return response.data;
  },

  addVehicle: async (vehicleData) => {
    const response = await api.post('/customer/vehicles', vehicleData);
    return response.data;
  },

  updateVehicle: async (vehicleId, vehicleData) => {
    const response = await api.put(`/customer/vehicles/${vehicleId}`, vehicleData);
    return response.data;
  },

  deleteVehicle: async (vehicleId) => {
    const response = await api.delete(`/customer/vehicles/${vehicleId}`);
    return response.data;
  },

  // Service requests - NEW FLOW
  findGarages: async (longitude, latitude) => {
    const response = await api.get('/customer/find-garages', {
      params: { longitude, latitude }
    });
    return response.data;
  },

  createServiceRequest: async (requestData) => {
    const response = await api.post('/service-requests/step1', requestData);
    return response.data;
  },

  getServiceRequests: async (status) => {
    const response = await api.get('/customer/requests', {
      params: { status }
    });
    return response.data;
  },

  getServiceRequest: async (requestId) => {
    const response = await api.get(`/customer/requests/${requestId}`);
    return response.data;
  },

  selectGarage: async (requestId, selectedGarageId) => {
    const response = await api.put(`/service-requests/${requestId}/select-garage`, { selectedGarageId });
    return response.data;
  },

  cancelRequest: async (requestId) => {
    const response = await api.post(`/customer/requests/${requestId}/cancel`);
    return response.data;
  },

  submitReview: async (requestId, reviewData) => {
    const response = await api.post(`/customer/requests/${requestId}/review`, reviewData);
    return response.data;
  },

  // NEW WORKFLOW - Step 5: OTP verification
  verifyOTP: async (requestId, otp) => {
    const response = await api.post(`/service-requests/${requestId}/verify-otp`, { requestId, otp });
    return response.data;
  },

  // Payment and review for service completion workflow
  payForService: async (requestId, paymentData) => {
    const response = await api.post(`/service-requests/${requestId}/payment`, paymentData);
    return response.data;
  },

  reviewService: async (requestId, reviewData) => {
    const response = await api.post(`/service-requests/${requestId}/review`, reviewData);
    return response.data;
  },
};

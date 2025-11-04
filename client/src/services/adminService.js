import api from './api';

export const adminService = {
  // Dashboard
  getDashboardStats: async () => {
    const response = await api.get('/admin/dashboard/stats');
    return response.data;
  },

  // Garage management
  getGarages: async (params) => {
    const response = await api.get('/admin/garages', { params });
    return response.data;
  },

  getGarageDetails: async (garageId) => {
    const response = await api.get(`/admin/garages/${garageId}`);
    return response.data;
  },

  updateGarageStatus: async (garageId, statusData) => {
    const response = await api.post(`/admin/garages/${garageId}/status`, statusData);
    return response.data;
  },

  // Service request management
  getServiceRequests: async (params) => {
    const response = await api.get('/admin/requests', { params });
    return response.data;
  },

  getRequestDetails: async (requestId) => {
    const response = await api.get(`/admin/requests/${requestId}`);
    return response.data;
  },

  assignGarage: async (requestId, garageId) => {
    const response = await api.post(`/admin/requests/${requestId}/assign`, {
      garageId
    });
    return response.data;
  },

  sendTopGarages: async (requestId, garageIds) => {
    const response = await api.post(`/admin/requests/${requestId}/send-top3`, {
      garageIds
    });
    return response.data;
  },

  generateOTP: async (requestId) => {
    const response = await api.post(`/admin/requests/${requestId}/generate-otp`);
    return response.data;
  },

  sendOTP: async (requestId) => {
    const response = await api.post(`/admin/requests/${requestId}/send-otp`);
    return response.data;
  },

  markRequestComplete: async (requestId) => {
    const response = await api.post(`/admin/requests/${requestId}/complete`);
    return response.data;
  },

  // Customer management
  getCustomers: async (params) => {
    const response = await api.get('/admin/customers', { params });
    return response.data;
  },
};

import api from './api';

export const garageService = {
  // Registration
  register: async (garageData) => {
    const response = await api.post('/garage/register', garageData);
    return response.data;
  },

  // Profile
  getProfile: async (garageId) => {
    const url = garageId ? `/garage/profile/${garageId}` : '/garage/profile';
    const response = await api.get(url);
    return response.data;
  },

  updateProfile: async (profileData) => {
    const response = await api.put('/garage/profile', profileData);
    return response.data;
  },

  // Requests
  getAllRequests: async () => {
    const response = await api.get('/garage/requests');
    return response.data;
  },

  getAssignedRequests: async (status) => {
    const response = await api.get('/garage/assigned', {
      params: { status }
    });
    return response.data;
  },

  enterOTP: async (requestId, otp) => {
    const response = await api.post(`/garage/requests/${requestId}/enter-otp`, {
      otp
    });
    return response.data;
  },

  markComplete: async (requestId, completionData) => {
    const response = await api.post(`/garage/requests/${requestId}/complete`, completionData);
    return response.data;
  },

  // Garage approval workflow
  getPendingRequests: async () => {
    const response = await api.get('/garage/pending-requests');
    return response.data;
  },

  approveRequest: async (requestId) => {
    const response = await api.patch(`/garage/requests/${requestId}/approve`);
    return response.data;
  },

  rejectRequest: async (requestId, data) => {
    const response = await api.patch(`/garage/requests/${requestId}/reject`, data);
    return response.data;
  },

  verifyApprovalOTP: async (requestId, data) => {
    const response = await api.post(`/garage/requests/${requestId}/verify-otp`, data);
    return response.data;
  },

  getVerifiedRequests: async () => {
    const response = await api.get('/garage/requests', { params: { status: 'In Progress' } });
    return response.data;
  },

  markServiceCompleted: async (requestId, data) => {
    const response = await api.patch(`/garage/requests/${requestId}/mark-completed`, data);
    return response.data;
  },

  // NEW WORKFLOW - Step 3: Garage approval
  approveServiceRequest: async (requestId) => {
    const response = await api.patch(`/garage/requests/${requestId}/garage-approve`);
    return response.data;
  },

  // Search
  searchGarages: async (params) => {
    const response = await api.get('/garage/search', { params });
    return response.data;
  },
};

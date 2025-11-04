import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  profile: null,
  assignedRequests: [],
  inProgressRequests: [],
  completedRequests: [],
  loading: false,
  error: null,
};

const garageSlice = createSlice({
  name: 'garage',
  initialState,
  reducers: {
    setProfile: (state, action) => {
      state.profile = action.payload;
    },
    setAssignedRequests: (state, action) => {
      state.assignedRequests = action.payload;
    },
    setInProgressRequests: (state, action) => {
      state.inProgressRequests = action.payload;
    },
    setCompletedRequests: (state, action) => {
      state.completedRequests = action.payload;
    },
    updateRequest: (state, action) => {
      const request = action.payload;
      
      // Remove from all arrays first
      state.assignedRequests = state.assignedRequests.filter(r => r._id !== request._id);
      state.inProgressRequests = state.inProgressRequests.filter(r => r._id !== request._id);
      state.completedRequests = state.completedRequests.filter(r => r._id !== request._id);
      
      // Add to appropriate array based on status
      if (request.status === 'Assigned') {
        state.assignedRequests.unshift(request);
      } else if (request.status === 'InProgress') {
        state.inProgressRequests.unshift(request);
      } else if (request.status === 'Completed') {
        state.completedRequests.unshift(request);
      }
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
});

export const {
  setProfile,
  setAssignedRequests,
  setInProgressRequests,
  setCompletedRequests,
  updateRequest,
  setLoading,
  setError,
  clearError,
} = garageSlice.actions;

export default garageSlice.reducer;

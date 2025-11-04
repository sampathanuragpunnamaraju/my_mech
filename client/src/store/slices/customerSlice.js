import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  vehicles: [],
  requests: [],
  activeRequest: null,
  loading: false,
  error: null,
};

const customerSlice = createSlice({
  name: 'customer',
  initialState,
  reducers: {
    setVehicles: (state, action) => {
      state.vehicles = action.payload;
    },
    addVehicle: (state, action) => {
      state.vehicles.push(action.payload);
    },
    updateVehicle: (state, action) => {
      const index = state.vehicles.findIndex(v => v._id === action.payload._id);
      if (index !== -1) {
        state.vehicles[index] = action.payload;
      }
    },
    removeVehicle: (state, action) => {
      state.vehicles = state.vehicles.filter(v => v._id !== action.payload);
    },
    setRequests: (state, action) => {
      state.requests = action.payload;
    },
    addRequest: (state, action) => {
      state.requests.unshift(action.payload);
    },
    updateRequest: (state, action) => {
      const index = state.requests.findIndex(r => r._id === action.payload._id);
      if (index !== -1) {
        state.requests[index] = action.payload;
      }
    },
    setActiveRequest: (state, action) => {
      state.activeRequest = action.payload;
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
  setVehicles,
  addVehicle,
  updateVehicle,
  removeVehicle,
  setRequests,
  addRequest,
  updateRequest,
  setActiveRequest,
  setLoading,
  setError,
  clearError,
} = customerSlice.actions;

export default customerSlice.reducer;

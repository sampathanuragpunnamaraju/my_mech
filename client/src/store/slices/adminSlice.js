import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  stats: null,
  garages: [],
  pendingGarages: [],
  requests: [],
  customers: [],
  loading: false,
  error: null,
};

const adminSlice = createSlice({
  name: 'admin',
  initialState,
  reducers: {
    setStats: (state, action) => {
      state.stats = action.payload;
    },
    setGarages: (state, action) => {
      state.garages = action.payload;
    },
    setPendingGarages: (state, action) => {
      state.pendingGarages = action.payload;
    },
    updateGarage: (state, action) => {
      const index = state.garages.findIndex(g => g._id === action.payload._id);
      if (index !== -1) {
        state.garages[index] = action.payload;
      }
      state.pendingGarages = state.pendingGarages.filter(g => g._id !== action.payload._id);
    },
    setRequests: (state, action) => {
      state.requests = action.payload;
    },
    updateRequest: (state, action) => {
      const index = state.requests.findIndex(r => r._id === action.payload._id);
      if (index !== -1) {
        state.requests[index] = action.payload;
      }
    },
    setCustomers: (state, action) => {
      state.customers = action.payload;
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
  setStats,
  setGarages,
  setPendingGarages,
  updateGarage,
  setRequests,
  updateRequest,
  setCustomers,
  setLoading,
  setError,
  clearError,
} = adminSlice.actions;

export default adminSlice.reducer;

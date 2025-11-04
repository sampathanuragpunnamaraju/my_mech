import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import { setUser } from './store/slices/authSlice';
import { setTheme } from './store/slices/uiSlice';
import { authService } from './services/authService';
import socketService from './services/socketService';

// Layout
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ProtectedRoute from './components/auth/ProtectedRoute';

// Pages
import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import AdminLogin from './pages/auth/AdminLogin';
import AdminRegister from './pages/auth/AdminRegister';

// Customer Pages
import CustomerDashboard from './pages/customer/Dashboard';
import Vehicles from './pages/customer/Vehicles';
import RequestService from './pages/customer/RequestService';

// Garage Pages
import GarageSignup from './pages/garage/Signup';
import GarageDashboard from './pages/garage/Dashboard';
import GarageProfile from './pages/garage/Profile';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import GarageManagement from './pages/admin/GarageManagement';
import RequestManagement from './pages/admin/RequestManagement';

function App() {
  const dispatch = useDispatch();
  const { token, user } = useSelector((state) => state.auth);
  const { theme } = useSelector((state) => state.ui);

  useEffect(() => {
    // Set initial theme
    dispatch(setTheme(theme));
  }, []);

  useEffect(() => {
    // Fetch current user if token exists but user is not set
    const fetchUser = async () => {
      if (token && !user) {
        try {
          console.log('Fetching user data with token:', token);
          const response = await authService.getCurrentUser();
          console.log('Fetched user response:', response);
          dispatch(setUser(response.user));
          
          // Connect socket
          socketService.connect(token);
        } catch (error) {
          console.error('Failed to fetch user:', error);
          // If token is invalid, clear it
          dispatch({ type: 'auth/logout' });
        }
      } else if (token && user) {
        // Connect socket if we have token and user
        socketService.connect(token);
      }
    };

    fetchUser();

    return () => {
      socketService.disconnect();
    };
  }, [token, user, dispatch]);

  return (
    <Router>
      <div className="flex flex-col min-h-screen bg-gray-50 dark:bg-gray-900">
        <Navbar />
        
        <main className="flex-grow">
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/auth/login" element={<Login />} />
            <Route path="/auth/register" element={<Register />} />
            <Route path="/auth/admin-login" element={<AdminLogin />} />
            <Route path="/auth/admin-register" element={<AdminRegister />} />
            <Route path="/garage/signup" element={<GarageSignup />} />

            {/* Customer Routes */}
            <Route
              path="/customer/dashboard"
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <CustomerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/vehicles"
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <Vehicles />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/request-service"
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <RequestService />
                </ProtectedRoute>
              }
            />

            {/* Garage Routes */}
            <Route
              path="/garage/dashboard"
              element={
                <ProtectedRoute allowedRoles={['garage']}>
                  <GarageDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/garage/profile"
              element={
                <ProtectedRoute allowedRoles={['garage']}>
                  <GarageProfile />
                </ProtectedRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/garages"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <GarageManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/requests"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <RequestManagement />
                </ProtectedRoute>
              }
            />
          </Routes>
        </main>

        <Footer />

        {/* Toast Notifications */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: theme === 'dark' ? '#1f2937' : '#fff',
              color: theme === 'dark' ? '#f9fafb' : '#111827',
            },
            success: {
              iconTheme: {
                primary: '#10b981',
                secondary: '#fff',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
      </div>
    </Router>
  );
}

export default App;

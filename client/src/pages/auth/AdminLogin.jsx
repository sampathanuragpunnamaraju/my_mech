import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Mail, Lock, Shield } from 'lucide-react';
import { loginStart, loginSuccess, loginFailure } from '../../store/slices/authSlice';
import { authService } from '../../services/authService';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import toast from 'react-hot-toast';

const AdminLogin = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, isAuthenticated, user } = useSelector((state) => state.auth);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: 'admin',
  });

  useEffect(() => {
    console.log('AdminLogin useEffect:', { isAuthenticated, user });
    if (isAuthenticated && user?.role === 'admin') {
      console.log('AdminLogin: Redirecting to admin dashboard');
      navigate('/admin/dashboard');
    }
  }, [isAuthenticated, user, navigate]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.email || !formData.password) {
      toast.error('Please fill in all fields');
      return;
    }

    dispatch(loginStart());

    try {
      console.log('Attempting admin login with:', { email: formData.email, role: formData.role });
      const response = await authService.login(formData);
      console.log('Admin login response:', response);
      
      // Ensure we have the required data and correct role
      if (response.success && response.token && response.user) {
        if (response.user.role !== 'admin') {
          dispatch(loginFailure('Not an admin account'));
          toast.error('Not an admin account');
          return;
        }
        
        dispatch(loginSuccess({
          token: response.token,
          user: response.user
        }));
        toast.success('Admin login successful!');
        
        // Force navigation after successful login
        console.log('Forcing navigation to admin dashboard');
        navigate('/admin/dashboard', { replace: true });
      } else {
        throw new Error('Invalid login response structure');
      }
    } catch (error) {
      console.error('Admin login error:', error);
      const message = error.response?.data?.message || error.message || 'Login failed';
      dispatch(loginFailure(message));
      toast.error(message);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-blue-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-primary-100 dark:bg-primary-900 rounded-full">
              <Shield className="w-12 h-12 text-primary-600 dark:text-primary-400" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Admin Login
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Sign in to your admin account
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          <Input
            label="Admin Email"
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            icon={Mail}
            placeholder="admin@fixmate.com"
            required
          />
          <Input
            label="Password"
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            icon={Lock}
            placeholder="••••••••"
            required
          />
          <Button
            type="submit"
            variant="primary"
            className="w-full"
            loading={loading}
          >
            Sign In
          </Button>
        </form>
      </Card>
    </div>
  );
};

export default AdminLogin;

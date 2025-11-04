import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Mail, Lock, Wrench } from 'lucide-react';
import { loginStart, loginSuccess, loginFailure } from '../../store/slices/authSlice';
import { authService } from '../../services/authService';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import toast from 'react-hot-toast';

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, isAuthenticated, user } = useSelector((state) => state.auth);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: '',
  });

  useEffect(() => {
    console.log('Login useEffect:', { isAuthenticated, user });
    if (isAuthenticated && user) {
      // Redirect based on role
      const dashboardMap = {
        admin: '/admin/dashboard',
        garage: '/garage/dashboard',
        customer: '/customer/dashboard',
      };
      const targetRoute = dashboardMap[user.role] || '/';
      console.log('Login: Redirecting to:', targetRoute);
      navigate(targetRoute);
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
      console.log('Attempting login with:', { email: formData.email, role: formData.role });
      const response = await authService.login(formData);
      console.log('Login response:', response);
      
      // Ensure we have the required data
      if (response.success && response.token && response.user) {
        dispatch(loginSuccess({
          token: response.token,
          user: response.user
        }));
        toast.success('Login successful!');
        
        // Force navigation after successful login
        const dashboardMap = {
          admin: '/admin/dashboard',
          garage: '/garage/dashboard',
          customer: '/customer/dashboard',
        };
        const targetRoute = dashboardMap[response.user.role] || '/customer/dashboard';
        console.log('Forcing navigation to:', targetRoute);
        navigate(targetRoute, { replace: true });
      } else {
        throw new Error('Invalid login response structure');
      }
    } catch (error) {
      console.error('Login error:', error);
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
              <Wrench className="w-12 h-12 text-primary-600 dark:text-primary-400" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Welcome Back
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Sign in to your FixMate account
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Input
            label="Email Address"
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            icon={Mail}
            placeholder="you@example.com"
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

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Login As (Optional)
            </label>
            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-4 py-2.5 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">Auto Detect</option>
              <option value="customer">Customer</option>
              <option value="garage">Garage</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <Button
            type="submit"
            variant="primary"
            className="w-full"
            loading={loading}
          >
            Sign In
          </Button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Don't have an account?{' '}
            <Link
              to="/auth/register"
              className="text-primary-600 dark:text-primary-400 hover:underline font-medium"
            >
              Sign up
            </Link>
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            Register your garage?{' '}
            <Link
              to="/garage/signup"
              className="text-primary-600 dark:text-primary-400 hover:underline font-medium"
            >
              Garage Registration
            </Link>
          </p>
        </div>
      </Card>
    </div>
  );
};

export default Login;

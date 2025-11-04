import React from 'react';
import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import LoadingSpinner from '../common/LoadingSpinner';

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { isAuthenticated, user, loading } = useSelector((state) => state.auth);

  console.log('ProtectedRoute state:', { isAuthenticated, user, loading, allowedRoles });

  if (loading) {
    console.log('ProtectedRoute: Showing loading spinner');
    return <LoadingSpinner fullScreen />;
  }

  if (!isAuthenticated) {
    console.log('ProtectedRoute: Not authenticated, redirecting to login');
    return <Navigate to="/auth/login" replace />;
  }

  if (allowedRoles.length > 0 && user && !allowedRoles.includes(user.role)) {
    console.log('ProtectedRoute: Role mismatch, redirecting to appropriate dashboard');
    // Redirect to appropriate dashboard based on role
    const dashboardMap = {
      admin: '/admin/dashboard',
      garage: '/garage/dashboard',
      customer: '/customer/dashboard',
    };
    return <Navigate to={dashboardMap[user.role] || '/'} replace />;
  }

  console.log('ProtectedRoute: Rendering children');
  return children;
};

export default ProtectedRoute;

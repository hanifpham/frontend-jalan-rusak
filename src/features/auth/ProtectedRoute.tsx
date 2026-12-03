import React, { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { isAdminRole, webAdminOnlyMessage } from '@/lib/permissions';
import { useAuth } from './useAuth';

export interface ProtectedRouteProps {
  children?: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, role, logout } = useAuth();
  const location = useLocation();
  const invalidSessionRole = isAuthenticated && !isAdminRole(role);

  useEffect(() => {
    if (invalidSessionRole) logout();
  }, [invalidSessionRole, logout]);

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (invalidSessionRole) {
    return (
      <Navigate
        to="/login"
        state={{ serverError: webAdminOnlyMessage }}
        replace
      />
    );
  }

  return children ? <>{children}</> : <Outlet />;
}

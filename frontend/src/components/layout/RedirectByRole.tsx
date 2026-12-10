import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.tsx';
import { Spinner } from '../ui/Spinner.tsx';

export function RedirectByRole(): React.ReactElement | null {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const redirectPath = user?.role === 'supplier'
    ? '/supplier-auctions'
    : '/dashboard';

  return <Navigate to={redirectPath} replace />;
}
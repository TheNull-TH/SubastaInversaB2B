import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.tsx';
import type { UserRole } from '../../types/auth.ts';
import { SpinnerOverlay } from '../ui/Spinner.tsx';

interface RequireAuthProps {
  children: ReactNode;
  roles?: UserRole[];
}

export function RequireAuth({ children, roles }: RequireAuthProps): React.ReactElement {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <SpinnerOverlay />;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (roles && user && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

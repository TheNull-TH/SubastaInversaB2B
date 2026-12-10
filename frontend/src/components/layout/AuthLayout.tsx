import { Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.tsx';
import { RedirectByRole } from './RedirectByRole.tsx';
import { SpinnerOverlay } from '../ui/Spinner.tsx';

export function AuthLayout(): React.ReactElement {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <SpinnerOverlay />;
  }
  if (isAuthenticated) {
    return <RedirectByRole />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <Outlet />
    </div>
  );
}
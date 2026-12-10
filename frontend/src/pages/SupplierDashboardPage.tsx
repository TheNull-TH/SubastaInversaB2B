import { Navigate } from 'react-router-dom';

export function SupplierDashboardPage(): React.ReactElement {
  return <Navigate to="/supplier-auctions" replace />;
}

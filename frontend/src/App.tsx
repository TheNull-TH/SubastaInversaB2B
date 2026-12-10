import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.tsx';
import { AuthLayout } from './components/layout/AuthLayout.tsx';
import { RedirectByRole } from './components/layout/RedirectByRole.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { SupplierDashboardPage } from './pages/SupplierDashboardPage.tsx';
import { AuctionListPage } from './pages/AuctionListPage.tsx';
import { AuctionDetailPage } from './pages/AuctionDetailPage.tsx';
import { CreateAuctionPage } from './pages/CreateAuctionPage.tsx';
import { SupplierAuctionListPage } from './pages/SupplierAuctionListPage.tsx';
import { SupplierBidsPage } from './pages/SupplierBidsPage.tsx';

function App(): React.ReactElement {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Auth routes */}
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          {/* Redirect by role */}
          <Route path="/" element={<RedirectByRole />} />

          {/* Requester routes */}
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/auctions" element={<AuctionListPage />} />
          <Route path="/auctions/:id" element={<AuctionDetailPage />} />
          <Route path="/auctions/create" element={<CreateAuctionPage />} />

          {/* Supplier routes */}
          <Route path="/supplier-dashboard" element={<SupplierDashboardPage />} />
          <Route path="/supplier-auctions" element={<SupplierAuctionListPage />} />
          <Route path="/supplier-bids" element={<SupplierBidsPage />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
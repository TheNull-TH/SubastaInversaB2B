import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.tsx';
import { AuthLayout } from './components/layout/AuthLayout.tsx';
import { RequireAuth } from './components/layout/RequireAuth.tsx';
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
import { AuctionResultsPage } from './pages/AuctionResultsPage.tsx';
import { AuctionResultsListPage } from './pages/AuctionResultsListPage.tsx';
import { SupplierWonAuctionsPage } from './pages/SupplierWonAuctionsPage.tsx';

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
          <Route
            path="/dashboard"
            element={
              <RequireAuth roles={['requester', 'admin']}>
                <DashboardPage />
              </RequireAuth>
            }
          />
          <Route
            path="/auctions"
            element={
              <RequireAuth roles={['requester', 'admin']}>
                <AuctionListPage />
              </RequireAuth>
            }
          />
          <Route
            path="/auctions/create"
            element={
              <RequireAuth roles={['requester']}>
                <CreateAuctionPage />
              </RequireAuth>
            }
          />
          <Route
            path="/auctions/:id/results"
            element={
              <RequireAuth>
                <AuctionResultsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/results"
            element={
              <RequireAuth roles={['requester']}>
                <AuctionResultsListPage />
              </RequireAuth>
            }
          />
          <Route
            path="/auctions/:id"
            element={
              <RequireAuth>
                <AuctionDetailPage />
              </RequireAuth>
            }
          />

          {/* Supplier routes */}
          <Route
            path="/supplier-dashboard"
            element={
              <RequireAuth roles={['supplier']}>
                <SupplierDashboardPage />
              </RequireAuth>
            }
          />
          <Route
            path="/supplier-auctions"
            element={
              <RequireAuth roles={['supplier']}>
                <SupplierAuctionListPage />
              </RequireAuth>
            }
          />
          <Route
            path="/supplier-won-auctions"
            element={
              <RequireAuth roles={['supplier']}>
                <SupplierWonAuctionsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/supplier-bids"
            element={
              <RequireAuth roles={['supplier']}>
                <SupplierBidsPage />
              </RequireAuth>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
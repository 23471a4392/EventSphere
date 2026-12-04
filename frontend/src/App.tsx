import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { MarketplaceProvider } from './context/MarketplaceContext';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';

import { LandingPage } from './pages/LandingPage';
import { CustomerRegisterPage, LoginPage, VendorRegisterPage } from './pages/AuthPages';
import { NotFoundPage } from './pages/NotFoundPage';

const CategoriesPage = lazy(() =>
  import('./pages/CategoriesPage').then((m) => ({ default: m.CategoriesPage }))
);
const ExploreVendorsPage = lazy(() =>
  import('./pages/ExploreVendorsPage').then((m) => ({ default: m.ExploreVendorsPage }))
);
const VendorDetailPage = lazy(() =>
  import('./pages/VendorDetailPage').then((m) => ({ default: m.VendorDetailPage }))
);
const ComparePage = lazy(() =>
  import('./pages/ComparePage').then((m) => ({ default: m.ComparePage }))
);
const HelpCenterPage = lazy(() =>
  import('./pages/HelpCenterPage').then((m) => ({ default: m.HelpCenterPage }))
);
const BookingRequestPage = lazy(() =>
  import('./pages/BookingRequestPage').then((m) => ({ default: m.BookingRequestPage }))
);
const QuotationsPage = lazy(() =>
  import('./pages/QuotationsPage').then((m) => ({ default: m.QuotationsPage }))
);
const CustomerDashboardPage = lazy(() =>
  import('./pages/CustomerDashboardPage').then((m) => ({ default: m.CustomerDashboardPage }))
);
const MyBookingsPage = lazy(() =>
  import('./pages/MyBookingsPage').then((m) => ({ default: m.MyBookingsPage }))
);
const FavoritesPage = lazy(() =>
  import('./pages/FavoritesPage').then((m) => ({ default: m.FavoritesPage }))
);
const ReviewsPage = lazy(() =>
  import('./pages/ReviewsPage').then((m) => ({ default: m.ReviewsPage }))
);
const MessagesPage = lazy(() =>
  import('./pages/MessagesPage').then((m) => ({ default: m.MessagesPage }))
);
const NotificationsPage = lazy(() =>
  import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);
const CustomerProfilePage = lazy(() =>
  import('./pages/CustomerProfilePage').then((m) => ({ default: m.CustomerProfilePage }))
);
const EventPlannerPage = lazy(() =>
  import('./pages/EventPlannerPage').then((m) => ({ default: m.EventPlannerPage }))
);

const VendorDashboardPage = lazy(() =>
  import('./pages/vendor/VendorDashboardPage').then((m) => ({ default: m.VendorDashboardPage }))
);
const VendorBookingsPage = lazy(() =>
  import('./pages/vendor/VendorBookingsPage').then((m) => ({ default: m.VendorBookingsPage }))
);
const VendorQuotationsPage = lazy(() =>
  import('./pages/vendor/VendorQuotationsPage').then((m) => ({ default: m.VendorQuotationsPage }))
);
const VendorPackagesPage = lazy(() =>
  import('./pages/vendor/VendorPackagesPage').then((m) => ({ default: m.VendorPackagesPage }))
);
const VendorPortfolioPage = lazy(() =>
  import('./pages/vendor/VendorPortfolioPage').then((m) => ({ default: m.VendorPortfolioPage }))
);
const VendorAvailabilityPage = lazy(() =>
  import('./pages/vendor/VendorAvailabilityPage').then((m) => ({
    default: m.VendorAvailabilityPage,
  }))
);
const VendorReviewsPage = lazy(() =>
  import('./pages/vendor/VendorReviewsPage').then((m) => ({ default: m.VendorReviewsPage }))
);
const VendorProfilePage = lazy(() =>
  import('./pages/vendor/VendorProfilePage').then((m) => ({ default: m.VendorProfilePage }))
);

const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminVendorsPage = lazy(() =>
  import('./pages/admin/AdminVendorsPage').then((m) => ({ default: m.AdminVendorsPage }))
);
const AdminCustomersPage = lazy(() =>
  import('./pages/admin/AdminCustomersPage').then((m) => ({ default: m.AdminCustomersPage }))
);
const AdminCategoriesPage = lazy(() =>
  import('./pages/admin/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage }))
);
const AdminBookingsPage = lazy(() =>
  import('./pages/admin/AdminBookingsPage').then((m) => ({ default: m.AdminBookingsPage }))
);
const AdminModerationPage = lazy(() =>
  import('./pages/admin/AdminModerationPage').then((m) => ({ default: m.AdminModerationPage }))
);
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center">
      <div className="flex items-center gap-2.5 text-xs font-medium text-burgundy">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-burgundy border-t-transparent" />
        <span>Loading EventSphere studio view...</span>
      </div>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Layout>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* Public & Discovery Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<CustomerRegisterPage />} />
          <Route path="/vendor/register" element={<VendorRegisterPage />} />
          <Route path="/vendors" element={<ExploreVendorsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/categories/:slug" element={<ExploreVendorsPage />} />
          <Route path="/vendors/:id" element={<VendorDetailPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/help" element={<HelpCenterPage />} />

          {/* Customer Protected Routes */}
          <Route
            path="/book/:vendorId"
            element={
              <ProtectedRoute roles={['customer']}>
                <BookingRequestPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/quotations"
            element={
              <ProtectedRoute roles={['customer']}>
                <QuotationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute roles={['customer']}>
                <CustomerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events"
            element={
              <ProtectedRoute roles={['customer']}>
                <EventPlannerPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bookings"
            element={
              <ProtectedRoute roles={['customer']}>
                <MyBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/favorites"
            element={
              <ProtectedRoute roles={['customer']}>
                <FavoritesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reviews"
            element={
              <ProtectedRoute roles={['customer']}>
                <ReviewsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute roles={['customer']}>
                <CustomerProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Shared Authenticated Routes */}
          <Route
            path="/messages"
            element={
              <ProtectedRoute>
                <MessagesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />

          {/* Vendor Portal Routes */}
          <Route
            path="/vendor/dashboard"
            element={
              <ProtectedRoute roles={['vendor']}>
                <VendorDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/bookings"
            element={
              <ProtectedRoute roles={['vendor']}>
                <VendorBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/quotations"
            element={
              <ProtectedRoute roles={['vendor']}>
                <VendorQuotationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/packages"
            element={
              <ProtectedRoute roles={['vendor']}>
                <VendorPackagesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/portfolio"
            element={
              <ProtectedRoute roles={['vendor']}>
                <VendorPortfolioPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/availability"
            element={
              <ProtectedRoute roles={['vendor']}>
                <VendorAvailabilityPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/reviews"
            element={
              <ProtectedRoute roles={['vendor']}>
                <VendorReviewsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/messages"
            element={
              <ProtectedRoute roles={['vendor']}>
                <MessagesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/profile"
            element={
              <ProtectedRoute roles={['vendor']}>
                <VendorProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Admin Portal Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/vendors"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminVendorsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/customers"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminCustomersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/categories"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminCategoriesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/bookings"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/moderation"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminModerationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminSettingsPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <AppRoutes />
          </MarketplaceProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

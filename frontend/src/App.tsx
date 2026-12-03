import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { MarketplaceProvider } from './context/MarketplaceContext';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';

import { LandingPage } from './pages/LandingPage';
import { CustomerRegisterPage, LoginPage, VendorRegisterPage } from './pages/AuthPages';
import { CategoriesPage } from './pages/CategoriesPage';
import { ExploreVendorsPage } from './pages/ExploreVendorsPage';
import { VendorDetailPage } from './pages/VendorDetailPage';
import { ComparePage } from './pages/ComparePage';
import { BookingRequestPage } from './pages/BookingRequestPage';
import { QuotationsPage } from './pages/QuotationsPage';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { ReviewsPage } from './pages/ReviewsPage';
import { MessagesPage } from './pages/MessagesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { CustomerProfilePage } from './pages/CustomerProfilePage';

import { VendorDashboardPage } from './pages/vendor/VendorDashboardPage';
import { VendorBookingsPage } from './pages/vendor/VendorBookingsPage';
import { VendorQuotationsPage } from './pages/vendor/VendorQuotationsPage';
import { VendorPackagesPage } from './pages/vendor/VendorPackagesPage';
import { VendorPortfolioPage } from './pages/vendor/VendorPortfolioPage';
import { VendorAvailabilityPage } from './pages/vendor/VendorAvailabilityPage';
import { VendorReviewsPage } from './pages/vendor/VendorReviewsPage';
import { VendorProfilePage } from './pages/vendor/VendorProfilePage';

import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminVendorsPage } from './pages/admin/AdminVendorsPage';
import { AdminCustomersPage } from './pages/admin/AdminCustomersPage';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage';
import { AdminBookingsPage } from './pages/admin/AdminBookingsPage';
import { AdminModerationPage } from './pages/admin/AdminModerationPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

export function AppRoutes() {
  return (
    <Layout>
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

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <MarketplaceProvider>
          <AppRoutes />
        </MarketplaceProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

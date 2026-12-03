import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { VendorCard } from '../components/VendorCard';
import { AuthProvider } from '../context/AuthContext';
import { MarketplaceProvider } from '../context/MarketplaceContext';
import { LoginPage } from '../pages/AuthPages';

describe('EventSphere UI Components', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => [],
      })
    );
  });

  it('renders StatusBadge for booking & quotation statuses', () => {
    render(<StatusBadge status="Confirmed" />);
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
  });

  it('renders EmptyState with action', () => {
    render(
      <EmptyState
        icon={<span>*</span>}
        title="No Bookings"
        description="Explore vendors to get started."
        action={<button type="button">Explore</button>}
      />
    );
    expect(screen.getByText('No Bookings')).toBeInTheDocument();
    expect(screen.getByText('Explore')).toBeInTheDocument();
  });

  it('renders VendorCard with verified and sample showcase badges', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <VendorCard
              vendor={{
                id: 1,
                user_id: 2,
                business_name: 'Atelier Lumière',
                slug: 'atelier-lumiere',
                tagline: 'Fine-art wedding photography',
                city: 'Udaipur',
                state: 'Rajasthan',
                years_experience: 9,
                starting_price: 85000,
                max_capacity: 500,
                approval_status: 'approved',
                is_verified: true,
                is_featured: true,
                average_rating: 4.9,
                review_count: 12,
                response_time_hours: 2,
                cover_image_url: '/uploads/samples/cat_wedding-photography.svg',
                is_sample_data: true,
                categories: [
                  {
                    id: 1,
                    name: 'Wedding Photography',
                    slug: 'wedding-photography',
                    icon_name: 'Camera',
                    display_order: 1,
                    is_active: true,
                    vendor_count: 2,
                  },
                ],
              }}
            />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Atelier Lumière')).toBeInTheDocument();
    expect(screen.getByText('Verified')).toBeInTheDocument();
    expect(screen.getByText('Sample Showcase')).toBeInTheDocument();
    expect(screen.getByText('Wedding Photography')).toBeInTheDocument();
  });

  it('renders LoginPage with quick-fill sample account buttons', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <LoginPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Welcome Back')).toBeInTheDocument();
    expect(screen.getByText('Customer')).toBeInTheDocument();
    expect(screen.getByText('Vendor')).toBeInTheDocument();
    expect(screen.getByText('Admin')).toBeInTheDocument();
  });
});

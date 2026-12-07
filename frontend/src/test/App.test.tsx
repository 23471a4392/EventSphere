import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { ConfirmModal } from '../components/ConfirmModal';
import { VendorCard } from '../components/VendorCard';
import { AuthProvider } from '../context/AuthContext';
import { MarketplaceProvider } from '../context/MarketplaceContext';
import { LoginPage } from '../pages/AuthPages';
import { ComparePage } from '../pages/ComparePage';
import { QuotationsPage } from '../pages/QuotationsPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { EventPlannerPage } from '../pages/EventPlannerPage';
import { HelpCenterPage } from '../pages/HelpCenterPage';
import { ExploreVendorsPage } from '../pages/ExploreVendorsPage';
import { VendorPackagesPage } from '../pages/vendor/VendorPackagesPage';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import { Layout } from '../components/Layout';
import { MessagesPage } from '../pages/MessagesPage';
import { AdminSettingsPage } from '../pages/admin/AdminSettingsPage';
import { NotificationsPage } from '../pages/NotificationsPage';
import { VendorReviewsPage } from '../pages/vendor/VendorReviewsPage';
import { VendorAvailabilityPage } from '../pages/vendor/VendorAvailabilityPage';
import { AdminCategoriesPage } from '../pages/admin/AdminCategoriesPage';
import { VendorQuotationsPage } from '../pages/vendor/VendorQuotationsPage';
import { VendorBookingsPage } from '../pages/vendor/VendorBookingsPage';
import { FavoritesPage } from '../pages/FavoritesPage';
import { CategoriesPage } from '../pages/CategoriesPage';
import { AdminModerationPage } from '../pages/admin/AdminModerationPage';
import { VendorProfilePage } from '../pages/vendor/VendorProfilePage';
import { ReviewsPage } from '../pages/ReviewsPage';
import { BookingRequestPage } from '../pages/BookingRequestPage';
import { LandingPage } from '../pages/LandingPage';
import { VendorDetailPage } from '../pages/VendorDetailPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { CustomerProfilePage } from '../pages/CustomerProfilePage';
import { ClearableSearchInput } from '../components/ClearableSearchInput';
import { CardSkeleton } from '../components/CardSkeleton';
import { PasswordInput } from '../components/PasswordInput';

describe('EventSphere UI Components', () => {
  beforeEach(() => {
    localStorage.clear();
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

  it('handles ConfirmModal confirm and cancel callbacks', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmModal
        open={true}
        title="Cancel Booking?"
        message="This releases the studio date."
        confirmLabel="Confirm Cancellation"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );
    expect(screen.getByText('Cancel Booking?')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Confirm Cancellation'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('Cancel'));
    expect(onCancel).toHaveBeenCalledTimes(1);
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

  it('renders LoginPage with quick-fill sample account buttons and populates credentials', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <LoginPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText('Admin'));
    const emailInput = screen.getByPlaceholderText('you@example.com') as HTMLInputElement;
    expect(emailInput.value).toBe('admin@eventsphere.com');
  });

  it('renders ComparePage empty state when no studios are selected', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ items: [] }),
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <ComparePage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('No studios selected for comparison')).toBeInTheDocument();
    });
  });

  it('renders QuotationsPage with PDF download action for received quotations', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/quotations/my')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => [
              {
                id: 11,
                quotation_code: 'QT-2026-9999',
                customer_id: 2,
                customer_name: 'Ananya Kapoor',
                vendor_id: 1,
                vendor_name: 'Atelier Lumière Photography',
                vendor_city: 'Udaipur',
                title: 'Royal Udaipur Proposal',
                event_type: 'Wedding',
                event_date: '2026-12-25',
                subtotal: 100000,
                discount_amount: 0,
                tax_rate: 18,
                tax_amount: 18000,
                total_amount: 118000,
                status: 'Sent',
                is_sample_data: false,
                items: [],
                created_at: '2026-12-01T00:00:00Z',
                updated_at: '2026-12-01T00:00:00Z',
              },
            ],
          });
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ items: [] }),
        });
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <QuotationsPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Royal Udaipur Proposal')).toBeInTheDocument();
      expect(screen.getByText('PDF')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Accepted' }));
    expect(screen.getByText('No matching quotations')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sent' }));
    expect(screen.getByText('Royal Udaipur Proposal')).toBeInTheDocument();
  });

  it('renders NotFoundPage and catches runtime errors in ErrorBoundary', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>
    );
    expect(screen.getByText('Page Not Found')).toBeInTheDocument();

    const Broken = () => {
      throw new Error('Test crash');
    };
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>
    );
    expect(screen.getByText('Something Went Wrong')).toBeInTheDocument();
    expect(screen.getByText('Test crash')).toBeInTheDocument();
    spy.mockRestore();
  });

  it('renders EventPlannerPage with budget progress and checklist tasks', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/events')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => [
              {
                id: 1,
                customer_id: 2,
                title: 'Udaipur Celebration',
                event_type: 'Wedding',
                city: 'Udaipur',
                guest_count: 250,
                total_budget: 1000000,
                allocated_total: 400000,
                attending_guests_count: 2,
                checklist_items: [
                  {
                    id: 10,
                    event_plan_id: 1,
                    title: 'Book Photographer',
                    category_label: 'Photography',
                    allocated_budget: 400000,
                    is_completed: false,
                    created_at: '2026-12-01T00:00:00Z',
                  },
                ],
                guests: [
                  {
                    id: 30,
                    event_plan_id: 1,
                    full_name: 'Vikram Kapoor',
                    party_size: 2,
                    rsvp_status: 'attending',
                    table_label: 'Royal Table 1',
                    created_at: '2026-12-01T00:00:00Z',
                  },
                ],
                created_at: '2026-12-01T00:00:00Z',
                updated_at: '2026-12-01T00:00:00Z',
              },
            ],
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <EventPlannerPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Udaipur Celebration')).toBeInTheDocument();
      expect(screen.getByText('Book Photographer')).toBeInTheDocument();
      expect(screen.getByText('Budget Utilization (40%)')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Guests & RSVP/i }));
    await waitFor(() => {
      expect(screen.getByText('Vikram Kapoor')).toBeInTheDocument();
      expect(screen.getByLabelText('RSVP status for Vikram Kapoor')).toBeInTheDocument();
    });
  });

  it('toggles password visibility and renders strength meter in PasswordInput', () => {
    const Wrapper = () => {
      const [val, setVal] = React.useState('Royal@2026');
      return <PasswordInput value={val} onChange={setVal} showStrength ariaLabel="Secret" />;
    };
    render(<Wrapper />);
    const input = screen.getByLabelText('Secret') as HTMLInputElement;
    expect(input.type).toBe('password');
    expect(screen.getByText('Excellent')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Show password'));
    expect(input.type).toBe('text');
    fireEvent.click(screen.getByLabelText('Hide password'));
    expect(input.type).toBe('password');
  });

  it('filters HelpCenterPage FAQs by topic and search keyword', () => {
    render(
      <MemoryRouter>
        <HelpCenterPage />
      </MemoryRouter>
    );
    expect(screen.getByText('Celebration Planning & Platform FAQ')).toBeInTheDocument();
    const search = screen.getByPlaceholderText(/Search questions/i);
    fireEvent.change(search, { target: { value: 'iCalendar' } });
    expect(
      screen.getByText('Can I download official booking summaries or add events to my calendar?')
    ).toBeInTheDocument();
    expect(
      screen.queryByText('How does double-booking protection work on EventSphere?')
    ).not.toBeInTheDocument();
  });

  it('saves and reapplies filter presets and renders quick city chips in ExploreVendorsPage', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/categories')) {
          return Promise.resolve({ ok: true, status: 200, json: async () => [] });
        }
        if (url.includes('/vendors')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              items: [],
              total: 0,
              total_pages: 1,
              available_cities: ['Udaipur', 'Jaipur'],
            }),
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <ExploreVendorsPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Udaipur').length).toBeGreaterThanOrEqual(1);
    });

    fireEvent.click(screen.getAllByRole('button', { name: 'Udaipur' })[0]);
    const presetInput = screen.getByPlaceholderText('Name current filter...');
    fireEvent.change(presetInput, { target: { value: 'Royal Udaipur' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByRole('button', { name: 'Royal Udaipur' })).toBeInTheDocument();
    expect(localStorage.getItem('eventsphere_saved_filters')).toContain('Royal Udaipur');
  });

  it('duplicates a vendor service package in VendorPackagesPage', async () => {
    const fetchMock = vi.fn().mockImplementation((url: string, opts?: RequestInit) => {
      if (url.includes('/vendors/me/packages') && opts?.method === 'POST') {
        return Promise.resolve({
          ok: true,
          status: 201,
          json: async () => ({ id: 99, name: 'Heritage Gold (Copy)' }),
        });
      }
      if (url.includes('/vendors/me/profile')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            id: 1,
            business_name: 'Atelier Lumiere',
            categories: [],
            services: [],
            packages: [
              {
                id: 5,
                vendor_id: 1,
                name: 'Heritage Gold',
                description: 'Two-day royal wedding film & photography',
                price: 150000,
                duration_hours: 16,
                deliverables: ['Candid gallery', 'Editorial film'],
                max_guests: 400,
                is_popular: true,
                is_active: true,
              },
            ],
            portfolio_images: [],
            availability: [],
            reviews: [],
          }),
        });
      }
      return Promise.resolve({ ok: true, status: 200, json: async () => [] });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <VendorPackagesPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Heritage Gold')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Duplicate/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/vendors/me/packages'),
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('Heritage Gold (Copy)'),
        })
      );
    });
  });

  it('opens Printable Invoice modal in MyBookingsPage', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/bookings/my')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => [
              {
                id: 7,
                booking_code: 'ES-2026-8888',
                customer_id: 2,
                customer_name: 'Ananya Kapoor',
                customer_email: 'customer@eventsphere.com',
                vendor_id: 1,
                vendor_name: 'Atelier Lumière Photography',
                vendor_city: 'Udaipur',
                package_name: 'Royal Heritage',
                event_type: 'Wedding',
                event_date: '2026-12-20',
                event_location: 'Taj Lake Palace',
                guest_count: 220,
                required_services: ['Photography'],
                budget: 200000,
                total_amount: 185000,
                status: 'Confirmed',
                payment_simulation_status: 'deposit_simulated',
                status_history: [],
                items: [
                  {
                    id: 1,
                    title: 'Royal Heritage Two-Day Coverage',
                    quantity: 1,
                    unit_price: 185000,
                    total_price: 185000,
                  },
                ],
                has_review: false,
                created_at: '2026-12-01T00:00:00Z',
                updated_at: '2026-12-01T00:00:00Z',
              },
            ],
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <MyBookingsPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('ES-2026-8888')).toBeInTheDocument();
      expect(screen.getByLabelText('Sort my bookings')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Sort my bookings'), { target: { value: 'highest' } });
    fireEvent.click(screen.getByRole('button', { name: /Print Receipt/i }));

    await waitFor(() => {
      expect(screen.getByText('Invoice • ES-2026-8888')).toBeInTheDocument();
      expect(screen.getByText('Royal Heritage Two-Day Coverage')).toBeInTheDocument();
    });
  });

  it('toggles between Warm Ivory and Evening Charcoal theme in Layout', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <Layout>
              <div>Inner Content</div>
            </Layout>
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(document.documentElement.getAttribute('data-theme')).toBe('ivory');
    fireEvent.click(screen.getByLabelText('Switch to Evening Charcoal theme'));
    expect(document.documentElement.getAttribute('data-theme')).toBe('evening');
    expect(localStorage.getItem('eventsphere_theme')).toBe('evening');
  });

  it('inserts quick-reply templates and filters threads in MessagesPage', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/conversations/1/messages')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => [],
          });
        }
        if (url.includes('/conversations')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => [
              {
                id: 1,
                customer_id: 2,
                customer_name: 'Ananya Kapoor',
                vendor_id: 1,
                vendor_name: 'Atelier Lumière Photography',
                subject: 'Udaipur Mandap Coverage',
                last_message_at: '2026-12-01T00:00:00Z',
                unread_count: 0,
              },
            ],
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <MessagesPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Udaipur Mandap Coverage').length).toBeGreaterThanOrEqual(1);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Check Date Availability' }));
    const input = screen.getByPlaceholderText('Type a message...') as HTMLInputElement;
    expect(input.value).toContain('celebration');
  });

  it('previews announcement banner live in AdminSettingsPage', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/admin/settings')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => [
              {
                key: 'announcement_banner',
                value: 'Winter Wedding Showcase 2026 Live',
                description: 'Homepage announcement strip',
              },
              {
                key: 'platform_commission_rate',
                value: '10',
                description: 'Commission rate %',
              },
            ],
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <AdminSettingsPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Live Homepage Banner Preview')).toBeInTheDocument();
      expect(screen.getByText('Winter Wedding Showcase 2026 Live')).toBeInTheDocument();
    });
  });

  it('filters NotificationsPage by category type and clears read notifications', async () => {
    const fetchMock = vi.fn().mockImplementation((url: string, opts?: RequestInit) => {
      if (url.includes('/notifications/clear-read') && opts?.method === 'DELETE') {
        return Promise.resolve({ ok: true, status: 200, json: async () => ({ deleted: 1 }) });
      }
      if (url.includes('/notifications')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 1,
              user_id: 2,
              title: 'Booking Confirmed',
              message: 'Studio confirmed your date.',
              type: 'booking',
              is_read: true,
              created_at: '2026-12-01T00:00:00Z',
            },
          ],
        });
      }
      return Promise.resolve({ ok: true, status: 200, json: async () => [] });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <NotificationsPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Booking Confirmed')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'booking' }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('notif_type=booking'),
        expect.any(Object)
      );
    });

    fireEvent.click(screen.getByRole('button', { name: /Clear Read/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/notifications/clear-read'),
        expect.objectContaining({ method: 'DELETE' })
      );
    });
  });

  it('filters VendorReviewsPage by unanswered status and inserts quick reply note', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/reviews/vendor')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => [
              {
                id: 1,
                vendor_id: 1,
                customer_id: 2,
                customer_name: 'Ananya Kapoor',
                rating: 5,
                title: 'Editorial Perfection',
                comment: 'Every candid portrait was luminous.',
                vendor_reply: null,
                is_hidden: false,
                is_reported: false,
                created_at: '2026-12-01T00:00:00Z',
              },
              {
                id: 2,
                vendor_id: 1,
                customer_id: 3,
                customer_name: 'Arjun Mehta',
                rating: 4,
                title: 'Great Crew',
                comment: 'Very punctual.',
                vendor_reply: 'Thank you Arjun!',
                is_hidden: false,
                is_reported: false,
                created_at: '2026-12-01T00:00:00Z',
              },
            ],
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <VendorReviewsPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Editorial Perfection')).toBeInTheDocument();
      expect(screen.getByText('Great Crew')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText('Unanswered Only'));
    expect(screen.queryByText('Great Crew')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '+ Thank You Note' }));
    const replyInput = screen.getByPlaceholderText('Write a gracious response...') as HTMLInputElement;
    expect(replyInput.value).toContain('Thank you');
  });

  it('highlights Best Value and Top Rated vendors in ComparePage', async () => {
    localStorage.setItem('eventsphere_compare_ids', JSON.stringify([1, 2]));
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/vendors/compare')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => [
              {
                id: 1,
                business_name: 'Studio Alpha',
                slug: 'studio-alpha',
                city: 'Udaipur',
                starting_price: 50000,
                average_rating: 4.5,
                review_count: 10,
                years_experience: 6,
                response_time_hours: 4,
                is_verified: true,
                is_featured: false,
                categories: [],
                services: [],
                packages: [],
                portfolio_images: [],
                availability: [],
                reviews: [],
                approval_status: 'approved',
                is_sample_data: false,
                owner_name: 'A',
                owner_email: 'a@test.com',
              },
              {
                id: 2,
                business_name: 'Studio Beta',
                slug: 'studio-beta',
                city: 'Jaipur',
                starting_price: 90000,
                average_rating: 4.9,
                review_count: 20,
                years_experience: 10,
                response_time_hours: 2,
                is_verified: true,
                is_featured: true,
                categories: [],
                services: [],
                packages: [],
                portfolio_images: [],
                availability: [],
                reviews: [],
                approval_status: 'approved',
                is_sample_data: false,
                owner_name: 'B',
                owner_email: 'b@test.com',
              },
            ],
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => ({ items: [] }) });
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <ComparePage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Best Value')).toBeInTheDocument();
      expect(screen.getByText('Top Rated')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Export CSV/i })).toBeInTheDocument();
    });
  });

  it('lists upcoming studio holds and Today shortcut in VendorAvailabilityPage', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/vendors/me/availability')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => [
              {
                id: 10,
                vendor_id: 1,
                date: '2099-05-15',
                status: 'blocked',
                note: 'Spring Studio Renovation',
                booking_id: null,
              },
            ],
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <VendorAvailabilityPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Spring Studio Renovation')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Today' })).toBeInTheDocument();
    });
  });

  it('filters and toggles category visibility in AdminCategoriesPage', async () => {
    const fetchMock = vi.fn().mockImplementation((url: string, opts?: RequestInit) => {
      if (url.includes('/admin/categories/1') && opts?.method === 'PUT') {
        return Promise.resolve({ ok: true, status: 200, json: async () => ({ id: 1, is_active: false }) });
      }
      if (url.includes('/categories')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 1,
              name: 'Wedding Photography',
              slug: 'wedding-photography',
              description: 'Editorial capture',
              display_order: 1,
              is_active: true,
              vendor_count: 4,
            },
            {
              id: 2,
              name: 'Live Jazz Quartet',
              slug: 'live-jazz',
              description: 'Cocktail music',
              display_order: 2,
              is_active: false,
              vendor_count: 1,
            },
          ],
        });
      }
      return Promise.resolve({ ok: true, status: 200, json: async () => [] });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <AdminCategoriesPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Wedding Photography')).toBeInTheDocument();
      expect(screen.getByText('Live Jazz Quartet')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'active' }));
    expect(screen.queryByText('Live Jazz Quartet')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Hide/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/admin/categories/1'),
        expect.objectContaining({ method: 'PUT' })
      );
    });
  });

  it('filters VendorQuotationsPage and clones an existing proposal into builder modal', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/quotations/vendor')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => [
              {
                id: 5,
                quotation_code: 'QT-2026-5001',
                customer_id: 2,
                customer_name: 'Ananya Kapoor',
                vendor_id: 1,
                vendor_name: 'Atelier Lumière',
                vendor_city: 'Udaipur',
                title: 'Heritage Palace Shoot',
                event_type: 'Wedding',
                subtotal: 120000,
                discount_amount: 5000,
                tax_rate: 18,
                tax_amount: 20700,
                total_amount: 135700,
                status: 'Sent',
                is_sample_data: false,
                items: [
                  {
                    id: 1,
                    item_name: '2-Day Editorial Coverage',
                    description: 'Full crew',
                    item_type: 'service',
                    quantity: 1,
                    unit_price: 120000,
                    total_price: 120000,
                    is_selected: true,
                  },
                ],
                created_at: '2026-12-01T00:00:00Z',
                updated_at: '2026-12-01T00:00:00Z',
              },
            ],
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <VendorQuotationsPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Heritage Palace Shoot')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Clone/i }));
    await waitFor(() => {
      expect(screen.getByText('Prepare Custom Quotation')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Heritage Palace Shoot (Copy)')).toBeInTheDocument();
    });
  });

  it('filters upcoming bookings and opens Timeline modal in VendorBookingsPage', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/bookings/vendor')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => [
              {
                id: 21,
                booking_code: 'ES-2099-0101',
                customer_id: 2,
                customer_name: 'Ananya Kapoor',
                customer_email: 'ananya@eventsphere.com',
                vendor_id: 1,
                vendor_name: 'Atelier Lumière',
                event_type: 'Sangeet Gala',
                event_date: '2099-11-20',
                event_location: 'Rambagh Palace',
                guest_count: 180,
                required_services: [],
                budget: 200000,
                total_amount: 195000,
                status: 'Confirmed',
                payment_simulation_status: 'unpaid',
                status_history: [
                  { status: 'Requested', actor_role: 'customer', note: 'Submitted request', timestamp: '2026-12-01' },
                ],
                items: [],
                has_review: false,
                created_at: '2026-12-01T00:00:00Z',
                updated_at: '2026-12-01T00:00:00Z',
              },
            ],
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <VendorBookingsPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('ES-2099-0101')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText('Upcoming Only'));
    expect(screen.getByText('ES-2099-0101')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Timeline/i }));
    await waitFor(() => {
      expect(screen.getByText('Booking Timeline')).toBeInTheDocument();
      expect(screen.getByText('Submitted request')).toBeInTheDocument();
    });
  });

  it('filters saved FavoritesPage studios by city pill and search keyword', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/favorites')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => [
              {
                id: 1,
                business_name: 'Udaipur Royal Films',
                slug: 'udaipur-royal',
                tagline: 'Cinema weddings',
                city: 'Udaipur',
                years_experience: 8,
                starting_price: 95000,
                is_verified: true,
                is_featured: true,
                average_rating: 4.9,
                review_count: 14,
                response_time_hours: 3,
                approval_status: 'approved',
                is_sample_data: false,
                categories: [],
              },
              {
                id: 2,
                business_name: 'Jaipur Bloom Decor',
                slug: 'jaipur-bloom',
                tagline: 'Floral design',
                city: 'Jaipur',
                years_experience: 6,
                starting_price: 65000,
                is_verified: true,
                is_featured: false,
                average_rating: 4.7,
                review_count: 9,
                response_time_hours: 4,
                approval_status: 'approved',
                is_sample_data: false,
                categories: [],
              },
            ],
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <FavoritesPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Udaipur Royal Films')).toBeInTheDocument();
      expect(screen.getByText('Jaipur Bloom Decor')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Udaipur' }));
    expect(screen.getByText('Udaipur Royal Films')).toBeInTheDocument();
    expect(screen.queryByText('Jaipur Bloom Decor')).not.toBeInTheDocument();
  });

  it('filters and sorts categories in CategoriesPage', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/categories')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => [
              {
                id: 1,
                name: 'Wedding Photography',
                slug: 'wedding-photography',
                description: 'Editorial photo storytelling',
                display_order: 1,
                is_active: true,
                vendor_count: 5,
              },
              {
                id: 2,
                name: 'Bridal Makeup',
                slug: 'bridal-makeup',
                description: 'Couture glam artistry',
                display_order: 2,
                is_active: true,
                vendor_count: 9,
              },
            ],
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter>
        <CategoriesPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Wedding Photography')).toBeInTheDocument();
      expect(screen.getByText('Bridal Makeup')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Sort categories'), { target: { value: 'studios' } });
    fireEvent.change(screen.getByPlaceholderText('Search category...'), { target: { value: 'Bridal' } });
    expect(screen.getByText('Bridal Makeup')).toBeInTheDocument();
    expect(screen.queryByText('Wedding Photography')).not.toBeInTheDocument();
  });

  it('filters moderation reports and platform reviews in AdminModerationPage', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/admin/reports')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              reports: [
                {
                  id: 1,
                  target_type: 'review',
                  target_id: 9,
                  status: 'open',
                  reason: 'Spam links in text',
                  reporter_name: 'Arjun',
                },
                {
                  id: 2,
                  target_type: 'vendor',
                  target_id: 4,
                  status: 'resolved',
                  reason: 'Resolved inquiry',
                  reporter_name: 'Meera',
                },
              ],
              reviews: [
                {
                  id: 9,
                  customer_name: 'Riya',
                  vendor_name: 'Atelier Lumière',
                  rating: 5,
                  comment: 'Luminous wedding photos',
                  is_reported: true,
                  is_hidden: false,
                },
              ],
              audit_log: [],
            }),
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => ({ items: [], total: 0, total_pages: 1 }) });
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <AdminModerationPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Spam links in text')).toBeInTheDocument();
      expect(screen.getByText('Resolved inquiry')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'open' }));
    expect(screen.queryByText('Resolved inquiry')).not.toBeInTheDocument();
  });

  it('calculates studio readiness score in VendorProfilePage', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/categories')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => [{ id: 1, name: 'Photography', slug: 'photo', is_active: true, vendor_count: 1, display_order: 1 }],
          });
        }
        if (url.includes('/vendors/me/profile')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              id: 1,
              owner_name: 'Aarav',
              business_name: 'Atelier Lumière',
              tagline: 'Timeless visual stories',
              description: 'Editorial wedding storytelling across royal palace venues.',
              city: 'Udaipur',
              address: 'City Palace Road',
              years_experience: 10,
              starting_price: 90000,
              response_time_hours: 2,
              website: 'https://atelier.local',
              categories: [{ id: 1, name: 'Photography' }],
              packages: [{ id: 1 }],
              portfolio_images: [{ id: 1 }],
            }),
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <VendorProfilePage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Studio Readiness')).toBeInTheDocument();
      expect(screen.getByText('100%')).toBeInTheDocument();
    });
  });

  it('filters submitted customer reviews in ReviewsPage', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/reviews/my')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => [
              {
                id: 1,
                vendor_id: 1,
                customer_id: 2,
                customer_name: 'Ananya',
                rating: 5,
                title: 'Unforgettable Wedding Album',
                comment: 'Worth every moment.',
                is_hidden: false,
                is_reported: false,
                created_at: '2026-12-01T00:00:00Z',
              },
              {
                id: 2,
                vendor_id: 2,
                customer_id: 2,
                customer_name: 'Ananya',
                rating: 3,
                title: 'Delayed Soundcheck',
                comment: 'DJ setup started 30 min late.',
                is_hidden: false,
                is_reported: false,
                created_at: '2026-12-01T00:00:00Z',
              },
            ],
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <ReviewsPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Unforgettable Wedding Album')).toBeInTheDocument();
      expect(screen.getByText('Delayed Soundcheck')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: '5★' }));
    expect(screen.queryByText('Delayed Soundcheck')).not.toBeInTheDocument();
  });

  it('shows blocked dates hint and capacity warning on BookingRequestPage', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/vendors/')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              id: 1,
              business_name: 'Atelier Lumière',
              city: 'Udaipur',
              starting_price: 80000,
              max_capacity: 150,
              packages: [
                {
                  id: 1,
                  vendor_id: 1,
                  name: 'Silver Package',
                  price: 80000,
                  deliverables: ['Coverage'],
                  is_popular: false,
                  is_active: true,
                },
              ],
              availability: [
                { id: 1, vendor_id: 1, date: '2099-12-31', status: 'blocked', note: 'Holiday' },
              ],
              categories: [],
              services: [],
              portfolio_images: [],
              reviews: [],
            }),
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter initialEntries={['/book/1']}>
        <AuthProvider>
          <MarketplaceProvider>
            <Routes>
              <Route path="/book/:vendorId" element={<BookingRequestPage />} />
            </Routes>
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    // Wait for vendor to load cleanly; verify step 1 renders Silver Package
    await waitFor(() => {
      expect(screen.getByText('Silver Package')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Continue to Event Details/i }));
    await waitFor(() => {
      expect(screen.getByText(/Unavailable dates: 2099-12-31/i)).toBeInTheDocument();
    });
  });

  it('renders and dismisses live announcement banner on LandingPage', async () => {
    sessionStorage.clear();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/public/overview')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              approved_vendors: 15,
              verified_vendors: 14,
              categories_count: 15,
              completed_celebrations: 42,
              announcement_banner: 'Autumn Wedding Showcase Now Open Across Udaipur & Jaipur',
            }),
          });
        }
        if (url.includes('/vendors')) {
          return Promise.resolve({ ok: true, status: 200, json: async () => ({ items: [] }) });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <LandingPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByText('Autumn Wedding Showcase Now Open Across Udaipur & Jaipur')
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss announcement' }));
    expect(
      screen.queryByText('Autumn Wedding Showcase Now Open Across Udaipur & Jaipur')
    ).not.toBeInTheDocument();
  });

  it('filters packages by deliverable keyword and copies studio link on VendorDetailPage', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/vendors/1')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              id: 1,
              business_name: 'Atelier Lumière',
              tagline: 'Fine-Art Editorial Coverage',
              description: 'Editorial photography collective.',
              city: 'Udaipur',
              state: 'Rajasthan',
              starting_price: 80000,
              max_capacity: 400,
              years_experience: 8,
              average_rating: 4.9,
              total_reviews: 24,
              completed_bookings_count: 15,
              is_verified: true,
              is_featured: true,
              is_sample_data: true,
              categories: [{ id: 1, name: 'Photography', slug: 'photography' }],
              packages: [
                {
                  id: 1,
                  vendor_id: 1,
                  name: 'Elopement Story',
                  price: 80000,
                  deliverables: ['Candid Gallery', 'Fine Print Box'],
                  is_popular: false,
                  is_active: true,
                },
                {
                  id: 2,
                  vendor_id: 1,
                  name: 'Royal Three-Day Cinema',
                  price: 220000,
                  deliverables: ['Drone Reel', '3-Day Crew'],
                  is_popular: true,
                  is_active: true,
                },
              ],
              services: [],
              portfolio_images: [],
              availability: [],
              reviews: [],
            }),
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter initialEntries={['/vendors/1']}>
        <AuthProvider>
          <MarketplaceProvider>
            <Routes>
              <Route path="/vendors/:id" element={<VendorDetailPage />} />
            </Routes>
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Elopement Story')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Share Link/i }));
    expect(writeTextMock).toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText(/Filter packages or deliverables/i), {
      target: { value: 'Drone' },
    });
    expect(screen.queryByText('Elopement Story')).not.toBeInTheDocument();
    expect(screen.getByText('Royal Three-Day Cinema')).toBeInTheDocument();
  });

  it('quick-approves pending vendor registration directly from AdminDashboardPage', async () => {
    const fetchMock = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (url.includes('/admin/dashboard')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            stats: {
              total_users: 25,
              total_customers: 8,
              active_vendors: 14,
              pending_vendor_approvals: 1,
              total_bookings: 18,
              booking_conversion_rate: 72,
              platform_revenue_simulation: 1200000,
              commission_rate_pct: 10,
              simulated_commission_revenue: 120000,
              open_reports: 0,
            },
            popular_categories: [],
            booking_trends: [],
            booking_status_breakdown: [],
            recent_registrations: [],
          }),
        });
      }
      if (url.includes('/admin/vendors?status=pending')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            items: [
              {
                id: 99,
                business_name: 'Saffron & Silk Decor',
                city: 'Jaipur',
                starting_price: 95000,
              },
            ],
          }),
        });
      }
      if (url.includes('/admin/vendors/99/approval') && init?.method === 'PATCH') {
        return Promise.resolve({ ok: true, status: 200, json: async () => ({ approval_status: 'approved' }) });
      }
      return Promise.resolve({ ok: true, status: 200, json: async () => [] });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <AdminDashboardPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Saffron & Silk Decor')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Approve Studio' }));
    await waitFor(() => {
      expect(screen.queryByText('Saffron & Silk Decor')).not.toBeInTheDocument();
    });
  });

  it('tracks CustomerProfilePage completeness percentage and triggers JSON profile export', async () => {
    const createObjectUrlSpy = vi.fn().mockReturnValue('blob:mock-url');
    const revokeObjectUrlSpy = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectUrlSpy, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectUrlSpy, configurable: true });

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <CustomerProfilePage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('0% complete')).toBeInTheDocument();
    const cityInput = screen.getAllByRole('textbox')[3];
    fireEvent.change(cityInput, { target: { value: 'Jaipur' } });
    expect(screen.getByText('17% complete')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Export My Profile/i }));
    expect(createObjectUrlSpy).toHaveBeenCalled();
  });

  it('displays budget overrun warning and Print Brief button on EventPlannerPage', async () => {
    const printSpy = vi.fn();
    Object.defineProperty(window, 'print', { value: printSpy, configurable: true });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/events')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => [
              {
                id: 1,
                title: 'Royal Udaipur Sangeet',
                event_type: 'Wedding',
                event_date: '2027-02-14',
                city: 'Udaipur',
                guest_count: 250,
                total_budget: 500000,
                allocated_total: 625000,
                checklist_items: [],
                guests: [],
              },
            ],
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <EventPlannerPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Royal Udaipur Sangeet')).toBeInTheDocument();
    });
    expect(screen.getByRole('alert')).toHaveTextContent(/Budget overrun/i);
    fireEvent.click(screen.getByRole('button', { name: /Print Brief/i }));
    expect(printSpy).toHaveBeenCalled();
  });

  it('filters unread conversations and submits via Ctrl+Enter in MessagesPage', async () => {
    const fetchMock = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (url.endsWith('/conversations')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 1,
              subject: 'Venue Booking',
              vendor_name: 'Rambagh Palace Decor',
              customer_name: 'Aarav',
              unread_count: 0,
              last_message: 'Already discussed',
            },
            {
              id: 2,
              subject: 'Urgent Sound Check',
              vendor_name: 'Virasat Live',
              customer_name: 'Aarav',
              unread_count: 3,
              last_message: 'Need final playlist',
            },
          ],
        });
      }
      if (url.includes('/messages') && init?.method === 'POST') {
        return Promise.resolve({
          ok: true,
          status: 201,
          json: async () => ({
            id: 99,
            conversation_id: 1,
            sender_id: 1,
            sender_name: 'Aarav',
            content: 'Fast Ctrl+Enter reply',
            created_at: new Date().toISOString(),
          }),
        });
      }
      if (url.includes('/messages')) {
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      }
      return Promise.resolve({ ok: true, status: 200, json: async () => [] });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <MessagesPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Venue Booking').length).toBeGreaterThan(0);
    });
    expect(screen.getByText('Urgent Sound Check')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Unread Only/i }));
    expect(screen.getByText('Urgent Sound Check')).toBeInTheDocument();
    expect(screen.getAllByText('Venue Booking')).toHaveLength(1); // sidebar item hidden, only chat pane header stays

    const composer = screen.getByPlaceholderText('Type a message...');
    fireEvent.change(composer, { target: { value: 'Fast Ctrl+Enter reply' } });
    fireEvent.keyDown(composer, { key: 'Enter', ctrlKey: true });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/conversations/1/messages'),
        expect.objectContaining({ method: 'POST' })
      );
    });
  });

  it('renders ClearableSearchInput clear control and CardSkeleton accessible loading state', () => {
    const onChange = vi.fn();
    render(
      <div>
        <ClearableSearchInput value="Jaipur" onChange={onChange} placeholder="Search..." />
        <CardSkeleton count={3} />
      </div>
    );

    expect(screen.getByRole('status', { name: 'Loading content' }).children).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(onChange).toHaveBeenCalledWith('');
  });

  it('displays Category Pricing Benchmarks banner on ExploreVendorsPage when browsing a category slug', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/categories/photography/stats')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              slug: 'photography',
              name: 'Photography',
              approved_vendors: 4,
              verified_vendors: 3,
              min_starting_price: 55000,
              avg_starting_price: 92000,
              max_starting_price: 160000,
              avg_rating: 4.8,
            }),
          });
        }
        if (url.includes('/categories/photography')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({ id: 1, slug: 'photography', name: 'Photography', vendor_count: 4 }),
          });
        }
        if (url.includes('/vendors')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({ items: [], total: 0, total_pages: 1, available_cities: [] }),
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter initialEntries={['/categories/photography']}>
        <AuthProvider>
          <MarketplaceProvider>
            <Routes>
              <Route path="/categories/:slug" element={<ExploreVendorsPage />} />
            </Routes>
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/4 Studios \(3 Verified\)/i)).toBeInTheDocument();
    });
    expect(screen.getByText('4.8 ★')).toBeInTheDocument();
  });

  it('opens Extend Expiry modal and submits PATCH /quotations/:id/extend on VendorQuotationsPage', async () => {
    const fetchMock = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (url.includes('/quotations/vendor')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 41,
              quotation_code: 'QT-2026-EXT1',
              title: 'Sangeet Lighting Design',
              customer_name: 'Aarav',
              status: 'Expired',
              subtotal: 100000,
              discount_amount: 0,
              tax_rate: 18,
              tax_amount: 18000,
              total_amount: 118000,
              expiry_date: '2026-01-01',
              items: [],
            },
          ],
        });
      }
      if (url.includes('/quotations/41/extend') && init?.method === 'PATCH') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            id: 41,
            quotation_code: 'QT-2026-EXT1',
            title: 'Sangeet Lighting Design',
            customer_name: 'Aarav',
            status: 'Sent',
            subtotal: 100000,
            discount_amount: 0,
            tax_rate: 18,
            tax_amount: 18000,
            total_amount: 118000,
            expiry_date: '2099-06-30',
            items: [],
          }),
        });
      }
      return Promise.resolve({ ok: true, status: 200, json: async () => [] });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <VendorQuotationsPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Sangeet Lighting Design')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Extend Expiry/i }));
    fireEvent.change(screen.getByLabelText('New Expiry Date'), {
      target: { value: '2099-06-30' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirm Extension/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/quotations/41/extend'),
        expect.objectContaining({ method: 'PATCH' })
      );
    });
    expect(screen.getByText('Expiry: 2099-06-30')).toBeInTheDocument();
  });

  it('adds a coordination timeline note from VendorBookingsPage', async () => {
    const fetchMock = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (url.includes('/bookings/vendor')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 71,
              booking_code: 'ES-2026-NOTE1',
              customer_name: 'Meera Kapoor',
              customer_email: 'meera@example.com',
              event_type: 'Reception',
              event_date: '2099-11-20',
              event_location: 'Jaipur',
              guest_count: 180,
              budget: 150000,
              total_amount: 165000,
              status: 'Confirmed',
              payment_simulation_status: 'deposit_simulated',
              status_history: [],
            },
          ],
        });
      }
      if (url.includes('/bookings/71/notes') && init?.method === 'POST') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            id: 71,
            booking_code: 'ES-2026-NOTE1',
            customer_name: 'Meera Kapoor',
            customer_email: 'meera@example.com',
            event_type: 'Reception',
            event_date: '2099-11-20',
            event_location: 'Jaipur',
            guest_count: 180,
            budget: 150000,
            total_amount: 165000,
            status: 'Confirmed',
            payment_simulation_status: 'deposit_simulated',
            status_history: [
              {
                status: 'Confirmed',
                actor_role: 'vendor',
                note: 'Sound team arrives 4 PM',
                timestamp: '2099-11-19 10:00 UTC',
              },
            ],
          }),
        });
      }
      return Promise.resolve({ ok: true, status: 200, json: async () => [] });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <VendorBookingsPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('ES-2026-NOTE1')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Add Note/i }));
    fireEvent.change(screen.getByPlaceholderText(/Share setup schedule/i), {
      target: { value: 'Sound team arrives 4 PM' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Note/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/bookings/71/notes'),
        expect.objectContaining({ method: 'POST' })
      );
    });
  });

  it('renders Regional Celebration Hubs city spotlight cards on LandingPage', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/public/stats')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              cities: [
                { city: 'Udaipur', vendor_count: 6, verified_count: 5, avg_starting_price: 95000 },
                { city: 'Jaipur', vendor_count: 4, verified_count: 4, avg_starting_price: 82000 },
              ],
              top_categories: [],
            }),
          });
        }
        if (url.includes('/vendors')) {
          return Promise.resolve({ ok: true, status: 200, json: async () => ({ items: [] }) });
        }
        if (url.includes('/public/overview')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({ approved_vendors: 15, verified_vendors: 14, categories_count: 15, completed_celebrations: 10 }),
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <LandingPage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Regional Celebration Hubs')).toBeInTheDocument();
    });
    expect(screen.getByText('Udaipur')).toBeInTheDocument();
    expect(screen.getByText('6 studios')).toBeInTheDocument();
    expect(screen.getByText('Jaipur')).toBeInTheDocument();
  });
});

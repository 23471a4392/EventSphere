import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarCheck,
  ChevronDown,
  Compass,
  FileText,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { api } from '../api/client';
import { Category } from '../types';

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { compareIds, unreadNotifications, toasts, dismissToast } = useMarketplace();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [theme, setTheme] = useState<'ivory' | 'evening'>(() => {
    const saved = localStorage.getItem('eventsphere_theme');
    return saved === 'evening' ? 'evening' : 'ivory';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('eventsphere_theme', theme);
  }, [theme]);

  useEffect(() => {
    api.get<Category[]>('/categories').then(setCategories).catch(() => {});
  }, []);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/vendors?q=${encodeURIComponent(q)}` : '/vendors');
    setMobileOpen(false);
  };

  const handleLogout = () => {
    logout();
    setUserMenuOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkCls = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-burgundy underline underline-offset-4 decoration-gold' : 'text-charcoal-600 hover:text-burgundy'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-charcoal">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#e5d9c6] bg-ivory-50/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand */}
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-burgundy text-gold-200 shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="font-display block text-xl font-bold tracking-wide text-burgundy">
                EventSphere
              </span>
              <span className="hidden text-[10px] uppercase tracking-[0.18em] text-charcoal-500 sm:block">
                Curated Celebrations
              </span>
            </div>
          </Link>

          {/* Global Search (Desktop) */}
          <form
            onSubmit={handleGlobalSearch}
            className="hidden max-w-xs flex-1 items-center lg:flex"
          >
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search photographers, venues, cities..."
                className="w-full rounded-full border border-[#dfd2be] bg-ivory py-1.5 pl-9 pr-3 text-xs text-charcoal placeholder:text-charcoal-400 focus:border-burgundy focus:outline-none"
              />
            </div>
          </form>

          {/* Primary Navigation */}
          <nav className="hidden items-center gap-5 md:flex">
            <NavLink to="/vendors" className={navLinkCls}>
              Explore Vendors
            </NavLink>

            {/* Categories Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setCatMenuOpen(true)}
              onMouseLeave={() => setCatMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => setCatMenuOpen((o) => !o)}
                className="inline-flex items-center gap-1 text-sm font-medium text-charcoal-600 hover:text-burgundy"
              >
                Categories <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {catMenuOpen && (
                <div className="luxury-card absolute left-0 top-full mt-1 w-72 rounded-xl p-2 shadow-elevated">
                  <div className="grid max-h-80 grid-cols-1 gap-0.5 overflow-y-auto">
                    {categories.map((c) => (
                      <Link
                        key={c.id}
                        to={`/categories/${c.slug}`}
                        onClick={() => setCatMenuOpen(false)}
                        className="flex items-center justify-between rounded-lg px-3 py-1.5 text-xs text-charcoal hover:bg-burgundy-50 hover:text-burgundy"
                      >
                        <span>{c.name}</span>
                        <span className="text-[11px] text-charcoal-400">{c.vendor_count}</span>
                      </Link>
                    ))}
                  </div>
                  <div className="mt-1 border-t border-ivory-200 pt-1">
                    <Link
                      to="/categories"
                      onClick={() => setCatMenuOpen(false)}
                      className="block rounded-lg px-3 py-1.5 text-center text-xs font-semibold text-burgundy hover:bg-burgundy-50"
                    >
                      View All 15 Categories
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <NavLink to="/compare" className={navLinkCls}>
              <span className="inline-flex items-center gap-1.5">
                Compare
                {compareIds.length > 0 && (
                  <span className="rounded-full bg-gold px-1.5 py-0.2 text-[10px] font-bold text-charcoal">
                    {compareIds.length}
                  </span>
                )}
              </span>
            </NavLink>
            <NavLink to="/help" className={navLinkCls}>
              Concierge FAQ
            </NavLink>

            {user?.role === 'customer' && (
              <>
                <NavLink to="/dashboard" className={navLinkCls}>
                  Dashboard
                </NavLink>
                <NavLink to="/events" className={navLinkCls}>
                  Event Planner
                </NavLink>
                <NavLink to="/bookings" className={navLinkCls}>
                  My Bookings
                </NavLink>
                <NavLink to="/quotations" className={navLinkCls}>
                  Quotes
                </NavLink>
              </>
            )}

            {user?.role === 'vendor' && (
              <>
                <NavLink to="/vendor/dashboard" className={navLinkCls}>
                  Vendor Studio
                </NavLink>
                <NavLink to="/vendor/bookings" className={navLinkCls}>
                  Bookings
                </NavLink>
                <NavLink to="/vendor/quotations" className={navLinkCls}>
                  Quotations
                </NavLink>
              </>
            )}

            {user?.role === 'admin' && (
              <>
                <NavLink to="/admin/dashboard" className={navLinkCls}>
                  Admin Panel
                </NavLink>
                <NavLink to="/admin/vendors" className={navLinkCls}>
                  Vendors
                </NavLink>
                <NavLink to="/admin/moderation" className={navLinkCls}>
                  Moderation
                </NavLink>
              </>
            )}
          </nav>

          {/* Right User Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'ivory' ? 'evening' : 'ivory'))}
              aria-label={theme === 'ivory' ? 'Switch to Evening Charcoal theme' : 'Switch to Warm Ivory theme'}
              title={theme === 'ivory' ? 'Evening Charcoal Theme' : 'Warm Ivory Theme'}
              className="rounded-lg p-2 text-charcoal-600 hover:bg-ivory-200/70 hover:text-burgundy"
            >
              {theme === 'ivory' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-gold" />}
            </button>
            {user ? (
              <>
                <Link
                  to="/notifications"
                  className="relative rounded-lg p-2 text-charcoal-600 hover:bg-ivory-200/70 hover:text-burgundy"
                  title="Notifications"
                  aria-label="Notifications"
                >
                  <Bell className="h-4.5 w-4.5" />
                  {unreadNotifications > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-burgundy px-1 text-[10px] font-bold text-ivory-50">
                      {unreadNotifications}
                    </span>
                  )}
                </Link>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((o) => !o)}
                    className="flex items-center gap-2 rounded-full border border-[#dfd2be] bg-ivory px-2.5 py-1 text-xs font-medium text-charcoal hover:border-burgundy"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-burgundy text-[11px] font-bold text-gold-200">
                      {user.full_name.charAt(0).toUpperCase()}
                    </span>
                    <span className="hidden max-w-[110px] truncate sm:inline">
                      {user.full_name}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-charcoal-400" />
                  </button>

                  {userMenuOpen && (
                    <div className="luxury-card absolute right-0 top-full mt-1.5 w-56 rounded-xl p-1.5 shadow-elevated">
                      <div className="border-b border-ivory-200 px-3 py-2">
                        <p className="truncate text-xs font-semibold text-charcoal">{user.full_name}</p>
                        <p className="truncate text-[11px] text-charcoal-500">{user.email}</p>
                        <span className="mt-1 inline-block rounded bg-gold-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold-700">
                          {user.role}
                        </span>
                      </div>
                      <div className="py-1">
                        {user.role === 'customer' && (
                          <>
                            <MenuLink to="/dashboard" icon={<LayoutDashboard className="h-3.5 w-3.5" />} label="Dashboard" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/events" icon={<Sparkles className="h-3.5 w-3.5" />} label="Event Planner" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/bookings" icon={<CalendarCheck className="h-3.5 w-3.5" />} label="My Bookings" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/quotations" icon={<FileText className="h-3.5 w-3.5" />} label="Quotations" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/favorites" icon={<Heart className="h-3.5 w-3.5" />} label="Favorites" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/messages" icon={<MessageSquare className="h-3.5 w-3.5" />} label="Messages" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/reviews" icon={<Sparkles className="h-3.5 w-3.5" />} label="My Reviews" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/profile" icon={<User className="h-3.5 w-3.5" />} label="Profile & Settings" onClick={() => setUserMenuOpen(false)} />
                          </>
                        )}
                        {user.role === 'vendor' && (
                          <>
                            <MenuLink to="/vendor/dashboard" icon={<Store className="h-3.5 w-3.5" />} label="Studio Overview" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/vendor/bookings" icon={<CalendarCheck className="h-3.5 w-3.5" />} label="Booking Requests" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/vendor/quotations" icon={<FileText className="h-3.5 w-3.5" />} label="Quotations" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/vendor/packages" icon={<Sparkles className="h-3.5 w-3.5" />} label="Services & Packages" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/vendor/portfolio" icon={<Compass className="h-3.5 w-3.5" />} label="Portfolio Gallery" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/vendor/availability" icon={<CalendarCheck className="h-3.5 w-3.5" />} label="Availability Calendar" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/vendor/messages" icon={<MessageSquare className="h-3.5 w-3.5" />} label="Messages" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/vendor/reviews" icon={<Sparkles className="h-3.5 w-3.5" />} label="Reviews" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/vendor/profile" icon={<User className="h-3.5 w-3.5" />} label="Business Settings" onClick={() => setUserMenuOpen(false)} />
                          </>
                        )}
                        {user.role === 'admin' && (
                          <>
                            <MenuLink to="/admin/dashboard" icon={<ShieldCheck className="h-3.5 w-3.5" />} label="Admin Dashboard" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/admin/vendors" icon={<Store className="h-3.5 w-3.5" />} label="Manage Vendors" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/admin/customers" icon={<User className="h-3.5 w-3.5" />} label="Manage Customers" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/admin/categories" icon={<Compass className="h-3.5 w-3.5" />} label="Service Categories" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/admin/bookings" icon={<CalendarCheck className="h-3.5 w-3.5" />} label="Monitor Bookings" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/admin/moderation" icon={<ShieldCheck className="h-3.5 w-3.5" />} label="Moderation & Reports" onClick={() => setUserMenuOpen(false)} />
                            <MenuLink to="/admin/settings" icon={<Sparkles className="h-3.5 w-3.5" />} label="Platform Settings" onClick={() => setUserMenuOpen(false)} />
                          </>
                        )}
                      </div>
                      <div className="border-t border-ivory-200 pt-1">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-burgundy hover:bg-burgundy-50"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link to="/vendor/register" className="btn-ghost text-xs">
                  List Your Studio
                </Link>
                <Link to="/login" className="btn-secondary px-3 py-1.5 text-xs">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary px-3 py-1.5 text-xs">
                  Join Free
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="rounded-lg p-2 text-charcoal md:hidden"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-ivory-200 bg-ivory-50 px-4 py-4 md:hidden">
            <form onSubmit={handleGlobalSearch} className="mb-3 flex gap-2">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search vendors, cities..."
                className="luxury-input"
              />
              <button type="submit" className="btn-primary shrink-0 px-3">
                Go
              </button>
            </form>
            <div className="flex flex-col gap-1.5 text-sm">
              <Link to="/vendors" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">
                Explore Vendors
              </Link>
              <Link to="/categories" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">
                All Categories
              </Link>
              <Link to="/compare" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">
                Compare ({compareIds.length})
              </Link>
              {!user ? (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 font-medium text-burgundy hover:bg-burgundy-50">
                    Sign In
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">
                    Customer Register
                  </Link>
                  <Link to="/vendor/register" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">
                    Vendor Studio Register
                  </Link>
                </>
              ) : (
                <>
                  {user.role === 'customer' && (
                    <>
                      <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">Customer Dashboard</Link>
                      <Link to="/bookings" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">My Bookings</Link>
                      <Link to="/quotations" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">Quotations</Link>
                      <Link to="/favorites" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">Favorites</Link>
                      <Link to="/messages" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">Messages</Link>
                      <Link to="/profile" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">Profile</Link>
                    </>
                  )}
                  {user.role === 'vendor' && (
                    <>
                      <Link to="/vendor/dashboard" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">Vendor Dashboard</Link>
                      <Link to="/vendor/bookings" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">Booking Requests</Link>
                      <Link to="/vendor/quotations" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">Quotations</Link>
                      <Link to="/vendor/packages" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">Packages</Link>
                      <Link to="/vendor/portfolio" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">Portfolio</Link>
                      <Link to="/vendor/availability" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">Availability</Link>
                    </>
                  )}
                  {user.role === 'admin' && (
                    <>
                      <Link to="/admin/dashboard" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">Admin Dashboard</Link>
                      <Link to="/admin/vendors" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">Vendors</Link>
                      <Link to="/admin/customers" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">Customers</Link>
                      <Link to="/admin/moderation" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-ivory-200">Moderation</Link>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-lg px-3 py-2 text-left font-medium text-burgundy hover:bg-burgundy-50"
                  >
                    Sign Out
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Floating Comparison Bar */}
      {compareIds.length > 0 && (
        <div className="fixed bottom-4 left-1/2 z-30 -translate-x-1/2">
          <Link
            to="/compare"
            className="flex items-center gap-2.5 rounded-full border border-gold bg-charcoal px-4 py-2 text-xs font-medium text-ivory-50 shadow-elevated hover:bg-burgundy transition-colors"
          >
            <Scale className="h-4 w-4 text-gold" />
            <span>Compare {compareIds.length} Vendor{compareIds.length > 1 ? 's' : ''}</span>
            <span className="rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold text-charcoal">
              Open
            </span>
          </Link>
        </div>
      )}

      {/* Toast Stack */}
      <div className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium shadow-elevated ${
              t.variant === 'error'
                ? 'border-burgundy-300 bg-burgundy text-ivory-50'
                : t.variant === 'success'
                ? 'border-forest-500 bg-forest text-ivory-50'
                : 'border-gold bg-charcoal text-ivory-50'
            }`}
          >
            <span>{t.message}</span>
            <button type="button" onClick={() => dismissToast(t.id)} className="opacity-70 hover:opacity-100">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Footer */}
      <footer className="mt-14 border-t border-[#e2d4bf] bg-charcoal text-ivory-100">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 md:grid-cols-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-gold" />
              <span className="font-display text-2xl font-bold text-ivory-50">EventSphere</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-charcoal-200">
              “Every Celebration Deserves Perfection.” Curating verified photographers, designers,
              venues, and culinary artisans for unforgettable milestones.
            </p>
          </div>
          <div>
            <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-gold">
              Discover
            </h4>
            <ul className="space-y-1.5 text-xs text-charcoal-200">
              <li><Link to="/vendors" className="hover:text-gold">Explore All Vendors</Link></li>
              <li><Link to="/categories" className="hover:text-gold">15 Service Categories</Link></li>
              <li><Link to="/compare" className="hover:text-gold">Vendor Comparison</Link></li>
              <li><Link to="/vendors?verified_only=true" className="hover:text-gold">Verified Studios</Link></li>
              <li><Link to="/help" className="hover:text-gold">Concierge FAQ & Help</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-gold">
              Portals
            </h4>
            <ul className="space-y-1.5 text-xs text-charcoal-200">
              <li><Link to="/register" className="hover:text-gold">Customer Registration</Link></li>
              <li><Link to="/vendor/register" className="hover:text-gold">Register as a Vendor</Link></li>
              <li><Link to="/login" className="hover:text-gold">Member Sign In</Link></li>
              <li><Link to="/quotations" className="hover:text-gold">Quotation Center</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-gold">
              Local Marketplace Note
            </h4>
            <p className="text-xs leading-relaxed text-charcoal-200">
              Running locally with SQLite persistence. Payment & revenue indicators are local demo
              simulations with no external charges.
            </p>
          </div>
        </div>
        <div className="border-t border-charcoal-700 py-4 text-center text-[11px] text-charcoal-400">
          © {new Date().getFullYear()} EventSphere Marketplace. Local Edition.
        </div>
      </footer>
    </div>
  );
}

function MenuLink({
  to,
  icon,
  label,
  onClick,
}: {
  to: string;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs text-charcoal hover:bg-burgundy-50 hover:text-burgundy"
    >
      {icon}
      <span>{label}</span>
    </Link>
  );
}

import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Sparkles, Store, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { api } from '../api/client';
import { PasswordInput } from '../components/PasswordInput';
import { Category } from '../types';

export function LoginPage() {
  const { login } = useAuth();
  const { notify } = useMarketplace();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as any)?.from as string | undefined;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      notify(`Welcome back, ${user.full_name}`, 'success');
      if (from) {
        navigate(from, { replace: true });
      } else if (user.role === 'vendor') {
        navigate('/vendor/dashboard', { replace: true });
      } else if (user.role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err: any) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="luxury-card rounded-2xl p-6 sm:p-8 shadow-luxury">
        <div className="mb-5 text-center">
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-burgundy text-gold-200">
            <Sparkles className="h-5 w-5" />
          </div>
          <h1 className="font-display text-3xl font-bold text-charcoal">Welcome Back</h1>
          <p className="mt-1 text-xs text-charcoal-500">
            Sign in to manage celebrations, quotations, or your studio.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-burgundy-200 bg-burgundy-50 px-3 py-2 text-xs text-burgundy">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-charcoal-700">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="luxury-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-charcoal-700">Password</label>
            <PasswordInput
              required
              value={password}
              onChange={setPassword}
              placeholder="••••••••"
              ariaLabel="Password"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        {/* Demo Quick Fill */}
        <div className="mt-6 rounded-xl border border-gold-200 bg-gold-50/70 p-3.5">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-charcoal-600">
            Local Sample Accounts (Quick Fill)
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('customer@eventsphere.com', 'Customer@123')}
              className="rounded-lg border border-gold-300 bg-ivory-50 px-2 py-1.5 text-[11px] font-medium text-charcoal hover:bg-gold-100"
            >
              Customer
            </button>
            <button
              type="button"
              onClick={() => fillDemo('atelier.lumiere@eventsphere.com', 'Vendor@123')}
              className="rounded-lg border border-gold-300 bg-ivory-50 px-2 py-1.5 text-[11px] font-medium text-charcoal hover:bg-gold-100"
            >
              Vendor
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@eventsphere.com', 'Admin@123')}
              className="rounded-lg border border-gold-300 bg-ivory-50 px-2 py-1.5 text-[11px] font-medium text-charcoal hover:bg-gold-100"
            >
              Admin
            </button>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-ivory-200 pt-4 text-xs text-charcoal-500">
          <Link to="/register" className="font-medium text-burgundy hover:underline">
            New customer? Create account
          </Link>
          <Link to="/vendor/register" className="font-medium text-forest hover:underline">
            Register Vendor
          </Link>
        </div>
      </div>
    </div>
  );
}

export function CustomerRegisterPage() {
  const { registerCustomer } = useAuth();
  const { notify } = useMarketplace();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await registerCustomer({ full_name: fullName, email, phone, city, password });
      notify('Account created! Welcome to EventSphere.', 'success');
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <div className="luxury-card rounded-2xl p-6 sm:p-8 shadow-luxury">
        <div className="mb-5 text-center">
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-burgundy text-gold-200">
            <UserPlus className="h-5 w-5" />
          </div>
          <h1 className="font-display text-3xl font-bold text-charcoal">Create Customer Account</h1>
          <p className="mt-1 text-xs text-charcoal-500">
            Save favorites, compare studios, request custom quotes, and book celebrations.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-burgundy-200 bg-burgundy-50 px-3 py-2 text-xs text-burgundy">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-charcoal-700">Full Name *</label>
            <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="luxury-input" placeholder="e.g. Priya Sharma" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-charcoal-700">Email Address *</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="luxury-input" placeholder="priya@example.com" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-charcoal-700">Phone</label>
              <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="luxury-input" placeholder="+91 98..." />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-charcoal-700">City</label>
              <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="luxury-input" placeholder="Mumbai" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-charcoal-700">Password *</label>
            <PasswordInput
              required
              minLength={6}
              showStrength
              value={password}
              onChange={setPassword}
              placeholder="At least 6 characters"
              ariaLabel="Create password"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
            {submitting ? 'Creating Account...' : 'Create Customer Account'}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between border-t border-ivory-200 pt-4 text-xs text-charcoal-500">
          <Link to="/login" className="font-medium text-burgundy hover:underline">
            Already registered? Sign In
          </Link>
          <Link to="/vendor/register" className="font-medium text-forest hover:underline">
            Register as a Service Vendor →
          </Link>
        </div>
      </div>
    </div>
  );
}

export function VendorRegisterPage() {
  const { registerVendor } = useAuth();
  const { notify } = useMarketplace();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [yearsExperience, setYearsExperience] = useState(3);
  const [startingPrice, setStartingPrice] = useState(50000);
  const [selectedCats, setSelectedCats] = useState<number[]>([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get<Category[]>('/categories').then(setCategories).catch(() => {});
  }, []);

  const toggleCat = (id: number) => {
    setSelectedCats((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (selectedCats.length === 0) {
      setError('Please select at least one service category.');
      return;
    }
    setSubmitting(true);
    try {
      await registerVendor({
        full_name: fullName,
        email,
        phone,
        password,
        business_name: businessName,
        tagline,
        description,
        city,
        state: stateName,
        years_experience: Number(yearsExperience),
        starting_price: Number(startingPrice),
        category_ids: selectedCats,
      });
      notify('Vendor studio registered! Submitted for admin approval.', 'success');
      navigate('/vendor/dashboard');
    } catch (err: any) {
      setError(err.message || 'Vendor registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="luxury-card rounded-2xl p-6 sm:p-8 shadow-luxury">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-forest text-gold-200">
            <Store className="h-5 w-5" />
          </div>
          <h1 className="font-display text-3xl font-bold text-charcoal">Register Your Vendor Studio</h1>
          <p className="mt-1 text-xs text-charcoal-500">
            Join EventSphere’s curated marketplace. New studios are reviewed by platform administrators.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-burgundy-200 bg-burgundy-50 px-3 py-2 text-xs text-burgundy">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-charcoal-700">Owner Full Name *</label>
              <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="luxury-input" placeholder="e.g. Kabir Verma" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-charcoal-700">Business Email *</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="luxury-input" placeholder="studio@example.com" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-charcoal-700">Phone</label>
              <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="luxury-input" placeholder="+91 98..." />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-charcoal-700">Password *</label>
              <PasswordInput
                required
                minLength={6}
                showStrength
                value={password}
                onChange={setPassword}
                placeholder="Min 6 characters"
                ariaLabel="Vendor password"
              />
            </div>
          </div>

          <div className="border-t border-ivory-200 pt-4">
            <h2 className="font-display mb-3 text-xl font-semibold text-charcoal">Studio Details</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-charcoal-700">Business / Studio Name *</label>
                <input type="text" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="luxury-input" placeholder="e.g. Royal Marigold Studios" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-charcoal-700">Tagline</label>
                <input type="text" value={tagline} onChange={(e) => setTagline(e.target.value)} className="luxury-input" placeholder="Timeless wedding design & botanical styling" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-charcoal-700">City *</label>
                <input type="text" required value={city} onChange={(e) => setCity(e.target.value)} className="luxury-input" placeholder="Jaipur" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-charcoal-700">State</label>
                <input type="text" value={stateName} onChange={(e) => setStateName(e.target.value)} className="luxury-input" placeholder="Rajasthan" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-charcoal-700">Years Experience</label>
                <input type="number" min={0} max={80} value={yearsExperience} onChange={(e) => setYearsExperience(Number(e.target.value))} className="luxury-input" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-charcoal-700">Starting Price (INR) *</label>
                <input type="number" min={0} required value={startingPrice} onChange={(e) => setStartingPrice(Number(e.target.value))} className="luxury-input" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-charcoal-700">Studio Description</label>
                <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="luxury-input" placeholder="Describe your creative signature, team, and specialty events..." />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-charcoal-700">
              Select Service Categories * ({selectedCats.length} selected)
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {categories.map((cat) => {
                const active = selectedCats.includes(cat.id);
                return (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() => toggleCat(cat.id)}
                    className={`rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                      active
                        ? 'border-burgundy bg-burgundy text-ivory-50'
                        : 'border-[#dfd2be] bg-ivory text-charcoal hover:border-burgundy/50'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-forest w-full py-2.5">
            {submitting ? 'Submitting Studio...' : 'Submit Vendor Application'}
          </button>
        </form>
      </div>
    </div>
  );
}

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import { CustomerProfile, UserSummary } from '../types';

interface AuthState {
  user: UserSummary | null;
  customerProfile: CustomerProfile | null;
  vendorProfileId: number | null;
  vendorApprovalStatus: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserSummary>;
  registerCustomer: (payload: {
    email: string;
    password: string;
    full_name: string;
    phone?: string;
    city?: string;
  }) => Promise<UserSummary>;
  registerVendor: (payload: {
    email: string;
    password: string;
    full_name: string;
    phone?: string;
    business_name: string;
    tagline?: string;
    description?: string;
    city: string;
    state?: string;
    years_experience: number;
    starting_price: number;
    category_ids: number[];
  }) => Promise<UserSummary>;
  logout: () => void;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);
  const [vendorProfileId, setVendorProfileId] = useState<number | null>(null);
  const [vendorApprovalStatus, setVendorApprovalStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem('eventsphere_token');
    if (!token) {
      setUser(null);
      setCustomerProfile(null);
      setVendorProfileId(null);
      setVendorApprovalStatus(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api.get<{
        user: UserSummary;
        customer_profile: CustomerProfile | null;
        vendor_profile_id: number | null;
        vendor_approval_status: string | null;
      }>('/auth/me');
      setUser(data.user);
      setCustomerProfile(data.customer_profile);
      setVendorProfileId(data.vendor_profile_id);
      setVendorApprovalStatus(data.vendor_approval_status);
    } catch {
      localStorage.removeItem('eventsphere_token');
      setUser(null);
      setCustomerProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (email: string, password: string): Promise<UserSummary> => {
    const res = await api.post<{ access_token: string; user: UserSummary }>('/auth/login', {
      email,
      password,
    });
    localStorage.setItem('eventsphere_token', res.access_token);
    await refreshMe();
    return res.user;
  };

  const registerCustomer = async (payload: {
    email: string;
    password: string;
    full_name: string;
    phone?: string;
    city?: string;
  }): Promise<UserSummary> => {
    const res = await api.post<{ access_token: string; user: UserSummary }>(
      '/auth/register/customer',
      payload
    );
    localStorage.setItem('eventsphere_token', res.access_token);
    await refreshMe();
    return res.user;
  };

  const registerVendor = async (payload: {
    email: string;
    password: string;
    full_name: string;
    phone?: string;
    business_name: string;
    tagline?: string;
    description?: string;
    city: string;
    state?: string;
    years_experience: number;
    starting_price: number;
    category_ids: number[];
  }): Promise<UserSummary> => {
    const res = await api.post<{ access_token: string; user: UserSummary }>(
      '/auth/register/vendor',
      payload
    );
    localStorage.setItem('eventsphere_token', res.access_token);
    await refreshMe();
    return res.user;
  };

  const logout = () => {
    localStorage.removeItem('eventsphere_token');
    setUser(null);
    setCustomerProfile(null);
    setVendorProfileId(null);
    setVendorApprovalStatus(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        customerProfile,
        vendorProfileId,
        vendorApprovalStatus,
        loading,
        login,
        registerCustomer,
        registerVendor,
        logout,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

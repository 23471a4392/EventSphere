import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home, Sparkles } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-12 text-center">
      <div className="luxury-card w-full rounded-2xl p-8 shadow-luxury">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gold-100 text-burgundy">
          <Sparkles className="h-6 w-6" />
        </div>
        <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">404</span>
        <h1 className="font-display mt-1 text-4xl font-bold text-charcoal">Page Not Found</h1>
        <p className="mt-2 text-sm text-charcoal-600">
          The celebration page or studio route you requested does not exist or has moved.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn-primary text-xs">
            <Home className="h-3.5 w-3.5" /> Back to Home
          </Link>
          <Link to="/vendors" className="btn-secondary text-xs">
            <Compass className="h-3.5 w-3.5" /> Explore Vendors
          </Link>
        </div>
      </div>
    </div>
  );
}

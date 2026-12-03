import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="luxury-card flex flex-col items-center justify-center rounded-xl px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-burgundy-50 text-burgundy">
        {icon}
      </div>
      <h3 className="font-display text-xl font-semibold text-charcoal">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-charcoal-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

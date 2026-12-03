import React from 'react';
import { BookingStatus } from '../types';

const STATUS_MAP: Record<string, string> = {
  Requested: 'bg-gold-100 text-gold-700 border-gold-300',
  'Under Review': 'bg-rose-light text-burgundy border-rose-dusty/50',
  'Quotation Sent': 'bg-gold-50 text-burgundy border-gold-400',
  Confirmed: 'bg-forest-100 text-forest-700 border-forest-500/30',
  'In Progress': 'bg-burgundy-50 text-burgundy-700 border-burgundy-200',
  Completed: 'bg-forest text-ivory-50 border-forest',
  Cancelled: 'bg-charcoal-50 text-charcoal-600 border-charcoal-200',
  Rejected: 'bg-burgundy-100 text-burgundy-800 border-burgundy-300',
  Sent: 'bg-gold-100 text-gold-700 border-gold-300',
  Accepted: 'bg-forest-100 text-forest-700 border-forest-500/30',
  Declined: 'bg-burgundy-100 text-burgundy-800 border-burgundy-300',
  Draft: 'bg-charcoal-50 text-charcoal-600 border-charcoal-200',
  Expired: 'bg-charcoal-50 text-charcoal-500 border-charcoal-200',
  approved: 'bg-forest-100 text-forest-700 border-forest-500/30',
  pending: 'bg-gold-100 text-gold-700 border-gold-300',
  rejected: 'bg-burgundy-100 text-burgundy-800 border-burgundy-300',
  suspended: 'bg-charcoal text-ivory-50 border-charcoal',
  open: 'bg-burgundy-100 text-burgundy-800 border-burgundy-300',
  resolved: 'bg-forest-100 text-forest-700 border-forest-500/30',
  reviewed: 'bg-gold-100 text-gold-700 border-gold-300',
  dismissed: 'bg-charcoal-50 text-charcoal-500 border-charcoal-200',
};

export function StatusBadge({ status }: { status: BookingStatus | string }) {
  const cls = STATUS_MAP[status] || 'bg-ivory-200 text-charcoal border-ivory-300';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${cls}`}
    >
      {status}
    </span>
  );
}

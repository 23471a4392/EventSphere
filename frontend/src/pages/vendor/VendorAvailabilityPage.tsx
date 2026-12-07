import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Lock, Unlock } from 'lucide-react';
import { api } from '../../api/client';
import { AvailabilityEntry } from '../../types';
import { useMarketplace } from '../../context/MarketplaceContext';

export function VendorAvailabilityPage() {
  const { notify } = useMarketplace();
  const [entries, setEntries] = useState<AvailabilityEntry[]>([]);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [note, setNote] = useState('Private event / studio unavailable');
  const [rangeStart, setRangeStart] = useState('');
  const [rangeEnd, setRangeEnd] = useState('');

  const load = () => {
    api.get<AvailabilityEntry[]>('/vendors/me/availability').then(setEntries);
  };

  useEffect(() => {
    load();
  }, []);

  const entryMap = new Map(entries.map((e) => [e.date, e]));
  const todayIso = new Date().toISOString().split('T')[0];

  const upcomingHolds = useMemo(
    () =>
      entries
        .filter((e) => e.date >= todayIso && (e.status === 'blocked' || e.status === 'booked'))
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 8),
    [entries, todayIso]
  );

  const toggleDate = async (isoDate: string) => {
    if (isoDate < todayIso) {
      notify('Past calendar dates cannot be modified.', 'info');
      return;
    }
    const existing = entryMap.get(isoDate);
    if (existing?.status === 'booked') {
      notify('This date is locked by a confirmed booking.', 'info');
      return;
    }
    const nextStatus = existing?.status === 'blocked' ? 'available' : 'blocked';
    try {
      await api.post('/vendors/me/availability', {
        date: isoDate,
        status: nextStatus,
        note: nextStatus === 'blocked' ? note : null,
      });
      notify(
        nextStatus === 'blocked' ? `Blocked ${isoDate}` : `Opened ${isoDate} for bookings`,
        'success'
      );
      load();
    } catch (err: any) {
      notify(err.message || 'Could not update date.', 'error');
    }
  };

  const applyRange = async (status: 'blocked' | 'available') => {
    if (!rangeStart || !rangeEnd) {
      notify('Select both start and end dates.', 'error');
      return;
    }
    try {
      const res = await api.post<{ message: string }>('/vendors/me/availability/range', {
        start_date: rangeStart,
        end_date: rangeEnd,
        status,
        note: status === 'blocked' ? note : null,
      });
      notify(res.message, 'success');
      load();
    } catch (err: any) {
      notify(err.message || 'Range update failed.', 'error');
    }
  };

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 border-b border-[#e4d7c3] pb-5">
        <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
          Conflict Prevention Calendar
        </span>
        <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">
          Manage Availability
        </h1>
        <p className="mt-1 text-sm text-charcoal-600">
          Click any open date to block it or unblock previously blocked dates. Confirmed bookings lock automatically.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Monthly Grid */}
        <div className="luxury-card rounded-2xl p-5 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
              className="btn-secondary px-2.5 py-1.5"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-3">
              <h2 className="font-display text-2xl font-bold text-charcoal">
                {currentMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
              </h2>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                }}
                className="rounded-full border border-[#dfd2be] bg-ivory px-2.5 py-0.5 text-[11px] font-medium text-burgundy hover:border-burgundy"
              >
                Today
              </button>
            </div>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
              className="btn-secondary px-2.5 py-1.5"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-2 grid grid-cols-7 text-center text-[11px] font-semibold uppercase text-charcoal-400">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((day, idx) => {
              if (!day) return <div key={`empty-${idx}`} className="h-14" />;
              const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const entry = entryMap.get(iso);
              const status = entry?.status || 'available';
              const isPast = iso < todayIso;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => toggleDate(iso)}
                  title={entry?.note || status}
                  className={`flex h-14 flex-col items-start justify-between rounded-lg border p-1.5 text-left text-xs transition-colors ${
                    status === 'booked'
                      ? 'border-forest bg-forest text-ivory-50 cursor-not-allowed'
                      : status === 'blocked'
                      ? 'border-burgundy bg-burgundy-50 text-burgundy hover:bg-burgundy-100'
                      : isPast
                      ? 'border-ivory-200 bg-ivory-200/40 text-charcoal-400'
                      : 'border-[#e5d9c6] bg-ivory hover:border-gold'
                  }`}
                >
                  <span className="font-semibold">{day}</span>
                  <span className="text-[10px] capitalize">
                    {status === 'booked' ? 'Booked' : status === 'blocked' ? 'Blocked' : 'Open'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Controls & Legend */}
        <div className="space-y-4 lg:col-span-4">
          <div className="luxury-card rounded-2xl p-5 text-xs space-y-3">
            <h3 className="font-display flex items-center gap-2 text-xl font-bold text-charcoal">
              <Calendar className="h-4 w-4 text-burgundy" /> Block Date Range
            </h3>
            <div>
              <label className="mb-1 block font-medium">Reason / Hold Note</label>
              <input type="text" value={note} onChange={(e) => setNote(e.target.value)} className="luxury-input" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block font-medium">Start Date</label>
                <input type="date" value={rangeStart} onChange={(e) => setRangeStart(e.target.value)} className="luxury-input" />
              </div>
              <div>
                <label className="mb-1 block font-medium">End Date</label>
                <input type="date" value={rangeEnd} onChange={(e) => setRangeEnd(e.target.value)} className="luxury-input" />
              </div>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => applyRange('blocked')} className="btn-primary flex-1 text-xs">
                <Lock className="h-3.5 w-3.5" /> Block Range
              </button>
              <button type="button" onClick={() => applyRange('available')} className="btn-secondary flex-1 text-xs">
                Open Range
              </button>
            </div>
          </div>

          <div className="luxury-card rounded-2xl p-5 text-xs space-y-2">
            <h3 className="font-semibold uppercase tracking-wider text-charcoal-500">Legend</h3>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-ivory border border-[#dfd2be]" /> Open for customer bookings
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-burgundy-100 border border-burgundy" /> Blocked manually by studio
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-forest" /> Booked (locked by confirmed reservation)
            </div>
          </div>

          <div className="luxury-card rounded-2xl p-5 text-xs space-y-2.5">
            <h3 className="font-semibold uppercase tracking-wider text-charcoal-500">
              Upcoming Holds & Bookings ({upcomingHolds.length})
            </h3>
            {upcomingHolds.length === 0 ? (
              <p className="text-charcoal-400">No upcoming blocked or booked dates.</p>
            ) : (
              <div className="space-y-2">
                {upcomingHolds.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-ivory-200 bg-ivory p-2"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-charcoal">{item.date}</p>
                      <p className="truncate text-[11px] text-charcoal-500">
                        {item.note || (item.status === 'booked' ? 'Confirmed Booking' : 'Studio Hold')}
                      </p>
                    </div>
                    {item.status === 'blocked' ? (
                      <button
                        type="button"
                        onClick={() => toggleDate(item.date)}
                        className="inline-flex shrink-0 items-center gap-1 rounded border border-burgundy-200 px-2 py-0.5 text-[11px] font-medium text-burgundy hover:bg-burgundy-50"
                      >
                        <Unlock className="h-3 w-3" /> Open
                      </button>
                    ) : (
                      <span className="shrink-0 rounded bg-forest px-2 py-0.5 text-[10px] font-semibold text-ivory-50">
                        Booked
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

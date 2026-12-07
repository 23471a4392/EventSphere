import React, { useEffect, useState } from 'react';
import { AlertTriangle, Calendar, CheckSquare, Download, Plus, Printer, Square, Trash2, Users, X } from 'lucide-react';
import { api, formatCurrency } from '../api/client';
import { EventGuest, EventPlan } from '../types';
import { EmptyState } from '../components/EmptyState';
import { ConfirmModal } from '../components/ConfirmModal';
import { useMarketplace } from '../context/MarketplaceContext';

export function EventPlannerPage() {
  const { notify } = useMarketplace();
  const [plans, setPlans] = useState<EventPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deletePlanTarget, setDeletePlanTarget] = useState<EventPlan | null>(null);

  // New event form
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState('Wedding');
  const [eventDate, setEventDate] = useState('');
  const [city, setCity] = useState('');
  const [venueName, setVenueName] = useState('');
  const [guestCount, setGuestCount] = useState(200);
  const [totalBudget, setTotalBudget] = useState(500000);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Per-plan checklist draft
  const [itemTitle, setItemTitle] = useState<Record<number, string>>({});
  const [itemCategory, setItemCategory] = useState<Record<number, string>>({});
  const [itemBudget, setItemBudget] = useState<Record<number, string>>({});

  // Per-plan active sub-tab & guest draft
  const [activeSubTab, setActiveSubTab] = useState<Record<number, 'checklist' | 'guests'>>({});
  const [guestName, setGuestName] = useState<Record<number, string>>({});
  const [guestEmail, setGuestEmail] = useState<Record<number, string>>({});
  const [guestParty, setGuestParty] = useState<Record<number, string>>({});
  const [guestTable, setGuestTable] = useState<Record<number, string>>({});
  const [guestDiet, setGuestDiet] = useState<Record<number, string>>({});

  const load = () => {
    setLoading(true);
    api
      .get<EventPlan[]>('/events')
      .then(setPlans)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/events', {
        title,
        event_type: eventType,
        event_date: eventDate || null,
        city: city || null,
        venue_name: venueName || null,
        guest_count: Number(guestCount),
        total_budget: Number(totalBudget),
        notes: notes || null,
      });
      notify('Celebration plan created!', 'success');
      setModalOpen(false);
      setTitle('');
      setNotes('');
      load();
    } catch (err: any) {
      notify(err.message || 'Could not create plan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddChecklist = async (e: React.FormEvent, planId: number) => {
    e.preventDefault();
    const t = (itemTitle[planId] || '').trim();
    if (t.length < 2) return;
    try {
      await api.post(`/events/${planId}/checklist`, {
        title: t,
        category_label: itemCategory[planId] || null,
        allocated_budget: Number(itemBudget[planId] || 0),
      });
      setItemTitle({ ...itemTitle, [planId]: '' });
      setItemCategory({ ...itemCategory, [planId]: '' });
      setItemBudget({ ...itemBudget, [planId]: '' });
      notify('Checklist task added.', 'success');
      load();
    } catch (err: any) {
      notify(err.message || 'Could not add task.', 'error');
    }
  };

  const toggleItem = async (planId: number, itemId: number) => {
    await api.patch(`/events/${planId}/checklist/${itemId}/toggle`);
    load();
  };

  const handleAddGuest = async (e: React.FormEvent, planId: number) => {
    e.preventDefault();
    const gName = (guestName[planId] || '').trim();
    if (gName.length < 2) return;
    try {
      await api.post(`/events/${planId}/guests`, {
        full_name: gName,
        email: guestEmail[planId]?.trim() || null,
        party_size: Number(guestParty[planId] || 1),
        rsvp_status: 'pending',
        table_label: guestTable[planId]?.trim() || null,
        dietary_note: guestDiet[planId]?.trim() || null,
      });
      setGuestName({ ...guestName, [planId]: '' });
      setGuestEmail({ ...guestEmail, [planId]: '' });
      setGuestParty({ ...guestParty, [planId]: '1' });
      setGuestTable({ ...guestTable, [planId]: '' });
      setGuestDiet({ ...guestDiet, [planId]: '' });
      notify('Guest added to RSVP roster.', 'success');
      load();
    } catch (err: any) {
      notify(err.message || 'Could not add guest.', 'error');
    }
  };

  const updateGuestRsvp = async (
    planId: number,
    guestId: number,
    rsvp_status: EventGuest['rsvp_status']
  ) => {
    try {
      await api.patch(`/events/${planId}/guests/${guestId}`, { rsvp_status });
      notify(`RSVP updated to ${rsvp_status}.`, 'success');
      load();
    } catch (err: any) {
      notify(err.message || 'Could not update RSVP.', 'error');
    }
  };

  const removeGuest = async (planId: number, guestId: number) => {
    await api.delete(`/events/${planId}/guests/${guestId}`);
    notify('Guest removed.', 'info');
    load();
  };

  const deleteItem = async (planId: number, itemId: number) => {
    await api.delete(`/events/${planId}/checklist/${itemId}`);
    notify('Checklist task removed.', 'info');
    load();
  };

  const handleDeletePlan = async () => {
    if (!deletePlanTarget) return;
    await api.delete(`/events/${deletePlanTarget.id}`);
    notify('Event plan deleted.', 'info');
    setDeletePlanTarget(null);
    load();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
            Celebration Workspace
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">
            Event Budget & Checklist Planner
          </h1>
          <p className="mt-1 text-sm text-charcoal-600">
            Organize milestones, allocate category budgets, and track checklist progress across your upcoming events.
          </p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="btn-primary text-xs">
          <Plus className="h-3.5 w-3.5" /> Create Event Plan
        </button>
      </div>

      {loading ? (
        <div className="h-56 animate-pulse rounded-2xl bg-ivory-200" />
      ) : plans.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-5 w-5" />}
          title="No event plans created yet"
          description="Create your first celebration blueprint to track vendor checklists and budget allocation."
          action={
            <button type="button" onClick={() => setModalOpen(true)} className="btn-primary text-xs">
              Create Event Plan
            </button>
          }
        />
      ) : (
        <div className="space-y-6">
          {plans.map((plan) => {
            const pct = plan.total_budget > 0 ? Math.min(100, Math.round((plan.allocated_total / plan.total_budget) * 100)) : 0;
            const completedCount = plan.checklist_items.filter((i) => i.is_completed).length;
            return (
              <div key={plan.id} className="luxury-card rounded-2xl p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ivory-200 pb-4">
                  <div>
                    <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-[11px] font-semibold text-gold-700">
                      {plan.event_type}
                    </span>
                    <h2 className="font-display mt-1 text-2xl font-bold text-charcoal">{plan.title}</h2>
                    <p className="text-xs text-charcoal-600">
                      {plan.event_date || 'Date flexible'} • {plan.city || 'City TBD'}
                      {plan.venue_name ? ` (${plan.venue_name})` : ''} • {plan.guest_count} guests
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right text-xs">
                      <span className="block text-charcoal-400">Allocated / Budget</span>
                      <span className="font-bold text-burgundy">
                        {formatCurrency(plan.allocated_total)} / {formatCurrency(plan.total_budget)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="no-print btn-secondary px-2.5 py-1.5 text-xs"
                      title="Print Event Brief"
                    >
                      <Printer className="h-3.5 w-3.5" /> Print Brief
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletePlanTarget(plan)}
                      className="no-print rounded-lg p-2 text-charcoal-400 hover:bg-burgundy-50 hover:text-burgundy"
                      title="Delete Event Plan"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-[11px] text-charcoal-600">
                    <span>Budget Utilization ({pct}%)</span>
                    <span>
                      Checklist: {completedCount} / {plan.checklist_items.length} done
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-ivory-200">
                    <div
                      className={`h-full transition-all ${pct > 95 ? 'bg-burgundy' : 'bg-forest'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {plan.total_budget > 0 && plan.allocated_total > plan.total_budget && (
                    <div
                      role="alert"
                      className="mt-2.5 flex items-center gap-2 rounded-lg border border-burgundy-200 bg-burgundy-50 px-3 py-2 text-xs text-burgundy"
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>
                        Budget overrun of{' '}
                        <strong>{formatCurrency(plan.allocated_total - plan.total_budget)}</strong> —
                        rebalance checklist allocations or increase total budget.
                      </span>
                    </div>
                  )}
                </div>

                {/* Sub-tabs: Checklist vs Guests & RSVP */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-b border-ivory-200 pb-2.5">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveSubTab({ ...activeSubTab, [plan.id]: 'checklist' })}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                        (activeSubTab[plan.id] || 'checklist') === 'checklist'
                          ? 'bg-burgundy text-ivory-50'
                          : 'border border-[#dfd2be] bg-ivory text-charcoal-600'
                      }`}
                    >
                      <CheckSquare className="h-3.5 w-3.5" /> Checklist ({plan.checklist_items.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSubTab({ ...activeSubTab, [plan.id]: 'guests' })}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                        activeSubTab[plan.id] === 'guests'
                          ? 'bg-burgundy text-ivory-50'
                          : 'border border-[#dfd2be] bg-ivory text-charcoal-600'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" /> Guests & RSVP ({plan.attending_guests_count ?? 0} attending)
                    </button>
                  </div>

                  {activeSubTab[plan.id] === 'guests' && (
                    <button
                      type="button"
                      onClick={() => api.downloadFile(`/events/${plan.id}/guests/export`, `event-${plan.id}-guests.csv`)}
                      className="btn-secondary px-2.5 py-1 text-[11px]"
                    >
                      <Download className="h-3 w-3" /> Export Guest CSV
                    </button>
                  )}
                </div>

                {(activeSubTab[plan.id] || 'checklist') === 'checklist' ? (
                  <>
                    {/* Checklist Items */}
                    <div className="mt-4 space-y-2">
                      {plan.checklist_items.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ivory-200 bg-ivory px-3.5 py-2.5 text-xs"
                        >
                          <button
                            type="button"
                            onClick={() => toggleItem(plan.id, item.id)}
                            className="flex items-center gap-2.5 text-left"
                          >
                            {item.is_completed ? (
                              <CheckSquare className="h-4 w-4 text-forest" />
                            ) : (
                              <Square className="h-4 w-4 text-charcoal-400" />
                            )}
                            <span className={item.is_completed ? 'line-through text-charcoal-400' : 'font-medium text-charcoal'}>
                              {item.title}
                            </span>
                            {item.category_label && (
                              <span className="rounded bg-ivory-200 px-2 py-0.5 text-[10px] text-charcoal-600">
                                {item.category_label}
                              </span>
                            )}
                          </button>
                          <div className="flex items-center gap-3">
                            <span className="font-semibold text-burgundy">{formatCurrency(item.allocated_budget)}</span>
                            <button
                              type="button"
                              onClick={() => deleteItem(plan.id, item.id)}
                              className="text-charcoal-400 hover:text-burgundy"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Quick Add Task */}
                    <form
                      onSubmit={(e) => handleAddChecklist(e, plan.id)}
                      className="mt-4 grid grid-cols-1 gap-2 border-t border-ivory-200 pt-3 sm:grid-cols-12"
                    >
                      <input
                        type="text"
                        required
                        value={itemTitle[plan.id] || ''}
                        onChange={(e) => setItemTitle({ ...itemTitle, [plan.id]: e.target.value })}
                        placeholder="Add milestone task (e.g. Confirm Sangeet DJ)..."
                        className="luxury-input text-xs sm:col-span-5"
                      />
                      <input
                        type="text"
                        value={itemCategory[plan.id] || ''}
                        onChange={(e) => setItemCategory({ ...itemCategory, [plan.id]: e.target.value })}
                        placeholder="Category (optional)"
                        className="luxury-input text-xs sm:col-span-3"
                      />
                      <input
                        type="number"
                        min={0}
                        value={itemBudget[plan.id] || ''}
                        onChange={(e) => setItemBudget({ ...itemBudget, [plan.id]: e.target.value })}
                        placeholder="Budget ₹"
                        className="luxury-input text-xs sm:col-span-2"
                      />
                      <button type="submit" className="btn-secondary text-xs sm:col-span-2">
                        <Plus className="h-3.5 w-3.5" /> Add Task
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="mt-4 space-y-3">
                    {(plan.guests || []).length === 0 ? (
                      <p className="rounded-xl border border-ivory-200 bg-ivory p-4 text-center text-xs text-charcoal-500">
                        No guests added yet. Invite your first guest party below.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {(plan.guests || []).map((g) => (
                          <div
                            key={g.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ivory-200 bg-ivory px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <span className="font-semibold text-charcoal">{g.full_name}</span>
                              <span className="ml-2 rounded bg-ivory-200 px-1.5 py-0.5 text-[10px] font-semibold text-burgundy">
                                Party of {g.party_size}
                              </span>
                              {g.table_label && (
                                <span className="ml-1.5 text-[11px] text-charcoal-500">• {g.table_label}</span>
                              )}
                              {g.dietary_note && (
                                <span className="ml-1.5 text-[11px] text-forest">• {g.dietary_note}</span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <select
                                aria-label={`RSVP status for ${g.full_name}`}
                                value={g.rsvp_status}
                                onChange={(e) =>
                                  updateGuestRsvp(
                                    plan.id,
                                    g.id,
                                    e.target.value as EventGuest['rsvp_status']
                                  )
                                }
                                className="luxury-input py-1 text-[11px]"
                              >
                                <option value="pending">Pending</option>
                                <option value="attending">Attending</option>
                                <option value="declined">Declined</option>
                              </select>
                              <button
                                type="button"
                                aria-label={`Remove ${g.full_name}`}
                                onClick={() => removeGuest(plan.id, g.id)}
                                className="text-charcoal-400 hover:text-burgundy"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <form
                      onSubmit={(e) => handleAddGuest(e, plan.id)}
                      className="grid grid-cols-1 gap-2 border-t border-ivory-200 pt-3 sm:grid-cols-12"
                    >
                      <input
                        type="text"
                        required
                        value={guestName[plan.id] || ''}
                        onChange={(e) => setGuestName({ ...guestName, [plan.id]: e.target.value })}
                        placeholder="Guest / Family Name *"
                        className="luxury-input text-xs sm:col-span-3"
                      />
                      <input
                        type="email"
                        value={guestEmail[plan.id] || ''}
                        onChange={(e) => setGuestEmail({ ...guestEmail, [plan.id]: e.target.value })}
                        placeholder="Email (optional)"
                        className="luxury-input text-xs sm:col-span-3"
                      />
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={guestParty[plan.id] || '1'}
                        onChange={(e) => setGuestParty({ ...guestParty, [plan.id]: e.target.value })}
                        placeholder="Seats"
                        className="luxury-input text-xs sm:col-span-1"
                      />
                      <input
                        type="text"
                        value={guestTable[plan.id] || ''}
                        onChange={(e) => setGuestTable({ ...guestTable, [plan.id]: e.target.value })}
                        placeholder="Table"
                        className="luxury-input text-xs sm:col-span-2"
                      />
                      <input
                        type="text"
                        value={guestDiet[plan.id] || ''}
                        onChange={(e) => setGuestDiet({ ...guestDiet, [plan.id]: e.target.value })}
                        placeholder="Dietary note"
                        className="luxury-input text-xs sm:col-span-1"
                      />
                      <button type="submit" className="btn-secondary text-xs sm:col-span-2">
                        <Plus className="h-3.5 w-3.5" /> Invite
                      </button>
                    </form>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create Event Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card w-full max-w-lg rounded-2xl p-6 shadow-elevated">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-charcoal">Create Event Plan</h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-5 w-5 text-charcoal-500" />
              </button>
            </div>
            <form onSubmit={handleCreatePlan} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-medium">Celebration Title *</label>
                <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="luxury-input" placeholder="e.g. Meera & Rohan Destination Wedding" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium">Event Type *</label>
                  <input type="text" required value={eventType} onChange={(e) => setEventType(e.target.value)} className="luxury-input" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Target Date</label>
                  <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="luxury-input" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">City</label>
                  <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="luxury-input" placeholder="Udaipur" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Venue</label>
                  <input type="text" value={venueName} onChange={(e) => setVenueName(e.target.value)} className="luxury-input" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Guests</label>
                  <input type="number" min={1} value={guestCount} onChange={(e) => setGuestCount(Number(e.target.value))} className="luxury-input" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Total Budget (INR) *</label>
                  <input type="number" min={0} required value={totalBudget} onChange={(e) => setTotalBudget(Number(e.target.value))} className="luxury-input" />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-medium">Notes</label>
                <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="luxury-input" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : 'Create Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deletePlanTarget)}
        title={`Delete "${deletePlanTarget?.title}"?`}
        message="This removes the celebration plan and its checklist tasks."
        confirmLabel="Delete Plan"
        danger
        onConfirm={handleDeletePlan}
        onCancel={() => setDeletePlanTarget(null)}
      />
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { Calendar, CheckSquare, Plus, Square, Trash2, X } from 'lucide-react';
import { api, formatCurrency } from '../api/client';
import { EventPlan } from '../types';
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
                      onClick={() => setDeletePlanTarget(plan)}
                      className="rounded-lg p-2 text-charcoal-400 hover:bg-burgundy-50 hover:text-burgundy"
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
                </div>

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

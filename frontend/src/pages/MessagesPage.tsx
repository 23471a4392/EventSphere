import React, { useEffect, useMemo, useState } from 'react';
import { MessageSquare, Search, Send, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { ChatMessage, Conversation } from '../types';
import { useAuth } from '../context/AuthContext';
import { EmptyState } from '../components/EmptyState';
import { useMarketplace } from '../context/MarketplaceContext';

const VENDOR_TEMPLATES = [
  {
    label: 'Confirm Date Available',
    text: 'Hello! Thank you for reaching out — your celebration date is currently open on our studio calendar. Would you like us to prepare an itemized quotation?',
  },
  {
    label: 'Request Venue & Guest Count',
    text: 'We would love to curate a custom proposal for you. Could you share your approximate guest count and celebration venue?',
  },
  {
    label: 'Quote Sent Notice',
    text: 'We have dispatched a tailored quotation to your Quotations inbox. Please let us know if you would like any optional add-ons adjusted!',
  },
];

const CUSTOMER_TEMPLATES = [
  {
    label: 'Check Date Availability',
    text: 'Hello! Could you confirm whether your team is available for our upcoming celebration and share your recommended package tier?',
  },
  {
    label: 'Request Custom Quote',
    text: 'Hi! We loved reviewing your portfolio. Could you prepare an itemized quote based on our guest count and venue location?',
  },
];

export function MessagesPage() {
  const { user } = useAuth();
  const { notify, lastChatMessage, wsConnected } = useMarketplace();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [threadSearch, setThreadSearch] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const templates = user?.role === 'vendor' ? VENDOR_TEMPLATES : CUSTOMER_TEMPLATES;
  const unreadTotal = useMemo(
    () => conversations.filter((c) => c.unread_count > 0).length,
    [conversations]
  );
  const filteredConversations = useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    return conversations.filter((c) => {
      if (unreadOnly && c.unread_count === 0) return false;
      if (!q) return true;
      return (
        c.subject.toLowerCase().includes(q) ||
        c.vendor_name.toLowerCase().includes(q) ||
        c.customer_name.toLowerCase().includes(q)
      );
    });
  }, [conversations, threadSearch, unreadOnly]);

  const loadConversations = () => {
    api
      .get<Conversation[]>('/conversations')
      .then((list) => {
        setConversations(list);
        if (list.length > 0 && !activeId) {
          setActiveId(list[0].id);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (!activeId) return;
    api.get<ChatMessage[]>(`/conversations/${activeId}/messages`).then((msgs) => {
      setMessages(msgs);
      setConversations((prev) =>
        prev.map((c) => (c.id === activeId ? { ...c, unread_count: 0 } : c))
      );
    });
  }, [activeId]);

  useEffect(() => {
    if (!lastChatMessage) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === lastChatMessage.conversation_id
          ? {
              ...c,
              last_message: lastChatMessage.content,
              unread_count: c.id === activeId ? 0 : c.unread_count + 1,
            }
          : c
      )
    );
    if (lastChatMessage.conversation_id === activeId) {
      setMessages((prev) =>
        prev.some((m) => m.id === lastChatMessage.id) ? prev : [...prev, lastChatMessage]
      );
    }
  }, [lastChatMessage, activeId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !draft.trim()) return;
    setSending(true);
    try {
      const msg = await api.post<ChatMessage>(`/conversations/${activeId}/messages`, {
        content: draft.trim(),
      });
      setMessages((prev) => [...prev, msg]);
      setDraft('');
      setConversations((prev) =>
        prev.map((c) => (c.id === activeId ? { ...c, last_message: msg.content } : c))
      );
    } catch (err: any) {
      notify(err.message || 'Could not send message.', 'error');
    } finally {
      setSending(false);
    }
  };

  const activeConv = conversations.find((c) => c.id === activeId);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2 border-b border-[#e4d7c3] pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
            Direct Concierge Messaging
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">Messages</h1>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${wsConnected ? 'bg-forest-100 text-forest-700' : 'bg-ivory-200 text-charcoal-500'}`}>
          <span className={`h-2 w-2 rounded-full ${wsConnected ? 'bg-forest' : 'bg-charcoal-400'}`} />
          {wsConnected ? 'Live Connected' : 'Standard Sync'}
        </span>
      </div>

      {loading ? (
        <div className="h-96 animate-pulse rounded-2xl bg-ivory-200" />
      ) : conversations.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-5 w-5" />}
          title="No conversations yet"
          description={
            user?.role === 'customer'
              ? 'Visit any vendor studio profile and click "Message Studio" to start a conversation.'
              : 'Customer inquiries will appear here automatically.'
          }
        />
      ) : (
        <div className="luxury-card grid min-h-[500px] grid-cols-1 overflow-hidden rounded-2xl md:grid-cols-12">
          {/* Threads */}
          <div className="border-b border-ivory-200 bg-ivory-50 md:col-span-4 md:border-b-0 md:border-r">
            <div className="border-b border-ivory-200 p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
                <input
                  type="search"
                  value={threadSearch}
                  onChange={(e) => setThreadSearch(e.target.value)}
                  placeholder="Filter conversations..."
                  className="luxury-input pl-8 py-1.5 text-xs"
                />
              </div>
              <div className="mt-2 flex gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setUnreadOnly(false)}
                  className={`rounded-full px-2.5 py-0.5 font-medium ${
                    !unreadOnly ? 'bg-burgundy text-ivory-50' : 'bg-ivory-200 text-charcoal-600'
                  }`}
                >
                  All ({conversations.length})
                </button>
                <button
                  type="button"
                  onClick={() => setUnreadOnly(true)}
                  className={`rounded-full px-2.5 py-0.5 font-medium ${
                    unreadOnly ? 'bg-burgundy text-ivory-50' : 'bg-ivory-200 text-charcoal-600'
                  }`}
                >
                  Unread Only ({unreadTotal})
                </button>
              </div>
            </div>
            <div className="divide-y divide-ivory-200">
              {filteredConversations.map((c) => {
                const label = user?.role === 'vendor' ? c.customer_name : c.vendor_name;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveId(c.id)}
                    className={`flex w-full items-start justify-between gap-2 p-3.5 text-left transition-colors ${
                      activeId === c.id ? 'bg-burgundy-50 border-l-4 border-burgundy' : 'hover:bg-ivory'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-charcoal">{label}</p>
                      <p className="truncate text-[11px] font-medium text-burgundy">{c.subject}</p>
                      {c.last_message && (
                        <p className="mt-0.5 truncate text-[11px] text-charcoal-500">{c.last_message}</p>
                      )}
                    </div>
                    {c.unread_count > 0 && (
                      <span className="rounded-full bg-burgundy px-2 py-0.5 text-[10px] font-bold text-ivory-50">
                        {c.unread_count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chat Pane */}
          <div className="flex flex-col md:col-span-8">
            {activeConv ? (
              <>
                <div className="border-b border-ivory-200 bg-ivory px-5 py-3">
                  <h2 className="font-display text-xl font-bold text-charcoal">
                    {user?.role === 'vendor' ? activeConv.customer_name : activeConv.vendor_name}
                  </h2>
                  <p className="text-xs text-charcoal-500">{activeConv.subject}</p>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-5 max-h-[380px]">
                  {messages.map((m) => {
                    const mine = m.sender_id === user?.id;
                    return (
                      <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-xs ${
                            mine
                              ? 'bg-burgundy text-ivory-50'
                              : 'border border-ivory-300 bg-ivory text-charcoal'
                          }`}
                        >
                          <p className="mb-0.5 text-[10px] opacity-75">
                            {m.sender_name} • {new Date(m.created_at).toLocaleString()}
                          </p>
                          <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 border-t border-ivory-200 bg-ivory px-3 py-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-burgundy">
                    <Sparkles className="h-3 w-3" /> Quick Reply:
                  </span>
                  {templates.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => setDraft(tpl.text)}
                      className="rounded-full border border-[#dfd2be] bg-ivory-50 px-2.5 py-0.5 text-[11px] font-medium text-charcoal-700 hover:border-burgundy hover:text-burgundy"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSend} className="space-y-1.5 border-t border-ivory-200 bg-ivory-50 p-3">
                  <div className="flex gap-2">
                    <textarea
                      rows={2}
                      required
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && draft.trim() && !sending) {
                          e.preventDefault();
                          e.currentTarget.form?.requestSubmit();
                        }
                      }}
                      placeholder="Type a message..."
                      className="luxury-input flex-1 resize-none"
                    />
                    <button type="submit" disabled={sending} className="btn-primary self-end px-4">
                      <Send className="h-4 w-4" /> Send
                    </button>
                  </div>
                  <p className="text-[10px] text-charcoal-400">Tip: Press Ctrl+Enter to send immediately.</p>
                </form>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center text-xs text-charcoal-400">
                Select a conversation to read messages.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

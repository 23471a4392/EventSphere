import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CalendarCheck,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

interface FaqItem {
  id: string;
  topic: 'Bookings' | 'Quotations & Payments' | 'Vendors & Studios' | 'Account & Security';
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    topic: 'Bookings',
    question: 'How does double-booking protection work on EventSphere?',
    answer:
      'Once a vendor confirms a booking request, the event date is automatically locked on their availability calendar. Other customers attempting to book or reschedule onto that locked date receive an immediate conflict alert.',
  },
  {
    id: 'faq-2',
    topic: 'Bookings',
    question: 'Can I reschedule an active booking without cancelling?',
    answer:
      'Yes. Open My Bookings, click Reschedule on any Requested, Quotation Sent, or Confirmed reservation, pick a future date, and EventSphere automatically checks availability and relocates any confirmed date lock.',
  },
  {
    id: 'faq-3',
    topic: 'Bookings',
    question: 'What is the standard cancellation notice policy?',
    answer:
      'Platform administrators configure the free-notice cutoff window (7 days by default). Same-day confirmed events cannot be self-cancelled online and require administrator assistance.',
  },
  {
    id: 'faq-4',
    topic: 'Quotations & Payments',
    question: 'Do quotation acceptance and payment buttons process real money?',
    answer:
      'No. EventSphere runs 100% locally with SQLite persistence. Deposit and full-payment actions record local demo payment simulations for testing invoice flows and milestone status tracking without external payment gateways.',
  },
  {
    id: 'faq-5',
    topic: 'Quotations & Payments',
    question: 'Can I download official booking summaries or add events to my calendar?',
    answer:
      'Yes. Every booking supports itemized PDF summary downloads and iCalendar (.ics) exports compatible with Google Calendar, Outlook, and Apple Calendar.',
  },
  {
    id: 'faq-6',
    topic: 'Vendors & Studios',
    question: 'How are Verified Studios approved on EventSphere?',
    answer:
      'Every newly registered studio enters an administrator review queue where credentials, portfolios, pricing clarity, and service categories are verified before earning a Verified badge.',
  },
  {
    id: 'faq-7',
    topic: 'Vendors & Studios',
    question: 'How can I compare multiple studios side by side?',
    answer:
      'Click "+ Compare" on up to three vendor cards across Explore Vendors or Category pages, then visit Vendor Comparison to review starting prices, guest capacities, response times, and ratings side by side.',
  },
  {
    id: 'faq-8',
    topic: 'Account & Security',
    question: 'How do notifications and real-time messaging work?',
    answer:
      'EventSphere uses JWT-authenticated WebSocket channels alongside persistent notifications and customer-vendor chat threads. You can customize which alerts appear in your Profile & Security Settings.',
  },
];

const TOPICS = ['All', 'Bookings', 'Quotations & Payments', 'Vendors & Studios', 'Account & Security'] as const;

export function HelpCenterPage() {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<(typeof TOPICS)[number]>('All');
  const [openId, setOpenId] = useState<string>(FAQS[0].id);

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQS.filter((item) => {
      if (topic !== 'All' && item.topic !== topic) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q)
      );
    });
  }, [query, topic]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-8 border-b border-[#e4d7c3] pb-6 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-300 bg-gold-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-burgundy">
          <Sparkles className="h-3.5 w-3.5" /> EventSphere Concierge Guide
        </span>
        <h1 className="font-display mt-3 text-4xl font-bold text-charcoal">
          Celebration Planning & Platform FAQ
        </h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-charcoal-600">
          Clear guidance on studio verification, quotations, calendar locking, rescheduling, and local demo billing.
        </p>

        <div className="relative mx-auto mt-5 max-w-xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search questions about bookings, PDFs, rescheduling, vendors..."
            className="luxury-input pl-10 text-sm"
          />
        </div>
      </div>

      {/* Topic Pills */}
      <div className="mb-6 flex flex-wrap justify-center gap-2">
        {TOPICS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTopic(t)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              topic === t
                ? 'bg-burgundy text-ivory-50'
                : 'border border-[#dfd2be] bg-ivory-50 text-charcoal-700 hover:border-burgundy'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Highlights */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="luxury-card rounded-xl p-4">
          <CalendarCheck className="h-5 w-5 text-burgundy" />
          <h2 className="font-display mt-2 text-lg font-bold text-charcoal">Date Lock Guarantee</h2>
          <p className="mt-1 text-xs text-charcoal-600">
            Confirmed dates automatically block competing inquiries and move seamlessly if rescheduled.
          </p>
        </div>
        <div className="luxury-card rounded-xl p-4">
          <CreditCard className="h-5 w-5 text-forest" />
          <h2 className="font-display mt-2 text-lg font-bold text-charcoal">Transparent Quotations</h2>
          <p className="mt-1 text-xs text-charcoal-600">
            Compare itemized proposals with tax, discount, PDF exports, and one-click booking conversion.
          </p>
        </div>
        <div className="luxury-card rounded-xl p-4">
          <ShieldCheck className="h-5 w-5 text-gold-700" />
          <h2 className="font-display mt-2 text-lg font-bold text-charcoal">Curated Studios</h2>
          <p className="mt-1 text-xs text-charcoal-600">
            Every verified studio passes portfolio review, capacity checks, and moderation governance.
          </p>
        </div>
      </div>

      {/* FAQ Accordion */}
      <div className="space-y-3">
        {filteredFaqs.length === 0 ? (
          <div className="luxury-card rounded-2xl p-8 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-burgundy/60" />
            <h3 className="font-display mt-2 text-xl font-bold text-charcoal">No matching answers</h3>
            <p className="mt-1 text-xs text-charcoal-500">Try clearing the filter or searching a broader keyword.</p>
          </div>
        ) : (
          filteredFaqs.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id} className="luxury-card overflow-hidden rounded-xl">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? '' : item.id)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-burgundy">
                      {item.topic}
                    </span>
                    <h3 className="font-display text-lg font-bold text-charcoal">{item.question}</h3>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-burgundy" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-charcoal-400" />
                  )}
                </button>
                {isOpen && (
                  <div className="border-t border-ivory-200 bg-ivory/60 px-5 py-3.5 text-sm leading-relaxed text-charcoal-600">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gold-300 bg-gold-50 p-5">
        <div>
          <h3 className="font-display text-xl font-bold text-charcoal">Ready to shortlist your celebration team?</h3>
          <p className="text-xs text-charcoal-600">Browse verified studios across 15 curated event categories.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/vendors" className="btn-primary text-xs">Explore Vendors</Link>
          <Link to="/compare" className="btn-secondary text-xs">Compare Studios</Link>
        </div>
      </div>
    </div>
  );
}

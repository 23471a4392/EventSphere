export type UserRole = 'customer' | 'vendor' | 'admin';

export interface UserSummary {
  id: number;
  email: string;
  full_name: string;
  phone?: string | null;
  role: UserRole;
  is_active: boolean;
  is_suspended: boolean;
  suspension_reason?: string | null;
  created_at: string;
}

export interface CustomerProfile {
  id: number;
  city?: string | null;
  state?: string | null;
  preferred_event_types: string[];
  default_budget?: number | null;
  bio?: string | null;
  avatar_url?: string | null;
  notification_preferences: Record<string, boolean>;
  recently_viewed_vendor_ids: number[];
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  icon_name: string;
  cover_image_url?: string | null;
  display_order: number;
  is_active: boolean;
  vendor_count: number;
}

export interface Service {
  id: number;
  vendor_id: number;
  category_id?: number | null;
  name: string;
  description?: string | null;
  base_price: number;
  price_unit: string;
  is_active: boolean;
}

export interface ServicePackage {
  id: number;
  vendor_id: number;
  service_id?: number | null;
  name: string;
  description?: string | null;
  price: number;
  duration_hours?: number | null;
  deliverables: string[];
  max_guests?: number | null;
  is_popular: boolean;
  is_active: boolean;
}

export interface PortfolioImage {
  id: number;
  vendor_id: number;
  title: string;
  caption?: string | null;
  image_url: string;
  event_type?: string | null;
  is_cover: boolean;
  display_order: number;
  created_at: string;
}

export interface AvailabilityEntry {
  id: number;
  vendor_id: number;
  date: string;
  status: 'available' | 'blocked' | 'booked';
  note?: string | null;
  booking_id?: number | null;
}

export interface Review {
  id: number;
  vendor_id: number;
  customer_id: number;
  customer_name: string;
  booking_id: number;
  rating: number;
  title?: string | null;
  comment: string;
  vendor_reply?: string | null;
  vendor_replied_at?: string | null;
  is_hidden: boolean;
  is_reported: boolean;
  created_at: string;
}

export interface VendorCard {
  id: number;
  user_id: number;
  business_name: string;
  slug: string;
  tagline?: string | null;
  city: string;
  state?: string | null;
  years_experience: number;
  starting_price: number;
  max_capacity?: number | null;
  approval_status: 'pending' | 'approved' | 'rejected' | 'suspended';
  is_verified: boolean;
  is_featured: boolean;
  average_rating: number;
  review_count: number;
  response_time_hours: number;
  cover_image_url?: string | null;
  is_sample_data: boolean;
  categories: Category[];
}

export interface VendorDetail extends VendorCard {
  description?: string | null;
  address?: string | null;
  website?: string | null;
  instagram?: string | null;
  rejection_reason?: string | null;
  owner_name: string;
  owner_email: string;
  owner_phone?: string | null;
  services: Service[];
  packages: ServicePackage[];
  portfolio_images: PortfolioImage[];
  availability: AvailabilityEntry[];
  reviews: Review[];
}

export type BookingStatus =
  | 'Requested'
  | 'Under Review'
  | 'Quotation Sent'
  | 'Confirmed'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled'
  | 'Rejected';

export interface BookingItem {
  id: number;
  title: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface Booking {
  id: number;
  booking_code: string;
  customer_id: number;
  customer_name: string;
  customer_email: string;
  customer_phone?: string | null;
  vendor_id: number;
  vendor_name: string;
  vendor_city: string;
  vendor_cover_image?: string | null;
  package_id?: number | null;
  package_name?: string | null;
  event_type: string;
  event_date: string;
  event_location: string;
  guest_count: number;
  required_services: string[];
  additional_requirements?: string | null;
  budget: number;
  quoted_amount?: number | null;
  total_amount: number;
  status: BookingStatus;
  cancellation_reason?: string | null;
  rejection_reason?: string | null;
  payment_simulation_status: 'unpaid' | 'deposit_simulated' | 'paid_simulated';
  status_history: Array<{
    status: string;
    actor_role: string;
    note: string;
    timestamp: string;
  }>;
  is_sample_data: boolean;
  has_review: boolean;
  items: BookingItem[];
  created_at: string;
  updated_at: string;
}

export interface QuotationItem {
  id: number;
  item_name: string;
  description?: string | null;
  item_type: 'service' | 'optional';
  quantity: number;
  unit_price: number;
  total_price: number;
  is_selected: boolean;
}

export interface Quotation {
  id: number;
  quotation_code: string;
  booking_id?: number | null;
  customer_id: number;
  customer_name: string;
  vendor_id: number;
  vendor_name: string;
  vendor_city: string;
  title: string;
  event_type: string;
  event_date?: string | null;
  event_location?: string | null;
  guest_count?: number | null;
  notes?: string | null;
  subtotal: number;
  discount_amount: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  expiry_date?: string | null;
  status: 'Draft' | 'Sent' | 'Accepted' | 'Declined' | 'Expired';
  customer_response_note?: string | null;
  is_sample_data: boolean;
  items: QuotationItem[];
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: number;
  customer_id: number;
  customer_name: string;
  vendor_id: number;
  vendor_name: string;
  vendor_cover_image?: string | null;
  booking_id?: number | null;
  subject: string;
  last_message_at: string;
  unread_count: number;
  last_message?: string | null;
}

export interface ChatMessage {
  id: number;
  conversation_id: number;
  sender_id: number;
  sender_name: string;
  sender_role: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface AppNotification {
  id: number;
  user_id: number;
  title: string;
  message: string;
  type: string;
  link_url?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface EventChecklistItem {
  id: number;
  event_plan_id: number;
  title: string;
  category_label?: string | null;
  allocated_budget: number;
  due_date?: string | null;
  is_completed: boolean;
  created_at: string;
}

export interface EventGuest {
  id: number;
  event_plan_id: number;
  full_name: string;
  email?: string | null;
  phone?: string | null;
  party_size: number;
  rsvp_status: 'pending' | 'attending' | 'declined';
  dietary_note?: string | null;
  table_label?: string | null;
  created_at: string;
}

export interface EventPlan {
  id: number;
  customer_id: number;
  title: string;
  event_type: string;
  event_date?: string | null;
  city?: string | null;
  venue_name?: string | null;
  guest_count: number;
  total_budget: number;
  allocated_total: number;
  attending_guests_count?: number;
  notes?: string | null;
  checklist_items: EventChecklistItem[];
  guests?: EventGuest[];
  created_at: string;
  updated_at: string;
}

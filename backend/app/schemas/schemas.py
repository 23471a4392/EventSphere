from datetime import date, datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------- Auth & Users ----------
class CustomerRegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=100)
    full_name: str = Field(min_length=2, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=30)
    city: Optional[str] = Field(default=None, max_length=100)


class VendorRegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=100)
    full_name: str = Field(min_length=2, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=30)
    business_name: str = Field(min_length=2, max_length=180)
    tagline: Optional[str] = Field(default=None, max_length=240)
    description: Optional[str] = None
    city: str = Field(min_length=2, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    years_experience: int = Field(default=1, ge=0, le=80)
    starting_price: float = Field(default=25000, ge=0)
    category_ids: List[int] = Field(default_factory=list)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=6, max_length=100)


class CustomerProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=30)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    preferred_event_types: Optional[List[str]] = None
    default_budget: Optional[float] = Field(default=None, ge=0)
    bio: Optional[str] = None
    notification_preferences: Optional[Dict[str, bool]] = None


class UserSummary(ORMModel):
    id: int
    email: str
    full_name: str
    phone: Optional[str] = None
    role: str
    is_active: bool
    is_suspended: bool
    suspension_reason: Optional[str] = None
    created_at: datetime


class CustomerProfileOut(ORMModel):
    id: int
    city: Optional[str] = None
    state: Optional[str] = None
    preferred_event_types: List[str] = []
    default_budget: Optional[float] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    notification_preferences: Dict[str, bool] = {}
    recently_viewed_vendor_ids: List[int] = []


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserSummary


# ---------- Categories ----------
class CategoryCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    slug: Optional[str] = None
    description: Optional[str] = None
    icon_name: str = "Sparkles"
    display_order: int = 0
    is_active: bool = True


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    description: Optional[str] = None
    icon_name: Optional[str] = None
    display_order: Optional[int] = None
    is_active: Optional[bool] = None


class CategoryOut(ORMModel):
    id: int
    name: str
    slug: str
    description: Optional[str] = None
    icon_name: str
    cover_image_url: Optional[str] = None
    display_order: int
    is_active: bool
    vendor_count: int = 0


# ---------- Vendor, Services, Packages, Portfolio, Availability ----------
class ServiceIn(BaseModel):
    category_id: Optional[int] = None
    name: str = Field(min_length=2, max_length=160)
    description: Optional[str] = None
    base_price: float = Field(ge=0)
    price_unit: str = Field(default="per_event")
    is_active: bool = True


class ServiceOut(ORMModel):
    id: int
    vendor_id: int
    category_id: Optional[int] = None
    name: str
    description: Optional[str] = None
    base_price: float
    price_unit: str
    is_active: bool


class PackageIn(BaseModel):
    service_id: Optional[int] = None
    name: str = Field(min_length=2, max_length=160)
    description: Optional[str] = None
    price: float = Field(ge=0)
    duration_hours: Optional[int] = Field(default=None, ge=1)
    deliverables: List[str] = Field(default_factory=list)
    max_guests: Optional[int] = Field(default=None, ge=1)
    is_popular: bool = False
    is_active: bool = True


class PackageOut(ORMModel):
    id: int
    vendor_id: int
    service_id: Optional[int] = None
    name: str
    description: Optional[str] = None
    price: float
    duration_hours: Optional[int] = None
    deliverables: List[str] = []
    max_guests: Optional[int] = None
    is_popular: bool
    is_active: bool


class PortfolioImageOut(ORMModel):
    id: int
    vendor_id: int
    title: str
    caption: Optional[str] = None
    image_url: str
    event_type: Optional[str] = None
    is_cover: bool
    display_order: int
    created_at: datetime


class PortfolioImageUpdateIn(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=180)
    caption: Optional[str] = Field(default=None, max_length=400)
    event_type: Optional[str] = Field(default=None, max_length=100)
    display_order: Optional[int] = Field(default=None, ge=0, le=9999)


class AvailabilityIn(BaseModel):
    date: date
    status: str = Field(pattern="^(available|blocked)$")
    note: Optional[str] = Field(default=None, max_length=250)


class AvailabilityRangeIn(BaseModel):
    start_date: date
    end_date: date
    status: str = Field(pattern="^(available|blocked)$")
    note: Optional[str] = None


class AvailabilityOut(ORMModel):
    id: int
    vendor_id: int
    date: date
    status: str
    note: Optional[str] = None
    booking_id: Optional[int] = None


class VendorProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=30)
    business_name: Optional[str] = Field(default=None, min_length=2, max_length=180)
    tagline: Optional[str] = Field(default=None, max_length=240)
    description: Optional[str] = None
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    address: Optional[str] = Field(default=None, max_length=300)
    years_experience: Optional[int] = Field(default=None, ge=0, le=80)
    starting_price: Optional[float] = Field(default=None, ge=0)
    max_capacity: Optional[int] = Field(default=None, ge=1)
    response_time_hours: Optional[int] = Field(default=None, ge=1, le=72)
    website: Optional[str] = None
    instagram: Optional[str] = None
    category_ids: Optional[List[int]] = None


class VendorCardOut(ORMModel):
    id: int
    user_id: int
    business_name: str
    slug: str
    tagline: Optional[str] = None
    city: str
    state: Optional[str] = None
    years_experience: int
    starting_price: float
    max_capacity: Optional[int] = None
    approval_status: str
    is_verified: bool
    is_featured: bool
    average_rating: float
    review_count: int
    response_time_hours: int
    cover_image_url: Optional[str] = None
    is_sample_data: bool
    categories: List[CategoryOut] = []


class ReviewOut(ORMModel):
    id: int
    vendor_id: int
    customer_id: int
    customer_name: str = ""
    booking_id: int
    rating: int
    title: Optional[str] = None
    comment: str
    vendor_reply: Optional[str] = None
    vendor_replied_at: Optional[datetime] = None
    is_hidden: bool
    is_reported: bool
    created_at: datetime


class VendorDetailOut(VendorCardOut):
    description: Optional[str] = None
    address: Optional[str] = None
    website: Optional[str] = None
    instagram: Optional[str] = None
    rejection_reason: Optional[str] = None
    owner_name: str = ""
    owner_email: str = ""
    owner_phone: Optional[str] = None
    services: List[ServiceOut] = []
    packages: List[PackageOut] = []
    portfolio_images: List[PortfolioImageOut] = []
    availability: List[AvailabilityOut] = []
    reviews: List[ReviewOut] = []


# ---------- Bookings ----------
class BookingCreate(BaseModel):
    vendor_id: int
    package_id: Optional[int] = None
    event_type: str = Field(min_length=2, max_length=100)
    event_date: date
    event_location: str = Field(min_length=2, max_length=250)
    guest_count: int = Field(ge=1, le=20000)
    required_services: List[str] = Field(default_factory=list)
    additional_requirements: Optional[str] = None
    budget: float = Field(ge=0)


class BookingStatusUpdate(BaseModel):
    status: str
    note: Optional[str] = None
    rejection_reason: Optional[str] = None


class BookingCancelRequest(BaseModel):
    reason: str = Field(min_length=3, max_length=500)


class BookingRescheduleRequest(BaseModel):
    new_event_date: date
    reason: Optional[str] = Field(default=None, max_length=400)


class BookingNoteIn(BaseModel):
    note: str = Field(min_length=2, max_length=600)


class BookingPaymentSimRequest(BaseModel):
    payment_type: str = Field(pattern="^(deposit_simulated|paid_simulated)$")


class BookingItemOut(ORMModel):
    id: int
    title: str
    quantity: int
    unit_price: float
    total_price: float


class BookingOut(ORMModel):
    id: int
    booking_code: str
    customer_id: int
    customer_name: str = ""
    customer_email: str = ""
    customer_phone: Optional[str] = None
    vendor_id: int
    vendor_name: str = ""
    vendor_city: str = ""
    vendor_cover_image: Optional[str] = None
    package_id: Optional[int] = None
    package_name: Optional[str] = None
    event_type: str
    event_date: date
    event_location: str
    guest_count: int
    required_services: List[str] = []
    additional_requirements: Optional[str] = None
    budget: float
    quoted_amount: Optional[float] = None
    total_amount: float
    status: str
    cancellation_reason: Optional[str] = None
    rejection_reason: Optional[str] = None
    payment_simulation_status: str
    status_history: List[Dict[str, Any]] = []
    is_sample_data: bool
    has_review: bool = False
    items: List[BookingItemOut] = []
    created_at: datetime
    updated_at: datetime


# ---------- Quotations ----------
class QuotationItemIn(BaseModel):
    item_name: str = Field(min_length=1, max_length=180)
    description: Optional[str] = None
    item_type: str = Field(default="service", pattern="^(service|optional)$")
    quantity: int = Field(default=1, ge=1)
    unit_price: float = Field(ge=0)
    is_selected: bool = True


class QuotationItemOut(ORMModel):
    id: int
    item_name: str
    description: Optional[str] = None
    item_type: str
    quantity: int
    unit_price: float
    total_price: float
    is_selected: bool


class QuotationRequestFromCustomer(BaseModel):
    vendor_id: int
    booking_id: Optional[int] = None
    event_type: str = Field(min_length=2, max_length=100)
    event_date: Optional[date] = None
    event_location: Optional[str] = None
    guest_count: Optional[int] = Field(default=100, ge=1)
    notes: str = Field(min_length=5, max_length=2000)


class QuotationCreateByVendor(BaseModel):
    booking_id: Optional[int] = None
    customer_id: int
    title: str = Field(min_length=3, max_length=200)
    event_type: str = Field(min_length=2, max_length=100)
    event_date: Optional[date] = None
    event_location: Optional[str] = None
    guest_count: Optional[int] = Field(default=100, ge=1)
    notes: Optional[str] = None
    discount_amount: float = Field(default=0.0, ge=0)
    tax_rate: float = Field(default=18.0, ge=0, le=50)
    expiry_date: Optional[date] = None
    status: str = Field(default="Sent", pattern="^(Draft|Sent)$")
    items: List[QuotationItemIn] = Field(min_length=1)


class QuotationCustomerResponse(BaseModel):
    action: str = Field(pattern="^(accept|decline)$")
    selected_optional_item_ids: List[int] = Field(default_factory=list)
    note: Optional[str] = None


class QuotationOut(ORMModel):
    id: int
    quotation_code: str
    booking_id: Optional[int] = None
    customer_id: int
    customer_name: str = ""
    vendor_id: int
    vendor_name: str = ""
    vendor_city: str = ""
    title: str
    event_type: str
    event_date: Optional[date] = None
    event_location: Optional[str] = None
    guest_count: Optional[int] = None
    notes: Optional[str] = None
    subtotal: float
    discount_amount: float
    tax_rate: float
    tax_amount: float
    total_amount: float
    expiry_date: Optional[date] = None
    status: str
    customer_response_note: Optional[str] = None
    is_sample_data: bool
    items: List[QuotationItemOut] = []
    created_at: datetime
    updated_at: datetime


class QuotationExtendIn(BaseModel):
    new_expiry_date: date
    note: Optional[str] = Field(default=None, max_length=500)


# ---------- Reviews, Messages, Notifications, Reports, Admin ----------
class ReviewCreate(BaseModel):
    booking_id: int
    rating: int = Field(ge=1, le=5)
    title: Optional[str] = Field(default=None, max_length=160)
    comment: str = Field(min_length=5, max_length=2000)


class ReviewReplyIn(BaseModel):
    reply: str = Field(min_length=2, max_length=1500)


class MessageCreate(BaseModel):
    content: str = Field(min_length=1, max_length=3000)


class ConversationCreate(BaseModel):
    vendor_id: int
    booking_id: Optional[int] = None
    subject: str = Field(default="Service Inquiry", min_length=2, max_length=200)
    initial_message: str = Field(min_length=1, max_length=3000)


class MessageOut(ORMModel):
    id: int
    conversation_id: int
    sender_id: int
    sender_name: str = ""
    sender_role: str = ""
    content: str
    is_read: bool
    created_at: datetime


class ConversationOut(ORMModel):
    id: int
    customer_id: int
    customer_name: str = ""
    vendor_id: int
    vendor_name: str = ""
    vendor_cover_image: Optional[str] = None
    booking_id: Optional[int] = None
    subject: str
    last_message_at: datetime
    unread_count: int = 0
    last_message: Optional[str] = None


class NotificationOut(ORMModel):
    id: int
    user_id: int
    title: str
    message: str
    type: str
    link_url: Optional[str] = None
    is_read: bool
    created_at: datetime


class ReportCreate(BaseModel):
    target_type: str = Field(pattern="^(vendor|review|user)$")
    target_id: int
    reason: str = Field(min_length=3, max_length=160)
    details: Optional[str] = None


class ReportResolve(BaseModel):
    status: str = Field(pattern="^(reviewed|resolved|dismissed)$")
    admin_notes: Optional[str] = None
    hide_target_review: bool = False


class ReportOut(ORMModel):
    id: int
    reporter_id: int
    reporter_name: str = ""
    target_type: str
    target_id: int
    reason: str
    details: Optional[str] = None
    status: str
    admin_notes: Optional[str] = None
    created_at: datetime


class VendorApprovalIn(BaseModel):
    approval_status: str = Field(pattern="^(approved|rejected|suspended)$")
    reason: Optional[str] = None
    is_verified: Optional[bool] = None
    is_featured: Optional[bool] = None


class UserSuspendIn(BaseModel):
    is_suspended: bool
    reason: Optional[str] = None


class PlatformSettingsUpdate(BaseModel):
    settings: Dict[str, str]


# ---------- Event Planner ----------
class EventChecklistItemIn(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    category_label: Optional[str] = Field(default=None, max_length=100)
    allocated_budget: float = Field(default=0.0, ge=0)
    due_date: Optional[date] = None


class EventChecklistItemOut(ORMModel):
    id: int
    event_plan_id: int
    title: str
    category_label: Optional[str] = None
    allocated_budget: float
    due_date: Optional[date] = None
    is_completed: bool
    created_at: datetime


class EventPlanIn(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    event_type: str = Field(min_length=2, max_length=100)
    event_date: Optional[date] = None
    city: Optional[str] = Field(default=None, max_length=100)
    venue_name: Optional[str] = Field(default=None, max_length=200)
    guest_count: int = Field(default=150, ge=1, le=20000)
    total_budget: float = Field(default=0.0, ge=0)
    notes: Optional[str] = None


class EventGuestIn(BaseModel):
    full_name: str = Field(min_length=2, max_length=160)
    email: Optional[str] = Field(default=None, max_length=180)
    phone: Optional[str] = Field(default=None, max_length=40)
    party_size: int = Field(default=1, ge=1, le=20)
    rsvp_status: str = Field(default="pending", pattern="^(pending|attending|declined)$")
    dietary_note: Optional[str] = Field(default=None, max_length=200)
    table_label: Optional[str] = Field(default=None, max_length=60)


class EventGuestUpdateIn(BaseModel):
    rsvp_status: Optional[str] = Field(default=None, pattern="^(pending|attending|declined)$")
    party_size: Optional[int] = Field(default=None, ge=1, le=20)
    dietary_note: Optional[str] = Field(default=None, max_length=200)
    table_label: Optional[str] = Field(default=None, max_length=60)


class EventGuestOut(ORMModel):
    id: int
    event_plan_id: int
    full_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    party_size: int
    rsvp_status: str
    dietary_note: Optional[str] = None
    table_label: Optional[str] = None
    created_at: datetime


class EventPlanOut(ORMModel):
    id: int
    customer_id: int
    title: str
    event_type: str
    event_date: Optional[date] = None
    city: Optional[str] = None
    venue_name: Optional[str] = None
    guest_count: int
    total_budget: float
    allocated_total: float = 0.0
    attending_guests_count: int = 0
    notes: Optional[str] = None
    checklist_items: List[EventChecklistItemOut] = []
    guests: List[EventGuestOut] = []
    created_at: datetime
    updated_at: datetime

from datetime import datetime, date, timezone
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Table,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from app.core.database import Base


def utcnow():
    return datetime.now(timezone.utc)


# Association table for Vendor <-> VendorCategory (many-to-many)
vendor_category_links = Table(
    "vendor_category_links",
    Base.metadata,
    Column("vendor_id", Integer, ForeignKey("vendor_profiles.id", ondelete="CASCADE"), primary_key=True),
    Column("category_id", Integer, ForeignKey("vendor_categories.id", ondelete="CASCADE"), primary_key=True),
)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(150), nullable=False)
    phone = Column(String(30), nullable=True)
    role = Column(String(20), nullable=False, default="customer", index=True)  # customer | vendor | admin
    is_active = Column(Boolean, nullable=False, default=True)
    is_suspended = Column(Boolean, nullable=False, default=False)
    suspension_reason = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    __table_args__ = (
        CheckConstraint("role IN ('customer', 'vendor', 'admin')", name="ck_users_role"),
    )

    customer_profile = relationship(
        "CustomerProfile", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    vendor_profile = relationship(
        "VendorProfile", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    notifications = relationship(
        "Notification", back_populates="user", cascade="all, delete-orphan"
    )
    favorites = relationship(
        "Favorite", back_populates="customer", cascade="all, delete-orphan"
    )
    customer_bookings = relationship(
        "Booking",
        back_populates="customer",
        foreign_keys="Booking.customer_id",
        cascade="all, delete-orphan",
    )
    customer_quotations = relationship(
        "Quotation",
        back_populates="customer",
        foreign_keys="Quotation.customer_id",
        cascade="all, delete-orphan",
    )
    reviews_written = relationship(
        "Review",
        back_populates="customer",
        foreign_keys="Review.customer_id",
        cascade="all, delete-orphan",
    )


class CustomerProfile(Base):
    __tablename__ = "customer_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    city = Column(String(100), nullable=True)
    state = Column(String(100), nullable=True)
    preferred_event_types = Column(JSON, nullable=False, default=list)
    default_budget = Column(Float, nullable=True)
    bio = Column(Text, nullable=True)
    avatar_url = Column(String(500), nullable=True)
    notification_preferences = Column(
        JSON,
        nullable=False,
        default=lambda: {"booking_updates": True, "quotation_alerts": True, "messages": True, "promotions": False},
    )
    recently_viewed_vendor_ids = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="customer_profile")


class VendorCategory(Base):
    __tablename__ = "vendor_categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), unique=True, nullable=False, index=True)
    slug = Column(String(140), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)
    icon_name = Column(String(60), nullable=False, default="Sparkles")
    cover_image_url = Column(String(500), nullable=True)
    display_order = Column(Integer, nullable=False, default=0)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    vendors = relationship(
        "VendorProfile", secondary=vendor_category_links, back_populates="categories"
    )
    services = relationship("Service", back_populates="category")


class VendorProfile(Base):
    __tablename__ = "vendor_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    business_name = Column(String(180), nullable=False, index=True)
    slug = Column(String(200), unique=True, nullable=False, index=True)
    tagline = Column(String(240), nullable=True)
    description = Column(Text, nullable=True)
    city = Column(String(100), nullable=False, index=True)
    state = Column(String(100), nullable=True)
    address = Column(String(300), nullable=True)
    years_experience = Column(Integer, nullable=False, default=1)
    starting_price = Column(Float, nullable=False, default=0.0, index=True)
    max_capacity = Column(Integer, nullable=True)
    approval_status = Column(String(20), nullable=False, default="pending", index=True)  # pending|approved|rejected|suspended
    rejection_reason = Column(Text, nullable=True)
    is_verified = Column(Boolean, nullable=False, default=False, index=True)
    is_featured = Column(Boolean, nullable=False, default=False, index=True)
    average_rating = Column(Float, nullable=False, default=0.0, index=True)
    review_count = Column(Integer, nullable=False, default=0)
    response_time_hours = Column(Integer, nullable=False, default=4)
    website = Column(String(300), nullable=True)
    instagram = Column(String(150), nullable=True)
    cover_image_url = Column(String(500), nullable=True)
    is_sample_data = Column(Boolean, nullable=False, default=False, index=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    __table_args__ = (
        CheckConstraint(
            "approval_status IN ('pending', 'approved', 'rejected', 'suspended')",
            name="ck_vendor_approval_status",
        ),
        Index("ix_vendor_city_status", "city", "approval_status"),
    )

    user = relationship("User", back_populates="vendor_profile")
    categories = relationship(
        "VendorCategory", secondary=vendor_category_links, back_populates="vendors"
    )
    services = relationship("Service", back_populates="vendor", cascade="all, delete-orphan")
    packages = relationship("ServicePackage", back_populates="vendor", cascade="all, delete-orphan")
    portfolio_images = relationship("PortfolioImage", back_populates="vendor", cascade="all, delete-orphan")
    availability = relationship("Availability", back_populates="vendor", cascade="all, delete-orphan")
    bookings = relationship("Booking", back_populates="vendor", cascade="all, delete-orphan")
    quotations = relationship("Quotation", back_populates="vendor", cascade="all, delete-orphan")
    reviews = relationship("Review", back_populates="vendor", cascade="all, delete-orphan")
    favorited_by = relationship("Favorite", back_populates="vendor", cascade="all, delete-orphan")


class Service(Base):
    __tablename__ = "services"

    id = Column(Integer, primary_key=True, index=True)
    vendor_id = Column(Integer, ForeignKey("vendor_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    category_id = Column(Integer, ForeignKey("vendor_categories.id", ondelete="SET NULL"), nullable=True, index=True)
    name = Column(String(160), nullable=False)
    description = Column(Text, nullable=True)
    base_price = Column(Float, nullable=False, default=0.0)
    price_unit = Column(String(30), nullable=False, default="per_event")  # per_event|per_day|per_plate|per_hour
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    vendor = relationship("VendorProfile", back_populates="services")
    category = relationship("VendorCategory", back_populates="services")
    packages = relationship("ServicePackage", back_populates="service")


class ServicePackage(Base):
    __tablename__ = "service_packages"

    id = Column(Integer, primary_key=True, index=True)
    vendor_id = Column(Integer, ForeignKey("vendor_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    service_id = Column(Integer, ForeignKey("services.id", ondelete="SET NULL"), nullable=True)
    name = Column(String(160), nullable=False)
    description = Column(Text, nullable=True)
    price = Column(Float, nullable=False, default=0.0)
    duration_hours = Column(Integer, nullable=True)
    deliverables = Column(JSON, nullable=False, default=list)
    max_guests = Column(Integer, nullable=True)
    is_popular = Column(Boolean, nullable=False, default=False)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    vendor = relationship("VendorProfile", back_populates="packages")
    service = relationship("Service", back_populates="packages")


class PortfolioImage(Base):
    __tablename__ = "portfolio_images"

    id = Column(Integer, primary_key=True, index=True)
    vendor_id = Column(Integer, ForeignKey("vendor_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(160), nullable=False)
    caption = Column(Text, nullable=True)
    image_url = Column(String(500), nullable=False)
    event_type = Column(String(100), nullable=True)
    is_cover = Column(Boolean, nullable=False, default=False)
    display_order = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    vendor = relationship("VendorProfile", back_populates="portfolio_images")


class Availability(Base):
    __tablename__ = "availability"

    id = Column(Integer, primary_key=True, index=True)
    vendor_id = Column(Integer, ForeignKey("vendor_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    date = Column(Date, nullable=False, index=True)
    status = Column(String(20), nullable=False, default="blocked")  # available | blocked | booked
    note = Column(String(250), nullable=True)
    booking_id = Column(Integer, ForeignKey("bookings.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    __table_args__ = (
        UniqueConstraint("vendor_id", "date", name="uq_vendor_availability_date"),
        CheckConstraint("status IN ('available', 'blocked', 'booked')", name="ck_availability_status"),
    )

    vendor = relationship("VendorProfile", back_populates="availability")


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)
    booking_code = Column(String(30), unique=True, nullable=False, index=True)
    customer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    vendor_id = Column(Integer, ForeignKey("vendor_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    package_id = Column(Integer, ForeignKey("service_packages.id", ondelete="SET NULL"), nullable=True)
    event_type = Column(String(100), nullable=False)
    event_date = Column(Date, nullable=False, index=True)
    event_location = Column(String(250), nullable=False)
    guest_count = Column(Integer, nullable=False, default=100)
    required_services = Column(JSON, nullable=False, default=list)
    additional_requirements = Column(Text, nullable=True)
    budget = Column(Float, nullable=False, default=0.0)
    quoted_amount = Column(Float, nullable=True)
    total_amount = Column(Float, nullable=False, default=0.0)
    status = Column(String(30), nullable=False, default="Requested", index=True)
    cancellation_reason = Column(Text, nullable=True)
    rejection_reason = Column(Text, nullable=True)
    payment_simulation_status = Column(String(30), nullable=False, default="unpaid")
    status_history = Column(JSON, nullable=False, default=list)
    is_sample_data = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    __table_args__ = (
        CheckConstraint(
            "status IN ('Requested', 'Under Review', 'Quotation Sent', 'Confirmed', 'In Progress', 'Completed', 'Cancelled', 'Rejected')",
            name="ck_booking_status",
        ),
        Index("ix_booking_vendor_date_status", "vendor_id", "event_date", "status"),
    )

    customer = relationship("User", back_populates="customer_bookings", foreign_keys=[customer_id])
    vendor = relationship("VendorProfile", back_populates="bookings")
    package = relationship("ServicePackage")
    items = relationship("BookingItem", back_populates="booking", cascade="all, delete-orphan")
    quotations = relationship("Quotation", back_populates="booking")
    reviews = relationship("Review", back_populates="booking")


class BookingItem(Base):
    __tablename__ = "booking_items"

    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.id", ondelete="CASCADE"), nullable=False, index=True)
    service_id = Column(Integer, ForeignKey("services.id", ondelete="SET NULL"), nullable=True)
    package_id = Column(Integer, ForeignKey("service_packages.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(180), nullable=False)
    quantity = Column(Integer, nullable=False, default=1)
    unit_price = Column(Float, nullable=False, default=0.0)
    total_price = Column(Float, nullable=False, default=0.0)

    booking = relationship("Booking", back_populates="items")


class Quotation(Base):
    __tablename__ = "quotations"

    id = Column(Integer, primary_key=True, index=True)
    quotation_code = Column(String(30), unique=True, nullable=False, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.id", ondelete="SET NULL"), nullable=True, index=True)
    customer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    vendor_id = Column(Integer, ForeignKey("vendor_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    event_type = Column(String(100), nullable=False)
    event_date = Column(Date, nullable=True)
    event_location = Column(String(250), nullable=True)
    guest_count = Column(Integer, nullable=True)
    notes = Column(Text, nullable=True)
    subtotal = Column(Float, nullable=False, default=0.0)
    discount_amount = Column(Float, nullable=False, default=0.0)
    tax_rate = Column(Float, nullable=False, default=18.0)
    tax_amount = Column(Float, nullable=False, default=0.0)
    total_amount = Column(Float, nullable=False, default=0.0)
    expiry_date = Column(Date, nullable=True)
    status = Column(String(20), nullable=False, default="Sent", index=True)  # Draft|Sent|Accepted|Declined|Expired
    customer_response_note = Column(Text, nullable=True)
    is_sample_data = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    __table_args__ = (
        CheckConstraint(
            "status IN ('Draft', 'Sent', 'Accepted', 'Declined', 'Expired')",
            name="ck_quotation_status",
        ),
    )

    booking = relationship("Booking", back_populates="quotations")
    customer = relationship("User", back_populates="customer_quotations", foreign_keys=[customer_id])
    vendor = relationship("VendorProfile", back_populates="quotations")
    items = relationship("QuotationItem", back_populates="quotation", cascade="all, delete-orphan")


class QuotationItem(Base):
    __tablename__ = "quotation_items"

    id = Column(Integer, primary_key=True, index=True)
    quotation_id = Column(Integer, ForeignKey("quotations.id", ondelete="CASCADE"), nullable=False, index=True)
    item_name = Column(String(180), nullable=False)
    description = Column(Text, nullable=True)
    item_type = Column(String(20), nullable=False, default="service")  # service | optional
    quantity = Column(Integer, nullable=False, default=1)
    unit_price = Column(Float, nullable=False, default=0.0)
    total_price = Column(Float, nullable=False, default=0.0)
    is_selected = Column(Boolean, nullable=False, default=True)

    quotation = relationship("Quotation", back_populates="items")


class Review(Base):
    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    vendor_id = Column(Integer, ForeignKey("vendor_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    customer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.id", ondelete="CASCADE"), nullable=False, index=True)
    rating = Column(Integer, nullable=False)
    title = Column(String(160), nullable=True)
    comment = Column(Text, nullable=False)
    vendor_reply = Column(Text, nullable=True)
    vendor_replied_at = Column(DateTime(timezone=True), nullable=True)
    is_hidden = Column(Boolean, nullable=False, default=False)
    is_reported = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    __table_args__ = (
        UniqueConstraint("booking_id", "customer_id", name="uq_review_booking_customer"),
        CheckConstraint("rating >= 1 AND rating <= 5", name="ck_review_rating"),
    )

    vendor = relationship("VendorProfile", back_populates="reviews")
    customer = relationship("User", back_populates="reviews_written", foreign_keys=[customer_id])
    booking = relationship("Booking", back_populates="reviews")


class Favorite(Base):
    __tablename__ = "favorites"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    vendor_id = Column(Integer, ForeignKey("vendor_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    __table_args__ = (UniqueConstraint("customer_id", "vendor_id", name="uq_favorite_customer_vendor"),)

    customer = relationship("User", back_populates="favorites")
    vendor = relationship("VendorProfile", back_populates="favorited_by")


class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    vendor_id = Column(Integer, ForeignKey("vendor_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.id", ondelete="SET NULL"), nullable=True)
    subject = Column(String(200), nullable=False, default="Service Inquiry")
    last_message_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    __table_args__ = (UniqueConstraint("customer_id", "vendor_id", name="uq_conversation_customer_vendor"),)

    customer = relationship("User", foreign_keys=[customer_id])
    vendor = relationship("VendorProfile", foreign_keys=[vendor_id])
    messages = relationship("Message", back_populates="conversation", cascade="all, delete-orphan")


class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False, index=True)
    sender_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    content = Column(Text, nullable=False)
    is_read = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    conversation = relationship("Conversation", back_populates="messages")
    sender = relationship("User", foreign_keys=[sender_id])


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(180), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(30), nullable=False, default="system")
    link_url = Column(String(300), nullable=True)
    is_read = Column(Boolean, nullable=False, default=False, index=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    user = relationship("User", back_populates="notifications")


class AdminAction(Base):
    __tablename__ = "admin_actions"

    id = Column(Integer, primary_key=True, index=True)
    admin_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    target_type = Column(String(50), nullable=False)
    target_id = Column(Integer, nullable=False)
    action = Column(String(80), nullable=False)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    admin = relationship("User", foreign_keys=[admin_id])


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    reporter_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    target_type = Column(String(30), nullable=False)  # vendor | review | user
    target_id = Column(Integer, nullable=False)
    reason = Column(String(160), nullable=False)
    details = Column(Text, nullable=True)
    status = Column(String(20), nullable=False, default="open", index=True)  # open | reviewed | resolved | dismissed
    admin_notes = Column(Text, nullable=True)
    resolved_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    reporter = relationship("User", foreign_keys=[reporter_id])
    resolver = relationship("User", foreign_keys=[resolved_by])


class PlatformSetting(Base):
    __tablename__ = "platform_settings"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(100), unique=True, nullable=False, index=True)
    value = Column(Text, nullable=False)
    description = Column(String(255), nullable=True)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)


class EventPlan(Base):
    __tablename__ = "event_plans"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(180), nullable=False)
    event_type = Column(String(100), nullable=False)
    event_date = Column(Date, nullable=True)
    city = Column(String(100), nullable=True)
    venue_name = Column(String(200), nullable=True)
    guest_count = Column(Integer, nullable=False, default=150)
    total_budget = Column(Float, nullable=False, default=0.0)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    customer = relationship("User", foreign_keys=[customer_id])
    checklist_items = relationship(
        "EventChecklistItem", back_populates="event_plan", cascade="all, delete-orphan"
    )
    guests = relationship(
        "EventGuest", back_populates="event_plan", cascade="all, delete-orphan"
    )


class EventChecklistItem(Base):
    __tablename__ = "event_checklist_items"

    id = Column(Integer, primary_key=True, index=True)
    event_plan_id = Column(Integer, ForeignKey("event_plans.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    category_label = Column(String(100), nullable=True)
    allocated_budget = Column(Float, nullable=False, default=0.0)
    due_date = Column(Date, nullable=True)
    is_completed = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    event_plan = relationship("EventPlan", back_populates="checklist_items")


class EventGuest(Base):
    __tablename__ = "event_guests"

    id = Column(Integer, primary_key=True, index=True)
    event_plan_id = Column(Integer, ForeignKey("event_plans.id", ondelete="CASCADE"), nullable=False, index=True)
    full_name = Column(String(160), nullable=False)
    email = Column(String(180), nullable=True)
    phone = Column(String(40), nullable=True)
    party_size = Column(Integer, nullable=False, default=1)
    rsvp_status = Column(String(20), nullable=False, default="pending")  # pending | attending | declined
    dietary_note = Column(String(200), nullable=True)
    table_label = Column(String(60), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    event_plan = relationship("EventPlan", back_populates="guests")

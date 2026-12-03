# EventSphere Database Schema

Database engine: SQLite (`backend/eventsphere.db`) with `PRAGMA foreign_keys = ON`.

## Entity Overview (20 Tables)

1. **`users`**: Core authentication & role identity (`customer` | `vendor` | `admin`), `email` (unique indexed), `password_hash` (bcrypt), `is_active`, `is_suspended`, `suspension_reason`, timestamps.
2. **`customer_profiles`**: 1:1 with `users` (`user_id` unique FK), `city`, `state`, `preferred_event_types` (JSON), `default_budget`, `notification_preferences` (JSON), `recently_viewed_vendor_ids` (JSON).
3. **`vendor_profiles`**: 1:1 with `users` (`user_id` unique FK), `business_name`, `slug` (unique), `city`, `years_experience`, `starting_price`, `max_capacity`, `approval_status` (`pending|approved|rejected|suspended`), `is_verified`, `is_featured`, `average_rating`, `review_count`, `is_sample_data`, indexed on `(city, approval_status)`.
4. **`vendor_categories`**: All 15+ event categories (`name`, `slug`, `description`, `icon_name`, `cover_image_url`, `display_order`, `is_active`).
5. **`vendor_category_links`**: Many-to-many join table between `vendor_profiles` and `vendor_categories` with cascade delete.
6. **`services`**: Individual vendor service offerings linked to `vendor_profiles` and `vendor_categories`.
7. **`service_packages`**: Structured pricing tiers (`name`, `price`, `duration_hours`, `deliverables` JSON, `max_guests`, `is_popular`).
8. **`portfolio_images`**: Uploaded or showcase gallery items (`vendor_id`, `title`, `caption`, `image_url`, `event_type`, `is_cover`, `display_order`).
9. **`availability`**: Per-vendor calendar entries with unique constraint `(vendor_id, date)` and status check (`available | blocked | booked`), optional `booking_id` FK.
10. **`bookings`**: Reservations (`booking_code` unique, `customer_id`, `vendor_id`, `package_id`, `event_type`, `event_date`, `event_location`, `guest_count`, `required_services` JSON, `budget`, `quoted_amount`, `total_amount`, `status`, `payment_simulation_status`, `status_history` JSON).
11. **`booking_items`**: Line items attached to a booking.
12. **`quotations`**: Custom itemized proposals (`quotation_code` unique, `booking_id`, `customer_id`, `vendor_id`, `subtotal`, `discount_amount`, `tax_rate`, `tax_amount`, `total_amount`, `expiry_date`, `status`).
13. **`quotation_items`**: Line items inside a quotation (`item_type`: `service` | `optional`, `quantity`, `unit_price`, `total_price`, `is_selected`).
14. **`reviews`**: Client feedback (`vendor_id`, `customer_id`, `booking_id`, unique `(booking_id, customer_id)`, `rating` 1..5 check, `vendor_reply`, `is_hidden`, `is_reported`).
15. **`favorites`**: Customer wishlist (`customer_id`, `vendor_id`, unique `(customer_id, vendor_id)`).
16. **`conversations`**: Customer-vendor threads (`customer_id`, `vendor_id`, unique `(customer_id, vendor_id)`, `subject`, `last_message_at`).
17. **`messages`**: Individual chat messages (`conversation_id`, `sender_id`, `content`, `is_read`).
18. **`notifications`**: In-app user alerts (`user_id`, `title`, `message`, `type`, `link_url`, `is_read`).
19. **`admin_actions`**: Audit log of administrative approvals, suspensions, category edits, and moderation.
20. **`reports`** & **`platform_settings`**: User-submitted abuse reports (`target_type`, `target_id`, `status`) and key-value persistent platform configuration.

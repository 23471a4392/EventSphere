"""RFC 5545 iCalendar (.ics) generator for EventSphere bookings."""

from datetime import datetime, timezone


def _escape_ics(val: str) -> str:
    return (
        (val or "")
        .replace("\\", "\\\\")
        .replace("\n", "\\n")
        .replace(",", "\\,")
        .replace(";", "\\;")
    )


def generate_booking_ics(booking) -> str:
    dt_str = booking.event_date.strftime("%Y%m%d")
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    vendor_name = booking.vendor.business_name if booking.vendor else "EventSphere Studio"
    customer_name = booking.customer.full_name if booking.customer else "Client"
    summary = _escape_ics(f"{booking.event_type} - {vendor_name} ({booking.booking_code})")
    location = _escape_ics(booking.event_location)
    desc = _escape_ics(
        f"EventSphere Booking {booking.booking_code}\n"
        f"Status: {booking.status}\n"
        f"Client: {customer_name}\n"
        f"Studio: {vendor_name}\n"
        f"Guests: {booking.guest_count}\n"
        f"Notes: {booking.additional_requirements or 'N/A'}"
    )
    return (
        "BEGIN:VCALENDAR\r\n"
        "VERSION:2.0\r\n"
        "PRODID:-//EventSphere//Celebration Calendar//EN\r\n"
        "CALSCALE:GREGORIAN\r\n"
        "METHOD:PUBLISH\r\n"
        "BEGIN:VEVENT\r\n"
        f"UID:{booking.booking_code}@eventsphere.com\r\n"
        f"DTSTAMP:{stamp}\r\n"
        f"DTSTART;VALUE=DATE:{dt_str}\r\n"
        f"SUMMARY:{summary}\r\n"
        f"LOCATION:{location}\r\n"
        f"DESCRIPTION:{desc}\r\n"
        "END:VEVENT\r\n"
        "END:VCALENDAR\r\n"
    )

"""Luxury ReportLab PDF generator for EventSphere quotations and booking summaries."""

from io import BytesIO
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

BURGUNDY = colors.HexColor("#641E35")
GOLD = colors.HexColor("#C9A66B")
IVORY = colors.HexColor("#F7F1E8")
CHARCOAL = colors.HexColor("#24201F")
FOREST = colors.HexColor("#28483B")


def _fmt_inr(value: float) -> str:
    return f"INR {value:,.0f}"


def generate_quotation_pdf(q) -> bytes:
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=16 * mm, bottomMargin=16 * mm)
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("ESTitle", parent=styles["Heading1"], textColor=BURGUNDY, fontSize=20, spaceAfter=4)
    sub_style = ParagraphStyle("ESSub", parent=styles["Normal"], textColor=CHARCOAL, fontSize=10, spaceAfter=8)
    sec_style = ParagraphStyle("ESSec", parent=styles["Heading3"], textColor=BURGUNDY, fontSize=12, spaceBefore=10, spaceAfter=6)

    elements = [
        Paragraph("EventSphere — Itemized Quotation", title_style),
        Paragraph("Every Celebration Deserves Perfection.", ParagraphStyle("Tag", parent=styles["Italic"], textColor=GOLD, fontSize=10, spaceAfter=12)),
        Paragraph(f"<b>Quotation Code:</b> {q.quotation_code} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Status:</b> {q.status}", sub_style),
        Paragraph(f"<b>Proposal Title:</b> {q.title}", sub_style),
        Paragraph(f"<b>Vendor Studio:</b> {q.vendor.business_name if q.vendor else ''} ({q.vendor.city if q.vendor else ''})", sub_style),
        Paragraph(f"<b>Client:</b> {q.customer.full_name if q.customer else ''} ({q.customer.email if q.customer else ''})", sub_style),
        Paragraph(
            f"<b>Event:</b> {q.event_type} &nbsp;|&nbsp; <b>Date:</b> {q.event_date or 'Flexible'} &nbsp;|&nbsp; "
            f"<b>Location:</b> {q.event_location or 'TBD'} &nbsp;|&nbsp; <b>Guests:</b> {q.guest_count or 'N/A'}",
            sub_style,
        ),
        Paragraph(f"<b>Valid Until:</b> {q.expiry_date or 'No fixed expiry'}", sub_style),
        Spacer(1, 6),
        Paragraph("Itemized Cost Breakdown", sec_style),
    ]

    rows = [["Item", "Type", "Qty", "Unit Price", "Total"]]
    for it in q.items:
        label = it.item_name + (" (Selected)" if it.item_type == "optional" and it.is_selected else "")
        rows.append([
            label,
            "Optional" if it.item_type == "optional" else "Core Service",
            str(it.quantity),
            _fmt_inr(it.unit_price),
            _fmt_inr(it.total_price),
        ])

    tbl = Table(rows, colWidths=[68 * mm, 28 * mm, 14 * mm, 32 * mm, 32 * mm])
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), BURGUNDY),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, IVORY]),
        ("GRID", (0, 0), (-1, -1), 0.5, GOLD),
        ("ALIGN", (2, 1), (-1, -1), "RIGHT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    elements.append(tbl)
    elements.append(Spacer(1, 10))

    summary_rows = [
        ["Subtotal", _fmt_inr(q.subtotal)],
        ["Studio Discount", f"-{_fmt_inr(q.discount_amount)}"],
        [f"Tax ({q.tax_rate}%)", _fmt_inr(q.tax_amount)],
        ["Final Total", _fmt_inr(q.total_amount)],
    ]
    sum_tbl = Table(summary_rows, colWidths=[120 * mm, 54 * mm])
    sum_tbl.setStyle(TableStyle([
        ("ALIGN", (1, 0), (1, -1), "RIGHT"),
        ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
        ("TEXTCOLOR", (0, -1), (-1, -1), BURGUNDY),
        ("LINEABOVE", (0, -1), (-1, -1), 1, GOLD),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    elements.append(sum_tbl)

    if q.notes:
        elements.append(Spacer(1, 10))
        elements.append(Paragraph("Notes & Terms", sec_style))
        elements.append(Paragraph(q.notes, sub_style))

    doc.build(elements)
    return buf.getvalue()


def generate_booking_pdf(b) -> bytes:
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=16 * mm, bottomMargin=16 * mm)
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("BTitle", parent=styles["Heading1"], textColor=BURGUNDY, fontSize=20, spaceAfter=4)
    sub_style = ParagraphStyle("BSub", parent=styles["Normal"], textColor=CHARCOAL, fontSize=10, spaceAfter=6)
    sec_style = ParagraphStyle("BSec", parent=styles["Heading3"], textColor=FOREST, fontSize=12, spaceBefore=10, spaceAfter=6)

    elements = [
        Paragraph("EventSphere — Booking Summary", title_style),
        Paragraph("Every Celebration Deserves Perfection.", ParagraphStyle("Tag", parent=styles["Italic"], textColor=GOLD, fontSize=10, spaceAfter=12)),
        Paragraph(f"<b>Booking Code:</b> {b.booking_code} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Status:</b> {b.status}", sub_style),
        Paragraph(f"<b>Vendor Studio:</b> {b.vendor.business_name if b.vendor else ''} ({b.vendor.city if b.vendor else ''})", sub_style),
        Paragraph(f"<b>Client:</b> {b.customer.full_name if b.customer else ''} ({b.customer.email if b.customer else ''})", sub_style),
        Paragraph(f"<b>Event:</b> {b.event_type} on {b.event_date.isoformat()} at {b.event_location} ({b.guest_count} guests)", sub_style),
        Paragraph(f"<b>Booking Value:</b> {_fmt_inr(b.total_amount)} &nbsp;|&nbsp; <b>Demo Payment Status:</b> {b.payment_simulation_status.replace('_', ' ').title()}", sub_style),
        Spacer(1, 6),
        Paragraph("Package & Line Items", sec_style),
    ]

    item_rows = [["Service / Package", "Qty", "Unit Price", "Total"]]
    for it in b.items:
        item_rows.append([it.title, str(it.quantity), _fmt_inr(it.unit_price), _fmt_inr(it.total_price)])
    if len(item_rows) == 1:
        item_rows.append([b.package.name if b.package else b.event_type, "1", _fmt_inr(b.total_amount), _fmt_inr(b.total_amount)])

    tbl = Table(item_rows, colWidths=[90 * mm, 18 * mm, 33 * mm, 33 * mm])
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), FOREST),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, IVORY]),
        ("GRID", (0, 0), (-1, -1), 0.5, GOLD),
        ("ALIGN", (1, 1), (-1, -1), "RIGHT"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    elements.append(tbl)

    if b.additional_requirements:
        elements.append(Spacer(1, 8))
        elements.append(Paragraph("Client Requirements", sec_style))
        elements.append(Paragraph(b.additional_requirements, sub_style))

    elements.append(Spacer(1, 12))
    elements.append(Paragraph("<i>Note: Payment statuses reflect local EventSphere demo simulation only; no real monetary transaction is processed.</i>", sub_style))

    doc.build(elements)
    return buf.getvalue()

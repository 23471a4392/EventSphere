"""Database initialization and realistic sample seeding for EventSphere."""

from datetime import date, timedelta
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.models import (
    Availability,
    Booking,
    BookingItem,
    Conversation,
    CustomerProfile,
    EventChecklistItem,
    EventGuest,
    EventPlan,
    Favorite,
    Message,
    Notification,
    PlatformSetting,
    PortfolioImage,
    Quotation,
    QuotationItem,
    Report,
    Review,
    Service,
    ServicePackage,
    User,
    VendorCategory,
    VendorProfile,
)
from app.services.sample_assets import ensure_sample_asset

CATEGORIES_DATA = [
    ("Wedding Photography", "wedding-photography", "Editorial & candid storytelling for timeless wedding celebrations.", "Camera", "#641E35", "#381220", 0),
    ("Event Photography", "event-photography", "Corporate galas, milestone parties, and red-carpet coverage.", "Aperture", "#28483B", "#162A22", 1),
    ("Videography", "videography", "Cinematic 4K highlight films, drone coverage, and documentary edits.", "Video", "#491627", "#230B13", 2),
    ("Wedding Decorations", "wedding-decorations", "Bespoke mandaps, floral installations, and luxury Reception styling.", "Sparkles", "#641E35", "#2E121B", 0),
    ("Birthday Decorations", "birthday-decorations", "Curated themed backdrops, balloon couture, and milestone table styling.", "PartyPopper", "#7A3B49", "#3B1B24", 3),
    ("Catering Services", "catering-services", "Artisanal multi-cuisine banquets, live culinary stations, and patisserie.", "UtensilsCrossed", "#28483B", "#182D24", 1),
    ("Wedding Venues", "wedding-venues", "Heritage palaces, boutique resorts, and grand manicured estates.", "Building2", "#51162A", "#240B14", 0),
    ("Makeup Artists", "makeup-artists", "Bridal couture glam, airbrush artistry, and hairstyling teams.", "Palette", "#722F42", "#34141D", 3),
    ("Mehendi Artists", "mehendi-artists", "Intricate bridal henna, portrait motifs, and natural organic cones.", "Flower2", "#28483B", "#192F26", 3),
    ("DJs and Music", "djs-and-music", "Sangeet soundscapes, luxury reception DJs, and curated concert rigs.", "Music", "#3E1B28", "#1E0D14", 2),
    ("Florists", "florists", "Exotic seasonal blooms, suspended floral canopies, and sculptural bouquets.", "Flower", "#5E2336", "#2C101A", 3),
    ("Event Planners", "event-planners", "End-to-end luxury wedding design, guest hospitality, and logistics.", "ClipboardList", "#641E35", "#241419", 1),
    ("Live Entertainment", "live-entertainment", "Sufi ensembles, jazz quartets, classical dancers, and illusionists.", "Mic2", "#355447", "#1B2C25", 2),
    ("Invitation Designers", "invitation-designers", "Letterpress suites, wax-sealed keepsakes, and bespoke digital invites.", "Mail", "#6B4F2B", "#312412", 1),
    ("Rental Equipment", "rental-equipment", "Chandeliers, lounge furniture, architectural lighting, and stage AV.", "Armchair", "#342F2D", "#1B1817", 2),
]


VENDORS_DATA = [
    {
        "email": "atelier.lumiere@eventsphere.com",
        "full_name": "Rohan Malhotra",
        "phone": "+91 98201 44110",
        "business_name": "Atelier Lumière Photography",
        "slug": "atelier-lumiere-photography",
        "tagline": "Fine-art editorial wedding & portrait photography",
        "description": "Crafting heirloom visual narratives for destination weddings across Udaipur, Jaipur, and Mumbai. Blending film-inspired tones with unobtrusive documentary storytelling.",
        "city": "Udaipur",
        "state": "Rajasthan",
        "address": "Fateh Sagar Road, Udaipur",
        "years_experience": 9,
        "starting_price": 85000,
        "max_capacity": 800,
        "is_verified": True,
        "is_featured": True,
        "response_time_hours": 2,
        "categories": ["wedding-photography", "event-photography", "videography"],
        "packages": [
            ("Intimate Elopement", "Full-day candid + portrait coverage with 1 lead photographer.", 85000, 8, ["1 Lead Photographer", "450+ Edited High-Res Photos", "Private Online Gallery", "24-Hour Sneak Peeks"], 120, False),
            ("Royal Heritage Collection", "Two-day multi-ceremony editorial photography and teaser reel.", 165000, 20, ["2 Photographers + 1 Cinematographer", "1,200+ Curated Photos", "Fine-Art Linen Album (40 spreads)", "Pre-Wedding Portrait Session"], 450, True),
            ("Grand Palace Chronicle", "Complete 3-day destination coverage with drone & same-day edit.", 260000, 36, ["3 Photographers + 2 Filmmakers", "Drone Aerial Coverage", "Same-Day Reception Slideshow", "2 Handcrafted Heirloom Albums"], 800, False),
        ],
        "colors": ("#641E35", "#C9A66B", "#31101B", 2),
    },
    {
        "email": "maharani.decor@eventsphere.com",
        "full_name": "Meera Singhania",
        "phone": "+91 98112 77320",
        "business_name": "House of Maharani Decor",
        "slug": "house-of-maharani-decor",
        "tagline": "Architectural mandaps & bespoke floral scenography",
        "description": "Luxury spatial design studio transforming palaces and coastal estates with candlelit glasshouses, hand-carved arches, and fresh botanical installations.",
        "city": "Jaipur",
        "state": "Rajasthan",
        "address": "Civil Lines, Jaipur",
        "years_experience": 12,
        "starting_price": 150000,
        "max_capacity": 1200,
        "is_verified": True,
        "is_featured": True,
        "response_time_hours": 3,
        "categories": ["wedding-decorations", "florists", "birthday-decorations"],
        "packages": [
            ("Sangeet & Mehendi Styling", "Vibrant daytime lounge seating, marigold canopies, and photo alcoves.", 150000, 12, ["Custom Stage Backdrop", "12 Lounge Clusters", "Fresh Floral Entryway", "Ambient Fairy & Uplighting"], 300, False),
            ("Royal Mandap & Reception", "Architectural floral mandap paired with crystal candlelit reception tablescapes.", 340000, 24, ["Custom Carved Mandap", "25 Centerpiece Arrangements", "Suspended Floral Canopy", "Dedicated On-Site Design Director"], 600, True),
        ],
        "colors": ("#51162A", "#C9A66B", "#260B15", 0),
    },
    {
        "email": "saffron.table@eventsphere.com",
        "full_name": "Chef Vikramaditya Nair",
        "phone": "+91 98450 88219",
        "business_name": "The Saffron Table Catering",
        "slug": "the-saffron-table-catering",
        "tagline": "Artisanal regional Indian & Mediterranean banquet experiences",
        "description": "Led by culinary directors from luxury palace hotels, crafting bespoke multi-course plated dinners, theatrical chaat ateliers, and artisanal mithai bars.",
        "city": "Mumbai",
        "state": "Maharashtra",
        "address": "Bandra West, Mumbai",
        "years_experience": 14,
        "starting_price": 95000,
        "max_capacity": 1500,
        "is_verified": True,
        "is_featured": True,
        "response_time_hours": 2,
        "categories": ["catering-services"],
        "packages": [
            ("Soirée Tasting Menu (100 Guests)", "Curated passed hors d'oeuvres, 4 live stations, and artisanal dessert table.", 145000, 6, ["8 Passed Canapés", "4 Live Culinary Stations", "White-Glove Butler Service", "Custom Printed Menus"], 150, False),
            ("Grand Royal Dastarkhwan (300 Guests)", "Multi-cuisine gourmet banquet with signature spice bar and patisserie.", 380000, 8, ["14 Global & Heritage Courses", "Live Mezze & Kebab Grill", "Artisanal Dessert Lounge", "Menu Tasting for 6 Guests"], 400, True),
        ],
        "colors": ("#28483B", "#C9A66B", "#14241D", 1),
    },
    {
        "email": "rajwada.palace@eventsphere.com",
        "full_name": "Harshvardhan Rathore",
        "phone": "+91 98290 61200",
        "business_name": "Rajwada Courtyard & Estates",
        "slug": "rajwada-courtyard-estates",
        "tagline": "19th-century sandstone courtyard & manicured royal lawns",
        "description": "An intimate heritage estate featuring terraced rose gardens, a pillarless Darbar ballroom, and 42 luxury suites for destination celebrations.",
        "city": "Udaipur",
        "state": "Rajasthan",
        "address": "Lake Pichola Promenade, Udaipur",
        "years_experience": 18,
        "starting_price": 280000,
        "max_capacity": 900,
        "is_verified": True,
        "is_featured": True,
        "response_time_hours": 4,
        "categories": ["wedding-venues"],
        "packages": [
            ("Sunset Lawn & Courtyard", "Exclusive evening hire of the heritage courtyard and poolside terrace.", 280000, 10, ["Up to 450 Guests", "Bridal & Groom Readiness Suites", "Valet & Security Team", "Backup Acoustic Hall"], 450, False),
            ("Full Estate Weekend Buyout", "Two-day private buyout including 42 suites, lawns, and Darbar Ballroom.", 690000, 48, ["42 Luxury Heritage Suites", "All 4 Event Lawns & Ballroom", "Dedicated Estate Concierge", "Generator & Architectural Lighting"], 900, True),
        ],
        "colors": ("#641E35", "#DABB88", "#2B0D18", 0),
    },
    {
        "email": "velvet.brush@eventsphere.com",
        "full_name": "Zoya Merchant",
        "phone": "+91 98204 55312",
        "business_name": "Velvet Brush Bridal Studio",
        "slug": "velvet-brush-bridal-studio",
        "tagline": "Luminous skin-first bridal couture makeup & hair",
        "description": "Renowned for timeless soft-glam, HD airbrush finishes, and traditional South & North Indian bridal draping across destination weddings.",
        "city": "Mumbai",
        "state": "Maharashtra",
        "address": "Juhu Tara Road, Mumbai",
        "years_experience": 8,
        "starting_price": 35000,
        "max_capacity": 25,
        "is_verified": True,
        "is_featured": True,
        "response_time_hours": 2,
        "categories": ["makeup-artists"],
        "packages": [
            ("Signature Bridal Couture", "HD or Airbrush bridal makeup, custom hairstyling, and saree/lehenga draping.", 38000, 4, ["Luxury Skincare Prep", "HD / Airbrush Finish", "Hair Extensions & Floral Setting", "2-Hour Trial Consultation"], 1, True),
            ("Bridal Entourage Trio", "Bridal glam plus 2 family members with dedicated senior stylists.", 68000, 6, ["1 Bride + 2 Family Looks", "Touch-Up Kit Included", "Draping & Jewelry Pinning"], 5, False),
        ],
        "colors": ("#722F42", "#C9A66B", "#2D121A", 3),
    },
    {
        "email": "henna.tales@eventsphere.com",
        "full_name": "Nandini Joshi",
        "phone": "+91 97654 11908",
        "business_name": "Henna Tales by Nandini",
        "slug": "henna-tales-by-nandini",
        "tagline": "Bespoke bridal portrait mehendi & organic Sojat henna",
        "description": "Specializing in storytelling bridal mehendi with intricate architectural borders, portrait motifs, and 100% essential-oil-blended organic henna.",
        "city": "New Delhi",
        "state": "Delhi",
        "address": "Hauz Khas Village, New Delhi",
        "years_experience": 10,
        "starting_price": 18000,
        "max_capacity": 80,
        "is_verified": True,
        "is_featured": False,
        "response_time_hours": 3,
        "categories": ["mehendi-artists"],
        "packages": [
            ("Royal Bridal Storyteller", "Full elbow-length intricate bridal mehendi with custom couple motifs.", 25000, 6, ["100% Organic Sojat Henna", "Custom Storyline Motifs", "Aftercare Lemon-Sugar Sealant"], 1, True),
            ("Sangeet Guest Mehendi Bar", "Team of 4 senior artists for 4 hours of continuous guest mehendi.", 34000, 4, ["4 Master Artists", "Up to 50 Guest Hands", "Bespoke Floral Menu Cards"], 60, False),
        ],
        "colors": ("#28483B", "#C9A66B", "#15261F", 3),
    },
    {
        "email": "soundscape.collective@eventsphere.com",
        "full_name": "DJ Kabir Oberoi",
        "phone": "+91 99001 33491",
        "business_name": "Soundscape Collective",
        "slug": "soundscape-collective",
        "tagline": "Curated Sangeet beats, Afro-house & luxury reception DJs",
        "description": "High-energy wedding DJs, live percussionists, and concert-grade line-array audio engineering tailored for glamorous after-parties.",
        "city": "Bengaluru",
        "state": "Karnataka",
        "address": "Indiranagar, Bengaluru",
        "years_experience": 11,
        "starting_price": 55000,
        "max_capacity": 1000,
        "is_verified": True,
        "is_featured": True,
        "response_time_hours": 2,
        "categories": ["djs-and-music", "live-entertainment"],
        "packages": [
            ("Cocktail & Reception Groove", "Pro DJ set with custom console, D&B audio rig, and intelligent dance floor lights.", 55000, 5, ["5-Hour Curated Set", "Custom Pre-Event Playlist Call", "Intelligent Moving Heads", "Wireless Mics for Speeches"], 350, False),
            ("Sangeet Live Percussion Fusion", "Headliner DJ paired with live dhol, saxophonist, and visual LED backdrop.", 115000, 6, ["DJ + Live Sax & Percussion", "Concert-Grade Sound Array", "CO2 & Cold Sparklers (Indoor Safe)"], 800, True),
        ],
        "colors": ("#3E1B28", "#C9A66B", "#1A0B11", 2),
    },
    {
        "email": "kronos.films@eventsphere.com",
        "full_name": "Aarav Deshmukh",
        "phone": "+91 98230 77881",
        "business_name": "Kronos Cinema House",
        "slug": "kronos-cinema-house",
        "tagline": "Documentary-grade 4K wedding cinematography",
        "description": "Filmmakers crafting emotionally resonant wedding trailers and full-length feature documentaries with dual-audio vow recording.",
        "city": "Goa",
        "state": "Goa",
        "address": "Assagao, North Goa",
        "years_experience": 7,
        "starting_price": 90000,
        "max_capacity": 600,
        "is_verified": True,
        "is_featured": False,
        "response_time_hours": 5,
        "categories": ["videography", "wedding-photography"],
        "packages": [
            ("Coastal Cinema Film", "4-minute cinematic highlight film + full ceremony documentary edit.", 90000, 12, ["2 Cinema Operators", "4K Cinema Cameras + Gimbal", "Licensed Music Score", "Drone Coastal Shots"], 300, True),
            ("Destination Feature Suite", "Multi-day filming with 12-minute feature film and vertical reels.", 175000, 30, ["3 Cinematographers", "FPV & Mavic Drone", "3 Social Reels", "Raw Footage Archive"], 600, False),
        ],
        "colors": ("#491627", "#C9A66B", "#1F0911", 2),
    },
    {
        "email": "velvet.petals@eventsphere.com",
        "full_name": "Tara Menon",
        "phone": "+91 98400 22914",
        "business_name": "Velvet Petals Botanical Studio",
        "slug": "velvet-petals-botanical-studio",
        "tagline": "Sculptural seasonal floristry & suspended botanical clouds",
        "description": "Boutique floristry studio sourcing heirloom roses, phalaenopsis orchids, and fragrant tuberoses for elevated floral installations.",
        "city": "Chennai",
        "state": "Tamil Nadu",
        "address": "Boat Club Road, Chennai",
        "years_experience": 9,
        "starting_price": 65000,
        "max_capacity": 700,
        "is_verified": True,
        "is_featured": False,
        "response_time_hours": 4,
        "categories": ["florists", "wedding-decorations"],
        "packages": [
            ("Bespoke Bridal & Table Florals", "Hand-tied bouquets, jaimalas, and 15 sculptural dining table arrangements.", 65000, 8, ["2 Artisan Jaimalas", "Bridal Bouquet & Boutonnieres", "15 Dining Centerpieces"], 250, True),
            ("Botanical Conservatory Install", "Full floral ceiling canopy, aisle meadows, and floral photo wall.", 195000, 14, ["Suspended Floral Canopy", "40ft Meadow Aisle", "Imported & Local Seasonal Blooms"], 700, False),
        ],
        "colors": ("#5E2336", "#C98F98", "#270E16", 3),
    },
    {
        "email": "aura.atelier@eventsphere.com",
        "full_name": "Siddharth & Maya Kapoor",
        "phone": "+91 98109 66440",
        "business_name": "Aura Atelier Event Planning",
        "slug": "aura-atelier-event-planning",
        "tagline": "Full-service destination wedding planning & concierge",
        "description": "End-to-end celebration architecture: venue scouting, vendor curation, RSVP hospitality desk, logistics, and flawless show-calling.",
        "city": "New Delhi",
        "state": "Delhi",
        "address": "Vasant Vihar, New Delhi",
        "years_experience": 15,
        "starting_price": 175000,
        "max_capacity": 1500,
        "is_verified": True,
        "is_featured": True,
        "response_time_hours": 2,
        "categories": ["event-planners"],
        "packages": [
            ("Month-Of Show Direction", "Comprehensive vendor synchronization, run-of-show, and 6 on-site coordinators.", 175000, 48, ["6 On-Site Coordinators", "Master Timeline & Floorplans", "Vendor Contract Audit"], 500, False),
            ("Bespoke Full Planning", "Complete creative direction, guest RSVP concierge, travel logistics, and production.", 420000, 120, ["Dedicated Lead Planner + 10 Team", "Guest Hospitality & Airport Desk", "Budget & Vendor Curation", "Unlimited Design Consultations"], 1500, True),
        ],
        "colors": ("#641E35", "#C9A66B", "#261018", 1),
    },
    {
        "email": "confetti.royale@eventsphere.com",
        "full_name": "Rhea D'Souza",
        "phone": "+91 98207 90123",
        "business_name": "Confetti Royale Celebrations",
        "slug": "confetti-royale-celebrations",
        "tagline": "Chic milestone birthdays, baby showers & garden soirées",
        "description": "Designing playful yet elevated birthday themes, bespoke balloon installations, custom cake plinths, and dessert lounge backdrops.",
        "city": "Bengaluru",
        "state": "Karnataka",
        "address": "Koramangala 4th Block, Bengaluru",
        "years_experience": 6,
        "starting_price": 24000,
        "max_capacity": 250,
        "is_verified": True,
        "is_featured": False,
        "response_time_hours": 3,
        "categories": ["birthday-decorations", "event-planners"],
        "packages": [
            ("Intimate Terrace Soirée", "Custom acrylic arch backdrop, organic balloon garland, and neon signage.", 24000, 6, ["Custom 8ft Backdrop", "Organic Double-Stuffed Balloons", "Cake Plinth & Floral Accents"], 60, True),
            ("Grand Milestone Gala", "Full room styling with marquee numbers, table runners, and photo lounge.", 62000, 8, ["Custom Lounge Backdrop", "10 Dressed Guest Tables", "Personalized Welcome Easel"], 250, False),
        ],
        "colors": ("#7A3B49", "#C9A66B", "#31161D", 3),
    },
    {
        "email": "sufi.strings@eventsphere.com",
        "full_name": "Ustad Farhan Ali",
        "phone": "+91 98490 54321",
        "business_name": "Sufi & Strings Live Ensemble",
        "slug": "sufi-strings-live-ensemble",
        "tagline": "Soulful Sufi qawwali, acoustic jazz & string quartets",
        "description": "Curated live musicians performing Sufi fusion, classical sitar-cello duets, and contemporary acoustic sets for upscale dinners.",
        "city": "Hyderabad",
        "state": "Telangana",
        "address": "Jubilee Hills, Hyderabad",
        "years_experience": 13,
        "starting_price": 48000,
        "max_capacity": 800,
        "is_verified": True,
        "is_featured": False,
        "response_time_hours": 4,
        "categories": ["live-entertainment", "djs-and-music"],
        "packages": [
            ("Acoustic String Quartet", "90-minute cocktail hour live strings with classic & Bollywood arrangements.", 48000, 2, ["4 Conservatory Musicians", "Acoustic Microphones", "Custom Entrance Song"], 300, False),
            ("Royal Sufi Night (6-Piece)", "Complete 2.5-hour soulful Sufi & Bollywood unplugged concert.", 95000, 3, ["Lead Vocalist + 5 Instrumentalists", "Stage Monitor Engineering", "2 Custom Encore Requests"], 800, True),
        ],
        "colors": ("#28483B", "#C9A66B", "#15251E", 2),
    },
    {
        "email": "vellum.press@eventsphere.com",
        "full_name": "Ishita Sen",
        "phone": "+91 98300 41890",
        "business_name": "Vellum & Wax Invitation Atelier",
        "slug": "vellum-wax-invitation-atelier",
        "tagline": "Heirloom letterpress suites, monograms & digital invites",
        "description": "Hand-deckled cotton paper invitations, custom botanical crests, brass wax seals, and animated WhatsApp save-the-dates.",
        "city": "Mumbai",
        "state": "Maharashtra",
        "address": "Kala Ghoda, Mumbai",
        "years_experience": 8,
        "starting_price": 28000,
        "max_capacity": 1000,
        "is_verified": True,
        "is_featured": False,
        "response_time_hours": 4,
        "categories": ["invitation-designers"],
        "packages": [
            ("Digital Crest & E-Suite", "Custom illustrated venue crest, animated save-the-date, and RSVP microsite.", 28000, 24, ["Custom Couple Monogram", "3-Page Animated PDF Invite", "Save-the-Date Motion Reel"], 1000, False),
            ("Bespoke Letterpress Box (150 Suites)", "Cotton paper gold-foil cards, velvet box, wax seals, and itinerary inserts.", 78000, 72, ["150 Foil & Letterpress Suites", "Custom Brass Wax Stamp", "4 Insert Cards + Velvet Box"], 500, True),
        ],
        "colors": ("#6B4F2B", "#C9A66B", "#2C2012", 1),
    },
    {
        "email": "imperial.rentals@eventsphere.com",
        "full_name": "Devendra Kulkarni",
        "phone": "+91 98220 33109",
        "business_name": "Imperial Event Rentals & AV",
        "slug": "imperial-event-rentals-av",
        "tagline": "Crystal chandeliers, velvet lounges & architectural staging",
        "description": "Supplying luxury furniture collections, teak dining tables, crystal chandeliers, pagoda tents, and concert lighting across Maharashtra & Goa.",
        "city": "Mumbai",
        "state": "Maharashtra",
        "address": "Lower Parel, Mumbai",
        "years_experience": 16,
        "starting_price": 45000,
        "max_capacity": 2000,
        "is_verified": True,
        "is_featured": False,
        "response_time_hours": 3,
        "categories": ["rental-equipment"],
        "packages": [
            ("Velvet Lounge & Lighting Set", "6 luxury sofa clusters, brass coffee tables, and 24 warm pin-spot lights.", 45000, 12, ["6 Velvet Lounge Sets", "24 Wireless Uplights", "Delivery & Strike Crew"], 200, True),
            ("Crystal Ballroom Production", "12 crystal chandeliers, 200 ghost chairs, stage trusses, and full AV.", 165000, 24, ["12 Chandeliers + Rigging", "200 Designer Dining Chairs", "24x16ft Stage + LED Wall"], 1000, False),
        ],
        "colors": ("#342F2D", "#C9A66B", "#181514", 2),
    },
    {
        "email": "prism.galas@eventsphere.com",
        "full_name": "Karan Khanna",
        "phone": "+91 98118 90901",
        "business_name": "Prism Corporate & Gala Lens",
        "slug": "prism-corporate-gala-lens",
        "tagline": "Fast-turnaround corporate summits & luxury gala photography",
        "description": "Dedicated event photographers for brand launches, award nights, and private anniversary galas with instant cloud gallery delivery.",
        "city": "New Delhi",
        "state": "Delhi",
        "address": "Connaught Place, New Delhi",
        "years_experience": 8,
        "starting_price": 42000,
        "max_capacity": 1000,
        "is_verified": False,
        "is_featured": False,
        "response_time_hours": 5,
        "categories": ["event-photography", "videography"],
        "packages": [
            ("Executive Evening Coverage", "Single senior event photographer with live press-ready highlights within 4 hours.", 42000, 5, ["1 Senior Event Photographer", "25 Instant Press Highlights", "Full Edited Gallery in 48h"], 300, True),
        ],
        "colors": ("#28483B", "#C9A66B", "#13241D", 2),
    },
    {
        "email": "amber.atelier.pending@eventsphere.com",
        "full_name": "Neha Bhandari",
        "phone": "+91 98765 00112",
        "business_name": "Amber Canopy Decor (Pending Review)",
        "slug": "amber-canopy-decor",
        "tagline": "Artisanal bamboo pavilions & Boho-chic garden celebrations",
        "description": "Newly registered boutique decor studio awaiting admin verification. Specializes in sustainable outdoor mandaps and macramé lounges.",
        "city": "Goa",
        "state": "Goa",
        "address": "Anjuna, Goa",
        "years_experience": 4,
        "starting_price": 75000,
        "max_capacity": 350,
        "approval_status": "pending",
        "is_verified": False,
        "is_featured": False,
        "response_time_hours": 6,
        "categories": ["wedding-decorations", "florists"],
        "packages": [
            ("Boho Beachside Mandap", "Driftwood arch, pampas & white orchids, woven rug aisle.", 75000, 8, ["Custom Arch", "40 Guest Chairs", "Aisle Florals"], 150, False),
        ],
        "colors": ("#641E35", "#C98F98", "#2B1018", 0),
    },
]


def seed_database(db: Session) -> None:
    """Idempotently populate initial categories, accounts, vendors, and workflow samples."""
    if db.query(User).count() > 0:
        return

    # 1. Platform Settings
    default_settings = [
        ("platform_name", "EventSphere", "Display name of the marketplace"),
        ("default_tax_rate", "18.0", "Default GST/Tax percentage applied to quotations"),
        ("cancellation_notice_days", "7", "Days before event for free cancellation eligibility"),
        ("platform_commission_sim", "8.5", "Simulated platform service fee percentage"),
        ("announcement_banner", "Autumn & Winter Celebration Season Open — Compare & book verified artisans with instant availability checks.", "Top promotional banner message"),
        ("auto_approve_vendors", "false", "Automatically approve newly registered vendor accounts"),
    ]
    for k, v, desc in default_settings:
        db.add(PlatformSetting(key=k, value=v, description=desc))

    # 2. Categories (all 15)
    cat_map = {}
    for idx, (name, slug, desc, icon, primary, bg, motif) in enumerate(CATEGORIES_DATA):
        img_url = ensure_sample_asset(f"cat_{slug}.svg", name, "Curated Artisans", primary=primary, bg=bg, motif_idx=motif)
        cat = VendorCategory(
            name=name,
            slug=slug,
            description=desc,
            icon_name=icon,
            cover_image_url=img_url,
            display_order=idx + 1,
            is_active=True,
        )
        db.add(cat)
        db.flush()
        cat_map[slug] = cat

    # 3. Core Demo Accounts: Admin & Customers
    admin_pw_hash = hash_password("Admin@123")
    customer_pw_hash = hash_password("Customer@123")
    vendor_pw_hash = hash_password("Vendor@123")

    admin = User(
        email="admin@eventsphere.com",
        password_hash=admin_pw_hash,
        full_name="Arundhati Verma",
        phone="+91 98000 00001",
        role="admin",
    )
    customer1 = User(
        email="customer@eventsphere.com",
        password_hash=customer_pw_hash,
        full_name="Ananya Kapoor",
        phone="+91 98200 11223",
        role="customer",
    )
    customer2 = User(
        email="arjun.mehta@eventsphere.com",
        password_hash=customer_pw_hash,
        full_name="Arjun Mehta",
        phone="+91 98111 22334",
        role="customer",
    )
    db.add_all([admin, customer1, customer2])
    db.flush()

    db.add(
        CustomerProfile(
            user_id=customer1.id,
            city="Mumbai",
            state="Maharashtra",
            preferred_event_types=["Wedding", "Sangeet", "Reception"],
            default_budget=450000,
            bio="Planning a royal heritage celebration in Udaipur for 300 guests.",
        )
    )
    db.add(
        CustomerProfile(
            user_id=customer2.id,
            city="Bengaluru",
            state="Karnataka",
            preferred_event_types=["Birthday", "Corporate Gala"],
            default_budget=180000,
            bio="Organizing milestone family celebrations and executive retreats.",
        )
    )

    # 4. Seed Vendors
    vendor_profiles = []
    today = date.today()
    for v_idx, vd in enumerate(VENDORS_DATA):
        v_user = User(
            email=vd["email"],
            password_hash=vendor_pw_hash,
            full_name=vd["full_name"],
            phone=vd["phone"],
            role="vendor",
        )
        db.add(v_user)
        db.flush()

        p_col, a_col, bg_col, motif_i = vd["colors"]
        cover_url = ensure_sample_asset(
            f"vendor_{vd['slug']}_cover.svg",
            vd["business_name"],
            f"{vd['city']} • Est. {2026 - vd['years_experience']}",
            primary=p_col,
            accent=a_col,
            bg=bg_col,
            motif_idx=motif_i,
        )

        vp = VendorProfile(
            user_id=v_user.id,
            business_name=vd["business_name"],
            slug=vd["slug"],
            tagline=vd["tagline"],
            description=vd["description"],
            city=vd["city"],
            state=vd["state"],
            address=vd["address"],
            years_experience=vd["years_experience"],
            starting_price=vd["starting_price"],
            max_capacity=vd["max_capacity"],
            approval_status=vd.get("approval_status", "approved"),
            is_verified=vd["is_verified"],
            is_featured=vd["is_featured"],
            average_rating=0.0,
            review_count=0,
            response_time_hours=vd["response_time_hours"],
            website=f"https://eventsphere.local/vendors/{vd['slug']}",
            instagram=f"@{vd['slug'].replace('-', '_')}",
            cover_image_url=cover_url,
            is_sample_data=True,
        )
        for cat_slug in vd["categories"]:
            if cat_slug in cat_map:
                vp.categories.append(cat_map[cat_slug])
        db.add(vp)
        db.flush()
        vendor_profiles.append(vp)

        # Services & Packages
        first_cat_id = cat_map[vd["categories"][0]].id if vd["categories"] else None
        primary_service = Service(
            vendor_id=vp.id,
            category_id=first_cat_id,
            name=f"{vd['business_name']} Signature Service",
            description=vd["tagline"],
            base_price=vd["starting_price"],
            price_unit="per_event",
            is_active=True,
        )
        db.add(primary_service)
        db.flush()

        for pkg_name, pkg_desc, pkg_price, hrs, delivs, max_g, pop in vd["packages"]:
            db.add(
                ServicePackage(
                    vendor_id=vp.id,
                    service_id=primary_service.id,
                    name=pkg_name,
                    description=pkg_desc,
                    price=pkg_price,
                    duration_hours=hrs,
                    deliverables=delivs,
                    max_guests=max_g,
                    is_popular=pop,
                    is_active=True,
                )
            )

        # Portfolio images (3 per vendor)
        gallery_titles = [
            ("Signature Showcase", "Wedding Ceremony"),
            ("Editorial Detail", "Reception Gala"),
            ("Artisan Craftsmanship", "Sangeet Evening"),
        ]
        for g_idx, (g_title, g_event) in enumerate(gallery_titles):
            img = ensure_sample_asset(
                f"vendor_{vd['slug']}_gal_{g_idx + 1}.svg",
                f"{vd['business_name']}",
                f"{g_title} — {g_event}",
                primary=p_col,
                accent=a_col,
                bg=bg_col,
                motif_idx=(motif_i + g_idx) % 4,
            )
            db.add(
                PortfolioImage(
                    vendor_id=vp.id,
                    title=f"{g_title} #{g_idx + 1}",
                    caption=f"Curated showcase from {vd['city']} celebration.",
                    image_url=img,
                    event_type=g_event,
                    is_cover=(g_idx == 0),
                    display_order=g_idx + 1,
                )
            )

        # Sample blocked dates for calendar realism
        db.add(
            Availability(
                vendor_id=vp.id,
                date=today + timedelta(days=12 + v_idx),
                status="blocked",
                note="Private destination hold",
            )
        )

    db.flush()

    # 5. Sample Bookings across lifecycle statuses
    vp_photo = vendor_profiles[0]  # Atelier Lumiere
    vp_decor = vendor_profiles[1]  # House of Maharani
    vp_cater = vendor_profiles[2]  # Saffron Table
    vp_venue = vendor_profiles[3]  # Rajwada
    vp_makeup = vendor_profiles[4] # Velvet Brush

    photo_pkg = db.query(ServicePackage).filter(ServicePackage.vendor_id == vp_photo.id).first()
    decor_pkg = db.query(ServicePackage).filter(ServicePackage.vendor_id == vp_decor.id).first()
    cater_pkg = db.query(ServicePackage).filter(ServicePackage.vendor_id == vp_cater.id).first()

    b_completed = Booking(
        booking_code="ES-2026-1001",
        customer_id=customer1.id,
        vendor_id=vp_photo.id,
        package_id=photo_pkg.id if photo_pkg else None,
        event_type="Engagement Ceremony",
        event_date=today - timedelta(days=25),
        event_location="Taj Lands End, Mumbai",
        guest_count=180,
        required_services=["Candid Photography", "Couple Portraits", "Edited Gallery"],
        additional_requirements="Golden hour terrace portraits before guests arrive.",
        budget=170000,
        quoted_amount=165000,
        total_amount=165000,
        status="Completed",
        payment_simulation_status="paid_simulated",
        status_history=[
            {"status": "Requested", "actor_role": "customer", "note": "Submitted booking request", "timestamp": str(today - timedelta(days=50))},
            {"status": "Confirmed", "actor_role": "vendor", "note": "Date locked & team assigned", "timestamp": str(today - timedelta(days=48))},
            {"status": "Completed", "actor_role": "vendor", "note": "Full gallery delivered", "timestamp": str(today - timedelta(days=20))},
        ],
        is_sample_data=True,
    )
    b_confirmed = Booking(
        booking_code="ES-2026-1002",
        customer_id=customer1.id,
        vendor_id=vp_decor.id,
        package_id=decor_pkg.id if decor_pkg else None,
        event_type="Royal Wedding",
        event_date=today + timedelta(days=38),
        event_location="Rajwada Courtyard, Udaipur",
        guest_count=350,
        required_services=["Mandap Scenography", "Floral Canopy", "Reception Tablescapes"],
        additional_requirements="Deep burgundy roses, champagne drapes, warm candle clusters.",
        budget=360000,
        quoted_amount=340000,
        total_amount=340000,
        status="Confirmed",
        payment_simulation_status="deposit_simulated",
        status_history=[
            {"status": "Requested", "actor_role": "customer", "note": "Requested Royal Mandap package", "timestamp": str(today - timedelta(days=10))},
            {"status": "Confirmed", "actor_role": "vendor", "note": "Confirmed availability for Udaipur estate", "timestamp": str(today - timedelta(days=8))},
        ],
        is_sample_data=True,
    )
    b_quote_sent = Booking(
        booking_code="ES-2026-1003",
        customer_id=customer1.id,
        vendor_id=vp_cater.id,
        package_id=cater_pkg.id if cater_pkg else None,
        event_type="Wedding Reception",
        event_date=today + timedelta(days=39),
        event_location="Rajwada Courtyard, Udaipur",
        guest_count=320,
        required_services=["Royal Banquet", "Live Chaat Atelier", "Artisanal Mithai Bar"],
        additional_requirements="Pure vegetarian Rajasthani & Mediterranean fusion menu.",
        budget=400000,
        quoted_amount=412000,
        total_amount=412000,
        status="Quotation Sent",
        status_history=[
            {"status": "Requested", "actor_role": "customer", "note": "Submitted catering inquiry", "timestamp": str(today - timedelta(days=4))},
            {"status": "Quotation Sent", "actor_role": "vendor", "note": "Custom itemized banquet quote sent", "timestamp": str(today - timedelta(days=2))},
        ],
        is_sample_data=True,
    )
    b_requested = Booking(
        booking_code="ES-2026-1004",
        customer_id=customer2.id,
        vendor_id=vp_photo.id,
        package_id=photo_pkg.id if photo_pkg else None,
        event_type="Milestone 50th Birthday",
        event_date=today + timedelta(days=26),
        event_location="The Leela Palace, Bengaluru",
        guest_count=140,
        required_services=["Event Photography", "Same-Day Slideshow"],
        additional_requirements="Black-tie evening gala coverage.",
        budget=95000,
        total_amount=85000,
        status="Requested",
        status_history=[
            {"status": "Requested", "actor_role": "customer", "note": "Awaiting vendor confirmation", "timestamp": str(today - timedelta(days=1))},
        ],
        is_sample_data=True,
    )
    db.add_all([b_completed, b_confirmed, b_quote_sent, b_requested])
    db.flush()

    # Reserve confirmed booking date on availability calendar
    db.add(
        Availability(
            vendor_id=vp_decor.id,
            date=b_confirmed.event_date,
            status="booked",
            note=f"Confirmed booking {b_confirmed.booking_code}",
            booking_id=b_confirmed.id,
        )
    )

    for b, title in [
        (b_completed, "Royal Heritage Collection"),
        (b_confirmed, "Royal Mandap & Reception"),
        (b_quote_sent, "Grand Royal Dastarkhwan"),
        (b_requested, "Intimate Elopement / Gala"),
    ]:
        db.add(
            BookingItem(
                booking_id=b.id,
                package_id=b.package_id,
                title=title,
                quantity=1,
                unit_price=b.total_amount,
                total_price=b.total_amount,
            )
        )

    # 6. Sample Quotations
    q1 = Quotation(
        quotation_code="QT-2026-3001",
        booking_id=b_quote_sent.id,
        customer_id=customer1.id,
        vendor_id=vp_cater.id,
        title="Udaipur Reception Gourmet Banquet Proposal",
        event_type="Wedding Reception",
        event_date=b_quote_sent.event_date,
        event_location="Rajwada Courtyard, Udaipur",
        guest_count=320,
        notes="Includes white-glove service staff, custom calligraphy menu cards, and tasting session for 6 guests.",
        subtotal=375000,
        discount_amount=25000,
        tax_rate=18.0,
        tax_amount=63000,
        total_amount=413000,
        expiry_date=today + timedelta(days=14),
        status="Sent",
        is_sample_data=True,
    )
    db.add(q1)
    db.flush()
    db.add_all([
        QuotationItem(quotation_id=q1.id, item_name="Multi-Cuisine Banquet (320 Guests)", description="14 gourmet courses with live stations", item_type="service", quantity=1, unit_price=325000, total_price=325000, is_selected=True),
        QuotationItem(quotation_id=q1.id, item_name="Artisanal Mithai & Patisserie Bar", description="Warm gulab jamun flambé & French macarons", item_type="service", quantity=1, unit_price=50000, total_price=50000, is_selected=True),
        QuotationItem(quotation_id=q1.id, item_name="Midnight Comfort Chai & Kulhad Counter", description="Optional post-midnight service extension", item_type="optional", quantity=1, unit_price=28000, total_price=28000, is_selected=False),
    ])

    q2 = Quotation(
        quotation_code="QT-2026-3002",
        customer_id=customer1.id,
        vendor_id=vp_makeup.id,
        title="Destination Bridal Beauty 3-Look Package",
        event_type="Wedding Weekend",
        event_date=today + timedelta(days=38),
        event_location="Udaipur",
        guest_count=3,
        notes="Covers Haldi fresh dewy look, Sangeet glam, and Bridal Couture Phere look.",
        subtotal=92000,
        discount_amount=7000,
        tax_rate=18.0,
        tax_amount=15300,
        total_amount=100300,
        expiry_date=today + timedelta(days=20),
        status="Sent",
        is_sample_data=True,
    )
    db.add(q2)
    db.flush()
    db.add_all([
        QuotationItem(quotation_id=q2.id, item_name="3-Ceremony Bridal Airbrush Glam", description="Haldi, Sangeet, and Wedding Phere", item_type="service", quantity=1, unit_price=72000, total_price=72000, is_selected=True),
        QuotationItem(quotation_id=q2.id, item_name="Senior Draping & Hair Extension Styling", description="Includes travel kit", item_type="service", quantity=1, unit_price=20000, total_price=20000, is_selected=True),
    ])

    # 7. Sample Reviews (calculate real vendor rating & review_count!)
    sample_reviews = [
        (vp_photo, customer1, b_completed, 5, "Breathtaking editorial frames", "Rohan and his team captured every quiet emotion without ever feeling intrusive. Our engagement album feels like a magazine spread.", "Thank you so much Ananya! We cannot wait to photograph your Udaipur wedding."),
    ]
    for vp, cust, bk, r_val, r_title, r_comment, v_reply in sample_reviews:
        db.add(
            Review(
                vendor_id=vp.id,
                customer_id=cust.id,
                booking_id=bk.id,
                rating=r_val,
                title=r_title,
                comment=r_comment,
                vendor_reply=v_reply,
            )
        )

    # Give curated vendors realistic baseline reviews only if tied to genuine review rows?
    # Better: create a second completed sample booking for customer2 on vp_decor, vp_cater, vp_venue, vp_makeup so all ratings come 100% from real DB Review rows!
    additional_review_data = [
        (vp_decor, "ES-2026-0901", "Anniversary Gala", 5, "Candlelit perfection", "Meera transformed our courtyard into an enchanted conservatory. Every floral stem was fresh and fragrant.", "Warmest thanks Arjun! Designing for your parents' 40th was a joy."),
        (vp_cater, "ES-2026-0902", "Corporate Gala", 5, "Unmatched culinary execution", "Guests are still talking about the live kebab atelier and saffron desserts.", None),
        (vp_venue, "ES-2026-0903", "Destination Wedding", 5, "Palatial hospitality", "The sandstone courtyard at twilight is unforgettable and the concierge team anticipated every detail.", "Honored to host your celebration at Rajwada."),
        (vp_makeup, "ES-2026-0904", "Bridal Ceremony", 5, "Effortless, luminous glam", "Held up flawlessly through 10 hours of ceremonies and dancing.", None),
    ]
    for idx, (vp, code, ev_type, r_val, r_title, r_comment, v_reply) in enumerate(additional_review_data):
        bk = Booking(
            booking_code=code,
            customer_id=customer2.id,
            vendor_id=vp.id,
            event_type=ev_type,
            event_date=today - timedelta(days=40 + idx * 5),
            event_location=vp.city,
            guest_count=200,
            required_services=["Full Package"],
            budget=vp.starting_price,
            total_amount=vp.starting_price,
            status="Completed",
            payment_simulation_status="paid_simulated",
            status_history=[{"status": "Completed", "actor_role": "vendor", "note": "Completed", "timestamp": str(today - timedelta(days=38))}],
            is_sample_data=True,
        )
        db.add(bk)
        db.flush()
        db.add(
            Review(
                vendor_id=vp.id,
                customer_id=customer2.id,
                booking_id=bk.id,
                rating=r_val,
                title=r_title,
                comment=r_comment,
                vendor_reply=v_reply,
            )
        )

    db.flush()
    # Recompute exact average_rating and review_count for every vendor from Review table
    for vp in vendor_profiles:
        revs = db.query(Review).filter(Review.vendor_id == vp.id, Review.is_hidden == False).all()
        vp.review_count = len(revs)
        vp.average_rating = round(sum(r.rating for r in revs) / len(revs), 2) if revs else 0.0

    # 8. Favorites
    db.add_all([
        Favorite(customer_id=customer1.id, vendor_id=vp_photo.id),
        Favorite(customer_id=customer1.id, vendor_id=vp_decor.id),
        Favorite(customer_id=customer1.id, vendor_id=vp_venue.id),
    ])

    # 9. Conversations & Messages
    conv = Conversation(
        customer_id=customer1.id,
        vendor_id=vp_decor.id,
        booking_id=b_confirmed.id,
        subject="Udaipur Mandap Color Palette & Drapes",
    )
    db.add(conv)
    db.flush()
    db.add_all([
        Message(conversation_id=conv.id, sender_id=customer1.id, content="Hello Meera! Could we include deep burgundy velvet runners alongside champagne florals for the reception?", is_read=True),
        Message(conversation_id=conv.id, sender_id=vp_decor.user_id, content="Absolutely Ananya! We have Belgian burgundy linen runners in stock and will pair them with gold taper candles.", is_read=False),
    ])

    # 10. Notifications
    db.add_all([
        Notification(user_id=customer1.id, title="New Quotation Received", message="The Saffron Table Catering sent proposal QT-2026-3001 for your Wedding Reception.", type="quotation", link_url="/quotations"),
        Notification(user_id=customer1.id, title="New Message from House of Maharani Decor", message="Meera replied to your Udaipur mandap palette question.", type="message", link_url="/messages"),
        Notification(user_id=vp_photo.user_id, title="New Booking Request", message="Arjun Mehta requested Intimate Elopement / Gala on your calendar.", type="booking", link_url="/vendor/bookings"),
        Notification(user_id=admin.id, title="Vendor Approval Pending", message="Amber Canopy Decor submitted a vendor registration awaiting verification.", type="admin", link_url="/admin/vendors"),
    ])

    # 11. Sample Report for Admin moderation testing
    db.add(
        Report(
            reporter_id=customer2.id,
            target_type="vendor",
            target_id=vendor_profiles[14].id,
            reason="Response delay inquiry",
            details="Sample moderation ticket: Verify updated portfolio turnaround time.",
            status="open",
        )
    )

    # 12. Sample Event Plan & Checklist for Customer 1
    sample_plan = EventPlan(
        customer_id=customer1.id,
        title="Ananya & Kabir's Udaipur Royal Wedding",
        event_type="Royal Wedding",
        event_date=today + timedelta(days=38),
        city="Udaipur",
        venue_name="Rajwada Courtyard & Estates",
        guest_count=350,
        total_budget=1500000,
        notes="Three-day celebration including Mehendi, Sangeet, and Courtyard Phere.",
    )
    db.add(sample_plan)
    db.flush()
    db.add_all([
        EventChecklistItem(event_plan_id=sample_plan.id, title="Lock Wedding Decor & Mandap Studio", category_label="Wedding Decorations", allocated_budget=340000, due_date=today + timedelta(days=10), is_completed=True),
        EventChecklistItem(event_plan_id=sample_plan.id, title="Finalize Reception Banquet Menu Tasting", category_label="Catering Services", allocated_budget=413000, due_date=today + timedelta(days=15), is_completed=False),
        EventChecklistItem(event_plan_id=sample_plan.id, title="Book Bridal Couture Makeup Trial", category_label="Makeup Artists", allocated_budget=100300, due_date=today + timedelta(days=20), is_completed=False),
    ])
    db.add_all([
        EventGuest(event_plan_id=sample_plan.id, full_name="Vikram & Meera Kapoor", email="vikram.kapoor@example.com", party_size=2, rsvp_status="attending", dietary_note="Jain vegetarian", table_label="Royal Family Table 1"),
        EventGuest(event_plan_id=sample_plan.id, full_name="Neha Singhania", email="neha.s@example.com", party_size=2, rsvp_status="pending", table_label="Friends Table 4"),
        EventGuest(event_plan_id=sample_plan.id, full_name="Rohan Deshmukh", email="rohan.d@example.com", party_size=1, rsvp_status="declined"),
    ])

    db.commit()

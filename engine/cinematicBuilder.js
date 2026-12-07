// ============================================================================
// VIMS WEBSTUDIO — 2026 CINEMATIC 3D + INTERACTIVE DYNAMIC WEBSITE ENGINE
// Uses Three.js (Interactive 60fps WebGL 3D), Swiper.js (Auto-Sliding Cards),
// Ken-Burns Auto-Changing Hero Photography, & 6 Distinct Industry Architectures!
// ============================================================================

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function detectCinematicCategory(lead) {
  const txt = `${lead.businessName || ''} ${lead.category || ''} ${lead.customInstruction || ''}`.toLowerCase();
  if (/jewel|gold|diamond|silver|bullion|ornament|silk|saree/.test(txt)) return 'jewellery';
  if (/hospital|clinic|medical|ortho|dental|dentist|doctor|eye|ivf|fertility|trauma|health/.test(txt)) return 'hospital';
  if (/fan|appliance|electronic|electrical|kitchen\s*equip|rhq|furniture|interior|home\s*store/.test(txt)) return 'appliances';
  if (/sweet|restaurant|chettinad|anjappar|dining|cafe|bakery|catering|food|pizza|steakhouse|mahal/.test(txt)) return 'food';
  if (/hotel|residency|resort|inn\b|castle|estancia|lodge|palace|stay|hospitality/.test(txt)) return 'hotel';
  return 'industrial';
}

function getIndustryAssets(kind, lead) {
  const variant = Number(lead.themeVariant) || 0;
  const cityShort = String(lead.city || 'Tamil Nadu').split(',')[0].trim();

  if (kind === 'jewellery') {
    const accents = [
      { bg: '#090608', surface: '#140d12', primary: '#d4af37', secondary: '#f5d061', text: '#fdfbf7', muted: '#c4b5a5' },
      { bg: '#071310', surface: '#0e211c', primary: '#e5b842', secondary: '#34d399', text: '#f8fafc', muted: '#a7f3d0' },
      { bg: '#16070c', surface: '#260d16', primary: '#f59e0b', secondary: '#fda4af', text: '#fffbeb', muted: '#fecdd3' }
    ];
    const pal = accents[variant % accents.length];
    return {
      kind: 'jewellery',
      layoutType: 'editorial-3d',
      fontHeading: "'Cormorant Garamond', Georgia, serif",
      fontBody: "'Plus Jakarta Sans', sans-serif",
      palette: pal,
      threeMode: 'diamond_ring',
      threeLabel: 'Interactive 3D 24K Gold & Solitaire Showcase — Drag to Rotate 360°',
      tickerText: '✦ TODAY’S LIVE SHOWROOM BULLION DESK: BIS 916 HALLMARK 22K GOLD • CERTIFIED GIA/IGI DIAMONDS • INSURED PAN-INDIA & NRI VIDEO CALL SHOPPING • ZERO WASTAGE SCHEMES AVAILABLE ✦',
      eyebrow: `HERITAGE FINE JEWELLERY • ${cityShort.toUpperCase()}`,
      headline: `Timeless Royal Craftsmanship by ${lead.businessName}`,
      subheadline: `Experience heirloom 22K BIS hallmarked bridal gold, solitaire diamonds & antique temple collections in ${lead.city}. Shop live on 1-on-1 VIP video call or reserve your private family showroom lounge.`,
      ctaPrimary: 'Explore 2026 Bridal Collection',
      ctaSecondary: 'Book VIP Video Shopping',
      heroSlides: [
        'https://images.unsplash.com/photo-1601121141461-9d6647bca1ed?auto=format&fit=crop&w=1400&q=85',
        'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1400&q=85',
        'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=1400&q=85'
      ],
      sliderTitle: '2026 Signature Jewellery Collections',
      sliderSub: 'Swipe or watch our curated bridal, diamond & heritage masterpieces slide live',
      cards: [
        {
          title: 'Grand Muhurtham Bridal Haram Sets',
          tag: 'BIS 916 Hallmarked',
          desc: 'Handcrafted temple nakshi & antique kundan bridal sets crafted by master artisans.',
          img: 'https://images.unsplash.com/photo-1601121141461-9d6647bca1ed?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: 'IGI Certified Solitaire Diamond Creations',
          tag: 'VVS-EF Clarity',
          desc: 'Dazzling diamond chokers, engagement rings & convertible cocktail necklaces.',
          img: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: 'Royal Antique & Chettinad Oddiyanam',
          tag: 'Heritage Edition',
          desc: 'Authentic South Indian heirloom vanki, jhumkas & bridal waistbands.',
          img: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: 'Digital Gold & Zero-Making Savings Plan',
          tag: '11-Month Smart Plan',
          desc: 'Pay monthly installments online in 30 seconds and redeem with zero making charges.',
          img: 'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: '1-on-1 NRI & Outstation Video Shopping',
          tag: 'Insured Worldwide',
          desc: 'Inspect every piece live in HD with our senior bridal stylist before doorstep delivery.',
          img: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80'
        }
      ],
      formTitle: 'Reserve Private Bridal Lounge / VIP Video Call',
      formFields: ['Your Name', 'Collection (Bridal Gold / Diamonds / Silver / Scheme)', 'Preferred Date & Time', 'WhatsApp / Mobile Number']
    };
  }

  if (kind === 'hotel') {
    const accents = [
      { bg: '#070c16', surface: '#10192b', primary: '#d4a359', secondary: '#38bdf8', text: '#f8fafc', muted: '#94a3b8' },
      { bg: '#110d0a', surface: '#1f1813', primary: '#f59e0b', secondary: '#fbbf24', text: '#fafaf9', muted: '#d6d3d1' },
      { bg: '#061414', surface: '#0e2424', primary: '#2dd4bf', secondary: '#facc15', text: '#f0fdfa', muted: '#99f6e4' }
    ];
    const pal = accents[variant % accents.length];
    return {
      kind: 'hotel',
      layoutType: 'cinema-slides',
      fontHeading: "'Playfair Display', Georgia, serif",
      fontBody: "'Plus Jakarta Sans', sans-serif",
      palette: pal,
      threeMode: 'luxury_crown_globe',
      threeLabel: 'Interactive 3D Hospitality Crest — Drag to Rotate',
      tickerText: `✦ DIRECT OFFICIAL HOTEL BOOKING • BEST TARIFF GUARANTEE (0% OTA COMMISSION) • COMPLIMENTARY BREAKFAST & EARLY CHECK-IN SUBJECT TO AVAILABILITY • ${lead.phone} ✦`,
      eyebrow: `LUXURY STAYS, DINING & BANQUETS • ${cityShort.toUpperCase()}`,
      headline: `Experience Signature Comfort & Grandeur at ${lead.businessName}`,
      subheadline: `Located in the heart of ${lead.city} (${lead.rating || lead.businessStrength}). Book luxury suites, rooftop fine dining & grand AC convention halls directly with zero third-party commission.`,
      ctaPrimary: 'Book Direct & Save 20%',
      ctaSecondary: 'Explore Suites & Halls',
      heroSlides: [
        'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1500&q=85',
        'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1500&q=85',
        'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1500&q=85',
        'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1500&q=85'
      ],
      sliderTitle: 'Luxury Suites, Fine Dining & Banquet Venues',
      sliderSub: 'Auto-sliding showcase of our rooms, suites, restaurants & wedding halls',
      cards: [
        {
          title: 'Executive Club & Presidential Suites',
          tag: 'Best Direct Tariff',
          desc: 'Plush king bedding, high-speed Wi-Fi, smart entertainment & panoramic city views.',
          img: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: 'Grand AC Banquet & Wedding Convention Halls',
          tag: '100 – 800 Guests',
          desc: 'Pillarless luxury halls for weddings, receptions, corporate summits & exhibitions.',
          img: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: 'Signature Rooftop & Multi-Cuisine Dining',
          tag: 'Live Chef Kitchen',
          desc: 'Authentic South Indian, Tandoor & Continental delicacies in an unforgettable ambiance.',
          img: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: 'Corporate Stay & Airport/Station Transfers',
          tag: '24/7 Concierge',
          desc: 'Dedicated corporate billing desk, boardrooms & seamless chauffeur pickup.',
          img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: 'Family Holiday & Temple/City Tour Packages',
          tag: 'All-Inclusive',
          desc: 'Curated local sightseeing, complimentary buffet breakfast & VIP family suites.',
          img: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80'
        }
      ],
      formTitle: 'Instant Direct Room / Banquet Hall Reservation',
      formFields: ['Guest / Company Name', 'Room Type or Banquet Event Date', 'Number of Guests / Nights', 'Mobile / WhatsApp Number']
    };
  }

  if (kind === 'appliances') {
    const accents = [
      { bg: '#060a14', surface: '#0f172a', primary: '#3b82f6', secondary: '#06b6d4', text: '#f8fafc', muted: '#94a3b8' },
      { bg: '#090d0b', surface: '#111c16', primary: '#10b981', secondary: '#34d399', text: '#f8fafc', muted: '#a7f3d0' },
      { bg: '#110a06', surface: '#1f130c', primary: '#f97316', secondary: '#fbbf24', text: '#fff7ed', muted: '#fed7aa' }
    ];
    const pal = accents[variant % accents.length];
    return {
      kind: 'appliances',
      layoutType: 'tech-3d-fan',
      fontHeading: "'Space Grotesk', sans-serif",
      fontBody: "'Plus Jakarta Sans', sans-serif",
      palette: pal,
      threeMode: 'smart_fan',
      threeLabel: 'Interactive 3D Aerodynamic Smart Fan — Click Speed Controls Below!',
      tickerText: `✦ MULTI-BRAND MEGA SHOWROOM • ZERO DOWN-PAYMENT 0% EMI • SAME-DAY DELIVERY & INSTALLATION ACROSS ${cityShort.toUpperCase()} • 100% BRAND WARRANTY ✦`,
      eyebrow: `NEXT-GEN SMART APPLIANCES & ELECTRONICS • ${cityShort.toUpperCase()}`,
      headline: `Upgrade Every Room with ${lead.businessName}`,
      subheadline: `Trusted across ${lead.city} (${lead.rating || lead.businessStrength}). Test our interactive 3D smart fan live, slide through 2026’s top inverter ACs, refrigerators & modular kitchen appliances, and get instant showroom pricing.`,
      ctaPrimary: 'Browse Live Deals Slider',
      ctaSecondary: 'Request Instant Price Quote',
      heroSlides: [
        'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1400&q=85',
        'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1400&q=85',
        'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=1400&q=85'
      ],
      sliderTitle: 'Trending 2026 Home & Kitchen Appliances',
      sliderSub: 'Auto-sliding showcase — drag left/right or click any product for instant showroom price',
      cards: [
        {
          title: 'BLDC Smart Remote Designer Ceiling Fans',
          tag: 'Saves 65% Power',
          desc: 'Whisper-quiet brushless motors, LED mood lighting & smart voice/remote control.',
          img: 'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: '5-Star AI Dual-Inverter Split Air Conditioners',
          tag: 'Same-Day Install',
          desc: 'Instant turbo cooling at 52°C ambient temperature with 10-year compressor warranty.',
          img: 'https://images.unsplash.com/photo-1585338107529-13afc5f02586?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: 'Convertible Side-by-Side Refrigerators & Washers',
          tag: '0% Easy EMI',
          desc: 'Smart inverter frost-free refrigerators & AI direct-drive front-load washing machines.',
          img: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: 'Auto-Clean Kitchen Chimneys, Hobs & Grinders',
          tag: 'Combo Festival Offer',
          desc: 'Filterless motion-sensor chimneys, toughened glass hobs & heavy-duty wet grinders.',
          img: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: '4K QLED Smart TVs & Dolby Home Theatre',
          tag: 'Exchange Bonus',
          desc: 'Bezel-less cinema displays with Dolby Vision-Atmos and instant wall-mount setup.',
          img: 'https://images.unsplash.com/photo-1593784991095-a205069470b6?auto=format&fit=crop&w=800&q=80'
        }
      ],
      formTitle: 'Get Best Showroom Offer & Same-Day Delivery',
      formFields: ['Customer Name', 'Appliance / Brand Needed', 'Delivery Area in ' + cityShort, 'Mobile / WhatsApp Number']
    };
  }

  if (kind === 'hospital') {
    const accents = [
      { bg: '#06101e', surface: '#0d1e36', primary: '#0ea5e9', secondary: '#10b981', text: '#f8fafc', muted: '#94a3b8' },
      { bg: '#061614', surface: '#0c2925', primary: '#14b8a6', secondary: '#38bdf8', text: '#f0fdfa', muted: '#99f6e4' },
      { bg: '#0d0c22', surface: '#17153b', primary: '#6366f1', secondary: '#06b6d4', text: '#f8fafc', muted: '#c7d2fe' }
    ];
    const pal = accents[variant % accents.length];
    return {
      kind: 'hospital',
      layoutType: 'medical-3d-helix',
      fontHeading: "'Outfit', sans-serif",
      fontBody: "'Plus Jakarta Sans', sans-serif",
      palette: pal,
      threeMode: 'medical_helix',
      threeLabel: 'Interactive 3D Precision Diagnostics & Life-Care Helix',
      tickerText: `✦ 24/7 EMERGENCY, TRAUMA & CRITICAL CARE ICU • 100% CASHLESS INSURANCE & CORPORATE TPA DESK • ZERO-WAIT ONLINE DOCTOR APPOINTMENT • ${lead.phone} ✦`,
      eyebrow: `ADVANCED MULTI-SPECIALITY HEALTHCARE • ${cityShort.toUpperCase()}`,
      headline: `World-Class Specialists & Compassionate Care at ${lead.businessName}`,
      subheadline: `Trusted medical institution in ${lead.city} (${lead.rating || lead.businessStrength}). Book priority consultations with senior consultants, explore modular surgical centers, and access 24/7 emergency care.`,
      ctaPrimary: 'Book Doctor Appointment',
      ctaSecondary: 'Explore Specialties',
      heroSlides: [
        'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1400&q=85',
        'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=1400&q=85',
        'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=1400&q=85'
      ],
      sliderTitle: 'Centers of Clinical Excellence & Diagnostics',
      sliderSub: 'Swipe through our super-speciality departments & 24/7 patient facilities',
      cards: [
        {
          title: 'Cardiology, Heart Institute & Cath Lab',
          tag: '24/7 Cardiac Care',
          desc: 'Interventional cardiology, angiography & preventive heart checkups by senior specialists.',
          img: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: 'Orthopaedics, Robotic Joint & Spine Surgery',
          tag: 'Rapid Recovery',
          desc: 'Total knee/hip replacement, arthroscopy & 24/7 fracture trauma care unit.',
          img: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: '3T MRI, 128-Slice CT & Automated Pathology',
          tag: 'Digital PDF Reports',
          desc: 'Precision high-speed imaging & executive full-body master health checkup packages.',
          img: 'https://images.unsplash.com/photo-1581595220892-b0739db3ba8c?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: 'Maternity, Pediatrics & Laparoscopic Surgery',
          tag: 'Modular OTs',
          desc: 'Dedicated NICU, painless delivery suites & minimally invasive keyhole surgeries.',
          img: 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: 'Cashless Health Insurance & Tele-Consultation',
          tag: 'All Major TPAs',
          desc: 'Seamless cashless admission desk & video consultations for outstation patients.',
          img: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=800&q=80'
        }
      ],
      formTitle: 'Book Priority Doctor Appointment / Health Checkup',
      formFields: ['Patient Full Name', 'Select Department / Specialist', 'Preferred Date & Slot', 'Mobile / WhatsApp Number']
    };
  }

  if (kind === 'food') {
    const accents = [
      { bg: '#110805', surface: '#1e100a', primary: '#f97316', secondary: '#fbbf24', text: '#fffbeb', muted: '#fed7aa' },
      { bg: '#14070a', surface: '#250d13', primary: '#e11d48', secondary: '#f59e0b', text: '#fff1f2', muted: '#fecdd3' }
    ];
    const pal = accents[variant % accents.length];
    return {
      kind: 'food',
      layoutType: 'cinema-slides',
      fontHeading: "'Cormorant Garamond', Georgia, serif",
      fontBody: "'Outfit', sans-serif",
      palette: pal,
      threeMode: 'luxury_crown_globe',
      threeLabel: 'Interactive 3D Culinary Heritage Emblem',
      tickerText: `✦ AUTHENTIC HERITAGE RECIPES • HYGIENIC PURE INGREDIENTS • CORPORATE GIFT HAMPERS, BULK PARTY CATERING & BANQUET BOOKINGS OPEN • ${lead.phone} ✦`,
      eyebrow: `ICONIC TASTE & GRAND CELEBRATIONS • ${cityShort.toUpperCase()}`,
      headline: `Savor Legendary Flavors & Hospitality at ${lead.businessName}`,
      subheadline: `Loved by thousands across ${lead.city} (${lead.rating || lead.businessStrength}). Order fresh festive assortments, reserve VIP family dining tables, or book grand wedding & corporate catering.`,
      ctaPrimary: 'Explore Signature Menu',
      ctaSecondary: 'Book Table / Catering',
      heroSlides: [
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1400&q=85',
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1400&q=85',
        'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1400&q=85'
      ],
      sliderTitle: 'Signature Specialties, Gifting & Banquet Experiences',
      sliderSub: 'Swipe through our iconic bestsellers, festive gift boxes & celebration venues',
      cards: [
        {
          title: 'Signature Heritage Feast & Chef Specials',
          tag: ' #1 Bestseller',
          desc: 'Crafted daily using traditional spices, pure ghee & time-honored family recipes.',
          img: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: 'Royal Wedding & Corporate Gift Hampers',
          tag: 'Custom Branding',
          desc: 'Luxury assorted sweet & savory boxes with pan-India & international express shipping.',
          img: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: 'VIP Family Dining & Banquet Celebrations',
          tag: 'Instant Table Hold',
          desc: 'Air-conditioned family dining lounges & grand halls for 50 to 1,000+ guests.',
          img: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80'
        },
        {
          title: 'Outdoor Live-Counter Event Catering',
          tag: 'Full Service Team',
          desc: 'Bespoke menus for weddings, housewarmings & corporate galas across ' + cityShort + '.',
          img: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80'
        }
      ],
      formTitle: 'Reserve Family Table / Bulk Catering & Gift Inquiry',
      formFields: ['Your Name', 'Requirement (Dining / Catering / Festive Gift Boxes)', 'Event Date & Guest Count', 'Mobile / WhatsApp Number']
    };
  }

  // Default: Industrial / HVAC / Plumbing / Commercial Services
  const accents = [
    { bg: '#070b14', surface: '#111827', primary: '#3b82f6', secondary: '#f97316', text: '#f8fafc', muted: '#94a3b8' },
    { bg: '#090d16', surface: '#162032', primary: '#06b6d4', secondary: '#10b981', text: '#f8fafc', muted: '#94a3b8' }
  ];
  const pal = accents[variant % accents.length];
  return {
    kind: 'industrial',
    layoutType: 'industrial-3d-gear',
    fontHeading: "'Space Grotesk', sans-serif",
    fontBody: "'Plus Jakarta Sans', sans-serif",
    palette: pal,
    threeMode: 'turbine_gear',
    threeLabel: 'Interactive 3D Precision Engineering Rotor — Drag to Inspect',
    tickerText: `✦ LICENSED, INSURED & CERTIFIED COMMERCIAL SPECIALISTS • RAPID ON-SITE DISPATCH • TRANSPARENT UPFRONT QUOTES • ${lead.phone} ✦`,
    eyebrow: `PREMIER COMMERCIAL & TECHNICAL SOLUTIONS • ${cityShort.toUpperCase()}`,
    headline: `Precision Performance & Trusted Service by ${lead.businessName}`,
    subheadline: `Serving residential & commercial clients across ${lead.city} (${lead.rating || lead.businessStrength}). Engineered for reliability, fast turnaround, and guaranteed workmanship.`,
    ctaPrimary: 'Get Instant Free Estimate',
    ctaSecondary: 'Explore Services',
    heroSlides: [
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1581092335397-9583eb92d232?auto=format&fit=crop&w=1400&q=85'
    ],
    sliderTitle: 'Core Capabilities, Equipment & Service Divisions',
    sliderSub: 'Auto-sliding overview of our certified solutions & rapid-response services',
    cards: [
      {
        title: '24/7 Priority Commercial & Residential Dispatch',
        tag: 'Rapid Response',
        desc: 'Fully equipped service fleet ready for urgent installations, diagnostics & repairs.',
        img: 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&w=800&q=80'
      },
      {
        title: 'Turnkey System Installation & Upgrades',
        tag: 'Energy Efficient',
        desc: 'High-efficiency modern equipment engineered to cut operating costs by up to 35%.',
        img: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80'
      },
      {
        title: 'Annual Preventive Maintenance (AMC) Plans',
        tag: 'Zero Downtime',
        desc: 'Scheduled multi-point inspections & priority SLA support for peace of mind.',
        img: 'https://images.unsplash.com/photo-1581092335397-9583eb92d232?auto=format&fit=crop&w=800&q=80'
      },
      {
        title: 'Custom Commercial Projects & Bulk Supply',
        tag: 'Dedicated Engineer',
        desc: 'Tailored B2B quotes, site audits & certified execution across ' + cityShort + '.',
        img: 'https://images.unsplash.com/photo-1565008447742-97f6f38c985c?auto=format&fit=crop&w=800&q=80'
      }
    ],
    formTitle: 'Request Instant Service Dispatch / Project Quote',
    formFields: ['Your Name / Company', 'Service or Equipment Needed', 'Location / Address', 'Phone / Email']
  };
}

function buildCinematicWebsiteHTML(lead, maxStage = 8) {
  const kind = detectCinematicCategory(lead);
  const spec = getIndustryAssets(kind, lead);
  const p = spec.palette;
  const audit = lead.liveAuditData || {};
  const stage = Number(maxStage) || 8;

  // Merge any real scraped images from their actual site into the slider cards safely (with onerror fallback to Unsplash!)
  const scrapedImgs = Array.isArray(audit.extractedImages) ? audit.extractedImages : [];
  const dynamicNav = (audit.extractedNavItems && audit.extractedNavItems.length >= 2)
    ? audit.extractedNavItems.slice(0, 3)
    : ['Showcase', 'Collections', 'Reviews'];
  const analyzedTopics = (audit.extractedHeadings || []).slice(0, 5);

  const initials = String(lead.businessName || 'VB')
    .split(/\s+/)
    .slice(0, 2)
    .map(w => (w[0] || '').toUpperCase())
    .join('');

  // Progressive build visualization for stages 1..3 during the 9-step animation
  if (stage < 4) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;700;800&display=swap" rel="stylesheet" />
  <style>
    body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center; background:${p.bg}; color:${p.text}; font-family:'Plus Jakarta Sans',sans-serif; text-align:center; padding:32px; }
    .box { max-width:520px; background:${p.surface}; border:1px solid rgba(255,255,255,0.12); border-radius:20px; padding:32px; box-shadow:0 24px 60px rgba(0,0,0,0.5); }
    .pulse { width:54px; height:54px; border-radius:16px; margin:0 auto 16px; background:linear-gradient(135deg, ${p.primary}, ${p.secondary}); display:flex; align-items:center; justify-content:center; font-weight:800; font-size:1.2rem; color:#000; animation:spin 2.4s infinite ease-in-out; }
    @keyframes spin { 0%,100%{transform:rotateY(0deg) scale(1);} 50%{transform:rotateY(180deg) scale(1.08);} }
    .swatches { display:flex; justify-content:center; gap:10px; margin-top:18px; }
    .sw { width:26px; height:26px; border-radius:50%; border:2px solid rgba(255,255,255,0.3); }
  </style>
</head>
<body>
  <div class="box">
    <div class="pulse">${esc(initials)}</div>
    <div style="font-size:0.75rem;letter-spacing:1.5px;color:${p.primary};font-weight:800;margin-bottom:6px;">BUILDING 3D + DYNAMIC 2026 EXPERIENCE</div>
    <h2 style="margin:0 0 8px;font-size:1.3rem;">${esc(lead.businessName)}</h2>
    <p style="margin:0;font-size:0.85rem;color:${p.muted};">
      ${stage === 1 ? 'Initializing 3D WebGL scene & dark luxury canvas...' : stage === 2 ? 'Loading bespoke editorial typography & motion shaders...' : 'Calibrating brand palette, hero photo slider & Swiper carousel...'}
    </p>
    <div class="swatches">
      <span class="sw" style="background:${p.bg}"></span>
      <span class="sw" style="background:${p.surface}"></span>
      <span class="sw" style="background:${p.primary}"></span>
      <span class="sw" style="background:${p.secondary}"></span>
    </div>
  </div>
</body>
</html>`;
  }

  const showHero = stage >= 5;
  const showSliderAnd3D = stage >= 6;
  const showFooter = stage >= 7;

  const slidesJson = JSON.stringify(spec.heroSlides);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(lead.businessName)} — Official 2026 Experience</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Outfit:wght@400;600;700;800&family=Playfair+Display:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css" />
  <style>
    :root {
      --bg: ${p.bg};
      --surface: ${p.surface};
      --primary: ${p.primary};
      --secondary: ${p.secondary};
      --text: ${p.text};
      --muted: ${p.muted};
      --font-head: ${spec.fontHeading};
      --font-body: ${spec.fontBody};
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; }
    body {
      font-family: var(--font-body);
      background: var(--bg);
      color: var(--text);
      overflow-x: hidden;
      line-height: 1.55;
    }

    /* Animated Live Marquee Ticker */
    .marquee-bar {
      background: linear-gradient(90deg, var(--primary), var(--secondary), var(--primary));
      color: #06080d;
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.8px;
      padding: 7px 0;
      overflow: hidden;
      white-space: nowrap;
    }
    .marquee-track {
      display: inline-block;
      padding-left: 100%;
      animation: tickerMove 26s linear infinite;
    }
    @keyframes tickerMove {
      0% { transform: translateX(0); }
      100% { transform: translateX(-100%); }
    }

    /* Glassmorphic Sticky Navbar */
    header {
      position: sticky;
      top: 0;
      z-index: 200;
      background: rgba(8, 11, 18, 0.82);
      backdrop-filter: blur(18px);
      border-bottom: 1px solid rgba(255, 255, 255, 0.09);
      padding: 13px 28px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .brand-lockup { display: flex; align-items: center; gap: 12px; text-decoration: none; color: var(--text); }
    .brand-monogram {
      width: 42px; height: 42px; border-radius: 12px;
      background: linear-gradient(135deg, var(--primary), var(--secondary));
      color: #07090e; font-weight: 900; font-size: 1rem;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 8px 24px rgba(0,0,0,0.45);
    }
    .brand-name { font-family: var(--font-head); font-size: 1.2rem; font-weight: 700; letter-spacing: 0.2px; line-height: 1.1; }
    .brand-loc { font-size: 0.7rem; color: var(--muted); }
    .nav-menu { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
    .nav-menu a { color: var(--text); text-decoration: none; font-size: 0.8rem; font-weight: 600; opacity: 0.86; transition: opacity 0.2s, color 0.2s; }
    .nav-menu a:hover { opacity: 1; color: var(--primary); }
    .btn-glow {
      background: linear-gradient(135deg, var(--primary), var(--secondary));
      color: #06080e !important;
      font-weight: 800 !important;
      padding: 9px 18px;
      border-radius: 999px;
      border: none;
      cursor: pointer;
      font-size: 0.8rem;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      box-shadow: 0 8px 25px rgba(0,0,0,0.35);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .btn-glow:hover { transform: translateY(-2px); box-shadow: 0 12px 30px rgba(0,0,0,0.5); }
    .btn-outline-glass {
      background: rgba(255,255,255,0.07);
      border: 1px solid rgba(255,255,255,0.24);
      color: var(--text);
      font-weight: 700;
      padding: 9px 18px;
      border-radius: 999px;
      text-decoration: none;
      font-size: 0.8rem;
      backdrop-filter: blur(8px);
      transition: all 0.2s;
    }
    .btn-outline-glass:hover { border-color: var(--primary); color: var(--primary); }

    /* CINEMATIC HERO WITH AUTO-CROSSFADING KEN-BURNS SLIDESHOW + 3D STAGE */
    .hero-stage {
      position: relative;
      min-height: 540px;
      display: flex;
      align-items: center;
      overflow: hidden;
      padding: 46px 28px;
    }
    .hero-bg-slides {
      position: absolute;
      inset: 0;
      z-index: 0;
    }
    .hero-bg-slide {
      position: absolute;
      inset: 0;
      background-size: cover;
      background-position: center;
      opacity: 0;
      transform: scale(1.04);
      transition: opacity 1.3s ease-in-out, transform 6s ease-out;
    }
    .hero-bg-slide.active {
      opacity: 0.34;
      transform: scale(1.12);
    }
    .hero-gradient-mask {
      position: absolute;
      inset: 0;
      z-index: 1;
      background: radial-gradient(circle at 75% 45%, rgba(0,0,0,0.35) 0%, var(--bg) 82%),
                  linear-gradient(180deg, rgba(0,0,0,0.45) 0%, var(--bg) 100%);
    }
    .hero-container {
      position: relative;
      z-index: 3;
      max-width: 1180px;
      margin: 0 auto;
      width: 100%;
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
      gap: 28px;
      align-items: center;
    }
    @media (max-width: 820px) {
      .hero-container { grid-template-columns: 1fr; }
    }
    .eyebrow-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 14px;
      border-radius: 999px;
      background: rgba(255,255,255,0.08);
      border: 1px solid rgba(255,255,255,0.16);
      color: var(--primary);
      font-size: 0.7rem;
      font-weight: 800;
      letter-spacing: 1.1px;
      margin-bottom: 14px;
    }
    .hero-h1 {
      font-family: var(--font-head);
      font-size: clamp(2rem, 3.8vw, 3.15rem);
      line-height: 1.12;
      font-weight: 700;
      margin-bottom: 14px;
      text-shadow: 0 8px 30px rgba(0,0,0,0.5);
    }
    .hero-sub {
      font-size: 0.94rem;
      color: var(--muted);
      max-width: 560px;
      margin-bottom: 22px;
    }
    .hero-cta-group { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 24px; }
    .slide-dots { display: flex; gap: 7px; align-items: center; margin-top: 6px; }
    .s-dot { width: 24px; height: 4px; border-radius: 99px; background: rgba(255,255,255,0.22); cursor: pointer; transition: all 0.3s; }
    .s-dot.active { width: 42px; background: var(--primary); }

    .trust-metrics {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-top: 18px;
    }
    .metric-glass {
      background: rgba(255,255,255,0.05);
      border: 1px solid rgba(255,255,255,0.1);
      backdrop-filter: blur(12px);
      padding: 11px 13px;
      border-radius: 14px;
    }
    .metric-glass strong { display: block; font-size: 0.92rem; color: var(--primary); font-weight: 800; }
    .metric-glass span { font-size: 0.69rem; color: var(--muted); }

    /* INTERACTIVE 3D WEBGL SHOWCASE POD */
    .stage-3d-pod {
      background: radial-gradient(circle at 50% 35%, rgba(255,255,255,0.09), rgba(0,0,0,0.55));
      border: 1px solid rgba(255,255,255,0.15);
      border-radius: 24px;
      padding: 14px;
      backdrop-filter: blur(16px);
      box-shadow: 0 28px 70px rgba(0,0,0,0.6);
      text-align: center;
      position: relative;
    }
    #webgl-canvas-wrap {
      width: 100%;
      height: 300px;
      border-radius: 16px;
      overflow: hidden;
      cursor: grab;
      position: relative;
    }
    #webgl-canvas-wrap:active { cursor: grabbing; }
    .pod-caption {
      font-size: 0.71rem;
      color: var(--muted);
      margin-top: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .speed-chip {
      background: rgba(255,255,255,0.08);
      border: 1px solid rgba(255,255,255,0.2);
      color: var(--text);
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 0.68rem;
      font-weight: 700;
      cursor: pointer;
    }
    .speed-chip.active, .speed-chip:hover { background: var(--primary); color: #05070c; border-color: var(--primary); }

    /* SWIPER AUTO-SLIDING PRODUCT / SUITE / COLLECTION CAROUSEL */
    .showcase-section {
      max-width: 1180px;
      margin: 0 auto;
      padding: 44px 28px 30px;
    }
    .sec-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 24px;
    }
    .sec-header h2 {
      font-family: var(--font-head);
      font-size: clamp(1.55rem, 2.6vw, 2.2rem);
      font-weight: 700;
    }
    .sec-header p { font-size: 0.84rem; color: var(--muted); }

    .swiper { width: 100%; padding: 10px 4px 44px !important; }
    .lux-slide-card {
      background: var(--surface);
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 20px;
      overflow: hidden;
      height: 100%;
      display: flex;
      flex-direction: column;
      transition: transform 0.35s ease, border-color 0.35s ease, box-shadow 0.35s ease;
      box-shadow: 0 16px 38px rgba(0,0,0,0.4);
    }
    .lux-slide-card:hover {
      transform: translateY(-7px);
      border-color: var(--primary);
      box-shadow: 0 22px 50px rgba(0,0,0,0.65);
    }
    .card-img-box {
      position: relative;
      height: 205px;
      overflow: hidden;
      background: #111;
    }
    .card-img-box img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.6s ease;
    }
    .lux-slide-card:hover .card-img-box img { transform: scale(1.09); }
    .card-tag-float {
      position: absolute;
      top: 12px;
      left: 12px;
      background: rgba(6, 9, 15, 0.82);
      backdrop-filter: blur(8px);
      border: 1px solid var(--primary);
      color: var(--primary);
      font-size: 0.68rem;
      font-weight: 800;
      padding: 4px 10px;
      border-radius: 999px;
    }
    .card-body {
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      flex: 1;
    }
    .card-body h3 { font-size: 1rem; font-weight: 800; line-height: 1.3; }
    .card-body p { font-size: 0.79rem; color: var(--muted); flex: 1; }
    .card-action-link {
      margin-top: 6px;
      color: var(--primary);
      font-size: 0.78rem;
      font-weight: 800;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .swiper-pagination-bullet { background: #fff !important; opacity: 0.3; }
    .swiper-pagination-bullet-active { background: var(--primary) !important; opacity: 1; width: 22px !important; border-radius: 99px !important; }

    /* MIGRATED LIVE BUSINESS HIGHLIGHTS + BOOKING SPLIT */
    .interactive-booking-wrap {
      max-width: 1180px;
      margin: 12px auto 48px;
      padding: 0 28px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      align-items: stretch;
    }
    @media (max-width: 820px) { .interactive-booking-wrap { grid-template-columns: 1fr; } }
    .glass-panel {
      background: var(--surface);
      border: 1px solid rgba(255,255,255,0.11);
      border-radius: 22px;
      padding: 26px;
      box-shadow: 0 20px 50px rgba(0,0,0,0.4);
    }
    .topic-pills { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
    .topic-pill {
      background: rgba(255,255,255,0.06);
      border: 1px solid rgba(255,255,255,0.14);
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 600;
    }
    .lux-input {
      width: 100%;
      background: rgba(0,0,0,0.35);
      border: 1px solid rgba(255,255,255,0.16);
      color: var(--text);
      padding: 11px 14px;
      border-radius: 11px;
      font-family: inherit;
      font-size: 0.83rem;
      margin-bottom: 10px;
      outline: none;
    }
    .lux-input:focus { border-color: var(--primary); }
    .ok-banner {
      display: none;
      margin-top: 10px;
      padding: 10px 14px;
      border-radius: 10px;
      background: rgba(16, 185, 129, 0.18);
      border: 1px solid #10b981;
      color: #6ee7b7;
      font-size: 0.8rem;
      font-weight: 700;
    }

    footer {
      border-top: 1px solid rgba(255,255,255,0.1);
      background: rgba(0,0,0,0.55);
      padding: 28px;
      text-align: center;
      font-size: 0.79rem;
      color: var(--muted);
    }
    .footer-inner {
      max-width: 1180px;
      margin: 0 auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }
  </style>
</head>
<body>
  <div class="marquee-bar">
    <div class="marquee-track">${esc(spec.tickerText)}</div>
  </div>

  <header>
    <a href="#" class="brand-lockup">
      <div class="brand-monogram">${esc(initials)}</div>
      <div>
        <div class="brand-name">${esc(lead.businessName)}</div>
        <div class="brand-loc">📍 ${esc(lead.city)}</div>
      </div>
    </a>
    <nav class="nav-menu">
      ${dynamicNav.map(item => `<a href="#collections">${esc(item)}</a>`).join('')}
      <a href="#reserve">Contact</a>
      <a href="#reserve" class="btn-glow">📞 ${esc(lead.phone)}</a>
    </nav>
  </header>

  ${showHero ? `
  <section class="hero-stage">
    <div class="hero-bg-slides" id="hero-slides-box">
      ${spec.heroSlides.map((url, i) => `
        <div class="hero-bg-slide ${i === 0 ? 'active' : ''}" style="background-image:url('${url}')"></div>
      `).join('')}
    </div>
    <div class="hero-gradient-mask"></div>

    <div class="hero-container">
      <div>
        <div class="eyebrow-pill">✦ ${esc(spec.eyebrow)}</div>
        <h1 class="hero-h1">${esc(spec.headline)}</h1>
        <p class="hero-sub">${esc(spec.subheadline)}</p>
        <div class="hero-cta-group">
          <a href="#collections" class="btn-glow">${esc(spec.ctaPrimary)} →</a>
          <a href="#reserve" class="btn-outline-glass">${esc(spec.ctaSecondary)}</a>
        </div>
        <div class="slide-dots" id="hero-slide-dots">
          ${spec.heroSlides.map((_, i) => `<span class="s-dot ${i === 0 ? 'active' : ''}" onclick="jumpSlide(${i})"></span>`).join('')}
        </div>
        <div class="trust-metrics">
          <div class="metric-glass">
            <strong>${esc(lead.rating || '4.4 ★ Rated')}</strong>
            <span>Customer Trust</span>
          </div>
          <div class="metric-glass">
            <strong>${esc(lead.yearsRunning)}</strong>
            <span>Proven Legacy</span>
          </div>
          <div class="metric-glass">
            <strong>Direct Official</strong>
            <span>Priority Service Desk</span>
          </div>
        </div>
      </div>

      ${showSliderAnd3D ? `
      <div class="stage-3d-pod">
        <div id="webgl-canvas-wrap"></div>
        <div class="pod-caption">
          <span>✨ ${esc(spec.threeLabel)}</span>
          ${spec.threeMode === 'smart_fan' ? `
            <span>
              <button type="button" class="speed-chip" onclick="setFanSpeed(0.03, this)">Eco</button>
              <button type="button" class="speed-chip active" onclick="setFanSpeed(0.09, this)">Normal</button>
              <button type="button" class="speed-chip" onclick="setFanSpeed(0.22, this)">Turbo</button>
            </span>
          ` : ''}
        </div>
      </div>
      ` : ''}
    </div>
  </section>
  ` : ''}

  ${showSliderAnd3D ? `
  <section id="collections" class="showcase-section">
    <div class="sec-header">
      <div>
        <div style="font-size:0.72rem;font-weight:800;color:var(--primary);letter-spacing:1.2px;margin-bottom:4px;">INTERACTIVE LIVE SLIDER</div>
        <h2>${esc(spec.sliderTitle)}</h2>
        <p>${esc(spec.sliderSub)}</p>
      </div>
      <a href="#reserve" class="btn-outline-glass">View All &amp; Enquire →</a>
    </div>

    <div class="swiper myLuxSwiper">
      <div class="swiper-wrapper">
        ${spec.cards.map((c, idx) => {
          const primaryImg = scrapedImgs[idx] || c.img;
          return `
            <div class="swiper-slide">
              <div class="lux-slide-card">
                <div class="card-img-box">
                  <img src="${esc(primaryImg)}" onerror="this.onerror=null;this.src='${c.img}';" alt="${esc(c.title)}" loading="lazy" />
                  <span class="card-tag-float">${esc(c.tag)}</span>
                </div>
                <div class="card-body">
                  <h3>${esc(c.title)}</h3>
                  <p>${esc(c.desc)}</p>
                  <a href="#reserve" class="card-action-link" onclick="prefillInterest('${esc(c.title)}')">Enquire / Book Now →</a>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      <div class="swiper-pagination"></div>
    </div>
  </section>

  <section id="reserve" class="interactive-booking-wrap">
    <div class="glass-panel">
      <div style="font-size:0.72rem;font-weight:800;color:var(--primary);letter-spacing:1.2px;margin-bottom:6px;">WHY CHOOSE ${esc(lead.businessName.toUpperCase())}</div>
      <h3 style="font-family:var(--font-head);font-size:1.65rem;margin-bottom:10px;">Trusted Destination in ${esc(lead.city)}</h3>
      <p style="font-size:0.86rem;color:var(--muted);margin-bottom:14px;">
        ${esc(audit.metaDescription || `${lead.businessName} combines decades of trusted reputation with modern 2026 digital convenience, instant customer support, and verified quality.`)}
      </p>
      <div class="topic-pills">
        <span class="topic-pill">✓ ${esc(lead.category)}</span>
        <span class="topic-pill">✓ ${esc(lead.rating || 'Top Rated')}</span>
        <span class="topic-pill">✓ Direct Desk: ${esc(lead.phone)}</span>
        ${analyzedTopics.map(t => `<span class="topic-pill">✦ ${esc(t)}</span>`).join('')}
      </div>
      <div style="margin-top:20px;padding-top:16px;border-top:1px solid rgba(255,255,255,0.1);font-size:0.82rem;color:var(--muted);">
        <div><strong style="color:var(--text);">Official Email:</strong> ${esc(lead.email)}</div>
        <div style="margin-top:4px;"><strong style="color:var(--text);">Direct Hotline:</strong> ${esc(lead.phone)}</div>
      </div>
    </div>

    <div class="glass-panel">
      <div style="font-size:0.72rem;font-weight:800;color:var(--primary);letter-spacing:1.2px;margin-bottom:6px;">INSTANT ONLINE PRIORITY DESK</div>
      <h3 style="font-family:var(--font-head);font-size:1.5rem;margin-bottom:14px;">${esc(spec.formTitle)}</h3>
      ${spec.formFields.map((f, idx) => `
        <input type="text" id="form-f-${idx}" class="lux-input" placeholder="${esc(f)}" />
      `).join('')}
      <button type="button" class="btn-glow" style="width:100%;justify-content:center;padding:12px;margin-top:4px;" onclick="document.getElementById('booking-ok').style.display='block'">
        Confirm Priority Request →
      </button>
      <div id="booking-ok" class="ok-banner">
        ✓ Thank you! Your priority request has been sent to ${esc(lead.businessName)} (${esc(lead.phone)}).
      </div>
    </div>
  </section>
  ` : ''}

  ${showFooter ? `
  <footer>
    <div class="footer-inner">
      <div><strong style="color:var(--text);">${esc(lead.businessName)}</strong> • ${esc(lead.city)}</div>
      <div>📞 ${esc(lead.phone)} &nbsp;|&nbsp; ✉️ ${esc(lead.email)} &nbsp;|&nbsp; 🌐 ${esc(lead.shortSubdomain)}.vimsenterprise.com</div>
    </div>
  </footer>
  ` : ''}

  <script src="https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
  <script>
    // 1. Auto-Changing Hero Photography Slider
    var currentHeroIdx = 0;
    var slideEls = document.querySelectorAll('.hero-bg-slide');
    var dotEls = document.querySelectorAll('.s-dot');
    function jumpSlide(idx) {
      if (!slideEls.length) return;
      currentHeroIdx = idx % slideEls.length;
      slideEls.forEach(function(el, i) { el.classList.toggle('active', i === currentHeroIdx); });
      dotEls.forEach(function(el, i) { el.classList.toggle('active', i === currentHeroIdx); });
    }
    if (slideEls.length > 1) {
      setInterval(function() { jumpSlide(currentHeroIdx + 1); }, 3800);
    }

    function prefillInterest(title) {
      var el = document.getElementById('form-f-1');
      if (el) { el.value = title; el.focus(); }
    }

    // 2. Swiper Auto-Sliding Cards Carousel
    if (typeof Swiper !== 'undefined' && document.querySelector('.myLuxSwiper')) {
      new Swiper('.myLuxSwiper', {
        slidesPerView: 1.15,
        spaceBetween: 18,
        loop: true,
        grabCursor: true,
        autoplay: { delay: 2600, disableOnInteraction: false },
        pagination: { el: '.swiper-pagination', clickable: true },
        breakpoints: {
          620: { slidesPerView: 2.1 },
          980: { slidesPerView: 3.1 }
        }
      });
    }

    // 3. Three.js Interactive 60fps 3D Product / Brand Showcase
    var spinSpeed = 0.09;
    function setFanSpeed(spd, btn) {
      spinSpeed = spd;
      document.querySelectorAll('.speed-chip').forEach(function(b) { b.classList.remove('active'); });
      if (btn) btn.classList.add('active');
    }

    (function initThreeShowcase() {
      var wrap = document.getElementById('webgl-canvas-wrap');
      if (!wrap || typeof THREE === 'undefined') return;

      var w = wrap.clientWidth || 380;
      var h = wrap.clientHeight || 300;
      var scene = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
      camera.position.set(0, 0.4, 5.2);

      var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      wrap.appendChild(renderer.domElement);

      var amb = new THREE.AmbientLight(0xffffff, 0.85);
      scene.add(amb);
      var dir1 = new THREE.DirectionalLight(0xffffff, 1.35);
      dir1.position.set(4, 6, 5);
      scene.add(dir1);
      var pt = new THREE.PointLight('${p.primary}', 1.8, 18);
      pt.position.set(-3, -2, 4);
      scene.add(pt);

      var root = new THREE.Group();
      scene.add(root);

      var mode = '${spec.threeMode}';
      var goldMat = new THREE.MeshStandardMaterial({ color: '${p.primary}', metalness: 0.88, roughness: 0.18 });
      var accentMat = new THREE.MeshStandardMaterial({ color: '${p.secondary}', metalness: 0.65, roughness: 0.22 });
      var gemMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.15, roughness: 0.05, transparent: true, opacity: 0.92 });

      var fanHub = null;

      if (mode === 'diamond_ring') {
        var ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.16, 32, 90), goldMat);
        root.add(ring);
        var halo = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.04, 16, 80), accentMat);
        halo.rotation.x = Math.PI / 3;
        root.add(halo);
        var gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 1), gemMat);
        gem.position.y = 1.32;
        root.add(gem);
      } else if (mode === 'smart_fan') {
        var rod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.1, 20), accentMat);
        rod.position.y = 0.85;
        root.add(rod);
        fanHub = new THREE.Group();
        var motor = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.42, 0.26, 36), goldMat);
        fanHub.add(motor);
        var led = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 24), gemMat);
        led.position.y = -0.15;
        fanHub.add(led);
        for (var b = 0; b < 3; b++) {
          var bladePivot = new THREE.Group();
          bladePivot.rotation.y = (b * Math.PI * 2) / 3;
          var blade = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.05, 0.34), goldMat);
          blade.position.x = 1.02;
          blade.rotation.x = 0.14;
          bladePivot.add(blade);
          fanHub.add(bladePivot);
        }
        fanHub.rotation.x = 0.38;
        root.add(fanHub);
      } else if (mode === 'medical_helix') {
        for (var i = -7; i <= 7; i++) {
          var y = i * 0.22;
          var a = i * 0.55;
          var s1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 18), goldMat);
          s1.position.set(Math.cos(a) * 0.9, y, Math.sin(a) * 0.9);
          root.add(s1);
          var s2 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 18), accentMat);
          s2.position.set(-Math.cos(a) * 0.9, y, -Math.sin(a) * 0.9);
          root.add(s2);
          var rung = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 8), gemMat);
          rung.position.y = y;
          rung.rotation.z = Math.PI / 2;
          rung.rotation.y = -a;
          root.add(rung);
        }
      } else if (mode === 'turbine_gear') {
        var core = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.24, 24, 60), goldMat);
        root.add(core);
        for (var g = 0; g < 10; g++) {
          var tooth = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.32), accentMat);
          var ang = (g * Math.PI * 2) / 10;
          tooth.position.set(Math.cos(ang) * 1.25, Math.sin(ang) * 1.25, 0);
          tooth.rotation.z = ang;
          root.add(tooth);
        }
        var inner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.48, 0), gemMat);
        root.add(inner);
      } else {
        var globe = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), new THREE.MeshStandardMaterial({ color: '${p.primary}', wireframe: true, metalness: 0.8, roughness: 0.2 }));
        root.add(globe);
        var coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), goldMat);
        root.add(coreGem);
        var orbit = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.05, 16, 80), accentMat);
        orbit.rotation.x = 1.1;
        root.add(orbit);
      }

      // Floating Ambient Luxury Particles
      var pGeo = new THREE.BufferGeometry();
      var pCount = 70;
      var posArr = new Float32Array(pCount * 3);
      for (var k = 0; k < pCount * 3; k++) posArr[k] = (Math.random() - 0.5) * 7;
      pGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      var pMat = new THREE.PointsMaterial({ color: '${p.primary}', size: 0.055 });
      var stars = new THREE.Points(pGeo, pMat);
      scene.add(stars);

      // Interactive Mouse / Touch Drag Rotation
      var dragging = false, prevX = 0, prevY = 0;
      wrap.addEventListener('pointerdown', function(e) { dragging = true; prevX = e.clientX; prevY = e.clientY; });
      window.addEventListener('pointerup', function() { dragging = false; });
      window.addEventListener('pointermove', function(e) {
        if (!dragging) return;
        root.rotation.y += (e.clientX - prevX) * 0.012;
        root.rotation.x += (e.clientY - prevY) * 0.008;
        prevX = e.clientX; prevY = e.clientY;
      });

      window.addEventListener('resize', function() {
        var nw = wrap.clientWidth || 380, nh = wrap.clientHeight || 300;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      });

      function animate() {
        requestAnimationFrame(animate);
        if (fanHub) {
          fanHub.rotation.y += spinSpeed;
        } else if (!dragging) {
          root.rotation.y += 0.012;
          root.rotation.x = Math.sin(Date.now() * 0.001) * 0.16;
        }
        stars.rotation.y -= 0.002;
        renderer.render(scene, camera);
      }
      animate();
    })();
  </script>
</body>
</html>`;
}

module.exports = {
  detectCinematicCategory,
  getIndustryAssets,
  buildCinematicWebsiteHTML
};

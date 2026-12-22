// ============================================================================
// VIMS WEBSTUDIO — 20 WORLD-CLASS STRUCTURAL DESIGN BLUEPRINTS (BP-01..BP-20)
// + SMART VERTICAL-LOCKED SHUFFLE & NO-REPEAT COMPATIBILITY ENGINE
// Every blueprint delivers distinct Hero architecture, Section Order,
// Card/Grid Geometry, Curated Typography, and Spectral.js Color Harmony.
// ============================================================================

const spectral = require('./vendor/spectral.js');

function spectralMixHex(hexA, hexB, weightB = 0.5) {
  try {
    const a = new spectral.Color(hexA);
    const b = new spectral.Color(hexB);
    const wB = Math.max(0, Math.min(1, Number(weightB) || 0));
    const mixed = spectral.mix([a, 1 - wB], [b, wB]);
    return mixed.toString('hex').toUpperCase();
  } catch (e) {
    return hexA;
  }
}

const BLUEPRINTS_20 = [
  {
    code: 'BP-01',
    name: 'Apple Precision',
    shortName: 'Apple',
    dna: 'apple.com',
    heroLayout: 'full_bleed_centered',
    heroModeAttr: 'bp-01-apple-precision',
    sectionOrder: ['hero', 'services', 'signature', 'gallery', 'about', 'reviews', 'faq', 'contact'],
    cardGeometry: 'bento-split',
    typography: {
      fontHead: "'Plus Jakarta Sans', 'Noto Sans Tamil', sans-serif",
      fontBody: "'Inter', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#FFFFFF', surface: '#F5F5F7', dark: '#1D1D1F', primary: '#1D1D1F', accent: '#0066CC', isDark: false },
    headerStyle: 'frosted-clean',
    idealVerticals: ['tech', 'electronics_appliances', 'automotive', 'healthcare', 'dental_optical', 'jewellery', 'boutique', 'bakery'],
    blockedVerticals: [],
    frontendBundle: ['UI-12', 'CF-01', 'UI-07', 'UI-38', 'UI-51', 'UI-52', 'UI-53', 'UI-24']
  },
  {
    code: 'BP-02',
    name: 'Stripe Asymmetric Bento',
    shortName: 'Stripe',
    dna: 'stripe.com',
    heroLayout: 'asymmetric_bento',
    heroModeAttr: 'bp-02-stripe-bento',
    sectionOrder: ['hero', 'trust', 'services', 'gallery', 'about', 'reviews', 'faq', 'contact'],
    cardGeometry: 'editorial-rows',
    typography: {
      fontHead: "'Sora', 'Noto Sans Tamil', sans-serif",
      fontBody: "'Plus Jakarta Sans', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#F7FAFC', surface: '#FFFFFF', dark: '#0A2540', primary: '#4F46E5', accent: '#0284C7', isDark: false },
    headerStyle: 'frosted-clean',
    idealVerticals: ['tech', 'legal_finance', 'consulting_professional', 'logistics_courier', 'healthcare', 'education', 'solar_energy_security'],
    blockedVerticals: [],
    frontendBundle: ['UI-12', 'CF-01', 'UI-01', 'UI-40', 'UI-38', 'UI-51', 'UI-52', 'UI-53', 'UI-24']
  },
  {
    code: 'BP-03',
    name: 'Basecamp Direct Copy',
    shortName: 'Basecamp',
    dna: 'basecamp.com',
    heroLayout: 'editorial_paper_letter',
    heroModeAttr: 'bp-03-basecamp-letter',
    sectionOrder: ['hero', 'about', 'reviews', 'services', 'gallery', 'faq', 'contact'],
    cardGeometry: 'modular-clean',
    typography: {
      fontHead: "'Fraunces', Georgia, serif",
      fontBody: "'DM Sans', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#FAF7F0', surface: '#FFFFFF', dark: '#1D2D35', primary: '#1D2D35', accent: '#C2410C', isDark: false },
    headerStyle: 'paper-ink',
    idealVerticals: ['consulting_professional', 'legal_finance', 'education', 'home_trades', 'bakery', 'indian_sweets_mithai', 'handicrafts_gifts'],
    blockedVerticals: [],
    frontendBundle: ['UI-12', 'CF-01', 'UI-43', 'UI-44', 'UI-38', 'UI-51', 'UI-52', 'UI-53']
  },
  {
    code: 'BP-04',
    name: 'Linear Obsidian Dark',
    shortName: 'Linear',
    dna: 'linear.app',
    heroLayout: 'obsidian_hairline',
    heroModeAttr: 'bp-04-linear-obsidian',
    sectionOrder: ['hero', 'services', 'signature', 'about', 'gallery', 'faq', 'contact'],
    cardGeometry: 'obsidian-hairline',
    typography: {
      fontHead: "'Space Grotesk', 'Noto Sans Tamil', sans-serif",
      fontBody: "'Inter', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#08090A', surface: '#111214', dark: '#050506', primary: '#4338CA', accent: '#0891B2', isDark: true },
    headerStyle: 'obsidian-glass',
    idealVerticals: ['tech', 'events_signage_media', 'automotive', 'fitness_sports', 'industrial', 'electronics_appliances'],
    blockedVerticals: ['healthcare', 'dental_optical', 'pharmacy_diagnostic_lab', 'education', 'grocery', 'bakery', 'indian_sweets_mithai', 'florist', 'pet_care'],
    frontendBundle: ['UI-12', 'CF-01', 'UI-02', 'UI-41', 'UI-51', 'UI-52', 'UI-53', 'UI-24']
  },
  {
    code: 'BP-05',
    name: 'Airbnb Visual Discovery',
    shortName: 'Airbnb',
    dna: 'airbnb.com',
    heroLayout: 'discovery_category_strip',
    heroModeAttr: 'bp-05-airbnb-discovery',
    sectionOrder: ['hero', 'services', 'gallery', 'trust', 'reviews', 'about', 'faq', 'contact'],
    cardGeometry: 'bento-split',
    typography: {
      fontHead: "'Plus Jakarta Sans', 'Noto Sans Tamil', sans-serif",
      fontBody: "'Plus Jakarta Sans', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#FFFFFF', surface: '#FFFFFF', dark: '#222222', primary: '#BE123C', accent: '#D97706', isDark: false },
    headerStyle: 'frosted-clean',
    idealVerticals: ['hospitality', 'travel_tourism', 'real_estate_interior', 'restaurant', 'catering_events_food', 'pet_care', 'salon', 'florist'],
    blockedVerticals: [],
    frontendBundle: ['UI-12', 'CF-01', 'UI-21', 'UI-36', 'UI-51', 'UI-52', 'UI-53']
  },
  {
    code: 'BP-06',
    name: 'Aman Architectural Luxury',
    shortName: 'Aman',
    dna: 'aman.com',
    heroLayout: 'architectural_silence',
    heroModeAttr: 'bp-06-aman-luxury',
    sectionOrder: ['hero', 'gallery', 'about', 'services', 'reviews', 'faq', 'contact'],
    cardGeometry: 'lookbook-2col',
    typography: {
      fontHead: "'Cormorant Garamond', Georgia, serif",
      fontBody: "'Plus Jakarta Sans', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#F4EFE6', surface: '#FBF9F5', dark: '#2C2621', primary: '#4A3F35', accent: '#8C6D46', isDark: false },
    headerStyle: 'paper-ink',
    idealVerticals: ['hospitality', 'wellness_advisory', 'real_estate_interior', 'furniture_decor', 'salon', 'healthcare', 'silk_sarees_handloom', 'boutique'],
    blockedVerticals: [],
    frontendBundle: ['UI-12', 'CF-01', 'UI-26', 'UI-38', 'UI-51', 'UI-52', 'UI-53']
  },
  {
    code: 'BP-07',
    name: 'Four Seasons Cinematic',
    shortName: 'Four Seasons',
    dna: 'fourseasons.com',
    heroLayout: 'edge_luxury_concierge',
    heroModeAttr: 'bp-07-fourseasons-cinematic',
    sectionOrder: ['hero', 'trust', 'services', 'signature', 'gallery', 'about', 'reviews', 'contact'],
    cardGeometry: 'editorial-rows',
    typography: {
      fontHead: "'Playfair Display', Georgia, serif",
      fontBody: "'Inter', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#FAF9F6', surface: '#FFFFFF', dark: '#141923', primary: '#1E3A5F', accent: '#9A6B2F', isDark: false },
    headerStyle: 'frosted-clean',
    idealVerticals: ['hospitality', 'travel_tourism', 'wedding_photography_events', 'catering_events_food', 'jewellery', 'restaurant', 'healthcare'],
    blockedVerticals: [],
    frontendBundle: ['UI-12', 'CF-01', 'UI-24', 'UI-36', 'UI-51', 'UI-52', 'UI-53']
  },
  {
    code: 'BP-08',
    name: 'Aesop Apothecary Editorial',
    shortName: 'Aesop',
    dna: 'aesop.com',
    heroLayout: 'apothecary_column',
    heroModeAttr: 'bp-08-aesop-apothecary',
    sectionOrder: ['hero', 'signature', 'services', 'about', 'gallery', 'reviews', 'faq', 'contact'],
    cardGeometry: 'horizontal-shelf',
    typography: {
      fontHead: "'Instrument Serif', Georgia, serif",
      fontBody: "'Plus Jakarta Sans', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#FFFEF2', surface: '#F6F4E8', dark: '#26231F', primary: '#33302B', accent: '#8A5A3B', isDark: false },
    headerStyle: 'paper-ink',
    idealVerticals: ['perfume_cosmetics', 'wellness_advisory', 'salon', 'florist', 'bakery', 'indian_sweets_mithai', 'handicrafts_gifts', 'pharmacy_diagnostic_lab'],
    blockedVerticals: [],
    frontendBundle: ['UI-12', 'CF-01', 'UI-38', 'UI-41', 'UI-51', 'UI-52', 'UI-53']
  },
  {
    code: 'BP-09',
    name: 'Cartier Heritage Lookbook',
    shortName: 'Cartier',
    dna: 'cartier.com',
    heroLayout: 'ivory_heritage_lookbook',
    heroModeAttr: 'bp-09-cartier-heritage',
    sectionOrder: ['hero', 'signature', 'gallery', 'services', 'about', 'reviews', 'faq', 'contact'],
    cardGeometry: 'lookbook-2col',
    typography: {
      fontHead: "'Playfair Display', Georgia, serif",
      fontBody: "'Plus Jakarta Sans', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#FBF8F3', surface: '#FFFFFF', dark: '#24080E', primary: '#7A1120', accent: '#9A6715', isDark: false },
    headerStyle: 'paper-ink',
    idealVerticals: ['jewellery', 'silk_sarees_handloom', 'boutique', 'perfume_cosmetics', 'wedding_photography_events', 'indian_sweets_mithai', 'musical_instruments'],
    blockedVerticals: ['industrial', 'home_trades', 'hardware_building_materials'],
    frontendBundle: ['UI-12', 'CF-01', 'UI-36', 'UI-38', 'UI-51', 'UI-52', 'UI-53', 'UI-24']
  },
  {
    code: 'BP-10',
    name: 'Equinox Monochrome Power',
    shortName: 'Equinox',
    dna: 'equinox.com',
    heroLayout: 'monochrome_power',
    heroModeAttr: 'bp-10-equinox-power',
    sectionOrder: ['hero', 'trust', 'services', 'gallery', 'about', 'reviews', 'contact'],
    cardGeometry: 'obsidian-hairline',
    typography: {
      fontHead: "'Syne', 'Noto Sans Tamil', sans-serif",
      fontBody: "'DM Sans', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#0A0A0A', surface: '#141414', dark: '#050505', primary: '#B45309', accent: '#0F766E', isDark: true },
    headerStyle: 'obsidian-glass',
    idealVerticals: ['fitness_sports', 'automotive', 'events_signage_media', 'salon', 'perfume_cosmetics', 'tech', 'hospitality'],
    blockedVerticals: ['healthcare', 'dental_optical', 'pharmacy_diagnostic_lab', 'education', 'grocery'],
    frontendBundle: ['UI-12', 'CF-01', 'UI-24', 'UI-41', 'UI-51', 'UI-52', 'UI-53']
  },
  {
    code: 'BP-11',
    name: 'Oura Warm Clinical Wellness',
    shortName: 'Oura',
    dna: 'ouraring.com',
    heroLayout: 'warm_clinical_wellness',
    heroModeAttr: 'bp-11-oura-wellness',
    sectionOrder: ['hero', 'trust', 'services', 'about', 'gallery', 'reviews', 'faq', 'contact'],
    cardGeometry: 'modular-clean',
    typography: {
      fontHead: "'Fraunces', Georgia, serif",
      fontBody: "'Plus Jakarta Sans', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#F6F0E8', surface: '#FFFFFF', dark: '#132A2E', primary: '#0F5C66', accent: '#B45309', isDark: false },
    headerStyle: 'paper-ink',
    idealVerticals: ['healthcare', 'dental_optical', 'pharmacy_diagnostic_lab', 'wellness_advisory', 'fitness_sports', 'education', 'pet_care'],
    blockedVerticals: [],
    frontendBundle: ['UI-12', 'CF-01', 'UI-38', 'UI-51', 'UI-52', 'UI-53', 'UI-24']
  },
  {
    code: 'BP-12',
    name: 'Sweetgreen Artisan Story',
    shortName: 'Sweetgreen',
    dna: 'sweetgreen.com',
    heroLayout: 'origin_story_forest',
    heroModeAttr: 'bp-12-sweetgreen-story',
    sectionOrder: ['hero', 'signature', 'services', 'about', 'gallery', 'reviews', 'faq', 'contact'],
    cardGeometry: 'bento-split',
    typography: {
      fontHead: "'Fraunces', Georgia, serif",
      fontBody: "'DM Sans', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#FAF7F2', surface: '#FFFFFF', dark: '#122B20', primary: '#1B4332', accent: '#B45309', isDark: false },
    headerStyle: 'paper-ink',
    idealVerticals: ['bakery', 'deli_sub_cafe', 'restaurant', 'grocery', 'seafood_agro_food', 'catering_events_food', 'florist', 'indian_sweets_mithai'],
    blockedVerticals: [],
    frontendBundle: ['UI-12', 'CF-01', 'UI-38', 'UI-51', 'UI-52', 'UI-53']
  },
  {
    code: 'BP-13',
    name: 'Nobu Moody Fine Dining',
    shortName: 'Nobu',
    dna: 'noburestaurants.com',
    heroLayout: 'moody_culinary',
    heroModeAttr: 'bp-13-nobu-dining',
    sectionOrder: ['hero', 'signature', 'gallery', 'services', 'about', 'reviews', 'contact'],
    cardGeometry: 'obsidian-hairline',
    typography: {
      fontHead: "'Cormorant Garamond', Georgia, serif",
      fontBody: "'Inter', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#121110', surface: '#1B1917', dark: '#0B0A09', primary: '#92400E', accent: '#B45309', isDark: true },
    headerStyle: 'obsidian-glass',
    idealVerticals: ['restaurant', 'hospitality', 'catering_events_food', 'perfume_cosmetics', 'jewellery', 'musical_instruments'],
    blockedVerticals: ['healthcare', 'dental_optical', 'pharmacy_diagnostic_lab', 'education', 'grocery', 'home_trades'],
    frontendBundle: ['UI-12', 'CF-01', 'UI-26', 'UI-41', 'UI-51', 'UI-52', 'UI-53']
  },
  {
    code: 'BP-14',
    name: 'Shopify Conversion Storefront',
    shortName: 'Shopify',
    dna: 'shopify.com',
    heroLayout: 'conversion_emerald',
    heroModeAttr: 'bp-14-shopify-storefront',
    sectionOrder: ['hero', 'services', 'trust', 'gallery', 'reviews', 'about', 'faq', 'contact'],
    cardGeometry: 'compact-4col',
    typography: {
      fontHead: "'Bricolage Grotesque', 'Noto Sans Tamil', sans-serif",
      fontBody: "'Plus Jakarta Sans', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#F6FBF8', surface: '#FFFFFF', dark: '#052E24', primary: '#046C4E', accent: '#0F766E', isDark: false },
    headerStyle: 'frosted-clean',
    idealVerticals: ['grocery', 'bakery', 'electronics_appliances', 'furniture_decor', 'boutique', 'hardware_building_materials', 'seafood_agro_food', 'handicrafts_gifts'],
    blockedVerticals: [],
    frontendBundle: ['UI-12', 'CF-01', 'UI-21', 'UI-44', 'UI-51', 'UI-52', 'UI-53']
  },
  {
    code: 'BP-15',
    name: 'Notion Modular Clarity',
    shortName: 'Notion',
    dna: 'notion.so',
    heroLayout: 'modular_blocks',
    heroModeAttr: 'bp-15-notion-clarity',
    sectionOrder: ['hero', 'services', 'about', 'trust', 'faq', 'gallery', 'reviews', 'contact'],
    cardGeometry: 'modular-clean',
    typography: {
      fontHead: "'Space Grotesk', 'Noto Sans Tamil', sans-serif",
      fontBody: "'Inter', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#FFFFFF', surface: '#F9F8F6', dark: '#191919', primary: '#1F2937', accent: '#2563EB', isDark: false },
    headerStyle: 'paper-ink',
    idealVerticals: ['education', 'tech', 'consulting_professional', 'legal_finance', 'healthcare', 'dental_optical', 'logistics_courier'],
    blockedVerticals: [],
    frontendBundle: ['UI-12', 'CF-01', 'UI-01', 'UI-38', 'UI-51', 'UI-52', 'UI-53']
  },
  {
    code: 'BP-16',
    name: 'Webflow Dynamic Showcase',
    shortName: 'Webflow',
    dna: 'webflow.com',
    heroLayout: 'cobalt_layered',
    heroModeAttr: 'bp-16-webflow-showcase',
    sectionOrder: ['hero', 'signature', 'services', 'gallery', 'trust', 'about', 'reviews', 'contact'],
    cardGeometry: 'bento-split',
    typography: {
      fontHead: "'Sora', 'Noto Sans Tamil', sans-serif",
      fontBody: "'Plus Jakarta Sans', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#F4F7FF', surface: '#FFFFFF', dark: '#0B1120', primary: '#1D4ED8', accent: '#0369A1', isDark: false },
    headerStyle: 'frosted-clean',
    idealVerticals: ['tech', 'events_signage_media', 'education', 'solar_energy_security', 'consulting_professional', 'real_estate_interior'],
    blockedVerticals: [],
    frontendBundle: ['UI-12', 'CF-01', 'UI-03', 'UI-24', 'UI-51', 'UI-52', 'UI-53']
  },
  {
    code: 'BP-17',
    name: 'Porsche Wide Engineering',
    shortName: 'Porsche',
    dna: 'porsche.com',
    heroLayout: 'wide_engineering_strip',
    heroModeAttr: 'bp-17-porsche-wide',
    sectionOrder: ['hero', 'trust', 'services', 'gallery', 'about', 'reviews', 'faq', 'contact'],
    cardGeometry: 'swiss-ruled',
    typography: {
      fontHead: "'Syne', 'Noto Sans Tamil', sans-serif",
      fontBody: "'Plus Jakarta Sans', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#F4F5F7', surface: '#FFFFFF', dark: '#111827', primary: '#111827', accent: '#B91C1C', isDark: false },
    headerStyle: 'frosted-clean',
    idealVerticals: ['automotive', 'industrial', 'hardware_building_materials', 'solar_energy_security', 'home_trades', 'electronics_appliances', 'logistics_courier'],
    blockedVerticals: [],
    frontendBundle: ['UI-12', 'CF-01', 'UI-24', 'UI-38', 'UI-51', 'UI-52', 'UI-53']
  },
  {
    code: 'BP-18',
    name: 'Glossier Modern D2C',
    shortName: 'Glossier',
    dna: 'glossier.com',
    heroLayout: 'blush_tactile_d2c',
    heroModeAttr: 'bp-18-glossier-d2c',
    sectionOrder: ['hero', 'services', 'gallery', 'reviews', 'about', 'faq', 'contact'],
    cardGeometry: 'compact-4col',
    typography: {
      fontHead: "'Fraunces', Georgia, serif",
      fontBody: "'DM Sans', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#FFF7F9', surface: '#FFFFFF', dark: '#27131D', primary: '#9D174D', accent: '#BE185D', isDark: false },
    headerStyle: 'paper-ink',
    idealVerticals: ['salon', 'florist', 'perfume_cosmetics', 'bakery', 'boutique', 'handicrafts_gifts', 'pet_care'],
    blockedVerticals: ['industrial', 'hardware_building_materials'],
    frontendBundle: ['UI-12', 'CF-01', 'UI-41', 'UI-51', 'UI-52', 'UI-53']
  },
  {
    code: 'BP-19',
    name: 'A24 Gallery Lookbook',
    shortName: 'A24',
    dna: 'a24films.com',
    heroLayout: 'gallery_masonry',
    heroModeAttr: 'bp-19-a24-gallery',
    sectionOrder: ['hero', 'gallery', 'services', 'about', 'reviews', 'contact'],
    cardGeometry: 'lookbook-2col',
    typography: {
      fontHead: "'Playfair Display', Georgia, serif",
      fontBody: "'Inter', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#F8F8F6', surface: '#FFFFFF', dark: '#141414', primary: '#18181B', accent: '#52525B', isDark: false },
    headerStyle: 'paper-ink',
    idealVerticals: ['wedding_photography_events', 'events_signage_media', 'furniture_decor', 'boutique', 'silk_sarees_handloom', 'musical_instruments', 'real_estate_interior'],
    blockedVerticals: [],
    frontendBundle: ['UI-12', 'CF-01', 'UI-36', 'UI-38', 'UI-51', 'UI-52', 'UI-53']
  },
  {
    code: 'BP-20',
    name: 'Locomotive Swiss Agency',
    shortName: 'Locomotive',
    dna: 'locomotive.ca',
    heroLayout: 'swiss_agency_grid',
    heroModeAttr: 'bp-20-locomotive-swiss',
    sectionOrder: ['hero', 'services', 'gallery', 'trust', 'about', 'faq', 'contact'],
    cardGeometry: 'swiss-ruled',
    typography: {
      fontHead: "'Space Grotesk', 'Noto Sans Tamil', sans-serif",
      fontBody: "'Plus Jakarta Sans', 'Noto Sans Tamil', sans-serif"
    },
    palette: { bg: '#F4F3EE', surface: '#FFFFFF', dark: '#141413', primary: '#1F2937', accent: '#B45309', isDark: false },
    headerStyle: 'paper-ink',
    idealVerticals: ['tech', 'events_signage_media', 'real_estate_interior', 'furniture_decor', 'consulting_professional', 'travel_tourism', 'automotive'],
    blockedVerticals: [],
    frontendBundle: ['UI-12', 'CF-01', 'UI-24', 'UI-38', 'UI-51', 'UI-52', 'UI-53']
  }
];

const BLUEPRINT_MAP = new Map(BLUEPRINTS_20.map((b) => [b.code, b]));

function getBlueprintByCode(code) {
  const norm = String(code || '').toUpperCase().trim();
  return BLUEPRINT_MAP.get(norm) || null;
}

function getCompatibleBlueprintsForVertical(vertical) {
  const v = String(vertical || '').toLowerCase().trim();
  const isClinicalOrSchool = ['healthcare', 'dental_optical', 'pharmacy_diagnostic_lab', 'education'].includes(v);
  const nonBlocked = BLUEPRINTS_20.filter((bp) => {
    if ((bp.blockedVerticals || []).includes(v)) return false;
    if (isClinicalOrSchool && bp.palette.isDark) return false;
    return true;
  });
  const ideal = nonBlocked.filter((bp) => (bp.idealVerticals || []).includes(v));
  // Prefer ideal matches first, fall back to full safe pool for maximum diversity without collisions
  return { ideal, safePool: nonBlocked.length ? nonBlocked : BLUEPRINTS_20 };
}

function pickUniqueBlueprint({ vertical = '', mode = 'AUTO_UNIQUE', explicitCode = '', recentCodes = [], previousCode = '', shuffleNonce = 0 } = {}) {
  const normMode = String(mode || 'AUTO_UNIQUE').toUpperCase().trim();
  if (normMode === 'VIMS_CLASSIC' || normMode === 'CLASSIC') {
    return null;
  }

  // Explicit BP-01..BP-20 selected directly
  const directBp = getBlueprintByCode(explicitCode || normMode);
  if (directBp) {
    return enrichBlueprintWithSpectral(directBp, shuffleNonce);
  }

  const { ideal, safePool } = getCompatibleBlueprintsForVertical(vertical);
  const recentSet = new Set((recentCodes || []).slice(0, 6).map((c) => String(c || '').toUpperCase()));
  const lastOne = String((recentCodes || [])[0] || previousCode || '').toUpperCase();

  // Strictly exclude previous code & try to exclude recent 6 codes
  let candidates = ideal.filter((b) => !recentSet.has(b.code) && b.code !== String(previousCode || '').toUpperCase());
  if (!candidates.length) {
    candidates = safePool.filter((b) => !recentSet.has(b.code) && b.code !== String(previousCode || '').toUpperCase());
  }
  if (!candidates.length) {
    candidates = safePool.filter((b) => b.code !== lastOne);
  }
  if (!candidates.length) {
    candidates = safePool;
  }

  const pickIdx = (normMode === 'SMART_SHUFFLE' || Number(shuffleNonce) > 0)
    ? (Math.floor(Math.random() * candidates.length) + Number(shuffleNonce || 0)) % candidates.length
    : (recentCodes.length % candidates.length);
  const chosen = candidates[pickIdx] || candidates[0] || BLUEPRINTS_20[0];
  return enrichBlueprintWithSpectral(chosen, shuffleNonce);
}

function enrichBlueprintWithSpectral(bp, variantSeed = 0) {
  if (!bp) return null;
  const pal = bp.palette || {};
  const isDark = !!pal.isDark;
  const tint = spectralMixHex(pal.primary, isDark ? '#0B0C10' : '#FFFFFF', isDark ? 0.78 : 0.89);
  const deep = spectralMixHex(pal.primary, '#090D16', 0.34);
  const softAccentBg = spectralMixHex(pal.accent, isDark ? '#141519' : '#FFFFFF', isDark ? 0.82 : 0.92);
  return {
    ...bp,
    variantSeed: Number(variantSeed) || 0,
    derivedColors: {
      bg: pal.bg,
      surface: pal.surface,
      dark: pal.dark,
      primary: pal.primary,
      accent: pal.accent,
      primaryTint: tint,
      primaryDeep: deep,
      softAccentBg,
      isDark
    }
  };
}

module.exports = {
  BLUEPRINTS_20,
  getBlueprintByCode,
  getCompatibleBlueprintsForVertical,
  pickUniqueBlueprint,
  enrichBlueprintWithSpectral,
  spectralMixHex
};

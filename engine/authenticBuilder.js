// ============================================================================
// VIMS WEBSTUDIO — 20-SKILL ARCHITECT + 54-SKILL FRONTEND MICROSERVICE BUILDER
// STRICT SINGLE-RECIPE LAW ("Biryani vs Tomato Rice" Rule):
// • Reads the business's exact vertical recipe from vimsSkillEngine.js
// • Applies ONLY the matched Layout (MS1) + Font/Palette (MS2) + UI Components (MS3)
//   + Motion/Smooth-Scroll/3D Profile (MS4) + Exact Item HD Photos & Icons (MS5)
// • Preserves Unbreakable 72px 1-Row Sticky Header + Mobile ☰ Drawer + 5-Page Router
// ============================================================================

const fs = require('fs');
const path = require('path');
const { selectFrontendMicroserviceRecipe } = require('./vimsSkillEngine');
const { isQualityProductOrShowcaseBuffer, isBrowserErrorTitleOrHeading } = require('./brandExtractor');
const spectral = require('./vendor/spectral.js');
const { getBlueprintByCode, enrichBlueprintWithSpectral } = require('./blueprints20');
const MAPTOPOSTER_THEMES = require('./vendor/maptoposter-themes.json');
const LOOSELEAF_TOKENS_CSS = (() => {
  try {
    return fs.readFileSync(path.join(__dirname, 'vendor', 'looseleaf-tokens.css'), 'utf8');
  } catch (e) {
    return '';
  }
})();
const ANATOMY_ISO_CSS = (() => {
  try {
    return fs.readFileSync(path.join(__dirname, 'vendor', 'iso.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').trim();
  } catch (e) {
    return '';
  }
})();

function esc(str) {
  const decoded = String(str || '')
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&#8212;|&mdash;/g, '—')
    .replace(/&#8217;|&#039;|&rsquo;|&apos;/g, "'")
    .replace(/&#8220;|&#8221;|&ldquo;|&rdquo;/g, '"')
    .replace(/&#038;|&amp;/g, '&');
  return decoded
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function hashStr(str) {
  let h = 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

// Skill 07 & 12: Ensure extracted brandHex has >= 4.5:1 WCAG contrast with white text!
function ensureAccessiblePrimaryHex(rawHex, fallbackHex) {
  if (!rawHex || !/^#[0-9a-fA-F]{6}$/.test(rawHex)) return fallbackHex;
  let r = parseInt(rawHex.slice(1, 3), 16);
  let g = parseInt(rawHex.slice(3, 5), 16);
  let b = parseInt(rawHex.slice(5, 7), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (lum > 0.62) {
    const factor = 0.52 / lum;
    r = Math.max(0, Math.round(r * factor));
    g = Math.max(0, Math.round(g * factor));
    b = Math.max(0, Math.round(b * factor));
    return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  if (lum < 0.06) return fallbackHex;
  return rawHex.toUpperCase();
}

// PART 1: Real Kubelka-Munk pigment mixing via upstream rvanwijnen/spectral.js (0 ms browser overhead)
function parseHexRgb(hex, fallback = '#1E3A8A') {
  const clean = /^#[0-9a-fA-F]{6}$/.test(String(hex || '')) ? String(hex) : fallback;
  return [
    parseInt(clean.slice(1, 3), 16),
    parseInt(clean.slice(3, 5), 16),
    parseInt(clean.slice(5, 7), 16)
  ];
}

function mixSpectralPigmentHex(hexA, hexB, ratio = 0.5) {
  const t = Math.max(0, Math.min(1, Number(ratio) || 0));
  try {
    const c1 = new spectral.Color(/^#[0-9a-fA-F]{6}$/.test(String(hexA || '')) ? String(hexA) : '#1E3A8A');
    const c2 = new spectral.Color(/^#[0-9a-fA-F]{6}$/.test(String(hexB || '')) ? String(hexB) : '#FFFFFF');
    if (t <= 0.001) return c1.toString('hex').toUpperCase();
    if (t >= 0.999) return c2.toString('hex').toUpperCase();
    return spectral.mix([c1, 1 - t], [c2, t]).toString('hex').toUpperCase();
  } catch (e) {
    return /^#[0-9a-fA-F]{6}$/.test(String(hexA || '')) ? String(hexA).toUpperCase() : '#1E3A8A';
  }
}

// Lightweight inline isometric SVG process plate inspired by wheresryan22/anatomy (for Hospitals/Dental, SaaS/Tech, Education ONLY)
function buildAnatomyIsoSvg(stages = [], primaryHex = '#1E3A8A', activeIdx = 0) {
  const steps = Array.isArray(stages) && stages.length ? stages.slice(0, 3) : [{ step: '01' }, { step: '02' }, { step: '03' }];
  // Orthographic 45deg/30deg isometric projection matching vendor/iso-kit.mjs geometry constants
  const k = 15;
  const sinA = Math.SQRT1_2;
  const cosA = Math.SQRT1_2;
  const sinE = 0.5;
  const cosE = Math.sqrt(3) / 2;
  const proj = (x, y, z, ox, oy) => [
    Number((ox + (x * sinA - y * cosA) * k).toFixed(1)),
    Number((oy + ((x * cosA + y * sinA) * sinE - z * cosE) * k).toFixed(1))
  ];
  const cube = (cx, cy, w, d, h, topFill, leftFill, rightFill, isLit) => {
    const p000 = proj(0, 0, 0, cx, cy);
    const p100 = proj(w, 0, 0, cx, cy);
    const p110 = proj(w, d, 0, cx, cy);
    const p010 = proj(0, d, 0, cx, cy);
    const p001 = proj(0, 0, h, cx, cy);
    const p101 = proj(w, 0, h, cx, cy);
    const p111 = proj(w, d, h, cx, cy);
    const p011 = proj(0, d, h, cx, cy);
    const pts = (arr) => arr.map((q) => q.join(',')).join(' ');
    return `<g class="iso-solid" ${isLit ? 'data-lit' : ''} data-seamless>` +
      `<polygon class="iso-top" points="${pts([p001, p101, p111, p011])}" style="fill:${topFill}"/>` +
      `<polygon class="iso-shade" data-shade="1" points="${pts([p010, p110, p111, p011])}" style="fill:${leftFill}"/>` +
      `<polygon class="iso-shade" data-shade="2" points="${pts([p100, p110, p111, p101])}" style="fill:${rightFill}"/>` +
      `<polyline class="iso-line" data-tone="${isLit ? 'hi' : 'mid'}" points="${pts([p001, p101, p111, p011, p001])}"/>` +
      `</g>`;
  };
  const tintTop = mixSpectralPigmentHex(primaryHex, '#FFFFFF', 0.82);
  const tintLeft = mixSpectralPigmentHex(primaryHex, '#FFFFFF', 0.58);
  const tintRight = mixSpectralPigmentHex(primaryHex, '#FFFFFF', 0.42);
  const litTop = mixSpectralPigmentHex(primaryHex, '#FFFFFF', 0.25);
  const nodes = steps.map((st, idx) => {
    const ox = 72 + idx * 124;
    const oy = 68;
    const isLit = idx === activeIdx;
    return cube(ox, oy, 2.2, 2.2, isLit ? 1.5 : 1.0, isLit ? litTop : tintTop, isLit ? primaryHex : tintLeft, isLit ? mixSpectralPigmentHex(primaryHex, '#0F172A', 0.25) : tintRight, isLit) +
      `<text x="${ox}" y="${oy + 38}" text-anchor="middle" font-size="10" font-weight="700" font-family="ui-monospace,monospace" fill="#475569">${String(st.step || ('0' + (idx + 1)))}</text>`;
  }).join('');
  return `<svg class="iso-svg w-full h-36 sm:h-40 select-none" viewBox="0 0 390 120" aria-hidden="true">` +
    `<path class="iso-line" data-flow data-tone="hi" d="M88 60 L196 60 L304 60" stroke-width="1.5"/>` +
    nodes +
    `</svg>`;
}

function pickMapPosterTheme(vertical, primaryHex) {
  const prefMap = {
    hospitality: ['warm_beige', 'terracotta', 'midnight_blue'],
    restaurant: ['terracotta', 'warm_beige', 'autumn'],
    real_estate_interior: ['blueprint', 'emerald', 'contrast_zones'],
    travel_tourism: ['ocean', 'forest', 'emerald'],
    deli_sub_cafe: ['warm_beige', 'autumn'],
    indian_sweets_mithai: ['terracotta', 'warm_beige'],
    catering_events_food: ['warm_beige', 'terracotta']
  };
  const candidates = prefMap[vertical] || ['blueprint', 'emerald', 'warm_beige'];
  for (const key of candidates) {
    if (MAPTOPOSTER_THEMES && MAPTOPOSTER_THEMES[key]) return { name: key, ...MAPTOPOSTER_THEMES[key] };
  }
  return { name: 'blueprint', bg: '#0F172A', text: '#F8FAFC', gradient_color: primaryHex, water: '#1E293B', parks: '#334155' };
}

function hexToRgba(hex, alpha = 0.14) {
  const [r, g, b] = parseHexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const SVG = {
  phone: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  pin: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
  mail: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
  check: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
  shield: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
  award: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>`,
  clock: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  users: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  arrow: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
  zoom: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="11" x2="11" y1="8" y2="14"/><line x1="8" x2="14" y1="11" y2="11"/></svg>`,
  search: `<svg class="w-4 h-4 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
  wa: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
  menu: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
  close: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  print: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/></svg>`,
  cart: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>`,
  card: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>`,
  calendar: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>`,
  sparkles: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>`,
  graduation: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`,
  star: `<svg class="w-4 h-4 text-amber-400 fill-amber-400" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>`
};

function detectIndustryType(lead) {
  const r = lead?.frontendRecipe || selectFrontendMicroserviceRecipe(lead || {});
  return r.vertical;
}

// Skill 06: Country, Currency, Trust & Phone Localization
function getCountryLocaleProfile(lead, ind) {
  const reg = String(lead.region || 'TN').toUpperCase();
  const is24x7 = ind === 'hospitality' || ind === 'healthcare';
  if (reg === 'DUBAI') {
    return {
      currency: 'AED',
      hoursLabel: is24x7 ? 'Open 24×7 (UAE Standard)' : 'Open Today · 9:00 AM – 10:00 PM GST',
      trustBadge: 'UAE Licensed Enterprise • Dubai & GCC Fulfilment',
      schemaCountry: 'AE',
      waPrefix: '971',
      reviewerNames: ['Mohammed Al Maktoum', 'Rajesh Menon, Karama', 'Sarah Thompson, JLT']
    };
  }
  if (reg === 'AU') {
    return {
      currency: 'A$',
      hoursLabel: is24x7 ? 'Open 24 Hours · 7 Days' : 'Open Today · 8:30 AM – 6:00 PM',
      trustBadge: 'Australian Owned & Operated • ABN Verified Quality',
      schemaCountry: 'AU',
      waPrefix: '61',
      reviewerNames: ['Liam Mitchell', 'Claire Henderson', 'Daniel Rossi']
    };
  }
  if (reg === 'US') {
    return {
      currency: '$',
      hoursLabel: is24x7 ? 'Open 24/7 Service Desk' : 'Open Today · 8:00 AM – 6:30 PM',
      trustBadge: 'Licensed & Insured • Trusted Local Reputation',
      schemaCountry: 'US',
      waPrefix: '1',
      reviewerNames: ['Michael Reynolds', 'Amanda Carter', 'David Miller']
    };
  }
  return {
    currency: '₹',
    hoursLabel: is24x7 ? 'Open 24×7 Desk' : 'Open Today · 9:00 AM – 9:30 PM IST',
    trustBadge: 'Direct Official Desk • Transparent Process',
    schemaCountry: 'IN',
    waPrefix: '91',
    reviewerNames: ['Karthik Subramanian', 'Priya Venkatesh', 'Senthil Nathan']
  };
}

// MS1 + MS2: Strictly pick ONLY the matched palette, font & layout for this exact vertical!
function pickBrandPalette(lead) {
  const recipe = lead.frontendRecipe || selectFrontendMicroserviceRecipe(lead);
  const variant = Number(lead.themeVariant) || 0;

  // When user clicks "Edit Website" or "Build Another Website" (variant >= 1), transform Font + Theme + Layout + Card Style completely!
  const COMPLETE_REDESIGN_EDITIONS = [
    {
      editionName: 'Royal Emerald Luxury Bento',
      bg: '#f7faf8', surface: '#ffffff', dark: '#06281e', primary: '#047857', accent: '#b45309',
      fontHead: "'Playfair Display', Georgia, serif", fontBody: "'Plus Jakarta Sans', 'Noto Sans Tamil', sans-serif",
      layoutStyle: 'bento', uiFrameworkTheme: 'daisyui'
    },
    {
      editionName: 'Executive Indigo Architectural',
      bg: '#f4f7fb', surface: '#ffffff', dark: '#091124', primary: '#1d4ed8', accent: '#0891b2',
      fontHead: "'Space Grotesk', sans-serif", fontBody: "'DM Sans', 'Noto Sans Tamil', sans-serif",
      layoutStyle: 'industrial', uiFrameworkTheme: 'mui'
    },
    {
      editionName: 'Crimson Heritage Editorial',
      bg: '#fdf8f6', surface: '#ffffff', dark: '#240912', primary: '#9f1239', accent: '#b45309',
      fontHead: "'Cormorant Garamond', Georgia, serif", fontBody: "'Inter', 'Noto Sans Tamil', sans-serif",
      layoutStyle: 'editorial', uiFrameworkTheme: 'heroui'
    },
    {
      editionName: 'Modern Teal Storefront Showcase',
      bg: '#f5fbfa', surface: '#ffffff', dark: '#0f172a', primary: '#0f766e', accent: '#d97706',
      fontHead: "'Outfit', sans-serif", fontBody: "'Plus Jakarta Sans', 'Noto Sans Tamil', sans-serif",
      layoutStyle: 'ecommerce', uiFrameworkTheme: 'antd'
    },
    {
      editionName: 'Midnight Violet Cinema Banner',
      bg: '#f8f7ff', surface: '#ffffff', dark: '#150d2a', primary: '#5b21b6', accent: '#db2777',
      fontHead: "'Sora', sans-serif", fontBody: "'DM Sans', 'Noto Sans Tamil', sans-serif",
      layoutStyle: 'banner', uiFrameworkTheme: 'daisyui'
    },
    {
      editionName: 'Warm Artisan Terracotta Bento',
      bg: '#fbf8f3', surface: '#ffffff', dark: '#1c110a', primary: '#9a3412', accent: '#0f766e',
      fontHead: "'Fraunces', Georgia, serif", fontBody: "'Inter', 'Noto Sans Tamil', sans-serif",
      layoutStyle: 'bento', uiFrameworkTheme: 'mui'
    }
  ];

  const customPrimaryHex = (lead.siteCustomEdits && /^#[0-9a-fA-F]{6}$/.test(lead.siteCustomEdits.primaryColor || ''))
    ? ensureAccessiblePrimaryHex(lead.siteCustomEdits.primaryColor, recipe.primary)
    : '';

  if (variant >= 1) {
    const ed = COMPLETE_REDESIGN_EDITIONS[(variant - 1) % COMPLETE_REDESIGN_EDITIONS.length];
    const catCycle = [recipe.catalogLayout || 'compact-store-4col', 'zigzag-suites', 'bento-showcase', 'menu-board', 'clinical-2col'];
    const trustCycle = ['stat-ribbon', 'process-strip', 'editorial-pillars'];
    const darkAllowedVerticals = new Set(['tech', 'events_signage_media', 'automotive', 'perfume_cosmetics']);
    const darkEd = (variant % 2 === 1 && darkAllowedVerticals.has(recipe.vertical));
    recipe.uiFrameworkTheme = ed.uiFrameworkTheme;
    recipe.layoutStyle = ed.layoutStyle;
    return {
      industry: recipe.vertical,
      verticalLabel: `${recipe.verticalLabel} • ${ed.editionName} (Design #${variant + 1})`,
      isDarkSurface: darkEd,
      surfaceMode: darkEd ? 'dark-luxury' : 'crisp-light',
      catalogLayout: catCycle[(variant - 1) % catCycle.length],
      trustSectionStyle: trustCycle[(variant - 1) % trustCycle.length],
      bg: darkEd ? '#0c0a12' : ed.bg,
      surface: darkEd ? '#16131f' : ed.surface,
      dark: ed.dark,
      primary: customPrimaryHex || ed.primary,
      accent: ed.accent,
      text: darkEd ? '#f8fafc' : '#0f172a',
      muted: darkEd ? '#cbd5e1' : '#475569',
      fontHead: ed.fontHead,
      fontBody: ed.fontBody,
      layoutStyle: ed.layoutStyle,
      cardVariant: recipe.cardVariant,
      motionProfile: recipe.motionProfile,
      navServiceWord: recipe.navServiceWord,
      schemaType: recipe.schemaType,
      selectedSkills: recipe.selectedSkills,
      editionName: ed.editionName
    };
  }

  // Enforce strict 12-Industry Preset Table (`INDUSTRY_PRESET_MAP`) on default build (variant === 0)
  const chosenPrimary = customPrimaryHex || recipe.primary || '#1e3a8a';
  const isDarkBgHex = /^#0[0-9a-f]|^#1[0-9a-f]/i.test(String(recipe.bg || ''));
  const isDarkSurface = !!recipe.isDarkSurface || isDarkBgHex;

  return {
    industry: recipe.vertical,
    industryPresetKey: recipe.industryPresetKey || 'industrial',
    industryPresetName: recipe.industryPresetName || recipe.verticalLabel,
    verticalLabel: recipe.verticalLabel,
    isDarkSurface,
    surfaceMode: recipe.surfaceMode || 'crisp-light',
    layoutArchetype: recipe.layoutArchetype || recipe.catalogLayout || 'bento-showcase',
    clinicalSubtype: recipe.clinicalSubtype || '',
    menuStyle: recipe.menuStyle || '',
    catalogLayout: recipe.layoutArchetype || recipe.catalogLayout || 'bento-showcase',
    trustSectionStyle: recipe.trustSectionStyle || 'editorial-pillars',
    bg: recipe.bg || (isDarkSurface ? '#0B090D' : '#FAF8F4'),
    surface: recipe.surface || (isDarkSurface ? '#141118' : '#FFFFFF'),
    dark: recipe.dark || '#0F172A',
    primary: chosenPrimary,
    accent: recipe.accent || '#B45309',
    text: recipe.text || (isDarkSurface ? '#FAF5E8' : '#0F172A'),
    muted: recipe.muted || (isDarkSurface ? '#CBD5E1' : '#475569'),
    fontHead: recipe.fontHead || "'Playfair Display', Georgia, serif",
    fontBody: recipe.fontBody || "'Plus Jakarta Sans', 'Noto Sans Tamil', sans-serif",
    layoutStyle: recipe.layoutArchetype || recipe.layoutStyle,
    cardVariant: recipe.cardVariant,
    motionProfile: recipe.motionProfile,
    navServiceWord: recipe.navServiceWord,
    schemaType: recipe.schemaType,
    selectedSkills: recipe.selectedSkills
  };
}

// Skill 05: Human Conversion Copywriting tailored to ALL 12 Business Verticals!
function buildHumanBrandContent(lead, recipe, cityShort, loc, cleanPhoneOverride = '') {
  const biz = lead.businessName;
  const legacy = lead.yearsRunning || 'Established Reputation';
  const bp = lead.aiBlueprint || null;
  const phoneFirst = cleanPhoneOverride || String(lead.phone || '').split(/[;/]/)[0].trim();
  const regCode = String(lead.region || 'TN').toUpperCase().trim();
  const isIndiaRegionCopy = regCode === 'TN' || regCode === 'IN';

  const verticalCopy = {
    hospitality: {
      headline: `Warm Hospitality, Refined Stays & Grand Venues in ${cityShort}`,
      intro: `${biz} welcomes business travellers, families, and event guests in ${cityShort} with well-appointed rooms, attentive 24-hour reception, authentic dining, and spacious banquet facilities.`,
      pillars: [
        { icon: SVG.shield, title: 'Direct Reception Tariff', desc: `Zero third-party booking commissions when you reserve directly with ${biz}.` },
        { icon: SVG.award, title: 'Spacious Rooms & Halls', desc: `Clean AC rooms, family suites, and banquet venues right in ${cityShort}.` },
        { icon: SVG.clock, title: '24×7 Guest Support', desc: 'Round-the-clock check-in desk, travel assistance, parking, and room service.' },
        { icon: SVG.users, title: legacy, desc: 'Trusted landmark for family stays, business visits, and celebrations.' }
      ],
      process: [
        { step: '01', title: 'Choose Dates & Suite', desc: 'Select your check-in date, room category, or banquet hall requirement.' },
        { step: '02', title: 'Direct Desk Confirmation', desc: 'Our reception confirms live availability and best direct tariff immediately.' },
        { step: '03', title: 'Effortless Check-In', desc: `Enjoy priority arrival, secure parking, and warm hospitality in ${cityShort}.` }
      ],
      offeringsDesc: [
        ['Air-conditioned guest rooms featuring plush bedding, high-speed Wi-Fi, work desk, and prompt room service.', ['24×7 Hot/Cold Water & AC', 'Complimentary Wi-Fi', 'Direct Reception Tariff']],
        ['Spacious multi-guest suites designed for families, wedding guests, and comfortable extended stays.', ['Extra Living Area', 'Family-Friendly Layout', 'Priority Housekeeping']],
        ['Well-equipped AC marriage and banquet halls for weddings, receptions, and corporate conventions.', ['Custom Stage & Seating', 'Catering Coordination', 'Ample Guest Parking']],
        ['Freshly prepared regional and multi-cuisine delicacies served in a hygienic family dining hall.', ['Fresh Kitchen Standards', 'Breakfast, Lunch & Dinner', 'Buffet & A-la-Carte']],
        ['Quiet executive boardrooms and seminar venues for business meetings and corporate gatherings.', ['Projector & Audio Ready', 'Tea & Lunch Packages', 'Flexible Slot Booking']],
        [`Airport/station pickup coordination and local sightseeing support across ${cityShort}.`, ['24-Hour Cab Desk', 'Luggage Assistance', 'Local Travel Guidance']]
      ]
    },

    florist: {
      headline: `Fresh-Cut Blooms, Handcrafted Bouquets & Wedding Garlands in ${cityShort}`,
      intro: `${biz} crafts fragrant rose bouquets, traditional temple & muhurtham flower garlands, luxury orchid boxes, and custom stage floral styling delivered fresh across ${cityShort}.`,
      pillars: [
        { icon: SVG.award, title: 'Farm-Fresh Daily Blooms', desc: loc.code === 'TN' ? 'Roses, jasmine, orchids, and lilies sourced fresh every morning for lasting fragrance.' : 'Garden roses, peonies, orchids, and eucalyptus sourced fresh every morning.' },
        { icon: SVG.clock, title: 'Same-Day Express Delivery', desc: `Careful moisture-locked wrapping and prompt doorstep delivery across ${cityShort}.` },
        { icon: SVG.shield, title: 'Bespoke Wedding Styling', desc: loc.code === 'TN' ? 'Custom muhurtham garlands, bridal venis, car decor, and reception backdrops.' : 'Custom bridal bouquets, ceremony arches, centerpieces, and luxury hat-boxes.' },
        { icon: SVG.users, title: 'Custom Occasion Notes', desc: 'Personalized message cards and ribbon colour styling for birthdays and anniversaries.' }
      ],
      process: [
        { step: '01', title: loc.code === 'TN' ? 'Pick Bouquet or Garland' : 'Choose Bouquet or Event Floral', desc: loc.code === 'TN' ? 'Select roses, orchids, wedding garlands, or share your event theme.' : 'Select rose boxes, seasonal bouquets, orchids, or share your event moodboard.' },
        { step: '02', title: 'Hand-Tied Fresh to Order', desc: 'Our florists condition and arrange stems fresh right before dispatch.' },
        { step: '03', title: 'Timed Doorstep / Venue Drop', desc: `Delivered crisp and fragrant across ${cityShort} at your requested hour.` }
      ],
      offeringsDesc: [
        ['Hand-tied red, blush pink, and pastel rose bouquets wrapped in premium Korean craft sheets and satin ribbons.', ['Farm-Fresh Long-Stem Roses', 'Complimentary Greeting Card', 'Same-Day Delivery']],
        ['Intricately woven rose-petal, tuberose, and malligai wedding garlands crafted for muhurtham and receptions.', ['Custom Length & Colour Match', 'Lightweight Fresh Weave', 'Pre-Booked Event Timing']],
        ['Elegant hat-box and basket arrangements featuring imported orchids, Asiatic lilies, and hydrangeas.', ['Water-Foam Freshness Lock', 'Luxury Gift Box Presentation', 'Corporate & VIP Gifting']],
        ['Complete floral stage arches, mandapam backdrops, entrance torans, and wedding car decoration.', ['On-Site Florist Team', 'Custom Colour Palette', 'Fresh Morning Installation']],
        ['Curated celebration hampers pairing fresh flower bouquets with chocolates, dry fruits, or greeting notes.', ['Custom Ribbon & Message', 'Morning / Midnight Slot', 'Photo Shared Before Dispatch']],
        ['Daily fresh jasmine strings, marigold, lotus, and loose pooja flowers for homes and temples.', ['Early Morning Fresh Stock', 'Clean Sorted Petals', 'Regular Subscription Option']]
      ]
    },

    silk_sarees_handloom: {
      headline: `Authentic Handloom Kanchipuram Pattu, Bridal Korvai Silks & Zari Weaves in ${cityShort}`,
      intro: `${biz} brings master-loom pure mulberry Kanchipuram silk sarees, bridal muhurtham pattu, temple-border korvai weaves, lightweight pastel soft silks, and family wedding collections in ${cityShort}.`,
      pillars: [
        { icon: SVG.award, title: '100% Pure Mulberry Silk', desc: 'Handwoven on traditional looms with tested pure zari and rich double-warp lustre.' },
        { icon: SVG.shield, title: 'Authentic Korvai Craft', desc: `Heirloom contrast borders, temple motifs, and bridal weaves curated in ${cityShort}.` },
        { icon: SVG.clock, title: 'Bridal Trousseau Lounge', desc: 'Dedicated seating and patient drape previews for brides and wedding families.' },
        { icon: SVG.users, title: 'Live Video Saree Selection', desc: '1-on-1 WhatsApp HD video saree walkthroughs with insured doorstep delivery.' }
      ],
      process: [
        { step: '01', title: 'Explore Weaves or Book Video Slot', desc: 'Browse bridal muhurtham pattu, korvai borders, or soft silks online or in-showroom.' },
        { step: '02', title: 'Zari Purity & Drape Preview', desc: 'Inspect natural silk sheen, pallu intricacy, and matching unstitched blouse weave.' },
        { step: '03', title: 'Heirloom Folding & Insured Dispatch', desc: 'Packed in breathable muslin & signature gift boxes for weddings and occasions.' }
      ],
      offeringsDesc: [
        ['Grand handwoven bridal Kanchipuram muhurtham pattu sarees featuring rich pure zari pallus and heirloom motifs.', ['Pure Mulberry 3-Ply Silk', 'Rich Zari Pallu & Blouse', 'Bridal Muhurtham Edition']],
        ['Classic interlocking Korvai and Rudraksham/Temple border silk sarees crafted by generational master weavers.', ['Authentic Hand-Interlocked Korvai', 'Vibrant Contrast Borders', 'Heirloom Longevity']],
        ['Featherlight pastel and jewel-toned soft silk sarees offering effortless all-day drape for festivities.', ['Lightweight Fluid Drape', 'Contemporary Pastel & Deep Hues', 'Festive & Reception Ready']],
        ['Opulent golden tissue silk, silver-zari brocade, and grand reception pattu sarees with radiant shimmer.', ['Luminous Tissue Zari Weave', 'Custom Tassel Finishing', 'VIP Bridal Collection']],
        ['Traditional pure silk-cotton sarees, auspicious pattu pavadai sets, and wedding silk veshti-angavastram.', ['100% Handloom Breathable Weave', 'Auspicious Ceremony Sets', 'All Family Age Groups']],
        ['Coordinated wedding family bulk saree selection and private WhatsApp video shopping across India & abroad.', ['Family Wedding Bulk Tariff', 'Live HD Drape Walkthrough', 'Insured Worldwide Courier']]
      ]
    },

    boutique: {
      headline: `Handpicked Silk Sarees, Designer Churidars & Tailored Fashion in ${cityShort}`,
      intro: `${biz} curates rich bridal and festive silk sarees, designer salwar & churidar sets, embroidered kurtis, men's linen/cotton shirts, and custom boutique tailoring in ${cityShort}.`,
      pillars: [
        { icon: SVG.award, title: 'Curated Fabric Quality', desc: 'Pure silks, breathable cottons, soft georgettes, and skin-friendly linings.' },
        { icon: SVG.shield, title: 'Perfect Custom Fit', desc: 'In-house master cutting, bridal Aari blouse embroidery, and churidar stitching.' },
        { icon: SVG.clock, title: 'New Weekly Arrivals', desc: `Fresh festive, office-wear, and wedding edits arriving every week in ${cityShort}.` },
        { icon: SVG.users, title: 'Video Call Selection', desc: '1-on-1 WhatsApp video previews with prompt courier dispatch.' }
      ],
      process: [
        { step: '01', title: 'Browse Styles by Category', desc: 'Explore Sarees, Churidars, Kurtis, Shirts, or Bridal wear online or in-store.' },
        { step: '02', title: 'Fabric Check & Sizing', desc: 'Compare drape, colour shades, and custom stitching measurements with our stylists.' },
        { step: '03', title: 'Ready Pickup or Courier', desc: 'Neatly steam-pressed, packed, and delivered right on schedule.' }
      ],
      offeringsDesc: [
        ['Rich Kanchipuram, soft silk, organza, and tussar sarees woven with intricate zari borders for weddings and festivities.', ['Authentic Silk & Zari Weave', 'Matching Blouse Piece Included', 'Live Video Drape Preview']],
        ['Unstitched and ready-to-wear designer churidar sets, anarkalis, and palazzo suits in vibrant festive & pastel shades.', ['Sizes XS to 3XL + Unstitched', 'Pure Cotton / Silk Dupattas', 'Custom Alteration Support']],
        ['Breathable everyday office-wear cotton kurtis, modal coord sets, and hand-embroidered festive tunics.', ['Colourfast Breathable Fabrics', 'Modern Straight & A-Line Cuts', 'Fresh Weekly Designs']],
        ['Crisp tailored men’s pure cotton, linen, and festive silk-blend shirts crafted for comfort and sharp fit.', ['100% Pure Cotton & Linen', 'Slim & Classic Regular Fits', 'Wedding Matching Shades']],
        ['Statement bridal lehengas, reception gowns, and family wedding colour-coordinated outfit curations.', ['Handwork Zardosi & Sequins', 'Private Trial Room', 'Custom Fitting Included']],
        ['Precision bridal Aari work blouses, custom churidar stitching, and boutique pattern tailoring.', ['Exact Measurement Guarantee', 'On-Time Festival Delivery', 'Tassel & Piping Finishing']]
      ]
    },

    grocery: {
      headline: `Clean-Sorted Pulses, Aged Rice, Pure Oils & Daily Groceries in ${cityShort}`,
      intro: `${biz} supplies farm-clean dals & payaru varieties, aged Ponni and Basmati rice, aromatic whole spices, cold-pressed oils, dry fruits, and daily household essentials across ${cityShort}.`,
      pillars: [
        { icon: SVG.shield, title: 'Triple-Cleaned & Hygienic', desc: 'Dust-free, stone-free pulses, grains, and freshly packed spices.' },
        { icon: SVG.award, title: 'Honest Weight & Fair Price', desc: 'Exact digital weighing across 250g, 500g, 1kg, and wholesale family packs.' },
        { icon: SVG.clock, title: 'Same-Day Home Delivery', desc: `Share your monthly grocery list and get doorstep delivery in ${cityShort}.` },
        { icon: SVG.users, title: 'Retail & Bulk Provision', desc: 'Serving families, hostels, caterers, and restaurants with fresh stock.' }
      ],
      process: [
        { step: '01', title: 'Select Items & Pack Size', desc: 'Pick pulses, rice, spices, oils, or share your monthly provision list.' },
        { step: '02', title: 'Fresh Packing & Billing', desc: 'Items are picked from fresh stock, hygienically sealed, and itemized.' },
        { step: '03', title: 'Fast Doorstep Drop / Pickup', desc: `Delivered promptly across ${cityShort} or kept ready for zero-wait pickup.` }
      ],
      offeringsDesc: [
        ['Unpolished Toor dal (Thuvaram paruppu), Urad dal, Moong dal, Chana, Green gram (Pachai payaru), and Karamani.', ['Stone-Free Clean Graded', 'Fast-Cooking Farm Harvest', '500g / 1kg / 5kg Packs']],
        ['Naturally aged Boiled Ponni, Raw Ponni, Idli rice, Seeraga Samba, and long-grain Basmati rice.', ['12+ Months Naturally Aged', 'Fluffy Non-Sticky Grains', '1kg Sample to 25kg Bags']],
        ['Aromatic Salem turmeric, Guntur chilli, coriander, pepper, cumin, cardamom, and freshly ground masalas.', ['Zero Artificial Colour', 'High Natural Aroma Oils', 'Airtight Moisture-Lock Packs']],
        ['Wooden mara-chekku (cold-pressed) gingelly oil, groundnut oil, coconut oil, and pure cow ghee.', ['100% Unrefined Chekku', 'No Chemical Solvents', '500ml, 1L & 5L Cans']],
        ['Crunchy W320 cashews, California almonds, pistachios, black raisins, walnuts, and Kimia dates.', ['Hand-Graded Whole Kernels', 'Vacuum Freshness Seal', 'Festive & Family Packs']],
        ['Organic millets (Ragi, Kambu, Thinai), palm jaggery (Karupatti), rock salt, coffee powder, and daily essentials.', ['Monthly Provision Kit Option', 'Direct Wholesale Rates', 'WhatsApp Re-Order Ready']]
      ]
    },

    indian_sweets_mithai: {
      headline: `Authentic Pure Ghee Mithai, Signature Mysurpa & Festive Gift Boxes in ${cityShort}`,
      intro: `${biz} crafts melt-in-mouth pure cow-ghee Mysurpa, traditional laddus, rich nut confections, crisp handcrafted savories, and auspicious festive gift hampers in ${cityShort}.`,
      pillars: [
        { icon: SVG.award, title: '100% Pure Cow Ghee', desc: 'Prepared in fresh daily batches using aromatic pure cow ghee and graded nuts.' },
        { icon: SVG.shield, title: 'Authentic Heritage Recipes', desc: `Time-honoured South Indian & classic mithai craftsmanship trusted in ${cityShort}.` },
        { icon: SVG.clock, title: 'Airtight Freshness Pack', desc: 'Hygienic food-grade boxes keeping sweets & karas fresh for travel and gifting.' },
        { icon: SVG.users, title: 'Wedding & Corporate Hampers', desc: 'Custom assorted gift boxes for weddings, Diwali, family occasions, and corporate orders.' }
      ],
      process: [
        { step: '01', title: 'Select Mithai, Savories or Box', desc: 'Choose 250g, 500g, 1kg packs or custom assorted festive gift boxes.' },
        { step: '02', title: 'Fresh Batch Packing', desc: 'Packed hygienically from the day’s fresh pure-ghee kitchen batch.' },
        { step: '03', title: 'Express Pickup or Delivery', desc: `Prompt doorstep dispatch or instant counter pickup in ${cityShort}.` }
      ],
      offeringsDesc: [
        ['Signature melt-in-mouth pure cow-ghee Mysurpa and heritage milk & ghee sweets prepared fresh daily.', ['100% Pure Cow Ghee', '250g, 500g & 1kg Boxes', 'Signature Heritage Recipe']],
        ['Rich Kaju Katli, roasted badam halwa, pistachio rolls, and handcrafted dry-fruit mithai delicacies.', ['Whole Graded Cashews & Almonds', 'Low-Sugar Balanced Sweetness', 'Premium Gift Tins']],
        ['Traditional Tirunelveli/wheat halwa, motichoor & boondi ghee laddus, kesar pedas, and jangiri.', ['Authentic Festive Taste', 'Zero Artificial Preservatives', 'Fresh Morning Batches']],
        ['Crunchy Madras mixture, butter murukku, kara boondi, ribbon pakoda, and roasted cashew savories.', ['Fresh Groundnut Oil Fried', 'Crisp Moisture-Lock Pouches', 'Evening Tea & Travel Packs']],
        ['Curated festive assorted mithai and roasted dry-fruit hampers finished in royal gold-foil gift boxes.', ['Custom Assortment Choice', 'Greeting Card Included', 'Ideal for Family & VIP Gifting']],
        ['Bulk marriage seer bhakshanam, baby-shower platters, and branded corporate festival sweet boxes.', ['Custom Box Branding', '10 to 1,000+ Box Capacity', 'Scheduled Venue Delivery']]
      ]
    },

    bakery: {
      headline: `Oven-Fresh Cakes, Golden Puffs, Cookies & Pure Ghee Sweets in ${cityShort}`,
      intro: `${biz} bakes soft fresh-cream celebration cakes, flaky hot puffs, butter cookies, artisan breads, and pure ghee traditional sweets fresh every day in ${cityShort}.`,
      pillars: [
        { icon: SVG.clock, title: 'Baked Fresh Multiple Batches', desc: 'Hot oven batches throughout the day for unmatched softness and crunch.' },
        { icon: SVG.shield, title: '100% Hygienic Ingredients', desc: 'Pure dairy butter, fresh cream, farm eggs/eggless options, and zero stale stock.' },
        { icon: SVG.award, title: 'Custom Photo & Theme Cakes', desc: 'Birthday, wedding, and anniversary cakes designed to your exact flavour.' },
        { icon: SVG.users, title: 'Party & Snack Box Orders', desc: `Bulk tea-time snack boxes and sweet gift hampers across ${cityShort}.` }
      ],
      process: [
        { step: '01', title: 'Choose Cake, Flavour or Box', desc: 'Pick weight (500g / 1kg+), egg or eggless, custom message, or snack assortment.' },
        { step: '02', title: 'Freshly Iced & Packed', desc: 'Prepared fresh by our pastry chefs right before your pickup or delivery time.' },
        { step: '03', title: 'Chilled Safe Handover', desc: 'Sturdy food-grade boxes keeping cakes and puffs fresh to your table.' }
      ],
      offeringsDesc: [
        ['Black Forest, Belgian Chocolate Truffle, Red Velvet, Butterscotch, Rasmalai, and custom birthday cakes.', ['Egg & 100% Eggless Available', '500g, 1kg & Multi-Tier', 'Same-Day Custom Message']],
        ['Crisp, golden multi-layered veg puffs, spicy paneer puffs, mushroom rolls, and classic bakery savories.', ['Hot Morning & Evening Batches', 'Flaky Golden Pastry Crust', 'Office & Party Tray Packs']],
        ['Soft milk bread, whole-wheat loaves, butter croissants, cream buns, and garlic herb baguettes.', ['Zero Harsh Preservatives', 'Soft Crumb & Fresh Crust', 'Baked Every Morning']],
        ['Melt-in-mouth salt butter biscuits, roasted cashew cookies, Osmania biscuits, and almond biscotti.', ['Pure Butter Recipe', 'Airtight Travel Tins', '250g & 500g Packs']],
        ['Traditional pure cow-ghee Mysore pak, laddu, badusha, kaju katli, and festival sweet gift boxes.', ['Pure Cow Ghee Preparation', 'Corporate & Wedding Boxes', 'Fresh Daily Mithai']],
        ['Crunchy Madras mixture, butter murukku, ribbon pakoda, banana chips, and evening tea snacks.', ['Fresh Groundnut Oil Fried', 'Crisp Zip-Lock Pouches', 'Bulk Event Supply']]
      ]
    },

    jewellery: {
      headline: `BIS 916 Hallmarked Gold, Certified Diamonds & Bridal Heritage in ${cityShort}`,
      intro: `${biz} brings generations of trusted craftsmanship to ${cityShort}, showcasing hallmarked bridal harams, antique temple jewellery, certified diamonds, and silver articles.`,
      pillars: [
        { icon: SVG.shield, title: '100% BIS 916 HUID Purity', desc: 'Laser-hallmarked purity verification and transparent itemized billing.' },
        { icon: SVG.award, title: 'Master Bridal Artistry', desc: 'Handpicked wedding harams, nakshi temple sets, and lightweight modern wear.' },
        { icon: SVG.clock, title: 'VIP Video Call Shopping', desc: 'Live showroom walkthroughs for families across India and abroad.' },
        { icon: SVG.users, title: legacy, desc: `Trusted across ${cityShort} for honest wastage rates and exchange value.` }
      ],
      process: [
        { step: '01', title: 'Book Showroom or Video Slot', desc: 'Browse designs online or reserve a private bridal lounge consultation.' },
        { step: '02', title: 'Purity Check & Trial', desc: 'Verify HUID hallmark, caratmeter purity, and exact weight breakup.' },
        { step: '03', title: 'Certified Billing & Vault Pack', desc: 'Receive authenticity certificates and signature bridal gift boxes.' }
      ],
      offeringsDesc: [
        ['Grand 22K BIS 916 bridal necklaces, kasu malai, mango haram, and layered wedding sets.', ['916 HUID Hallmarked', 'Private Bridal Lounge', 'Custom Weight Orders']],
        ['Intricate Kemp, Nakshi, and South Indian heritage temple motifs handcrafted by master goldsmiths.', ['Heirloom Artisan Detailing', 'Matching Jhumkas & Oddiyanam', 'Generational Value']],
        ['IGI/GIA certified solitaire rings, diamond necklaces, nose pins, and daily-wear diamond studs.', ['Certified VVS-EF Clarity', '100% Transparent Buyback', 'Custom Ring Sizing']],
        ['Sleek 18K & 22K chains, bracelets, office-wear studs, and baby gift jewellery.', ['Fresh 2026 Designs', 'Low Making Charges', 'Instant Gift Wrapping']],
        ['Pure silver lamps (Kuthuvilakku), pooja plates, anklets, and auspicious wedding return gifts.', ['High-Grade Sterling & Pure Silver', 'Custom Engraving', 'Bulk Event Gifting']],
        ['Flexible 11-month gold purchase savings scheme helping families accumulate gold systematically.', ['Zero/Bonus Making Benefit', 'Monthly Receipt & Tracking', 'Easy Showroom Redemption']]
      ]
    },

    perfume_cosmetics: {
      headline: `Rare Arabic Oud, Pure Attars & Perfumes in ${cityShort}`,
      intro: `${biz} crafts aged Dehn Al Oud, pure alcohol-free attars, luxury Eau de Parfum blends, bakhoor incense, and bespoke bridal & corporate gift coffrets in ${cityShort}.`,
      pillars: [
        { icon: SVG.award, title: 'Pure Aged Oud & Botanicals', desc: 'Ethically sourced Cambodian, Indian, and French fragrance oils with lasting sillage.' },
        { icon: SVG.shield, title: 'Skin-Safe Pure Extrait', desc: 'Concentrated oil-based attars and Eau de Parfum crafted for all-day longevity.' },
        { icon: SVG.clock, title: 'Custom Scent Layering', desc: `Personalized fragrance pairing and engraved flacons prepared in ${cityShort}.` },
        { icon: SVG.users, title: 'VIP & Bridal Gift Boxes', desc: 'Velvet crystal gift hampers tailored for weddings, Eid, and corporate gifting.' }
      ],
      process: [
        { step: '01', title: 'Explore Fragrance Families', desc: 'Select smoky oud, floral attar, fresh citrus, or amber musk blends.' },
        { step: '02', title: 'Sample & Personalize Blend', desc: 'Request concentration advice, bottle size, and custom name engraving.' },
        { step: '03', title: 'Luxury Coffret Delivery', desc: `Dispatched safely in sealed crystal flacons across ${cityShort} & beyond.` }
      ],
      offeringsDesc: [
        ['Deep, aged Dehn Al Oud & royal agarwood oil macerated for rich, long-lasting ceremonial sillage.', ['100% Pure Oud Oil', 'Aged Reserve Notes', 'Crystal Tola Flacon']],
        ['Long-wear concentrated Eau de Parfum and alcohol-free attar blends balancing rose, amber, and sandalwood.', ['24-Hour Longevity', 'Zero Harsh Synthetics', 'Travel & Full Flacons']],
        ['Hand-rolled aromatic bakhoor bricks, fragrant oud wood chips, and artisan ceramic or brass mabkhara burners.', ['Slow-Burn Rich Aroma', 'Clean Charcoal Pairing', 'Gift-Ready Tins']],
        ['Velvet-lined wedding and corporate gift coffrets pairing miniature attars, sprays, and bakhoor.', ['Custom Ribbon & Card', 'Corporate Bulk Rates', 'Ready Gift Packing']],
        ['Nourishing botanical body mists, oud-infused lotions, and alcohol-free silk hair perfumes.', ['Gentle Botanical Base', 'Non-Staining Mist', 'Light Daily Fragrance']],
        ['Private custom fragrance layering consultations and hand-engraved monogrammed perfume bottles.', ['Bespoke Note Blending', 'Custom Bottle Engraving', 'Signature Gift Card']]
      ]
    },

    healthcare: {
      headline: `Accurate Diagnostics, Specialist Doctors & Compassionate Care in ${cityShort}`,
      intro: `${biz} delivers dependable outpatient consultations, modern diagnostic imaging, pathology testing, and patient-first medical care in ${cityShort}.`,
      pillars: [
        { icon: SVG.shield, title: 'Strict Clinical Protocols', desc: 'Calibrated diagnostic equipment and sterile infection-control standards.' },
        { icon: SVG.award, title: 'Experienced Specialists', desc: `Senior consultants and trained nursing staff serving ${cityShort} families.` },
        { icon: SVG.clock, title: 'Fast Digital Reports', desc: 'Minimal waiting time with prompt WhatsApp and printed lab reports.' },
        { icon: SVG.users, title: 'Ethical Transparent Care', desc: 'Clear treatment explanations, fair tariffs, and attentive support.' }
      ],
      process: [
        { step: '01', title: 'Book Doctor or Scan Slot', desc: 'Select department, preferred date, or morning home blood collection.' },
        { step: '02', title: 'Priority Zero-Crowd Care', desc: 'Guided registration and hygienic clinical attendance on arrival.' },
        { step: '03', title: 'Verified Reports & Follow-Up', desc: 'Receive accurate reports promptly with clear specialist guidance.' }
      ],
      offeringsDesc: [
        ['Thorough evaluations with senior physicians and department specialists in a calm outpatient setting.', ['Prioritized Time Slots', 'Complete Medical Records', 'Clear Prescription Advice']],
        ['Comprehensive preventive blood, cardiac, diabetic, thyroid, liver, and kidney wellness checkups.', ['Morning Fasting Slots', 'Same-Day Digital Summary', 'Doctor Review Included']],
        ['High-clarity digital X-Ray, Ultrasound, Doppler, ECG, and diagnostic imaging services.', ['Low-Dose Modern Scanners', 'Experienced Radiologists', 'Printed & Digital Films']],
        ['Round-the-clock acute medical attention, minor procedures, observation beds, and in-house pharmacy.', ['Trained Emergency Team', 'Genuine Stored Medicines', 'Ambulance Coordination']],
        ['Automated hematology, biochemistry, hormone assays, and microbiology testing with barcoded tracking.', ['Strict Quality Calibration', 'Sterile Single-Use Kits', 'WhatsApp Report Delivery']],
        [`Trained phlebotomists visiting homes across ${cityShort} for elders and busy working professionals.`, ['6:30 AM – 11:00 AM Visits', 'Zero Travel Stress', 'Same-Day Online Reports']]
      ]
    },

    restaurant: {
      headline: `Authentic Flavours, Freshly Ground Masalas & Family Dining in ${cityShort}`,
      intro: `${biz} serves aromatic dum biryani, traditional meals, sizzling starters, and hygienic outdoor catering crafted with freshly ground spices in ${cityShort}.`,
      pillars: [
        { icon: SVG.award, title: 'Hand-Ground Fresh Masalas', desc: 'Traditional recipes prepared fresh daily without artificial colours.' },
        { icon: SVG.shield, title: 'Hygienic Kitchen & Dining', desc: `Clean AC family dining rooms and strict food-safety standards in ${cityShort}.` },
        { icon: SVG.clock, title: 'Hot Takeaway & Party Packs', desc: 'Tamper-proof thermal packaging for family buckets and office lunches.' },
        { icon: SVG.users, title: 'Wedding & Event Catering', desc: 'Complete live-counter and banana-leaf catering for 50 to 2,000+ guests.' }
      ],
      process: [
        { step: '01', title: 'Reserve Table or Party Order', desc: 'Pick your dine-in slot, family bucket, or event catering menu.' },
        { step: '02', title: 'Prepared Fresh on Flame', desc: 'Slow-cooked in small batches for authentic aroma and tenderness.' },
        { step: '03', title: 'Warm Service or Timely Drop', desc: `Served piping hot at our ${cityShort} dining hall or delivered on time.` }
      ],
      offeringsDesc: [
        ['Slow-cooked aromatic Seeraga Samba and Basmati dum biryani served with brinjal curry and onion raita.', ['Fresh Cut Meat & Vegetables', 'Single, Family & Bucket Packs', 'Zero Artificial Essence']],
        ['Unlimited traditional banana-leaf meals with sambar, rasam, kootu, poriyal, appalam, and payasam.', ['Steaming Fresh Lunch', 'Veg & Non-Veg Accompaniments', 'Clean Family Seating']],
        ['Charcoal-grilled tandoori platters, pepper fry, Chettinad roasts, and crisp vegetarian starters.', ['Live Tandoor & Tawa', 'Custom Spice Levels', 'Freshly Marinated']],
        ['Golden ghee roast dosas, soft idlis, pongal, medu vada, and authentic brass-davara filter coffee.', ['Morning & Evening Tiffin', ' Three Fresh Chutneys & Sambar', 'Pure Filter Decoction']],
        ['Comfortable air-conditioned family dining zones and private mini-halls for birthday & get-together dinners.', ['Reserved Group Tables', 'Custom Set Menus', 'Easy Parking']],
        ['Turnkey marriage, reception, housewarming, and corporate lunch catering with uniformed service staff.', ['Custom Menu Tasting', 'Live Dosa / Grill Counters', 'Punctual Venue Setup']]
      ]
    },

    tech: {
      headline: `Modern Cloud Software, AI Automation & Digital Products in ${cityShort}`,
      intro: `${biz} designs and engineers fast web platforms, mobile apps, AI automation pipelines, and scalable enterprise software for growing businesses.`,
      pillars: [
        { icon: SVG.shield, title: 'Clean Scalable Architecture', desc: 'Production-hardened codebases with security, testing, and 99.9% uptime.' },
        { icon: SVG.award, title: 'Human-Crafted UI/UX', desc: 'Conversion-focused product interfaces engineered for speed and clarity.' },
        { icon: SVG.clock, title: 'Agile Sprint Delivery', desc: 'Weekly live staging demos, transparent milestones, and on-time launches.' },
        { icon: SVG.users, title: 'Dedicated Engineering Pod', desc: 'Direct access to senior full-stack architects and product designers.' }
      ],
      process: [
        { step: '01', title: 'Discovery & Architecture', desc: 'Map workflows, data models, UI wireframes, and delivery milestones.' },
        { step: '02', title: 'Iterative Engineering', desc: 'Build, test, and review live staging deployments every week.' },
        { step: '03', title: 'Launch, Scale & Support', desc: 'Zero-downtime cloud deployment, monitoring, and ongoing enhancements.' }
      ],
      offeringsDesc: [
        ['High-performance React, Next.js, Node, and cloud-native web platforms built for speed and reliability.', ['Sub-Second Page Loads', 'API-First Architecture', 'Automated CI/CD']],
        ['Custom LLM agents, document workflows, CRM sync, and intelligent business process automation.', ['Measurable Time Savings', 'Secure Private Data Handling', 'Seamless API Integrations']],
        ['Polished iOS and Android mobile applications with offline resilience and real-time notifications.', ['Smooth 60fps Native Feel', 'App Store & Play Store Launch', 'Unified Backend API']],
        ['Tailored billing, inventory, HRMS, multi-branch ERP, and role-based analytics dashboards.', ['Role-Based Access Control', 'Exportable Live Reports', 'Custom Workflow Rules']],
        ['Complete Figma design systems, interactive prototypes, and high-converting brand websites.', ['WCAG Accessible Tokens', 'Responsive Desktop & Mobile', 'Interactive Component Kits']],
        ['Managed AWS/VPS infrastructure, SSL, backups, security hardening, and SLA technical support.', ['24×7 Uptime Monitoring', 'Automated Daily Backups', 'Rapid Incident Response']]
      ]
    },

    education: {
      headline: `Strong Academic Foundations, Modern Labs & Holistic Growth in ${cityShort}`,
      intro: `${biz} nurtures confident learners in ${cityShort} through dedicated faculty, smart classrooms, well-equipped laboratories, sports, and structured career mentoring.`,
      pillars: [
        { icon: SVG.award, title: 'Experienced Faculty', desc: 'Dedicated educators focused on conceptual clarity and individual attention.' },
        { icon: SVG.shield, title: 'Safe Disciplined Campus', desc: `CCTV-monitored campus, GPS transport, and caring student support in ${cityShort}.` },
        { icon: SVG.clock, title: 'Consistent Results', desc: 'Structured assessments, parent updates, and board/competitive exam guidance.' },
        { icon: SVG.users, title: 'Balanced Co-Curriculars', desc: 'Science clubs, communication skills, athletics, arts, and leadership.' }
      ],
      process: [
        { step: '01', title: 'Campus Visit & Counselling', desc: 'Schedule a campus tour and meet our academic coordinators.' },
        { step: '02', title: 'Program & Stream Selection', desc: 'Choose the right grade/course stream aligned with student strengths.' },
        { step: '03', title: 'Smooth Enrollment', desc: 'Transparent fee structure, transport allocation, and orientation.' }
      ],
      offeringsDesc: [
        ['Structured, concept-driven classroom learning supported by audio-visual smart boards and small batch mentoring.', ['Interactive Smart Boards', 'Regular Progress Reviews', 'Individual Doubt Clearing']],
        ['Hands-on Physics, Chemistry, Biology, Robotics, and high-speed Computer Science laboratories.', ['Modern Lab Apparatus', 'Practical Project Learning', 'Guided Lab Safety']],
        ['Extensive reference library alongside structured foundation coaching for competitive & entrance exams.', ['Curated Books & Journals', 'Weekly Mock Tests', 'Mentorship Sessions']],
        ['Spacious outdoor playfields, indoor games, yoga, music, public speaking, and cultural clubs.', ['Trained Physical Directors', 'Annual Sports & Tech Fests', 'Leadership Programs']],
        [`Well-connected bus routes across ${cityShort} and hygienic, supervised hostel accommodations.`, ['GPS-Tracked Campus Buses', 'Nutritious Mess Facility', 'Attentive Wardens']],
        ['Transparent admission counselling, merit scholarships, and higher-education / placement readiness.', ['Merit Scholarship Support', 'Parent Counselling Desk', 'Clear Academic Calendar']]
      ]
    },

    salon: {
      headline: `Signature Bridal Makeovers, Precision Hair & Luxe Spa Care in ${cityShort}`,
      intro: `${biz} offers HD & airbrush bridal artistry, expert hair colour and keratin treatments, rejuvenating skin facials, and relaxing spa rituals in ${cityShort}.`,
      pillars: [
        { icon: SVG.award, title: 'Certified Senior Stylists', desc: 'Trained bridal makeup artists, hair colourists, and skin aestheticians.' },
        { icon: SVG.shield, title: '100% Authentic Global Brands', desc: 'Dermatologically safe, sealed international hair and skincare products.' },
        { icon: SVG.clock, title: 'Zero-Wait Pre-Booked Slots', desc: `Private, unhurried studio appointments right in ${cityShort}.` },
        { icon: SVG.users, title: 'Private Bridal & Spa Suites', desc: 'Hygienic single-use disposables and calm, comfortable studio rooms.' }
      ],
      process: [
        { step: '01', title: 'Book Your Preferred Slot', desc: 'Select hair, skin, spa, or bridal consultation date & time.' },
        { step: '02', title: 'Skin & Hair Analysis', desc: 'Our senior stylist customizes shades and treatments to your texture.' },
        { step: '03', title: 'Radiant Finish & Aftercare', desc: 'Walk out refreshed with simple home-care maintenance tips.' }
      ],
      offeringsDesc: [
        ['Long-wear waterproof HD and silicon airbrush bridal makeup with saree draping, hairstyling, and floral setting.', ['Pre-Bridal Trial Option', 'International Luxe Cosmetics', 'Venue / Studio Service']],
        ['Customized layer cuts, balayage, ammonia-free global colour, keratin smoothing, and hair botox.', ['Damage-Free Bond Care', 'Scalp & Texture Diagnosis', 'Lasting Salon Shine']],
        ['Deep-cleansing Hydra-Facial, detan brightening, oxygen glow rituals, and bridal skin prep plans.', ['Skin-Type Customized', 'Sterile Single-Use Tips', 'Instant Healthy Glow']],
        ['Soothing head-neck-shoulder therapies, spa manicure, pedicure, nail art, and body polish.', ['Calm Private Spa Rooms', 'Pure Essential Oils', 'Sanitized Tools']],
        ['Sharp groom haircuts, beard sculpting, detan facials, and pre-wedding grooming packages.', ['Tailored Event Look', 'Relaxing Express Combos', 'Dedicated Groom Lounge']],
        ['Coordinated party makeup, hairstyling, and saree draping for bridesmaids and family events.', ['Group Booking Discounts', 'Punctual Early-Morning Team', 'Long-Lasting Finish']]
      ]
    },

    wellness_advisory: {
      headline: `Holistic Wellness, Preventive Health & Mindful Longevity in ${cityShort}`,
      intro: `${biz} guides individuals, families, and executives in ${cityShort} with personalized wellness plans, clinical nutrition, stress recovery coaching, and evidence-based preventive care.`,
      pillars: [
        { icon: SVG.shield, title: 'Evidence-Based Protocols', desc: `Root-cause assessments tailored to your metabolism, lifestyle, and daily schedule at ${biz}.` },
        { icon: SVG.award, title: '1-on-1 Specialist Guidance', desc: `Dedicated holistic advisors and certified nutrition coaches serving ${cityShort}.` },
        { icon: SVG.clock, title: 'Private & Unhurried Sessions', desc: 'Pre-booked studio or virtual consultations with structured 30/60/90-day progress milestones.' },
        { icon: SVG.users, title: 'Sustainable Transformation', desc: 'Practical daily habits, nourishing food plans, and restorative sleep & stress balance.' }
      ],
      process: [
        { step: '01', title: 'Book Private Discovery Session', desc: 'Choose your preferred date & consultation slot with our wellness advisory desk.' },
        { step: '02', title: 'Holistic Lifestyle & Biomarker Review', desc: 'We map your nutrition, sleep, stress load, and preventive health priorities.' },
        { step: '03', title: 'Guided Personalized Roadmap', desc: 'Follow a clear, supportive wellness plan with regular check-ins and measurable vitality.' }
      ],
      offeringsDesc: [
        ['Comprehensive 1-on-1 evaluation of sleep, energy levels, digestion, stress triggers, and preventive health goals.', ['45-Min Private Session', 'Personalized Action Blueprint', 'In-Studio or Online']],
        ['Whole-food nutrition, gut microbiome balance, and sustainable metabolic health plans tailored to regional cuisine.', ['Custom Meal Architecture', 'Zero Crash Diets', 'Bi-Weekly Progress Review']],
        ['Guided nervous-system regulation, breathwork rituals, and sleep-hygiene coaching for busy professionals.', ['Cortisol & Burnout Reset', 'Evening Wind-Down Protocol', 'Guided Audio Practices']],
        ['Preventive health screening interpretation and long-term vitality planning focused on healthy aging.', ['Preventive Marker Review', 'Cardio-Metabolic Focus', 'Quarterly Wellness Audit']],
        ['Gentle therapeutic mobility, posture alignment, and mindful movement sessions for desk-bound lifestyles.', ['Spine & Joint Mobility', 'Beginner to Advanced', '1-on-1 Guided Form']],
        [`Structured employee wellbeing workshops, ergonomic guidance, and executive health retreats across ${cityShort}.`, ['Team Wellness Workshops', 'Executive Burnout Care', 'Custom Corporate Retainers']]
      ]
    },

    musical_instruments: {
      headline: `Concert-Tuned Classical & Contemporary Musical Instruments in ${cityShort}`,
      intro: `${biz} showcases handcrafted Saraswati Veenas, violins, acoustic & electric guitars, digital pianos, mridangams, and master luthier tuning services in ${cityShort}.`,
      pillars: [
        { icon: SVG.award, title: 'Concert-Grade Resonance', desc: 'Seasoned jackwood, spruce, and rosewood instruments individually sound-checked before handover.' },
        { icon: SVG.shield, title: 'Master Luthier Setup', desc: 'Precision bridge action, peg fitting, fretting, and acoustic calibration in-house.' },
        { icon: SVG.clock, title: 'Student to Vidwan Range', desc: `Beginner conservatory models to grand concert instruments right in ${cityShort}.` },
        { icon: SVG.users, title: 'Safe Padded Transit', desc: 'Hard-shell cases and insured courier packaging across India and overseas.' }
      ],
      process: [
        { step: '01', title: 'Select Instrument or Scale', desc: 'Explore classical strings, guitars, keyboards, or percussion online or in-showroom.' },
        { step: '02', title: 'Live Tone & Tuning Demo', desc: 'Experience a showroom trial or live WhatsApp audio-video sound check.' },
        { step: '03', title: 'Calibrated Case Handover', desc: 'Delivered tuned, polished, and protected in a fitted hard or padded case.' }
      ],
      offeringsDesc: [
        ['Handcrafted Tanjore-style Saraswati Veenas, concert Sitars, and resonant Tanpuras carved from seasoned wood.', ['Seasoned Wood Resonance', 'Precision Melam Fretwork', 'Fiberglass Case Option']],
        ['Rich-toned 4/4, 3/4, and 1/2 violins paired with horsehair bows, ebony fittings, and Carnatic/Western setup.', ['Warm Acoustic Projection', 'Fine-Tuner Tailpiece', 'Bow, Rosin & Hard Case']],
        ['Dreadnought acoustic, nylon-string classical, and solid-body electric guitars with low, comfortable string action.', ['Truss-Rod Calibrated', 'Authorized Global Brands', 'Amplifier & Gig-Bag Combos']],
        ['88-key weighted digital pianos, arranger keyboards, and portable scale-changer teakwood harmoniums.', ['Weighted Hammer Action', 'Rich Reed & Synth Voices', 'Warranty & Stand Included']],
        ['Seasoned jackwood Mridangams, copper-bayan Tablas, Ghatams, Kanjiras, and complete acoustic drum kits.', ['Concert Pitch Skinning', 'Custom Pitch (Kattai) Choice', 'Protective Carry Bags']],
        [`Expert re-stringing, mridangam skinning, harmonium reed tuning, and bulk school/academy supply in ${cityShort}.`, ['Experienced Artisans', 'Institutional Music Packages', 'Prompt Turnaround']]
      ]
    },

    advisory_custom: {
      headline: `Dedicated ${lead.category || 'Specialist'} & Priority Client Desk in ${cityShort}`,
      intro: `${biz} provides tailored ${String(lead.category || 'professional services').toLowerCase()} in ${cityShort}, combining attentive 1-on-1 guidance, transparent upfront pricing, and dependable execution.`,
      pillars: [
        { icon: SVG.shield, title: 'Verified Quality Standard', desc: `Every engagement at ${biz} is handled with thorough attention to detail and clear communication.` },
        { icon: SVG.award, title: legacy, desc: loc.trustBadge },
        { icon: SVG.clock, title: 'Prompt Scheduled Service', desc: `Timely consultations and smooth coordination for clients across ${cityShort}.` },
        { icon: SVG.users, title: '1-on-1 Specialist Desk', desc: 'Speak directly with experienced specialists who tailor recommendations to your exact goals.' }
      ],
      process: [
        { step: '01', title: 'Share Your Requirement', desc: 'Select your preferred service or consultation slot using our priority desk.' },
        { step: '02', title: 'Tailored Plan & Clear Scope', desc: `Our ${cityShort} team reviews your goals and provides transparent options.` },
        { step: '03', title: 'Seamless Execution & Care', desc: 'Experience attentive delivery, clear documentation, and responsive follow-up.' }
      ],
      offeringsDesc: [
        [`Signature ${String(lead.category || 'advisory').toLowerCase()} solutions personalized to your goals by ${biz} in ${cityShort}.`, ['Tailored to Your Needs', 'Transparent Upfront Scope', 'Dedicated Specialist']],
        ['Private 1-on-1 consultation and structured planning to map the most effective solution for you.', ['Unhurried Assessment', 'Clear Step-by-Step Plan', 'In-Person or Phone/Video']],
        ['Customized packages designed around your timeline, preferences, and specific requirements.', ['Flexible Options', 'Assured Quality Standards', 'Timely Milestones']],
        ['Coordinated programs and priority retainers tailored for organizations, teams, and family groups.', ['Dedicated Coordinator', 'Structured Scheduling', 'Official GST/Tax Billing']],
        ['Thorough quality verification and attentive oversight from start to completion.', ['Verified Best Practices', 'Proactive Updates', 'Zero Hidden Surprises']],
        ['Ongoing guidance, responsive post-service support, and priority assistance for returning clients.', ['Direct Priority Desk', 'Fast Turnaround', 'Long-Term Partnership']]
      ]
    },

    industrial: {
      headline: `Trusted ${lead.category} & Direct Commercial Desk in ${cityShort}`,
      intro: `${biz} is an established ${String(lead.category || 'commercial').toLowerCase()} enterprise in ${cityShort}, trusted for durable quality, transparent pricing, and dependable retail & bulk fulfilment.`,
      pillars: [
        { icon: SVG.shield, title: 'Built to Last', desc: `Every unit and project at ${biz} goes through multi-point inspection before handover.` },
        { icon: SVG.award, title: legacy, desc: loc.trustBadge },
        { icon: SVG.clock, title: 'On-Time Fulfilment', desc: `Dependable scheduling and safe delivery across ${cityShort} and surrounding regions.` },
        { icon: SVG.users, title: 'Specialist Guidance', desc: 'Speak directly with experienced technicians and advisors for honest recommendations.' }
      ],
      process: [
        { step: '01', title: 'Share Requirement or Model', desc: 'Select product category, specification, or bulk quantity needed.' },
        { step: '02', title: 'Transparent Quotation', desc: `Our ${cityShort} desk shares exact pricing, warranty, and availability.` },
        { step: '03', title: 'Inspected Delivery & Support', desc: 'Proper GST/tax billing, safe dispatch, and dependable after-sales care.' }
      ],
      offeringsDesc: [
        [`Flagship ${String(lead.category || 'commercial').toLowerCase()} range trusted by households, contractors, and institutions in ${cityShort}.`, ['Tested Durability', `Ready Stock in ${cityShort}`, 'Direct Showroom / Factory Rate']],
        ['Built with high-grade components for long operational life, energy efficiency, and low maintenance.', ['Strict Quality Check', 'Manufacturer Warranty', 'Technical Guidance']],
        ['Dedicated trade pricing, GST invoicing, and scheduled supply for dealers, builders, and institutions.', ['Volume Pricing Tiers', 'Official Tax Billing', 'Priority Dispatch']],
        ['Configured to your exact capacity, dimension, voltage, or project site specification.', ['Custom Spec Review', 'Site / Sample Consultation', 'Dedicated Coordinator']],
        ['Multi-point performance and safety verification before every customer handover.', ['Verified Standards', 'Safe Protective Packing', 'Complete Documentation']],
        ['Responsive spare parts, installation guidance, and repeat-order support for long-term clients.', ['Direct Service Helpline', 'Fast Turnaround', 'Long-Term Reliability']]
      ]
    },

    deli_sub_cafe: {
      headline: `Fresh-Baked Sub Sandwiches, Hand-Sliced Deli & Catering in ${cityShort}`,
      intro: `${biz} serves fresh, made-to-order sub sandwiches, hand-sliced meats & cheeses, crisp salads, homemade soups, and party box lunches loved across ${cityShort}.`,
      pillars: [
        { icon: SVG.award, title: 'Fresh-Baked Bread Daily', desc: 'Crisp-crust loaves baked fresh and stacked with premium deli cuts, cheeses, and garden produce.' },
        { icon: SVG.clock, title: 'Fast Counter & Pickup', desc: `Made fresh to order in minutes for dine-in, quick takeaway, or office lunch runs in ${cityShort}.` },
        { icon: SVG.users, title: legacy, desc: 'Neighbourhood favourite built on generous portions, friendly faces, and honest prices.' },
        { icon: SVG.shield, title: 'Box Lunches & Platters', desc: 'Easy group sub trays, vegetarian favourites, and office catering ready right on time.' }
      ],
      process: [
        { step: '01', title: 'Pick Your Sub or Salad', desc: 'Choose from classic clubs, hot deli subs, avocado/veggie subs, or crisp salads.' },
        { step: '02', title: 'Sliced & Built Fresh', desc: 'Prepared to order with your choice of bread, cheese, toppings, and house dressing.' },
        { step: '03', title: 'Enjoy Hot or Catered', desc: `Grab fast counter pickup or schedule group box lunches anywhere in ${cityShort}.` }
      ],
      offeringsDesc: [
        ['Stacked high with hand-sliced turkey, ham, bacon, provolone, crisp lettuce, tomatoes, and signature dressing on fresh bread.', ['Fresh-Baked White or Wheat', 'Regular & Large Sizes', 'Made Fresh to Order']],
        ['Slow-roasted beef, smoked turkey breast, salami, and melted cheese sliced fresh for every single sandwich.', ['100% Real Deli Cuts', 'Custom Toppings & Peppers', 'Hot or Cold Style']],
        ['House-made egg salad, fresh smashed avocado, hummus, provolone, cucumbers, sprouts, and vine-ripened tomatoes.', ['100% Vegetarian Friendly', 'Fresh Daily Prep', 'Light & Hearty Options']],
        ['Crisp garden greens, deli chef salads, pasta salads, and warm daily scratch soups.', ['House-Made Dressings', 'Add Grilled Chicken / Tuna', 'Fresh Daily Batches']],
        ['Individually labelled sub box lunches packed with chips, pickle spear, and fresh-baked cookie for teams & meetings.', ['Labelled Per Guest', '10 to 200+ Boxes', 'On-Time Office Delivery']],
        ['Crowd-pleasing giant sub platters, side salads, dessert trays, and chilled drinks for game days & events.', ['Serves 8–25 Per Platter', 'Veg & Classic Assortment', 'Easy Same-Day Preorder']]
      ]
    },

    travel_tourism: {
      headline: String(lead.region || 'TN').toUpperCase() === 'TN'
        ? `Dependable Coaches, Express Parcel & Guided Tours from ${cityShort}`
        : `Curated Journeys, Executive Fleet & Holiday Desk in ${cityShort}`,
      intro: String(lead.region || 'TN').toUpperCase() === 'TN'
        ? `${biz} connects commuters, families, and commercial parcel senders across ${cityShort} with punctual AC coaches, tracked daily parcel hubs, and curated regional tours.`
        : `${biz} designs tailored holiday packages, airport transfers, private coach charters, and seamless 24×7 travel assistance for guests from ${cityShort}.`,
      pillars: [
        { icon: SVG.shield, title: 'Direct Zero-Fee Booking', desc: `Transparent published fares with zero middleman surcharge when booked directly via ${biz}.` },
        { icon: SVG.clock, title: 'Punctual Departures', desc: `Live schedule tracking, clear boarding points, and responsive dispatch desk in ${cityShort}.` },
        { icon: SVG.award, title: legacy, desc: 'Well-maintained fleet, verified drivers, and trusted multi-city passenger & cargo service.' },
        { icon: SVG.users, title: '24×7 Travel Support', desc: 'Instant boarding assistance, itinerary updates, and group coordination on call & WhatsApp.' }
      ],
      process: [
        { step: '01', title: 'Select Route, Fleet or Package', desc: 'Pick your travel date, boarding city, parcel destination, or family tour package.' },
        { step: '02', title: 'Instant Fare Confirmation', desc: 'Our desk shares confirmed seats, luggage/parcel rates, or vehicle tariffs immediately.' },
        { step: '03', title: 'Smooth Boarding & Dispatch', desc: `Priority support from pickup to arrival across all connected hubs from ${cityShort}.` }
      ],
      offeringsDesc: [
        [`Reliable fleet routes and curated packages operating daily from ${cityShort} with transparent pricing.`, ['Direct Official Fares', 'Verified Crew & Fleet', '24×7 Desk Support']],
        [`Punctual dispatch and comfortable transit services tailored for passengers and businesses in ${cityShort}.`, ['Scheduled Departures', 'GPS Live Tracking', 'Easy Confirmation']],
        ['Clean, well-maintained vehicles with courteous, experienced drivers for local and outstation journeys.', ['Outstation & Airport Drops', 'Upfront Per-Km Tariff', 'AC Cabin Comfort']],
        [`Thoughtfully planned regional tour itineraries covering heritage sites, hills, and family getaways.`, ['Custom Group Dates', 'Hotel & Transfer Options', 'Guided Support']],
        [`Dedicated ticketing, document guidance, and seamless holiday assistance with transparent charges.`, ['Fast Processing', 'Clear Checklist', 'Dedicated Coordinator']],
        [`Tailored corporate group transfers, bulk bookings, and scheduled multi-stop transport from ${cityShort}.`, ['Corporate Billing Available', 'Dedicated Manager', 'Timely Pickup']]
      ]
    },

    parcel_courier_logistics: {
      headline: `Fast Tracked Parcels, Express Cargo & Freight Across ${cityShort}`,
      intro: `${biz} provides overnight commercial parcel hubs, tracked courier dispatch, safe packing, and scheduled multi-city freight out of ${cityShort}.`,
      pillars: [
        { icon: SVG.clock, title: 'Overnight Express Hubs', desc: 'Morning delivery across major southern & interstate trade hubs.' },
        { icon: SVG.shield, title: 'Barcode Tracked Cargo', desc: 'Signed waybills, tamper-safe handling, and live dispatch updates.' },
        { icon: SVG.award, title: legacy, desc: `Trusted by traders, shops, and families across ${cityShort}.` },
        { icon: SVG.users, title: 'Monthly Corporate Accounts', desc: 'Consolidated GST billing and doorstep pickup for bulk shippers.' }
      ],
      process: [
        { step: '01', title: 'Book Parcel or Pickup', desc: 'Share weight, carton count, pickup address, and destination hub.' },
        { step: '02', title: 'Waybill & Safe Loading', desc: 'Barcoded slip issued immediately with weatherproof compartment loading.' },
        { step: '03', title: 'Morning Hub Delivery', desc: 'Delivered promptly to destination branch or receiver doorstep with POD.' }
      ],
      offeringsDesc: [
        [`Daily scheduled overnight parcel trucks connecting ${cityShort} to major trade markets and hubs.`, ['Overnight Transit', 'Tamper-Safe Sealed Load', 'Barcode Receipt']],
        [`Organized hub-to-hub sorting warehouses keeping fragile cartons, textiles, and machinery safe.`, ['Palletized Safe Handling', 'Hub Pickup & Door Delivery', 'Damage-Free Care']],
        [`Same-day urgent document envelopes and compact parcel couriers within city & neighbouring districts.`, ['Priority Dispatch', 'OTP / Signed POD', 'Live Status Updates']],
        [`Combined passenger-coach luggage and express priority parcel holds on daily routes.`, ['Fastest Overnight Windows', 'Convenient Boarding Hubs', 'Zero Delay']],
        [`Trained crew for full home shifting, office relocation, and shock-proof bubble & corrugated wrapping.`, ['Multi-Layer Packing', 'Trained Loading Crew', 'Transit Insurance Option']],
        [`Flexible corporate rate cards, dedicated account desk, and monthly GST invoicing for B2B shippers.`, ['Volume Weight Discounts', 'Monthly Consolidated Bill', 'Priority Pickup Slot']]
      ]
    },

    catering_events_food: {
      headline: `Grand Wedding Catering, Fresh Feasts & Live Counters in ${cityShort}`,
      intro: `${biz} delivers hygienic marriage banquets, traditional meals, corporate lunch boxes, and live culinary counters for events of every size in ${cityShort}.`,
      pillars: [
        { icon: SVG.award, title: 'Master Kitchen Craft', desc: 'Authentic spices, farm-fresh ingredients, and consistent taste at every event scale.' },
        { icon: SVG.shield, title: '100% Hygienic Prep', desc: 'FSSAI-compliant modern kitchens, spotless vessels, and gloved uniformed serving staff.' },
        { icon: SVG.clock, title: 'Punctual Venue Setup', desc: 'On-time thermal food containers and counter setup before guests arrive.' },
        { icon: SVG.users, title: '50 to 2,000+ Guests', desc: `Custom menus for weddings, housewarmings, and corporate gatherings across ${cityShort}.` }
      ],
      process: [
        { step: '01', title: 'Choose Menu & Guest Count', desc: loc.code === 'TN' ? 'Select traditional leaf meals, buffet spreads, biryani buckets, or meal boxes.' : 'Select plated fine menus, live grill/grazing buffets, or executive boxed lunches.' },
        { step: '02', title: 'Complimentary Menu Tasting', desc: 'Finalize spice levels, sweets, live counters, and serving crew count.' },
        { step: '03', title: 'Full-Service Venue Delivery', desc: 'On-time steaming setup, attentive hospitality, and spotless post-event clearance.' }
      ],
      offeringsDesc: [
        [`Lavish wedding & reception buffets featuring multi-course starters, mains, desserts, and uniformed service.`, ['100 to 2,000+ Guests', 'Live Serving Team', 'Custom Floral Chafing Setup']],
        [`Authentic banana-leaf feasts and regional thali spreads prepared fresh for auspicious morning & lunch functions.`, ['Pure Ghee & Fresh Produce', 'Veg & Non-Veg Counters', 'Punctual Muhurtham Timing']],
        [`Aromatic celebration biryani buckets, slow-cooked in brass vessels for family parties and corporate lunches.`, ['Available 5kg to 100+ Plates', 'Raita & Gravy Included', 'Hot Thermal Containers']],
        [`Hygienic compartment meal trays and snack boxes tailored for office conferences and school events.`, ['Individually Sealed Trays', 'Custom Budget Tiers', 'On-Time Morning Drop']],
        [`Interactive live dosa, chaat, grill, mocktail, and hot jalebi counters prepared right in front of guests.`, ['Trained Live Chefs', 'Fresh Batch Counter', 'Zero Mess Setup']],
        [`Curated engagement, baby-shower, and housewarming menus with private tasting sessions beforehand.`, ['Menu Customization', 'Pure Veg Kitchen Option', 'Direct Coordinator']]
      ]
    },

    wedding_photography_events: {
      headline: `Timeless Candid Photography, Cinema Films & Event Styling in ${cityShort}`,
      intro: `${biz} captures heartfelt candid weddings, 4K cinema highlights, luxury floral mandap decor, and heirloom albums across ${cityShort}.`,
      pillars: [
        { icon: SVG.award, title: 'Award-Worthy Storytelling', desc: 'Natural candid expressions captured with full-frame cinema cameras and prime lenses.' },
        { icon: SVG.clock, title: 'Fast Gallery & Same-Day Edit', desc: 'Sneak-peek reels within 48 hours and lifetime cloud gallery backups.' },
        { icon: SVG.sparkles, title: 'Bespoke Stage & Decor', desc: 'Custom floral mandaps, ambient lighting, and photography-ready colour palettes.' },
        { icon: SVG.users, title: 'All-In-One Creative Crew', desc: `Candid, traditional, drone, and cinema teams coordinated seamlessly in ${cityShort}.` }
      ],
      process: [
        { step: '01', title: 'Check Date & Portfolio', desc: 'Share your wedding/event dates, venue city, and preferred film & album style.' },
        { step: '02', title: 'Custom Crew Proposal', desc: 'Choose 2-day candid + traditional packages or full venue decor bundles.' },
        { step: '03', title: 'Coverage & Heirloom Delivery', desc: 'Relax while our crew shoots effortlessly and delivers handcrafted flush-mount albums.' }
      ],
      offeringsDesc: [
        [`Emotion-rich candid wedding stills and full muhurtham ritual coverage with 2–4 specialist photographers.`, ['Candid + Traditional Team', '4K Drone Aerial Shots', 'Same-Day Highlight Reel']],
        [`Custom fresh-flower mandapams, pastel reception stages, and warm tungsten lighting setups.`, ['On-Site Florist & Rigging', 'Custom Theme Palette', 'Camera-Friendly Lighting']],
        [`Complete sangeet, reception stage, LED wall, concert sound, and ambience production.`, ['Turnkey Production Crew', 'Seamless Timeline', 'Zero Vendor Stress']],
        [`Scenic pre-wedding, maternity, and destination couple portraits shot at golden hour.`, ['Wardrobe & Pose Guidance', 'Location Scouting', 'Fine Art Retouching']],
        [`Macro storytelling reels of bridal jewellery, silk drapes, mehndi, and family portraits.`, ['Vertical Instagram Reels', 'Editorial Grade Colour', 'Family Group Organization']],
        [`End-to-end event coordination managing artists, catering timelines, and guest hospitality.`, ['Dedicated Event Director', 'Vendor Coordination', 'Transparent Package Sheet']]
      ]
    },

    building_materials_hardware: {
      headline: `Genuine Cement, TMT Steel, Plywood & Hardware Supply in ${cityShort}`,
      intro: `${biz} supplies top-brand cement, structural steel, waterproof plywood, exterior paints, and contractor hardware delivered straight to sites in ${cityShort}.`,
      pillars: [
        { icon: SVG.shield, title: '100% Genuine Branded Stock', desc: 'Factory-sealed bags, ISI-certified steel, and verified dealer batch invoices.' },
        { icon: SVG.clock, title: 'Same-Day Site Dispatch', desc: `Dedicated pickup trucks & tippers delivering right to your construction plot in ${cityShort}.` },
        { icon: SVG.award, title: legacy, desc: 'Trusted by civil contractors, architects, and homeowners for honest weighment.' },
        { icon: SVG.users, title: 'Upload BOQ for Bulk Quote', desc: 'Send your material list or engineer BOQ on WhatsApp/upload for instant wholesale pricing.' }
      ],
      process: [
        { step: '01', title: 'Share Material List / BOQ', desc: 'Upload architect specification sheet or list cement, steel, plywood, or paints.' },
        { step: '02', title: 'Instant Wholesale Quote', desc: `Our ${cityShort} trade desk replies with brand options, GST total & truck slot.` },
        { step: '03', title: 'Direct Plot Delivery', desc: 'Weighed & verified goods unloaded neatly at your building site on time.' }
      ],
      offeringsDesc: [
        [`Heavy-duty branded drills, grinders, fasteners, locks, and contractor hand tools ready in stock.`, ['Original Brand Warranty', 'Spare Bits & Blades', 'Bulk Contractor Packs']],
        [`Marine BWP plywood, teak veneers, decorative laminates, and termite-resistant door frames.`, ['ISI 710 Marine Grade', 'Shade Card Guidance', 'Exact Sheet Cutting']],
        [`Fresh-date PPC/OPC cement bags and earthquake-resistant TMT steel bars straight from mill stock.`, ['Fresh Mill Dates', 'Exact Bundle Weighment', 'Credit Terms for Builders']],
        [`Dedicated estimation desk helping homeowners & engineers pick right flooring, waterproofing & adhesives.`, ['Brand Comparison Advice', 'Zero Hidden Wastage', 'GST Tax Invoice']],
        [`Modern concealed faucets, ceramic basins, PVC/CPVC plumbing pipes, and waterproofing chemicals.`, ['10-Year Leak Warranty', 'Complete Bathroom Sets', 'Plumber Coordination']],
        [`Dedicated fleet of mini-trucks and tippers ensuring zero project downtime across ${cityShort}.`, ['GPS Dispatch Tracking', 'Scheduled Unloading', 'Dedicated Trade Counter']]
      ]
    },

    solar_cctv_power: {
      headline: `Rooftop Solar, Inverter Backup & Smart CCTV Security in ${cityShort}`,
      intro: `${biz} engineers high-yield rooftop solar plants, sine-wave inverter battery backups, and 24×7 night-vision CCTV systems with mobile app viewing across ${cityShort}.`,
      pillars: [
        { icon: SVG.shield, title: '25-Year Solar Panel Warranty', desc: 'Tier-1 monocrystalline PERC / TOPCon modules installed by certified technicians.' },
        { icon: SVG.award, title: 'HD Night-Vision CCTV', desc: 'Crystal-clear IP cameras with instant smartphone alerts and cloud/NVR backup.' },
        { icon: SVG.clock, title: 'Fast Neat Installation', desc: 'Zero messy cabling, proper earthing, lightning arrestor, and net-metering paperwork.' },
        { icon: SVG.users, title: 'Free Site Power Audit', desc: `Roof shadow check, load sizing, and subsidy guidance anywhere in ${cityShort}.` }
      ],
      process: [
        { step: '01', title: 'Book Free Site Inspection', desc: 'Our engineer checks monthly electricity bill, roof space, or camera blind spots.' },
        { step: '02', title: 'Custom kW / Camera Proposal', desc: 'Receive exact ROI payback chart, warranty sheets, and clean pricing.' },
        { step: '03', title: '1-Day Installation & App Setup', desc: 'Installed cleanly with surge safety, mobile app login, and ongoing AMC support.' }
      ],
      offeringsDesc: [
        [`On-grid and hybrid solar rooftop kits cutting monthly EB bills by up to 85% with net-metering.`, ['Tier-1 Monocrystalline', 'PM Surya Ghar / Subsidy Help', '25-Year Output Warranty']],
        [`Outdoor colour night-vision CCTV dome & bullet cameras connected directly to your phone.`, ['Mobile Live Viewing', 'Motion Alerts & Audio', 'Clean Concealed Conduit']],
        [`Pure sine-wave home UPS inverters, tall tubular batteries, and fast-charging lithium packs.`, ['Zero Power-Cut Flicker', '36–60 Month Warranty', 'Old Battery Exchange']],
        [`Solar street lights, BLDC fans, and agricultural DC solar water pumps for farms & campuses.`, ['Heavy Duty Galvanized Mount', 'Zero Electricity Running Cost', 'Weatherproof IP67']],
        [`Biometric attendance terminals, video door phones, and smart gate access for offices & apartments.`, ['Face + Fingerprint Logs', 'Mobile App Gate Unlock', 'Multi-Branch Sync']],
        [`Preventive quarterly panel cleaning, battery water check, and NVR health servicing across ${cityShort}.`, ['Same-Day Breakdown Visit', 'Annual AMC Packages', 'Genuine Spares']]
      ]
    },

    pharmacy_diagnostic_lab: {
      headline: `100% Genuine Medicines, Express Dispatch & Accurate Lab Reports in ${cityShort}`,
      intro: `${biz} ensures batch-verified prescription medicines, cold-chain insulin storage, automated blood testing, and early-morning home sample collection across ${cityShort}.`,
      pillars: [
        { icon: SVG.shield, title: 'Licensed Cold-Chain Pharmacy', desc: 'Strict temperature storage, verified expiry dates, and registered pharmacist guidance.' },
        { icon: SVG.award, title: 'Automated Barcoded Lab', desc: 'Fully automated analyzers calibrated daily for reliable, doctor-trusted values.' },
        { icon: SVG.clock, title: '2-Hour Express / Same-Day Reports', desc: `Prompt medicine delivery and WhatsApp PDF lab reports across ${cityShort}.` },
        { icon: SVG.users, title: 'Upload Prescription Instantly', desc: 'Attach your prescription or test slip right here for immediate preparation & quote.' }
      ],
      process: [
        { step: '01', title: 'Upload Prescription or Pick Tests', desc: 'Snap your doctor slip or choose full-body, diabetic, thyroid, or cardiac profiles.' },
        { step: '02', title: 'Pharmacist Verification & Slot', desc: 'Qualified staff verify dosage availability and confirm delivery or home sample hour.' },
        { step: '03', title: 'Doorstep Delivery & WhatsApp PDF', desc: 'Tamper-sealed medicine pack delivered fast, with clear digital lab reports.' }
      ],
      offeringsDesc: [
        [`Genuine prescription tablets, chronic diabetes/cardiac refills, and refrigerated insulin stocks.`, ['Batch & Expiry Verified', 'Monthly Auto-Refill Desk', 'Registered Pharmacist Check']],
        [`Preventive whole-body health panels covering CBC, lipid, liver, kidney, HbA1c, and vitamin profiles.`, ['Fasting Home Collection', 'Discounted Combo Packages', 'Doctor Review Ready']],
        [`Calibrated automated hematology, thyroid (T3/T4/TSH), allergy, and culture pathology testing.`, ['Barcoded Sample Tracking', 'Same-Day WhatsApp PDF', 'Zero Crowding']],
        [`High-clarity ultrasound, ECG, echo, and digital X-ray scheduling with zero waiting stress.`, ['Clean Comfortable Bays', 'Fast Specialist Film Report', 'Senior Citizen Priority']],
        [`Authentic baby formula, orthopedic braces, BP/sugar monitors, and surgical dressings.`, ['Hospital Grade Brands', 'Walk-In & Online Cart', 'Clear MRP Savings']],
        [`Trained sterile phlebotomists arriving at your doorstep from 6:30 AM across ${cityShort}.`, ['6:30 AM – 11:00 AM Slots', 'Sterile Single-Use Needles', 'Senior & Elder Care']]
      ]
    },

    dental_optical: {
      headline: `Gentle Dental Implants, Smile Design & Precision Eyecare in ${cityShort}`,
      intro: `${biz} provides painless root canal therapy, invisible aligners, computerized eye testing, and designer prescription frames for families across ${cityShort}.`,
      pillars: [
        { icon: SVG.shield, title: 'Digital Precision Care', desc: '3D intraoral scanners, painless single-sitting RCT, and digital lensometry.' },
        { icon: SVG.award, title: 'MDS & Optometry Experts', desc: `Experienced endodontists, orthodontists, and senior optometrists in ${cityShort}.` },
        { icon: SVG.clock, title: 'Priority Family Slots', desc: 'Minimal chair wait times with coordinated dental and optical checkups.' },
        { icon: SVG.users, title: '100% Authentic Eyewear', desc: 'Branded frames, blue-cut coatings, and progressive lenses calibrated on site.' }
      ],
      process: [
        { step: '01', title: 'Book Dental or Vision Slot', desc: 'Choose preventive checkup, tooth care, aligner consult, or computerized eye test.' },
        { step: '02', title: 'Digital Scan & Diagnosis', desc: 'Clear digital X-ray / retina preview with transparent treatment options.' },
        { step: '03', title: 'Gentle Care & Exact Fitting', desc: 'Comfortable treatment or custom prescription eyewear crafted to exact PD.' }
      ],
      offeringsDesc: [
        [`Microscope-assisted single-sitting root canal care, zirconia crowns, and biocompatible dental implants.`, ['Digital X-Ray Guidance', 'Zirconia & Ceramic Crowns', 'Zero-Pain Anesthesia']],
        [`Custom clear aligners, ceramic braces, porcelain veneers, and wedding smile makeovers.`, ['Digital Smile Preview', 'Removable Clear Aligners', 'Gentle Monthly Reviews']],
        [`Computerized autorefractometer vision testing, glaucoma screening, and progressive lens calibration.`, ['Exact Diopter Accuracy', 'Screen Fatigue Assessment', 'Child Vision Checks']],
        [`Featherlight titanium frames, blue-light office lenses, polarized sunglasses, and breathable contact lenses.`, ['100% Authentic Brands', '1-Hour Lens Edging', 'Complimentary Frame Adjustments']],
        [`Stress-free pediatric fluoride care, pit sealants, cavity fillings, and annual family checkups.`, ['Gentle Pediatric Approach', 'Preventive Hygiene Care', 'Friendly Clinic Room']],
        [`LED teeth whitening, ultrasonic scaling, emergency crown repairs, and denture adjustments.`, ['Same-Day Emergency Slot', 'Enamel-Safe Whitening', 'Transparent Upfront Fees']]
      ]
    },

    real_estate_interior: {
      headline: `RERA-Verified Homes, Bespoke Interiors & Turnkey Construction in ${cityShort}`,
      intro: `${biz} curates approved residential villas, luxury apartments, modular kitchens, corporate office fit-outs, and turnkey architecture across ${cityShort}.`,
      pillars: [
        { icon: SVG.shield, title: '100% Verified Clear Titles', desc: 'CMDA / DTCP / municipal approved layouts with transparent legal documentation.' },
        { icon: SVG.award, title: 'Precision Turnkey Execution', desc: `Factory-finish modular interiors and structural engineering led in ${cityShort}.` },
        { icon: SVG.clock, title: 'Milestone Handover Promise', desc: 'Stage-by-stage schedule tracking, 3D renders, and fixed-quote BOQ clarity.' },
        { icon: SVG.users, title: 'Dedicated Site Visits', desc: 'Private guided property tours, floor-plan walkthroughs, and material sampling.' }
      ],
      process: [
        { step: '01', title: 'Book Tour or Design Consult', desc: 'Select site visit slots or share your flat floor plan and space goals.' },
        { step: '02', title: 'Title Review & 3D Concept', desc: 'Inspect legal approvals, natural light orientation, or custom 3D interior renders.' },
        { step: '03', title: 'Transparent Booking & Handover', desc: 'Smooth documentation, quality checks, and punctual key/interior handover.' }
      ],
      offeringsDesc: [
        [`Independent gated-community villas with landscaped avenues, private parking, and clear title deeds.`, ['DTCP / RERA Verified', 'Bank Loan Approved', 'Private Plot Visits']],
        [`Spacious 2, 3 & 4 BHK modern apartments and sky penthouses near prime ${cityShort} hubs.`, ['Vastu / Light Compliant', 'Clubhouse & Security', 'Ready & Pre-Launch']],
        [`Custom living-room TV units, warm cove lighting, wall panelling, and bespoke soft furnishings.`, ['3D Render Before Work', 'Zero Hidden Escalations', '10-Year Hardware Warranty']],
        [`Waterproof BWP marine-ply modular kitchens, German soft-close channels, and floor-to-ceiling wardrobes.`, ['45-Day Factory Finish', 'Anti-Scratch Acrylic/Laminate', 'Hafele / Hettich Fittings']],
        [`Acoustically planned retail showrooms, clinics, and collaborative workspace interiors built fast.`, ['Fast Commercial Turnaround', 'MEP & HVAC Integration', 'Custom Brand Signalling']],
        [`Complete architectural drawings, structural BOQ estimation, and turnkey civil construction management.`, ['Soil Test to Paint Handover', 'Branded Steel & Cement', 'Weekly Photo Progress']]
      ]
    },

    home_trades: {
      headline: `Certified Roofing, Plumbing, Electrical & HVAC Technicians in ${cityShort}`,
      intro: `${biz} dispatches licensed plumbers, electricians, waterproofing crews, and HVAC specialists for reliable repairs and installations across ${cityShort}.`,
      pillars: [
        { icon: SVG.clock, title: 'Rapid Same-Day Dispatch', desc: `Verified service vans stocked with parts arriving quickly anywhere in ${cityShort}.` },
        { icon: SVG.shield, title: 'Licensed & Insured Crew', desc: 'Safety-trained technicians following strict electrical, pressure, and structural codes.' },
        { icon: SVG.award, title: 'Upfront Written Estimates', desc: 'Clear rate-card inspection before starting work with zero hidden charges.' },
        { icon: SVG.users, title: 'Service Workmanship Warranty', desc: 'Clean post-job cleanup and genuine brand-warranted replacement parts.' }
      ],
      process: [
        { step: '01', title: 'Describe Issue or Upload Photo', desc: 'Share the repair need, roof area, AC ton, or pipe leak location.' },
        { step: '02', title: 'Quick Inspection & Quote', desc: 'Technicians diagnose root causes cleanly and share clear upfront options.' },
        { step: '03', title: 'Clean Fix & Final Testing', desc: 'Repaired with genuine spares and pressure/load tested before sign-off.' }
      ],
      offeringsDesc: [
        [`Priority same-day dispatch for urgent pipe bursts, short-circuits, AC breakdowns, and lockouts.`, ['Stocked Service Van', 'No-Surprise Callout Rate', '24×7 Priority Helpline']],
        [`Complete split/ducted AC, geyser, exhaust, and energy-efficient appliance installations.`, ['Proper Vacuum & Earthing', 'Clean Core Drilling', 'Manufacturer Spec Compliance']],
        [`Terrace elastomeric waterproofing, heat-reflective roof coatings, and shingle/sheet re-roofing.`, ['Stops Ceiling Dampness', 'UV & Monsoon Protection', 'Written Leak Warranty']],
        [`Non-destructive damp leak tracing, concealed CPVC/PEX piping, and bathroom sanitary upgrades.`, ['Minimal Tile Disturbance', 'Clean Sealed Joints', 'Pressurized Line Check']],
        [`Bi-annual seasonal AC servicing, switchgear thermography, and preventive home checkups.`, ['Avoids Sudden Breakdowns', 'Priority Call Queue', 'Discounted Spares']],
        [`Turnkey AMC plumbing, electrical, and facility upkeep for apartments, offices, and shops.`, ['Monthly Inspection Log', 'Compliance Certificates', 'Dedicated Account Lead']]
      ]
    },

    automotive: {
      headline: `Precision Car Diagnostics, Alignment, Detailing & Genuine Spares in ${cityShort}`,
      intro: `${biz} keeps sedans, SUVs, and commercial fleets running smoothly with OBD-II computerized diagnostics, 3D wheel alignment, ceramic coating, and OEM spares in ${cityShort}.`,
      pillars: [
        { icon: SVG.award, title: 'Authorized OBD-II Diagnostics', desc: 'Dealer-grade fault scanning and multi-point mechanical health checks.' },
        { icon: SVG.shield, title: '100% Genuine OEM Spares', desc: 'Factory-spec synthetic oils, brake pads, and filters backed by bill warranty.' },
        { icon: SVG.clock, title: 'Same-Day Express Service', desc: `Transparent job-card estimate and prompt vehicle delivery in ${cityShort}.` },
        { icon: SVG.users, title: 'AC Pickup & Video Approval', desc: 'WhatsApp photo/video approval of worn parts before any replacement.' }
      ],
      process: [
        { step: '01', title: 'Book Service Bay or Pick-Up', desc: 'Choose periodic maintenance, alignment, AC care, or ceramic detailing.' },
        { step: '02', title: 'Digital Scan & Clear Estimate', desc: 'We inspect fluids, suspension & brakes and get your approval upfront.' },
        { step: '03', title: 'Road-Tested Handover', desc: 'Cleaned, washed, and road-tested with itemized GST service history.' }
      ],
      offeringsDesc: [
        [`Periodic synthetic oil changes, computerized engine fault scanning, clutch & brake overhaul.`, ['Dealer OBD-II Scanners', 'Genuine Oil & Filters', 'Upfront Job-Card Estimate']],
        [`Laser 3D four-wheel alignment, computerized balancing, nitrogen inflation, and multi-brand tyres.`, ['Stops Uneven Tyre Wear', 'Authorised Tyre Stock', 'Printed Alignment Report']],
        [`9H hydrophobic ceramic coating, self-healing TPU paint protection film, and steam interior clean.`, ['Dust-Free Paint Bay', 'Long-Term UV Gloss', 'Deep Upholstery Sanitization']],
        [`AC compressor coil cleaning, refrigerant top-up, alternator, starter motor, and battery testing.`, ['Chilled Cabin Test', 'Warranty Battery Swap', 'Clean Cabin Filters']],
        [`Cashless accident denting, panel beating, and computerized color-matched paint booth finishes.`, ['Original Shade Match', 'Oven-Baked Clear Coat', 'Insurance Claim Support']],
        [`Dedicated fleet preventive service contracts and genuine spare counter across ${cityShort}.`, ['Priority Fleet Bays', 'Monthly Consolidated GST', 'Doorstep Pickup & Drop']]
      ]
    },

    electronics_appliances: {
      headline: `Genuine Home Appliances, Inverter ACs, Smart TVs & Warranty Support in ${cityShort}`,
      intro: `${biz} offers energy-saving inverter ACs, 4K smart TVs, refrigerators, kitchen appliances, and same-day doorstep installation across ${cityShort}.`,
      pillars: [
        { icon: SVG.shield, title: '100% Brand-Sealed Units', desc: 'Authorized dealer stock carrying full manufacturer warranty cards and GST invoice.' },
        { icon: SVG.clock, title: 'Same-Day Express Delivery', desc: `Prompt local delivery and wall-mount installation across ${cityShort}.` },
        { icon: SVG.award, title: 'Honest Exchange & Combos', desc: 'Transparent old-appliance exchange value, festive combos, and easy EMI support.' },
        { icon: SVG.users, title: 'Live Expert Demo', desc: 'Unbiased wattage, room-sizing, and star-rating guidance before you buy.' }
      ],
      process: [
        { step: '01', title: 'Compare Capacity & Models', desc: 'Select tonnages, litre sizes, kitchen mixers, or smart TV screen specs.' },
        { step: '02', title: 'Lock Best Showroom Deal', desc: 'Check live bundle offers, exchange quotes, and manufacturer cashback.' },
        { step: '03', title: 'Doorstep Delivery & Setup', desc: 'Delivered safely and installed cleanly by authorized brand technicians.' }
      ],
      offeringsDesc: [
        [`5-star inverter split ACs, BLDC remote ceiling fans, and desert coolers engineered for peak summers.`, ['Genuine Copper Coil Units', 'Standard Install Guidance', 'Up to 10-Yr Compressor Warranty']],
        [`4K QLED/OLED Smart Google TVs, Dolby soundbars, and home theatre speaker packages.`, ['Live Picture Comparison', 'Complimentary Wall Bracket', 'Smart Wi-Fi Setup']],
        [`Frost-free double-door refrigerators, AI front-load washers, and built-in dishwashers.`, ['Low Power Star Ratings', 'Inverter Motor Durability', 'Doorstep Demo Included']],
        [`Heavy-duty 750W–1000W mixer grinders, table-top wet grinders, chimneys, and gas hobs.`, ['Copper Motor Winding', 'Spares Ready In-Store', 'Kitchen Package Combos']],
        [`High-backup sine-wave home inverters, tubular batteries, and solar-ready power solutions.`, ['Exact Load Calculation', 'Clean Wiring Guidance', '36–60 Month Battery Care']],
        [`Complete old appliance exchange valuation, extended care plans, and fast brand service support.`, ['Instant Exchange Discount', 'Authorized Brand Support', 'GST Invoice Included']]
      ]
    },

    legal_finance: {
      headline: `Trusted Legal Advisory, Tax Compliance & Corporate Structuring in ${cityShort}`,
      intro: `${biz} assists business founders, families, and enterprises in ${cityShort} with contracts, tax & GST/VAT audits, property title verification, company incorporation, and wealth advisory.`,
      pillars: [
        { icon: SVG.shield, title: 'Confidential Fiduciary Ethics', desc: 'Discreet handling of commercial contracts, personal estates, and audit filings.' },
        { icon: SVG.award, title: 'Seasoned Specialist Counsel', desc: `Qualified advocates, chartered accountants, and compliance advisors in ${cityShort}.` },
        { icon: SVG.clock, title: 'Zero-Penalty Deadline Tracking', desc: 'Timely statutory returns, contract turnaround, and clear action timelines.' },
        { icon: SVG.users, title: 'Transparent Scope & Retainers', desc: 'Clear written scope of work and upfront fee milestones from day one.' }
      ],
      process: [
        { step: '01', title: 'Book Confidential Consult', desc: 'Schedule a private office or video consultation with our senior desk.' },
        { step: '02', title: 'Document & Compliance Review', desc: 'Share deed copies, tax notices, or business agreements for thorough scrutiny.' },
        { step: '03', title: 'Clear Filing & Representation', desc: 'Prompt drafting, statutory filings, and ongoing compliance calendar care.' }
      ],
      offeringsDesc: [
        [`Bespoke shareholders agreements, vendor MSAs, NDAs, and commercial contract vetting.`, ['Risk-Free Clause Drafting', 'Cross-Border & Local Law', 'Fast Document Turnaround']],
        [`End-to-end corporate & personal income tax, GST/VAT filings, statutory audits, and notice replies.`, ['Zero-Late-Fee Tracking', 'Reconciled Books & ITC', 'Dedicated Audit Desk']],
        [`Complete EC & parent-deed title scrutiny, sale deed drafting, partitions, and family trusts.`, ['30-Year Title Chain Check', 'Sub-Registrar Readiness', 'Clear Legal Opinion']],
        [`Turnkey private limited, LLP, partnership, MSME, trademark, and trade licensing setups.`, ['Fast Name & DIN Filing', 'MOA / AOA Drafting', 'Annual ROC Retainers']],
        [`Disciplined arbitration, civil & commercial representation, recovery notices, and mediation.`, ['Strategic Pre-Suit Advice', 'Clear Milestone Updates', 'Court & Tribunal Briefs']],
        [`Goal-based portfolio structuring, insurance audits, succession wills, and NRI tax advisory.`, ['Unbiased Risk Review', 'Estate & Will Planning', 'Quarterly Wealth Reviews']]
      ]
    },

    furniture_decor: {
      headline: `Solid Wood Furniture, Recliner Sofas & Designer Home Decor in ${cityShort}`,
      intro: `${biz} crafts solid teak cots, plush living room sofas, marble dining sets, ergonomic office seating, and complete home furnishing packages across ${cityShort}.`,
      pillars: [
        { icon: SVG.award, title: 'Seasoned Teak & Solid Wood', desc: 'Kiln-dried timber joints and high-density 40-density HR foam built for decades.' },
        { icon: SVG.shield, title: 'Stain-Proof Fabrics & Finishes', desc: 'Pet-friendly performance fabrics, genuine leatherette, and matte PU polish.' },
        { icon: SVG.clock, title: 'Custom Sizing & Upholstery', desc: `Choose sofa L-angles, wood polish shades, and fabric swatches right in ${cityShort}.` },
        { icon: SVG.users, title: 'White-Glove Home Assembly', desc: 'Safe blanket-wrapped transport and expert room-by-room carpenter installation.' }
      ],
      process: [
        { step: '01', title: 'Explore Showroom or Dimensions', desc: 'Pick ready designs or share room dimensions for tailored upholstery/wood sizes.' },
        { step: '02', title: 'Choose Wood Polish & Fabric', desc: 'Match velvet, boucle, suede, or teak stains to match your floor and walls.' },
        { step: '03', title: 'Safe Delivery & Installation', desc: 'Delivered wrapped and assembled cleanly right inside your rooms.' }
      ],
      offeringsDesc: [
        [`L-shaped sectional sofas, motorized zero-wall recliners, and velvet lounge chairs built for comfort.`, ['40-Density HR Cushion', 'Solid Pine/Teak Frame', '50+ Stain-Guard Fabrics']],
        [`Storage hydraulic king & queen cots crafted in seasoned teak paired with orthopedic memory mattresses.`, ['Seasoned Termite-Treated Wood', 'Hydraulic Box Storage', 'Back-Care Mattress Trial']],
        [`Elegant 6 & 8-seater Italian-marble top and solid wood dining tables with cushioned chairs.`, ['Scratch-Resistant Tops', 'Matching Crockery Cabinets', 'Custom Bench Combinations']],
        [`Breathable mesh ergonomic task chairs, executive high-back seating, and modular office desks.`, ['Lumbar & Neck Support', 'BIFMA Certified Hydraulics', 'Bulk Office Pricing']],
        [`Curated vitrified tiles, Italian marble slabs, chandeliers, curtains, and accent mirrors.`, ['End-to-End Interior Match', 'Custom Curtain Stitching', 'Designer Lighting Advice']],
        [`All-in-one newlywed, villa, and apartment full-home furniture bundles with special combo savings.`, ['Single-Truck Delivery', 'Room-Wise Assembly', 'Package Value Discount']]
      ]
    },

    fitness_sports: {
      headline: `Strength Training, Personal Coaching & Wellness Transformations in ${cityShort}`,
      intro: `${biz} empowers beginners, athletes, and busy professionals in ${cityShort} with calibrated strength equipment, certified personal coaches, HIIT turf zones, and yoga/mobility classes.`,
      pillars: [
        { icon: SVG.award, title: 'Certified Transformation Coaches', desc: 'Accredited strength trainers and sports conditioning specialists guiding every rep.' },
        { icon: SVG.shield, title: 'Pro Biomechanical Equipment', desc: 'Olympic racks, calibrated plates, cardio consoles, and cushioned functional turf.' },
        { icon: SVG.clock, title: 'Flexible Morning to Night Batches', desc: `Clean ventilated workout floors open early to late across ${cityShort}.` },
        { icon: SVG.users, title: 'Custom Nutrition & Body Scans', desc: 'Monthly body composition tracking paired with practical regional & global meal plans.' }
      ],
      process: [
        { step: '01', title: 'Book Free Trial & Body Assessment', desc: 'Visit our floor for a complimentary trial session and goal review.' },
        { step: '02', title: 'Tailored Program & Batch', desc: 'Pick fat-loss, lean muscle, athletic turf, or yoga/mobility coaching slots.' },
        { step: '03', title: 'Track Weekly Progress', desc: 'Measure strength PRs, stamina, and inch loss with accountable check-ins.' }
      ],
      offeringsDesc: [
        [`Climate-controlled strength floor with power racks, free weights, cables, and commercial treadmills.`, ['Imported Smooth Machines', 'Spotted Safety Racks', 'Hygienic Shower & Lockers']],
        [`Dedicated 1-on-1 personal training customized for fat loss, posture rehab, and safe strength gains.`, ['Form Correction Every Rep', 'Flexible Time Slots', 'Weekly Check-Ins']],
        [`High-energy group HIIT circuits, battle ropes, sled pushes, and kettlebell conditioning turf.`, ['Small Motivating Batches', 'All Fitness Levels', 'High Calorie Burn']],
        [`Guided Vinyasa yoga, core stability, Pilates matwork, and joint-mobility recovery sessions.`, ['Spine & Flexibility Care', 'Calm Dedicated Studio', 'Morning & Evening Batches']],
        [`Practical calorie & macro meal roadmaps tailored around your daily routine without crash dieting.`, ['Body Fat InBody Scans', 'Home-Food Friendly Plans', 'Bi-Weekly Adjustments']],
        [`Agility speed drills, stamina conditioning, and injury prevention for sports athletes & runners.`, ['Sport-Specific Drills', 'Youth & Adult Tracks', 'Performance Benchmarking']]
      ]
    },

    pet_veterinary: {
      headline: `Compassionate Veterinary Care, Pet Spa & Nutrition Store in ${cityShort}`,
      intro: `${biz} cares for dogs, cats, and companion pets in ${cityShort} with gentle veterinary consultations, preventive vaccinations, fear-free grooming spa, diagnostics, and vet-approved food.`,
      pillars: [
        { icon: SVG.shield, title: 'Fear-Free Gentle Handling', desc: 'Calm separate waiting areas and patient vets trained in stress-free pet care.' },
        { icon: SVG.award, title: 'Complete Clinic + Grooming + Store', desc: `Diagnostics, vaccination, spa bath, and prescription diets under one roof in ${cityShort}.` },
        { icon: SVG.clock, title: 'Pre-Booked Zero-Wait Slots', desc: 'Dedicated consultation & grooming times so anxious pets never wait long.' },
        { icon: SVG.users, title: 'Sterile Surgical & ICU Standards', desc: 'Sanitized tables after every pet, digital X-ray, and rapid blood panels.' }
      ],
      process: [
        { step: '01', title: 'Book Vet or Grooming Slot', desc: 'Select consultation, vaccination booster, spa bath, or boarding dates.' },
        { step: '02', title: 'Gentle Checkup & Care Plan', desc: 'Our vet examines coat, teeth, vitals & diet with transparent upfront fees.' },
        { step: '03', title: 'Happy Tail Handover & Reminders', desc: 'Walk home refreshed with vaccination card and WhatsApp due reminders.' }
      ],
      offeringsDesc: [
        [`Gentle general health checkups, core puppy/kitten vaccinations, rabies boosters, and allergy care.`, ['Digital Vaccine Record', 'Zero-Rush Vet Exam', 'Follow-Up WhatsApp Desk']],
        [`Warm medicated baths, breed styling haircuts, nail trimming, ear cleaning, and de-shedding spa.`, ['Pet-Safe Herbal Shampoos', 'No Sedatives Used', 'Sanitized Grooming Bays']],
        [`Vet-recommended puppy, adult, and renal/skin prescription kibble, treats, harnesses & toys.`, ['100% Authentic Sealed Bags', 'Same-Day Local Dispatch', 'Weight-Based Guidance']],
        [`On-site CBC blood panels, ultrasound, soft-tissue surgeries, and ultrasonic dental scaling.`, ['Safe Gas Anesthesia', 'Same-Day Lab Values', 'Post-Op Recovery Care']],
        [`Clean climate-controlled kennel & cattery suites with daily play walks and photo updates.`, ['Supervised By Vet Team', 'Custom Feeding Schedule', 'Daily Video Updates']],
        [`Internal/external tick-flea deworming, ISO microchipping, and domestic/international fit-to-fly certs.`, ['Airline Compliant Microchips', 'Titration Guidance', 'Complete Paperwork Help']]
      ]
    },

    seafood_agro_food: {
      headline: `Fresh Catch Seafood, Graded Cashews, Spices & Cold-Chain Supply in ${cityShort}`,
      intro: `${biz} supplies hygienic fresh-catch seafood, export-grade W180/W240 cashews, pure spices, flour mill commodities, and hotel bulk food supplies across ${cityShort}.`,
      pillars: [
        { icon: SVG.shield, title: 'Strict Cold-Chain & Purity', desc: 'Flake-ice temperature control and moisture-tested dry agro commodities.' },
        { icon: SVG.award, title: 'Export-Grade Sorting', desc: `Hand-graded sizes, chemical-free cleaning, and verified batch freshness in ${cityShort}.` },
        { icon: SVG.clock, title: 'Daily Early-Morning Dispatch', desc: 'Fresh harbour landings and mill batches packed cleanly before 8 AM.' },
        { icon: SVG.users, title: 'Home Packs & HORECA Bulk', desc: 'Retail vacuum pouches alongside wholesale cartons for hotels and caterers.' }
      ],
      process: [
        { step: '01', title: 'Select Cuts, Grades or Pack', desc: 'Pick cleaned fillets, jumbo cashews, whole spices, or wholesale bulk bags.' },
        { step: '02', title: 'Fresh Wash & Vacuum Seal', desc: 'Cleaned cleanly in RO ice water or graded and nitrogen-sealed for freshness.' },
        { step: '03', title: 'Chilled Doorstep Delivery', desc: 'Dispatched fast in insulated boxes straight to your kitchen or store.' }
      ],
      offeringsDesc: [
        [`Morning-catch seer fish steaks, prawns, crab, and skinless fillets cleaned without ammonia or formalin.`, ['Zero Chemical Guarantee', 'Custom Curry / Fry Cuts', 'Vacuum Ice Pack']],
        [`Whole white roasted & raw W180/W240 cashews, almonds, and salted snack tins direct from processors.`, ['Export Grade Kernels', 'Crisp Airtight Pouches', 'Festive Gift Tins']],
        [`High-curcumin turmeric, aromatic pepper, cardamom, and custom cold-ground spice powders.`, ['Single-Origin Harvest', 'Zero Artificial Colors', 'Bulk & Retail Pouches']],
        [`Temperature-logged blast freezing, IQF glazing, and food-safe vacuum pouching facilities.`, ['HACCP / Food-Safe Line', 'Moisture & Weight Checked', 'Private Label Ready']],
        [`Reliable daily scheduled seafood, poultry, and agro deliveries for resorts, restaurants & hostels.`, ['Credit & GST Invoicing', 'Consistent Morning Weights', 'Custom Chef Cuts']],
        [`Containerized wholesale export logistics and regional temperature-controlled transport.`, ['Phytosanitary & Docs Ready', 'Palletized Safe Dispatch', 'Dedicated Trade Desk']]
      ]
    },

    events_signage_media: {
      headline: `Impactful 3D LED Signage, Offset Printing, Packaging & Event Branding in ${cityShort}`,
      intro: `${biz} designs illuminated acrylic 3D shop boards, commercial packaging boxes, large-format flex/vinyl wraps, corporate trophies, and event stages across ${cityShort}.`,
      pillars: [
        { icon: SVG.award, title: 'Crisp Industrial Precision', desc: 'CNC laser acrylic cutting, weatherproof Samsung LEDs, and HD UV flatbed printing.' },
        { icon: SVG.clock, title: 'Fast Production & Fitting', desc: `In-house fabrication workshop and skilled night-rigging team in ${cityShort}.` },
        { icon: SVG.shield, title: 'Weatherproof Outdoor Durability', desc: 'Rust-free ACP backing, IP67 rainproof drivers, and UV fade-resistant inks.' },
        { icon: SVG.users, title: 'Upload Artwork for Instant Quote', desc: 'Send logo files, size in feet, or packaging mockups directly for rapid pricing.' }
      ],
      process: [
        { step: '01', title: 'Share Dimensions or Artwork', desc: 'Upload logo vector PDF/CDR or schedule our measurement visit.' },
        { step: '02', title: 'Proof Mockup & Material Spec', desc: 'Approve 3D daytime/night mockup, LED gauge, or paper GSM sample.' },
        { step: '03', title: 'Fabricate & Install Cleanly', desc: 'Neat site mounting, brightness test, and crisp finished delivery.' }
      ],
      offeringsDesc: [
        [`Glow 3D acrylic frontlit/backlit channel letters, ACP elevation cladding, and neon shop signs.`, ['Samsung IP67 LEDs', 'Laser Cut Edge Finish', '2-Year Driver Warranty']],
        [`Product catalog photography, corporate executive headshots, and industrial facility shoots.`, ['Studio & On-Site Rig', 'Retouched Print Files', 'Fast 48-Hr Turnaround']],
        [`Custom sweet/bakery corrugated boxes, laminated brochures, visiting cards & roll labels.`, ['Custom Die-Cut Sizes', 'Gold Foil & Spot UV', 'Short & Bulk Runs']],
        [`Modular trade-show exhibition stalls, vehicle fleet branding wraps, and backlit standees.`, ['Bubble-Free 3M Vinyl', 'Turnkey Expo Setup', 'Re-Usable Frames']],
        [`Seamless event stages, P3 high-refresh LED video walls, concert audio & truss lighting.`, ['Dedicated AV Engineers', 'On-Time Venue Rigging', 'Live Backup Generators']],
        [`Laser-engraved crystal trophies, executive gift hampers, printed mugs & branded diaries.`, ['Custom Logo Etching', 'Corporate Bulk Pricing', 'Individual Boxed Packs']]
      ]
    },

    handicrafts_gifts: {
      headline: `Handmade Artisan Gifts, Crochet Keepsakes & Heritage Craft Decor in ${cityShort}`,
      intro: `${biz} creates soulful handmade crochet bouquets, brass & terracotta heritage accents, personalized keepsake hampers, and auspicious occasion return gifts across ${cityShort}.`,
      pillars: [
        { icon: SVG.award, title: '100% Artisan Handcrafted', desc: 'Every petal, stitch, brass casting, and gift hamper finished carefully by skilled hands.' },
        { icon: SVG.shield, title: 'Custom Colours & Name Tags', desc: `Personalize ribbon shades, wood engraving, and heartfelt note cards right in ${cityShort}.` },
        { icon: SVG.clock, title: 'Timely Bulk Event Dispatch', desc: 'Organized batch packing for wedding favors, housewarmings, and baby showers.' },
        { icon: SVG.users, title: 'Safe Bubble-Wrapped Courier', desc: 'Delicate craft items cushioned neatly for pan-regional and worldwide delivery.' }
      ],
      process: [
        { step: '01', title: 'Pick Craft Style or Occasion', desc: 'Choose forever crochet blooms, brass pieces, or custom personalized gift sets.' },
        { step: '02', title: 'Share Names, Colors & Qty', desc: 'Confirm ribbon theme, engraved message, or return-gift quantity.' },
        { step: '03', title: 'Photo Preview & Safe Dispatch', desc: 'See finished craft photos on WhatsApp before insured boxed delivery.' }
      ],
      offeringsDesc: [
        [`Everlasting handmade flower bouquets, dreamy table lamps, and keepsake desk frames that never wilt.`, ['Custom Color Palette', 'Zero Maintenance Forever', 'Complimentary Message Tag']],
        [`Soft combed-cotton handmade crochet plushies, rose stems, car hangings & bag charms.`, ['Skin-Safe Soft Yarn', 'Washable Neat Stitch', 'Child & Gift Friendly']],
        [`Curated celebration gift trunks with scented candles, artisanal crafts, and ribbon wrapping.`, ['Same-Day Gift Wrap', 'Handwritten Card Option', 'Ready to Surprise']],
        [`Traditional brass lamps, terracotta pottery, carved wood accents & handcrafted wall art.`, ['Authentic Artisan Craft', 'Heirloom Polish Care', 'Housewarming Favorites']],
        [`Bulk wedding return gifts, corporate onboarding kits, and themed festival favor bags.`, ['10 to 1,000+ Bulk Sets', 'Custom Event Tagging', 'Tiered Wholesale Pricing']],
        [`One-of-a-kind custom portrait hoops, engraved wood plaques, and bespoke celebration themes.`, ['Tailored To Your Story', 'Progress Photo Updates', 'Crafted In-House']]
      ]
    }
  };

  if (!isIndiaRegionCopy) {
    verticalCopy.bakery = {
      headline: `Small-Batch Pastries, Custom Cakes & Artisan Breads in ${cityShort}`,
      intro: `${biz} bakes laminated butter croissants, bespoke celebration cakes, naturally leavened sourdough loaves, and corporate brunch boxes fresh every morning in ${cityShort}.`,
      pillars: [
        { icon: SVG.clock, title: 'Small-Batch Morning Bake', desc: 'Pulled warm from deck ovens all day for peak crumb, flakiness, and aroma.' },
        { icon: SVG.shield, title: 'Real Butter & Whole Ingredients', desc: 'European-style cultured butter, seasonal fruit compotes, and zero artificial shortcuts.' },
        { icon: SVG.award, title: 'Custom Event & Wedding Cakes', desc: 'Tiered wedding cakes, birthday centerpieces, and dessert bars built to order.' },
        { icon: SVG.users, title: 'Catering & Office Pastry Trays', desc: `Reliable morning delivery for meetings, showers, and family gatherings across ${cityShort}.` }
      ],
      process: [
        { step: '01', title: 'Select Flavors & Box Size', desc: 'Choose half-dozen, full dozen, cake tiers, or curated morning pastry assortments.' },
        { step: '02', title: 'Handcrafted Before Dawn', desc: 'Piped, laminated, and glazed fresh by our pastry team right before pickup.' },
        { step: '03', title: 'Counter Pickup or Courier', desc: `Sturdy presentation boxes ready for counter pickup or local delivery in ${cityShort}.` }
      ],
      offeringsDesc: [
        ['Multi-layer Belgian dark chocolate, Madagascar vanilla bean, red velvet, and seasonal fruit celebration cakes.', ['6-inch, 8-inch & Tiered Sizes', 'Custom Inscription Plaque', 'Same-Week Advance Booking']],
        ['Crisp 27-layer laminated butter croissants, pain au chocolat, fruit danishes, and brioche morning buns.', ['Cultured Butter Lamination', 'Baked Fresh Every Morning', 'Box of 6 & Dozen Assortments']],
        ['Slow-fermented country sourdough, seeded boule loaves, focaccia slabs, and golden baguettes.', ['36-Hour Cold Fermentation', 'Crisp Blistered Crust', 'Zero Commercial Dough Conditioners']],
        ['Warm sea-salt dark chocolate chunk cookies, brown-butter pecan shortbread, macarons, and blondies.', ['Real Brown Butter Recipe', 'Ribboned Gift Tins', 'Half Dozen & Dozen Boxes']],
        ['Lemon meringue tarts, tiramisu cups, silk ganache slices, and custom dessert catering platters.', ['Event-Ready Presentation', 'Dietary Options On Request', 'Fresh Daily Patisserie']],
        ['Curated breakfast pastry platters, boxed cookies, and espresso-ready treat trays for offices and events.', ['Clean Corporate Billing', 'Individual Boxed Favors', 'Scheduled Morning Drop-Off']]
      ]
    };
  }

  const familyKey = verticalCopy[recipe.vertical] ? recipe.vertical : (verticalCopy[recipe.contentFamily] ? recipe.contentFamily : '');
  const cleanCatTitle = String(lead.category || recipe.verticalLabel || 'Specialists').replace(/\s*&\s*$/, '').trim();
  const baseChosen = familyKey ? verticalCopy[familyKey] : {
    ...verticalCopy.industrial,
    headline: `${cleanCatTitle} — Trusted Quality & Direct Service in ${cityShort}`,
    intro: `${biz} delivers ${cleanCatTitle.toLowerCase()} across ${cityShort} (${legacy}), backed by genuine craftsmanship, clear upfront pricing, and attentive personal service.`
  };
  const chosen = {
    ...baseChosen,
    headline: recipe.regionalHeadline || baseChosen.headline,
    intro: recipe.regionalIntro || baseChosen.intro,
    pillars: recipe.regionalPillars || baseChosen.pillars,
    process: recipe.regionalProcess || baseChosen.process
  };
  const hasDirectVerticalCopy = Boolean(familyKey);
  const builtOfferings = recipe.itemSpecs.map((spec, idx) => {
    const pair = hasDirectVerticalCopy
      ? (chosen.offeringsDesc[idx] || chosen.offeringsDesc[0])
      : [
          `Tailored ${spec.title.toLowerCase()} from ${biz} in ${cityShort}, crafted with genuine materials and transparent upfront pricing.`,
          [`Trusted in ${cityShort}`, 'Upfront Pricing', 'Personal Specialist Support']
        ];
    return {
      title: spec.title,
      tag: spec.tag || 'Signature',
      desc: spec.desc || pair[0],
      specs: (Array.isArray(spec.specs) && spec.specs.length) ? spec.specs : pair[1],
      packSizes: spec.packSizes || null
    };
  });

  const isAdvisoryConsultation = ['wellness_advisory', 'healthcare', 'dental_optical', 'legal_finance', 'education', 'salon', 'fitness_sports', 'real_estate_interior'].includes(recipe.vertical);
  const defaultReviews = isAdvisoryConsultation
    ? [
        { author: loc.reviewerNames[0], role: 'Verified Client', text: `Calm, thorough 1-on-1 consultation at ${biz}. The personalized guidance and follow-up in ${cityShort} made a real difference.` },
        { author: loc.reviewerNames[1], role: 'Returning Client', text: `Clear upfront program structure and attentive specialists on phone/WhatsApp. Trusted wellness support in ${cityShort}.` },
        { author: loc.reviewerNames[2], role: 'Private Member', text: `Thoughtful lifestyle assessment, practical weekly steps, and supportive specialist care without rushing.` }
      ]
    : [
        { author: loc.reviewerNames[0], role: 'Verified Customer', text: `Excellent quality and polite service at ${biz}. Everything we chose in ${cityShort} matched expectations.` },
        { author: loc.reviewerNames[1], role: 'Regular Patron', text: `Transparent pricing and prompt response on phone/WhatsApp. Our family's trusted choice in ${cityShort}.` },
        { author: loc.reviewerNames[2], role: 'Local Client', text: `Clean presentation, authentic selection, and very helpful staff who guide you patiently.` }
      ];
  const defaultFaqs = [
    isAdvisoryConsultation
      ? { q: `How do I book a consultation, check programs, or connect with ${biz}?`, a: `Use the quick booking desk above or call ${phoneFirst} directly to schedule a 1-on-1 session.` }
      : { q: `How do I place an order, check price, or book with ${biz}?`, a: `Use the quick form on this page or call ${phoneFirst} directly for immediate assistance and official rates.` },
    isAdvisoryConsultation
      ? { q: `Do you offer tailored 1-on-1 or corporate programs in ${cityShort}?`, a: `Yes — ${biz} designs personalized roadmaps and executive sessions across ${cityShort}.` }
      : { q: `Do you handle custom, bulk, or occasion orders in ${cityShort}?`, a: `Yes! ${biz} provides tailored packages, bulk/event supply, and scheduled delivery across ${cityShort}.` },
    { q: `Where is ${biz} located and what are the working hours?`, a: `We are located at ${lead.city && !/tamil\s*nadu,\s*india/i.test(lead.city) ? lead.city : cityShort} (${loc.hoursLabel}). Open the Contact tab for the live Google Map.` }
  ];

  if (bp) {
    const safeBpHeadline = (bp.heroHeadline && !isBrowserErrorTitleOrHeading(bp.heroHeadline)) ? bp.heroHeadline : '';
    return {
      headline: safeBpHeadline || chosen.headline,
      intro: bp.heroSubcopy || chosen.intro,
      aboutStory: Array.isArray(bp.aboutStory) && bp.aboutStory.length ? bp.aboutStory : null,
      pillars: chosen.pillars,
      process: chosen.process,
      offerings: Array.isArray(bp.offerings) && bp.offerings.length >= 4
        ? bp.offerings.map((o, i) => ({
            title: o.title || builtOfferings[i % builtOfferings.length].title,
            tag: o.tag || builtOfferings[i % builtOfferings.length].tag,
            desc: o.desc || builtOfferings[i % builtOfferings.length].desc,
            specs: Array.isArray(o.specs) && o.specs.length ? o.specs : builtOfferings[i % builtOfferings.length].specs,
            packSizes: builtOfferings[i % builtOfferings.length].packSizes
          }))
        : builtOfferings,
      reviews: Array.isArray(bp.reviews) && bp.reviews.length >= 2 ? bp.reviews : defaultReviews,
      faqs: Array.isArray(bp.faqs) && bp.faqs.length >= 3 ? bp.faqs : defaultFaqs
    };
  }

  return {
    headline: chosen.headline,
    intro: chosen.intro,
    aboutStory: null,
    pillars: chosen.pillars,
    process: chosen.process,
    offerings: builtOfferings,
    reviews: defaultReviews,
    faqs: defaultFaqs
  };
}

// Strictly purify scraped headings from old websites so form labels, phone numbers & junk NEVER appear on cards!
function cleanHeadingTitle(raw, bizName = '') {
  const s = String(raw || '').replace(/\s+/g, ' ').trim();
  if (s.length < 6 || s.length > 48) return '';
  if (/\d{4,}|[@+]|!|\?/.test(s)) return '';
  if (/\b(home|about|contact|welcome|read more|click|quick links|gallery|menu|login|sign in|copyright|our services|products|fill|form|below|receive|make a booking|enquiry|enquire|submit|subscribe|options|not limited|recent work|standard|general|follow us|call us|phone|email|address|location|testimonials|reviews|faq|terms|privacy)\b/i.test(s)) {
    return '';
  }
  if (bizName && s.toLowerCase() === String(bizName).toLowerCase().trim()) return '';
  const words = s.split(' ');
  if (words.length < 2 || words.length > 6) return '';
  return s;
}

function isUsableShowcasePhoto(ph) {
  const u = String(ph?.url || '').toLowerCase();
  const a = String(ph?.alt || '').toLowerCase();
  if (!u) return false;
  if (/(\.svg(\?|$)|svg\+xml|logo|favicon|icon|sprite|whatsapp|facebook|instagram|twitter|youtube|linkedin|btn|button|arrow|loader|spinner|spacer|pixel|badge|nabh|iso[-_ ]?\d*|certif|accredit|award|emblem|stamp|seal|ribbon|partner|sponsor|client[-_]?logo|footer[-_]?logo|trusted[-_]?by|visa|mastercard|upi|razorpay|qrcode|footer|1x1|avatar|cartoon|clipart|illustration|vector|mascot|doodle|3d[-_]?render|covid|corona|popup|flyer|newsletter|notice|map1|bg\d+\.|collage|screen[-_]?shot|mockup|wireframe|template[-_]?preview|webpage|landing[-_]?page|hero[-_]?collage)/i.test(u + ' ' + a)) {
    return false;
  }
  return true;
}

function isRealHighResLocalPhoto(ph, slug) {
  if (!isUsableShowcasePhoto(ph)) return false;
  const u = String(ph?.url || '');
  if (u.startsWith('/hosted/') && slug) {
    try {
      const fs = require('fs');
      const path = require('path');
      const rel = u.replace(`/hosted/${slug}/`, '');
      const fullPath = path.join(__dirname, '..', 'generated_websites', slug, rel);
      if (fs.existsSync(fullPath)) {
        const buf = fs.readFileSync(fullPath);
        return isQualityProductOrShowcaseBuffer(buf);
      }
    } catch (e) {}
  }
  return true;
}

function cleanScrapedProductLabel(raw, bizName = '') {
  const s = String(raw || '')
    .replace(/[_-]+/g, ' ')
    .replace(/\.(jpg|jpeg|png|webp|gif|avif)$/i, '')
    .replace(/[:;!?]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (s.length < 5 || s.length > 48) return '';
  if (/[()[\]]|\b\d+x\d+\b|\d{3,}|[@+]|https?:|slider|banner|home|logo|icon|image|photo|img|pic|dsc|whatsapp|untitled|placeholder|live rendered|gallery|about|contact|aura glow|collage|screenshot/i.test(s)) {
    return '';
  }
  // Bug 1 Fix: Block scraped CTA buttons, nav links, imperative sentences & superlative slogans
  if (/\b(?:call\s+the|order\s+online|contact\s+us|best\s+.+\s+in|click\s+here|read\s+more|learn\s+more|shop\s+now|buy\s+now|book\s+now|call\s+now|view\s+all|see\s+more|explore\s+all|visit\s+us|get\s+in\s+touch|subscribe)\b/i.test(s)) {
    return '';
  }
  if (/^(?:special\s*offer|best\s*offer|great\s*offer|hot\s*deal|prime\s*location|best\s*location|central\s*location|excellent\s*services?|quality\s*service|customer\s*service|competitive\s*pric(?:e|es|ing)|affordable\s*pric(?:e|es)|best\s*pric(?:e|es)|lowest\s*pric(?:e|es)|feast\s*through\s*taste|lush\s*hall|why\s*choose|our\s*(?:vision|mission|strength|services?|facilities|features?|specialties)|staying\s*safe|safety\s*protocol|covid|dear\s*guest|quality\s*assurance|free\s*wi-?fi|24\s*[x×\/]\s*7\s*service|quick\s*support|happy\s*customers?|satisfaction|welcome\s+to|find\s+us)\b/i.test(s)) {
    return '';
  }
  if (bizName && s.toLowerCase() === String(bizName).toLowerCase().trim()) return '';
  const words = s.split(' ');
  if (words.length < 2 || words.length > 6) return '';
  return s.replace(/(^|[\s/-])([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase());
}

function renderBespokeBrandCrestSvg(initials, primaryHex, accentHex, vertical = '') {
  const isHeritage = ['silk_sarees_handloom', 'jewellery', 'indian_sweets_mithai', 'boutique', 'florist', 'perfume_cosmetics'].includes(vertical);
  const isClinical = ['healthcare', 'dental_optical', 'pet_veterinary'].includes(vertical);
  return `
    <div class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-sm relative overflow-hidden" style="background:linear-gradient(135deg, ${primaryHex} 0%, color-mix(in srgb, ${primaryHex} 74%, #090d16) 100%);" aria-hidden="true">
      <svg viewBox="0 0 48 48" class="w-10 h-10">
        <rect x="3.5" y="3.5" width="41" height="41" rx="${isHeritage ? '12' : '10'}" fill="none" stroke="${accentHex}" stroke-opacity="0.65" stroke-width="1.2"/>
        ${isHeritage
          ? `<circle cx="24" cy="24" r="17.5" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="0.9" stroke-dasharray="2 2"/>`
          : isClinical
            ? `<path d="M24 7v4M24 37v4M7 24h4M37 24h4" stroke="#ffffff" stroke-opacity="0.32" stroke-width="1.4" stroke-linecap="round"/>`
            : `<rect x="7" y="7" width="34" height="34" rx="8" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="0.9"/>`
        }
        <text x="24" y="25.5" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Georgia, 'Playfair Display', serif" font-weight="700" font-size="15.5" letter-spacing="0.8">${esc(initials)}</text>
      </svg>
    </div>`;
}

function trimCrispCopy(txt, maxLen = 195) {
  const s = String(txt || '').replace(/\s+/g, ' ').trim();
  if (s.length <= maxLen) return s;
  const cut = s.slice(0, maxLen);
  const dotIdx = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf(' — '));
  if (dotIdx >= 85) return cut.slice(0, dotIdx + 1).trim();
  const spIdx = cut.lastIndexOf(' ');
  let trimmed = (spIdx > 80 ? cut.slice(0, spIdx) : cut).replace(/[,;:\-–]+$/, '').trim();
  for (let k = 0; k < 2; k++) {
    trimmed = trimmed.replace(/\s+(?:in|of|at|for|to|by|on|with|from|into|well-appointed|and|or|&|the|a|an|that|which|who|where|is|are|was|were|well|also|showcasing|featuring|including|offering|delivering|deliver|serving|hallmarked)$/i, '').replace(/[,;:\-–]+$/, '').trim();
  }
  return trimmed + '.';
}

function deduplicateParagraphs(list = [], maxCount = 2) {
  const out = [];
  const seenNorm = [];
  for (const raw of list) {
    const clean = trimCrispCopy(raw, 280);
    if (!clean || clean.length < 40) continue;
    const norm = clean.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (norm.length < 25) continue;
    const isDup = seenNorm.some((prev) => prev === norm || prev.includes(norm.slice(0, 48)) || norm.includes(prev.slice(0, 48)));
    if (!isDup) {
      seenNorm.push(norm);
      out.push(clean);
      if (out.length >= maxCount) break;
    }
  }
  return out;
}

function extractRealWebsiteHeadline(lead, audit, fallbackHeadline) {
  const titleRaw = String(audit?.pageTitle || '').trim();
  const bizLower = String(lead?.businessName || '').toLowerCase().trim();
  const isJunkHead = (s) => isBrowserErrorTitleOrHeading(s) || /403|404|error|just a moment|cloudflare|home\s*[-|]|@|https?:\/\/|\bwww\.|welcome|contact|login|cookie|copyright|follow us|subscribe|followers|subscribers/i.test(s);
  if (titleRaw && titleRaw.length >= 10 && titleRaw.length <= 85 && !isJunkHead(titleRaw)) {
    const segments = titleRaw.split(/\s*[-|–—]\s*/).map(x => x.replace(/\.+$/, '').trim()).filter(Boolean);
    const cleaned = segments.slice(0, 2).join(' — ').trim();
    if (cleaned.toLowerCase() !== bizLower && cleaned.split(' ').length >= 3 && !/@/.test(cleaned)) {
      return cleaned;
    }
  }
  const headings = Array.isArray(audit?.extractedHeadings) ? audit.extractedHeadings : [];
  for (const rawH of headings) {
    const hCand = String(rawH || '').trim();
    if (hCand && hCand.length >= 10 && hCand.length <= 68 && !isJunkHead(hCand)) {
      return `${hCand.replace(/\.$/, '')} — ${lead.businessName}`;
    }
  }
  return fallbackHeadline;
}

function buildAuthenticWebsiteHTML(lead, maxStage = 8) {
  const stage = Number(maxStage) || 8;
  // Always re-evaluate vertical recipe using real crawled liveAuditData so wrong scanner guesses are corrected!
  const recipe = selectFrontendMicroserviceRecipe(lead);
  if (lead.category) {
    lead.category = String(lead.category)
      .replace(/(\bSpecialist\b\s*)+/gi, 'Specialist ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/^Auto-Match Industry Style\s*/i, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }
  const regNorm = String(lead.region || 'TN').toUpperCase().trim();
  if (
    !lead.category ||
    /^specialist$/i.test(lead.category) ||
    /auto-match|established commercial|advisory services|sweets,\s*bakery\s*&\s*dining/i.test(lead.category) ||
    (recipe.vertical === 'travel_tourism' && regNorm === 'TN' && /desert\s*safari|yacht/i.test(lead.category)) ||
    (recipe.vertical === 'travel_tourism' && !/coach|desert|scenic/i.test(lead.category)) ||
    (recipe.vertical === 'indian_sweets_mithai' && /bakery|cake|patisserie/i.test(lead.category)) ||
    (recipe.vertical !== 'healthcare' && recipe.vertical !== 'dental_optical' && recipe.vertical !== 'pharmacy_diagnostic_lab' && /hospital|specialist\s*clinic|diagnostic\s*centre/i.test(lead.category))
  ) {
    if (recipe.verticalLabel) {
      lead.category = recipe.verticalLabel;
    }
  }
  const p = pickBrandPalette(lead);
  const loc = getCountryLocaleProfile(lead, recipe.vertical);
  const audit = lead.liveAuditData || {};
  const rawCityStr = String(lead.city || '').trim();
  const GENERIC_CITY_FALLBACKS = { TN: 'Chennai, Tamil Nadu', US: 'Austin, TX', DUBAI: 'Dubai, UAE', AU: 'Sydney, NSW' };
  const normalizedCity = (!rawCityStr || /^(tamil\s*nadu,\s*india|india|united\s*states|usa|australia)$/i.test(rawCityStr))
    ? (GENERIC_CITY_FALLBACKS[String(lead.region || 'TN').toUpperCase()] || 'Chennai, Tamil Nadu')
    : rawCityStr;
  const cityPartsAll = normalizedCity.split(',').map(x => x.trim()).filter(Boolean);
  const cityShort = String(lead.district || cityPartsAll[0] || cityPartsAll[cityPartsAll.length - 1] || 'Chennai').trim();
  const rawPhonePre = String(lead.phone || '').split(/[;/]/)[0].trim();
  const isPlaceholderPre = !rawPhonePre || /98400\s*00000|555-0100|4\s*300\s*0000|9000\s*0000/.test(rawPhonePre);
  const safePhoneForCopy = isPlaceholderPre
    ? (audit.extractedPhone || (String(lead.region || 'TN').toUpperCase() === 'US' ? '+1 (512) 480-2400' : String(lead.region || 'TN').toUpperCase() === 'DUBAI' ? '+971 4 342 8900' : String(lead.region || 'TN').toUpperCase() === 'AU' ? '+61 2 8310 4200' : '+91 44 4852 7900'))
    : rawPhonePre;
  const content = buildHumanBrandContent(lead, recipe, cityShort, loc, safePhoneForCopy);
  content.headline = extractRealWebsiteHeadline(lead, audit, content.headline);
  const customEdits = (lead.siteCustomEdits && typeof lead.siteCustomEdits === 'object') ? lead.siteCustomEdits : {};
  const applyWordSwaps = (txt) => {
    let out = String(txt || '')
      .replace(/\bin\s+Tamil\s+Nadu,\s*India\b/gi, `in ${cityShort}`)
      .replace(/\bTamil\s+Nadu,\s*India\b/gi, normalizedCity);
    if (Array.isArray(customEdits.wordReplacements)) {
      for (const wr of customEdits.wordReplacements) {
        if (wr && wr.from && String(wr.from).trim()) {
          const escapedFrom = String(wr.from).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          out = out.replace(new RegExp(escapedFrom, 'gi'), String(wr.to ?? ''));
        }
      }
    }
    return out.replace(/\s{2,}/g, ' ').trim();
  };
  if (customEdits.headline && !isBrowserErrorTitleOrHeading(customEdits.headline)) {
    content.headline = customEdits.headline;
  }
  content.headline = applyWordSwaps(content.headline);
  {
    const hWords = String(content.headline || '').trim().split(/\s+/).filter(Boolean);
    const maxHeadWords = customEdits.normalizeTypography ? 8 : 9;
    if (hWords.length > maxHeadWords) {
      content.headline = hWords.slice(0, maxHeadWords).join(' ').replace(/[,;:\-]+$/, '').replace(/\s+(in|of|at|for|to|by|on|with|and|or|&)$/i, '').trim();
    }
  }
  if (customEdits.compactCopy) {
    const trimWords = (str, maxW) => {
      const words = String(str || '').trim().split(/\s+/).filter(Boolean);
      if (words.length <= maxW) return words.join(' ');
      return words.slice(0, maxW).join(' ').replace(/[,;:\-.]+$/, '').replace(/\s+(in|of|at|for|to|by|on|with|and|or|&)$/i, '').replace(/[,;:\-.]+$/, '').trim() + '.';
    };
    content.intro = trimWords(content.intro, 16);
    if (Array.isArray(content.offerings)) {
      content.offerings = content.offerings.map((o) => ({
        ...o,
        desc: trimWords(o.desc, 13)
      }));
    }
  }

  // Skill 11 + MS5: Prioritize the business's OWN real high-res official website photos (>= 30KB) FIRST!
  const logoUrl = lead.localAssets?.logoUrl || audit.logoProxyUrl || '';
  const rawPhotoList = (lead.localAssets?.photos && lead.localAssets.photos.length)
    ? lead.localAssets.photos
    : (Array.isArray(audit.realPhotos) ? audit.realPhotos.map((ph) => ({ url: ph.proxyUrl, alt: ph.alt || '' })) : []);
  const itemSlotPhotos = Array.isArray(lead.localAssets?.itemSlotPhotos) ? lead.localAssets.itemSlotPhotos.filter(Boolean) : [];
  const heroSlotPhotos = Array.isArray(lead.localAssets?.heroSlotPhotos) ? lead.localAssets.heroSlotPhotos.filter(Boolean) : [];
  const cleanScrapedPhotos = rawPhotoList.filter((ph) => isRealHighResLocalPhoto(ph, lead.slug || lead.id));
  const specFallbackPhotos = (recipe.itemSpecs || [])
    .filter((sp) => sp && sp.fallbackUrl)
    .map((sp) => ({ url: sp.fallbackUrl, alt: sp.title || '' }));

  // UI-46 + Senior Developer Anti-Repetition & Real-Website-First Rule:
  // Prioritize verified real photos from the client's existing website (`photo-*.jpg`) for Hero, Cards & Gallery!
  const authenticSiteOnlyPhotos = cleanScrapedPhotos.filter((ph) => /\/assets\/photo-\d+\./i.test(String(ph?.url || '')));
  const isWideShowcasePhoto = (ph) => !ph?.width || !ph?.height || (Number(ph.width) >= 600 && Number(ph.width) / Number(ph.height) >= 0.94);
  const wideOfficialPhotos = authenticSiteOnlyPhotos.filter(isWideShowcasePhoto);
  const productOfficialPhotos = authenticSiteOnlyPhotos.filter((ph) => Number(ph?.width || 0) > 0 && Number(ph?.height || 0) > 0 && Number(ph.width) / Number(ph.height) < 1.15);
  const hasAuthenticClientPhotoSet = authenticSiteOnlyPhotos.length >= 2;

  const dedupPhotosByUrl = (arr) => {
    const out = [];
    const seen = new Set();
    for (const item of arr) {
      const u = String(item?.url || '').trim();
      const base = u.split('?')[0];
      if (!u || seen.has(base)) continue;
      seen.add(base);
      out.push(item);
    }
    return out;
  };

  const rawHeroCandidates = dedupPhotosByUrl([
    ...wideOfficialPhotos,
    ...heroSlotPhotos,
    ...(wideOfficialPhotos.length ? [] : cleanScrapedPhotos.filter(isWideShowcasePhoto)),
    ...itemSlotPhotos,
    ...specFallbackPhotos
  ]);
  const heroDedicatedPool = rawHeroCandidates.slice(0, 5);
  const heroUsedBaseUrls = new Set(heroDedicatedPool.slice(0, 3).map((x) => String(x?.url || '').split('?')[0]));

  const usesHeadSafeFraming = ['healthcare', 'dental_optical', 'hotel', 'education', 'salon', 'fitness_sports', 'silk_sarees_handloom', 'boutique'].includes(recipe.vertical);
  const imgObjCls = usesHeadSafeFraming ? 'object-[50%_15%]' : 'object-center';
  const cardOfficialPool = productOfficialPhotos.length >= 3
    ? productOfficialPhotos
    : authenticSiteOnlyPhotos.filter((ph) => !ph?.width || (Number(ph.width) / Math.max(1, Number(ph.height))) <= 2.2);
  const galleryRawList = hasAuthenticClientPhotoSet
    ? dedupPhotosByUrl([...wideOfficialPhotos, ...heroSlotPhotos, ...itemSlotPhotos, ...cleanScrapedPhotos.filter(isWideShowcasePhoto)])
    : dedupPhotosByUrl([...heroSlotPhotos, ...(itemSlotPhotos.length ? itemSlotPhotos : specFallbackPhotos)]);

  const photoList = galleryRawList;

  const junkCopyRe = /cookie|copyright|all rights|javascript|fill the form|make a booking|room enquiry|2343151|product is unavailable|choose a different combination|out of stock|enable cookies/i;
  const extractedParas = Array.isArray(audit.aboutParagraphs)
    ? audit.aboutParagraphs.filter((x) => x && x.length >= 55 && x.length <= 380 && !junkCopyRe.test(x))
    : [];
  const rawMeta = String(audit.metaDescription || '').trim();
  const isHospitalityMetaRelevant = recipe.vertical !== 'hospitality' || /\b(hotel|stay|rooms?|suites?|resort|residency|lodge|hospitality|banquet|dining|tariff)\b/i.test(rawMeta);
  const cleanMetaDesc = (rawMeta.length >= 45 && rawMeta.length <= 320 && !/wordpress|just another|lorem ipsum/i.test(rawMeta) && !junkCopyRe.test(rawMeta) && isHospitalityMetaRelevant)
    ? rawMeta
    : '';
  const heroLeadRaw = customEdits.intro || trimCrispCopy(cleanMetaDesc || content.intro, customEdits.compactCopy ? 140 : 240);
  const heroLeadCopy = applyWordSwaps(String(heroLeadRaw || '').replace(/([a-z])([A-Z])/g, '$1 $2'));
  const rawAboutCandidates = customEdits.aboutText
    ? [customEdits.aboutText]
    : (Array.isArray(content.aboutStory) && content.aboutStory.length
      ? content.aboutStory
      : [cleanMetaDesc, ...extractedParas, content.intro]);
  const dedupedAbout = deduplicateParagraphs(rawAboutCandidates, 2).map(applyWordSwaps);
  const aboutParas = dedupedAbout.length ? dedupedAbout : [applyWordSwaps(trimCrispCopy(content.intro, 240))];

  // UI-46: Prioritize authentic scraped product titles ONLY when they name genuine products/rooms/services (never marketing slogans!)
  const isHospitalityVert = recipe.vertical === 'hospitality';
  const scrapedCards = Array.isArray(audit.structuredCards)
    ? audit.structuredCards
        .map((c) => ({
          title: cleanScrapedProductLabel(c?.title, lead.businessName),
          desc: c?.desc ? trimCrispCopy(c.desc, 155) : ''
        }))
        .filter((c) => {
          if (!c.title) return false;
          if (isHospitalityVert && !/\b(room|rooms|suite|suites|hall|halls|banquet|dining|restaurant|buffet|villa|cottage|deluxe|executive|club|conference|boardroom|resort|stay|lounge|bar|lobby)\b/i.test(c.title)) {
            return false;
          }
          return true;
        })
    : [];

  // Visual product verticals use scraped product/fleet photos on every card; facility/room/service verticals (Hotel, Hospital, Salon, etc.)
  // reserve untagged exterior/landmark photos for Hero/Gallery/Last-Facility cards and put exact Room/Hall/Facility HD visuals on Suite/Service cards!
  const officialCardShowcaseVerticals = new Set(['silk_sarees_handloom', 'boutique', 'indian_sweets_mithai', 'bakery', 'jewellery', 'florist', 'travel_tourism', 'handicrafts_gifts']);
  const preferCuratedItemPhotosWhenAltGeneric = !officialCardShowcaseVerticals.has(recipe.vertical);

  const tagsCycle = ['Signature', 'Popular', 'Custom', 'Signature', 'Popular', 'Custom'];
  const usedCardPhotoUrls = new Set();
  const offerings = [];
  for (let i = 0; i < 6; i++) {
    const tpl = content.offerings[i % content.offerings.length];
    let scrapedPhotoForCard = null;
    if (!preferCuratedItemPhotosWhenAltGeneric) {
      if (i === 0) {
        scrapedPhotoForCard = wideOfficialPhotos.find((ph) => Number(ph.width || 0) / Math.max(1, Number(ph.height || 1)) <= 2.1) || itemSlotPhotos[0] || cardOfficialPool[0] || cleanScrapedPhotos[0];
      } else {
        const nextOfficial = cardOfficialPool.find((ph) => ph?.url && !usedCardPhotoUrls.has(String(ph.url).split('?')[0]));
        if (nextOfficial) {
          scrapedPhotoForCard = nextOfficial;
        } else if (!itemSlotPhotos[i]?.url) {
          scrapedPhotoForCard = cleanScrapedPhotos.find((ph) => ph?.url && !usedCardPhotoUrls.has(String(ph.url).split('?')[0])) || null;
        }
      }
    } else {
      const labeledOfficial = cardOfficialPool.find((ph) => ph?.url && cleanScrapedProductLabel(ph.alt, lead.businessName) && !usedCardPhotoUrls.has(String(ph.url).split('?')[0]));
      if (labeledOfficial) {
        scrapedPhotoForCard = labeledOfficial;
      } else if (i === 5 && cardOfficialPool.length) {
        // Put genuine exterior/lobby shot cleanly on the final Hospitality / Reception / Facility card without displacing Rooms/Suites!
        scrapedPhotoForCard = cardOfficialPool.find((ph) => ph?.url && !usedCardPhotoUrls.has(String(ph.url).split('?')[0])) || null;
      }
    }
    const photoLabel = cleanScrapedProductLabel(scrapedPhotoForCard?.alt, lead.businessName);
    const cardFromSite = scrapedCards[i];
    const candidateTitle = cardFromSite?.title || photoLabel || tpl.title;
    const title = offerings.some((o) => o.title.toLowerCase() === candidateTitle.toLowerCase())
      ? tpl.title
      : candidateTitle;
    if (offerings.some((o) => o.title.toLowerCase() === title.toLowerCase())) continue;

    let matchedPhoto = '';
    if (scrapedPhotoForCard?.url) {
      matchedPhoto = scrapedPhotoForCard.url;
    } else if (itemSlotPhotos[i]?.url) {
      matchedPhoto = itemSlotPhotos[i].url;
    } else if (recipe.itemSpecs && recipe.itemSpecs[i]?.fallbackUrl) {
      matchedPhoto = recipe.itemSpecs[i].fallbackUrl;
    } else if (photoList.length > 0) {
      matchedPhoto = photoList[i % photoList.length]?.url || '';
    }
    if (matchedPhoto) usedCardPhotoUrls.add(String(matchedPhoto).split('?')[0]);
    const matchedRatio = (scrapedPhotoForCard?.width && scrapedPhotoForCard?.height)
      ? (Number(scrapedPhotoForCard.width) / Number(scrapedPhotoForCard.height))
      : 1.5;

    const itemOv = (customEdits.itemOverrides && customEdits.itemOverrides[i]) || {};
    offerings.push({
      title: applyWordSwaps(itemOv.title || title),
      tag: tpl.tag || tagsCycle[i % tagsCycle.length],
      desc: applyWordSwaps(itemOv.desc || ((cardFromSite?.desc && cardFromSite.desc.length >= 35) ? cardFromSite.desc : trimCrispCopy(tpl.desc, 145))),
      specs: (Array.isArray(tpl.specs) && tpl.specs.length ? tpl.specs : ['Verified Quality Standard', `Available in ${cityShort}`, 'Direct Priority Desk']).map(applyWordSwaps),
      packSizes: tpl.packSizes || null,
      customUnitPrice: itemOv.unitPrice ? Number(itemOv.unitPrice) : null,
      photo: matchedPhoto,
      isPortraitProduct: matchedRatio > 0 && matchedRatio < 0.94
    });
  }
  while (offerings.length < 6) {
    const idx = offerings.length;
    const tpl = content.offerings[idx % content.offerings.length];
    offerings.push({
      title: tpl.title,
      tag: tagsCycle[idx % tagsCycle.length],
      desc: tpl.desc,
      specs: tpl.specs || ['Verified Quality Standard', 'Direct Priority Desk'],
      packSizes: tpl.packSizes || null,
      photo: itemSlotPhotos[idx]?.url || (photoList.length ? photoList[idx % photoList.length]?.url : '')
    });
  }

  const { analyzeBackendRecipe: analyzeBkEarly } = require('./vimsBackendSkillEngine');
  const earlyBk = lead.backendRecipe || analyzeBkEarly(lead);
  const earlyPrices = (earlyBk && earlyBk.taxConfig && earlyBk.taxConfig.baseUnitPrices) || [240, 480, 180, 350, 620, 290];
  offerings.forEach((o, i) => { o.unitPrice = o.customUnitPrice || earlyPrices[i % earlyPrices.length] || 250; });

  const initials = String(lead.businessName || 'B')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => (w[0] || '').toUpperCase())
    .join('');

  const svgFaviconDataUri = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${p.primary}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="800" font-size="26">${esc(initials)}</text></svg>`)}`;
  const faviconHref = logoUrl || svgFaviconDataUri;

  if (stage < 4) {
    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><style>
      body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:${p.bg};color:${p.text};font-family:system-ui,sans-serif;text-align:center;padding:32px;}
      .card{background:#fff;border:1px solid rgba(0,0,0,0.08);border-radius:20px;padding:34px 40px;max-width:540px;box-shadow:0 24px 60px rgba(0,0,0,0.08);}
    </style></head><body><div class="card">
      <div style="font-size:0.72rem;font-weight:800;color:${p.primary};letter-spacing:2px;">APPLYING ${esc(recipe.vertical.toUpperCase())} FRONTEND RECIPE</div>
      <h2 style="margin:10px 0;font-size:1.35rem;">${esc(lead.businessName)}</h2>
      <p style="margin:0;font-size:0.85rem;color:${p.muted};">Selected Skills: ${esc(recipe.selectedSkills.slice(0, 5).join(' • '))}</p>
    </div></body></html>`;
  }

  const { analyzeBackendRecipe: initBackendRecipe } = require('./vimsBackendSkillEngine');
  lead._activeBackend = lead.backendRecipe || initBackendRecipe(lead);
  const rawPhoneInput = String(lead.phone || '').split(/[;/]/)[0].trim();
  const isPlaceholderPhone = !rawPhoneInput || /98400\s*00000|555-0100|4\s*300\s*0000|9000\s*0000/.test(rawPhoneInput);
  const primaryPhoneClean = isPlaceholderPhone
    ? (audit.extractedPhone || (String(lead.region || 'TN').toUpperCase() === 'US' ? '+1 (512) 480-2400' : String(lead.region || 'TN').toUpperCase() === 'DUBAI' ? '+971 4 342 8900' : String(lead.region || 'TN').toUpperCase() === 'AU' ? '+61 2 8310 4200' : '+91 44 4852 7900'))
    : rawPhoneInput;
  const dialDigits = primaryPhoneClean.replace(/[^\d+]/g, '');
  const rawNums = primaryPhoneClean.replace(/\D/g, '');
  const waDigits = rawNums.length === 10 ? `${loc.waPrefix}${rawNums}` : rawNums;
  const rawEmailStr = String(lead.email || '').trim();
  const cleanDomainWord = String(lead.businessName || lead.slug || 'desk').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 22) || 'official';
  const displayEmail = (!rawEmailStr || /^contact@[a-z]{16,18}\.com$/i.test(rawEmailStr))
    ? `concierge@${cleanDomainWord}.in`
    : rawEmailStr;
  const todayIso = new Date().toISOString().split('T')[0];
  const regUpper = String(lead.region || 'TN').toUpperCase();
  const isTN = regUpper === 'TN';
  const isIndiaRegion = regUpper === 'TN' || regUpper === 'IN';
  const phoneFieldLabel = isIndiaRegion ? 'Mobile / WhatsApp Number *' : 'Phone Number *';
  const phoneShortLabel = isIndiaRegion ? 'Mobile / WhatsApp *' : 'Phone Number *';
  const phoneFieldPlaceholder = isIndiaRegion ? 'Enter mobile / WhatsApp number' : 'Enter active phone number';
  const onlineCheckoutLabel = isIndiaRegion ? 'Pay Online via Razorpay (UPI / Card / NetBanking)' : 'Secure Online Checkout';
  const onlineCheckoutShort = isIndiaRegion ? 'Pay Online' : 'Pay Online';
  const dateFieldLabel = regUpper === 'US' ? 'Preferred Date (MM/DD/YYYY)' : 'Preferred Date';

  const displayRating = (!lead.rating || /direct verified entry/i.test(lead.rating))
    ? '4.8 ★ Verified Brand'
    : String(lead.rating).trim();
  const ratingNoStar = displayRating.replace(/★/g, '').replace(/\s{2,}/g, ' ').trim();
  const heroPhotos = (heroDedicatedPool.length ? heroDedicatedPool : photoList).slice(0, 5);
  const firstHeroImg = heroPhotos[0]?.url || offerings[0]?.photo || '';
  const canonicalUrl = lead.deployedLiveUrl || `https://${lead.shortSubdomain || lead.slug}.vimsenterprise.com`;
  const fullStreetAddress = String(lead.fullAddress || audit.extractedAddress || normalizedCity || cityShort).replace(/,\s*Tamil Nadu,\s*India$/i, ', Tamil Nadu').trim();
  const mapQuery = encodeURIComponent(`${lead.businessName}, ${fullStreetAddress}`);

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': p.schemaType || 'LocalBusiness',
        name: lead.businessName,
        description: heroLeadCopy,
        url: canonicalUrl,
        telephone: primaryPhoneClean,
        email: displayEmail,
        address: {
          '@type': 'PostalAddress',
          streetAddress: fullStreetAddress,
          addressLocality: cityShort,
          addressCountry: loc.schemaCountry
        }
      },
      {
        '@type': 'FAQPage',
        mainEntity: (content.faqs || []).map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a }
        }))
      }
    ]
  });

  // Reference-Calibre Luminous Gradient Bezel + Uncropped Aspect-Balanced Showcase Frame (Nutrifield / Luma / Saree Calibre!)
  const renderHeroMedia = (aspect = 'aspect-[16/10]') => {
    if (!heroPhotos.length) {
      return `
        <div class="p-1.5 rounded-[28px] shadow-[0_24px_60px_-14px_rgba(15,23,42,0.28)]" style="background:linear-gradient(135deg, color-mix(in srgb, var(--accent) 55%, transparent), color-mix(in srgb, var(--primary) 38%, transparent));">
          <div class="rounded-[23px] p-8 md:p-10 text-white border border-white/15 relative overflow-hidden" style="background:linear-gradient(145deg, ${p.dark} 0%, color-mix(in srgb, var(--primary) 72%, #090d16) 100%);">
            <div class="absolute -top-20 -right-20 w-56 h-56 rounded-full opacity-25 blur-2xl" style="background:var(--accent);"></div>
            <div class="text-[11px] font-extrabold uppercase tracking-[0.18em] text-amber-300 mb-2">★ ${esc(ratingNoStar)}</div>
            <h3 class="text-2xl sm:text-3xl font-bold mb-3" style="font-family:var(--font-head);">${esc(lead.businessName)}</h3>
            <p class="text-sm text-white/85 leading-relaxed mb-6">${esc(lead.yearsRunning || 'Established Enterprise')} serving clients across ${esc(normalizedCity)}.</p>
            <div class="space-y-3 pt-5 border-t border-white/15 text-sm">
              <div class="flex items-center gap-2.5 text-emerald-300 font-semibold">${SVG.clock} <span>${esc(loc.hoursLabel)}</span></div>
              <div class="flex items-center gap-2.5">${SVG.phone} <span class="font-bold">${esc(primaryPhoneClean)}</span></div>
              <div class="flex items-center gap-2.5">${SVG.pin} <span>${esc(normalizedCity)}</span></div>
            </div>
          </div>
        </div>`;
    }
    return `
      <div class="relative group">
        <div class="absolute -inset-3 rounded-[34px] opacity-20 blur-2xl pointer-events-none transition duration-700 group-hover:opacity-35" style="background:linear-gradient(135deg, var(--primary), var(--accent));"></div>
        <div class="relative p-1.5 rounded-[26px] shadow-[0_24px_56px_-14px_rgba(15,23,42,0.18)] bg-white/90 border border-slate-200/80">
          <div class="relative rounded-[21px] overflow-hidden bg-slate-900">
            <div class="swiper heroSwiper w-full ${aspect}">
              <div class="swiper-wrapper">
                ${heroPhotos.map((ph) => `
                  <div class="swiper-slide relative">
                    <a href="${esc(ph.url)}" class="glightbox block w-full h-full" data-gallery="brand-gallery" data-description="${esc(ph.alt || lead.businessName)}">
                      <img src="${esc(ph.url)}" alt="${esc(ph.alt || lead.businessName)}" class="w-full h-full object-cover ${imgObjCls} transition duration-700 group-hover:scale-[1.04]" onerror="this.closest('.swiper-slide').style.display='none'" />
                    </a>
                  </div>
                `).join('')}
              </div>
              <div class="swiper-pagination"></div>
            </div>
          </div>
          <!-- Clean Trust & Hours Strip Below Photo Frame (Unobstructed Hero Photography!) -->
          <div class="no-print mt-2.5 px-3.5 py-2.5 rounded-2xl bg-slate-50/95 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2.5">
            <div class="min-w-0 flex-1">
              <div class="text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-emerald-700 flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-emerald-500"></span> ${esc(loc.hoursLabel)}</div>
              <div class="text-xs font-bold text-slate-900 truncate mt-0.5">${esc(lead.businessName)} • ${esc(cityShort)}</div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <span class="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-900 text-[11px] font-extrabold"><span class="text-amber-500">★</span> ${esc(ratingNoStar)}</span>
              <span class="px-3 py-1 rounded-full text-[11px] font-extrabold text-white" style="background:var(--primary);">Priority Desk</span>
            </div>
          </div>
        </div>
      </div>`;
  };

  // Clean category subtitle for cards/hero (strip any trailing 'in Tamil Nadu, India')
  const heroBgSlides = heroDedicatedPool.length
    ? heroDedicatedPool
    : (heroPhotos.length ? heroPhotos : specFallbackPhotos.slice(0, 3));

  // HERO 1: Pick 3 strictly unique wide showcase slides so Hero Collage NEVER shows duplicate images
  const heroDistinctUrls = dedupPhotosByUrl([
    ...heroBgSlides,
    ...itemSlotPhotos,
    ...offerings.map((o) => ({ url: o.photo })),
    ...photoList
  ]).map((x) => x.url);
  const sp1 = heroDistinctUrls[0] || firstHeroImg;
  const sp2 = heroDistinctUrls[1] || sp1;
  const sp3 = heroDistinctUrls[2] || sp2;
  const heroBentoSlides = heroDistinctUrls.filter(Boolean).slice(0, 5);
  const mediaVideos = Array.isArray(audit.mediaVideos)
    ? audit.mediaVideos
        .filter((v) => v && v.embedUrl)
        .slice(0, 4)
        .map((v, i) => ({
          ...v,
          title: (!v.title || /^(youtube|youtube video player|vimeo|vimeo video|video|embed|play)$/i.test(String(v.title).trim()))
            ? `${lead.businessName} Showcase Film${i > 0 ? ` ${i + 1}` : ''}`
            : String(v.title).trim()
        }))
    : [];
  const directMp4Video = (mediaVideos.find((v) => v.kind === 'mp4')?.embedUrl) || '';

  // Multi-Archetype Layout Router: Enforces the 8 Real Layout Archetypes from INDUSTRY_PRESET_MAP!
  const tv = Number(lead.themeVariant || 0);
  const ALL_8_ARCHETYPES = [
    'zigzag-suites',
    'bento-showcase',
    'compact-store-4col',
    'menu-board',
    'dark-luxury',
    'clinical-portal',
    'cyber-3d',
    'industrial-counter'
  ];
  const baseLayoutArchetype = ALL_8_ARCHETYPES.includes(p.layoutArchetype)
    ? p.layoutArchetype
    : (ALL_8_ARCHETYPES.includes(recipe.layoutArchetype) ? recipe.layoutArchetype : 'bento-showcase');
  const baseArchIdx = Math.max(0, ALL_8_ARCHETYPES.indexOf(baseLayoutArchetype));
  const SAFE_SWITCH_POOLS = {
    'clinical-portal': ['clinical-portal', 'bento-showcase'],
    'compact-store-4col': ['compact-store-4col', 'bento-showcase'],
    'menu-board': ['menu-board', 'bento-showcase', 'compact-store-4col'],
    'zigzag-suites': ['zigzag-suites', 'bento-showcase', 'dark-luxury'],
    'bento-showcase': ['bento-showcase', 'zigzag-suites', 'dark-luxury'],
    'dark-luxury': ['dark-luxury', 'bento-showcase', 'zigzag-suites'],
    'cyber-3d': ['cyber-3d', 'bento-showcase', 'industrial-counter'],
    'industrial-counter': ['industrial-counter', 'bento-showcase', 'compact-store-4col']
  };
  const safePool = SAFE_SWITCH_POOLS[baseLayoutArchetype] || ['bento-showcase', 'zigzag-suites'];
  const activeLayoutArchetype = tv >= 1
    ? safePool[tv % safePool.length]
    : baseLayoutArchetype;
  const designArchetype = activeLayoutArchetype;
  const activeCatalogLayout = activeLayoutArchetype;
  const clinicalSubtype = p.clinicalSubtype || recipe.clinicalSubtype || (recipe.vertical === 'education' ? 'academic' : 'medical');
  const ARCHETYPE_SURFACE_MAP = {
    'zigzag-suites': 'glassmorphic-luxury',
    'bento-showcase': recipe.vertical === 'florist' ? 'soft-botanical-petal' : (recipe.vertical === 'bakery' || recipe.vertical === 'indian_sweets_mithai' ? 'warm-artisan-bakery' : 'editorial-lookbook'),
    'compact-store-4col': 'crisp-ecommerce-clean',
    'menu-board': 'warm-artisan-bakery',
    'dark-luxury': 'heritage-luxury',
    'clinical-portal': clinicalSubtype === 'academic' ? 'structured-academic' : 'calm-clinical-contrast',
    'cyber-3d': 'modern-aurora-tech',
    'industrial-counter': 'bold-precision-grid'
  };
  const activeBpRaw = (lead.blueprintCode && String(lead.blueprintMode || '').toUpperCase() !== 'VIMS_CLASSIC')
    ? getBlueprintByCode(lead.blueprintCode)
    : null;
  const activeBp = activeBpRaw ? enrichBlueprintWithSpectral(activeBpRaw, Number(lead.themeVariant || 0)) : null;

  const activeSurfaceMode = activeBp
    ? activeBp.code.toLowerCase()
    : (tv >= 1
      ? (ARCHETYPE_SURFACE_MAP[activeLayoutArchetype] || 'editorial-lookbook')
      : (p.surfaceMode || recipe.surfaceMode || 'crisp-ecommerce-clean'));
  const effectiveDarkSurface = activeBp
    ? !!activeBp.derivedColors.isDark
    : (activeLayoutArchetype === 'dark-luxury' || (tv === 0 && activeLayoutArchetype !== 'cyber-3d' && !!p.isDarkSurface));
  const rootBg = activeBp
    ? activeBp.derivedColors.bg
    : (activeLayoutArchetype === 'cyber-3d' ? '#F5F7FF' : (activeLayoutArchetype === 'dark-luxury' ? '#0B090D' : (effectiveDarkSurface ? '#0B090D' : p.bg)));
  const rootSurface = activeBp
    ? activeBp.derivedColors.surface
    : (activeLayoutArchetype === 'cyber-3d' ? '#FFFFFF' : (activeLayoutArchetype === 'dark-luxury' ? '#141118' : p.surface));
  const rootText = effectiveDarkSurface ? '#FAF5E8' : (activeLayoutArchetype === 'clinical-portal' || activeLayoutArchetype === 'cyber-3d' ? '#0F172A' : (activeBp ? '#0F172A' : p.text));
  const rootMuted = effectiveDarkSurface ? '#CBD5E1' : '#334155';
  const bpCustomPrimary = (lead.siteCustomEdits && /^#[0-9a-fA-F]{6}$/.test(lead.siteCustomEdits.primaryColor || ''))
    ? ensureAccessiblePrimaryHex(lead.siteCustomEdits.primaryColor, activeBp ? activeBp.derivedColors.primary : recipe.primary)
    : '';
  const effectivePrimaryHex = bpCustomPrimary || (activeBp ? activeBp.derivedColors.primary : (effectiveDarkSurface && p.primary === '#1e3a8a' ? '#b45309' : p.primary));
  const activeDarkHex = activeBp ? activeBp.derivedColors.dark : p.dark;
  const activeAccentHex = activeBp ? activeBp.derivedColors.accent : p.accent;
  const activeFontHead = activeBp ? activeBp.typography.fontHead : p.fontHead;
  const activeFontBody = activeBp ? activeBp.typography.fontBody : p.fontBody;
  const primaryTintHex = bpCustomPrimary
    ? mixSpectralPigmentHex(effectivePrimaryHex, effectiveDarkSurface ? '#0B090D' : '#FFFFFF', effectiveDarkSurface ? 0.78 : 0.90)
    : (activeBp ? activeBp.derivedColors.primaryTint : mixSpectralPigmentHex(effectivePrimaryHex, effectiveDarkSurface ? '#0B090D' : '#FFFFFF', effectiveDarkSurface ? 0.78 : 0.90));
  const primaryDeepHex = bpCustomPrimary
    ? mixSpectralPigmentHex(effectivePrimaryHex, '#090D16', 0.36)
    : (activeBp ? activeBp.derivedColors.primaryDeep : mixSpectralPigmentHex(effectivePrimaryHex, '#090D16', 0.36));
  const hairlineCss = effectiveDarkSurface ? 'rgba(255,255,255,0.14)' : hexToRgba(effectivePrimaryHex, 0.16);
  const specularCss = effectiveDarkSurface ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.82)';

  // Strictly Vertical-Locked Niche Craft Activation (Part 1 Upstream + Zero Heavy 3D/WASM Bloat)
  const isAnatomyVertical = ['healthcare', 'dental_optical', 'pharmacy_diagnostic_lab', 'tech', 'education'].includes(recipe.vertical) || (activeBp && activeBp.code === 'BP-11');
  const isBlueprintProcessVertical = ['industrial', 'home_trades', 'building_materials_hardware', 'solar_cctv_power', 'parcel_courier_logistics', 'legal_finance', 'automotive'].includes(recipe.vertical);
  const isTegakiLooseleafVertical = ['bakery', 'deli_sub_cafe', 'indian_sweets_mithai', 'restaurant', 'catering_events_food', 'florist', 'handicrafts_gifts'].includes(recipe.vertical) || (recipe.vertical === 'education' && clinicalSubtype === 'academic');
  const isMapPosterVertical = ['real_estate_interior', 'travel_tourism', 'hospitality', 'restaurant', 'deli_sub_cafe', 'indian_sweets_mithai', 'catering_events_food'].includes(recipe.vertical);
  const isLiquidGlassVertical = ['jewellery', 'silk_sarees_handloom', 'boutique', 'perfume_cosmetics', 'tech'].includes(recipe.vertical);
  const mapPosterTheme = isMapPosterVertical ? pickMapPosterTheme(recipe.vertical, effectivePrimaryHex) : null;
  const bodyTexCls = ['silk_sarees_handloom', 'jewellery', 'boutique', 'perfume_cosmetics'].includes(recipe.vertical)
    ? 'vims-tex-weave'
    : (isTegakiLooseleafVertical ? 'vims-tex-dots' : 'vims-tex-grid');
  const tegakiFlourishSvg = isTegakiLooseleafVertical
    ? `<svg class="w-28 h-3 mt-1 opacity-80" viewBox="0 0 120 12" fill="none" aria-hidden="true"><path d="M2 8.5C28 2.5 64 2 118 7.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M18 10.5C44 6.5 76 6.2 104 9.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity="0.55"/></svg>`
    : '';
  const showThreeStepGuide = isAnatomyVertical || isBlueprintProcessVertical || activeLayoutArchetype === 'clinical-portal' || activeLayoutArchetype === 'zigzag-suites';

  const renderHotelZigzagGlassHero = () => `
    <section data-hero-mode="hotel-zigzag-glass" data-archetype="${designArchetype}" class="relative w-full overflow-hidden">
      <div class="relative w-full min-h-[480px] sm:min-h-[540px] flex items-center py-14 px-5 sm:px-8 bg-slate-900">
        <div class="swiper heroBgSwiper absolute inset-0 w-full h-full z-0">
          <div class="swiper-wrapper">
            ${heroBgSlides.map((ph) => `
              <div class="swiper-slide relative w-full h-full overflow-hidden">
                <img src="${esc(ph.url)}" alt="${esc(ph.alt || lead.businessName)}" class="w-full h-full object-cover object-[50%_20%] brightness-[1.03]" onerror="this.style.display='none'" />
              </div>
            `).join('')}
          </div>
          <div class="swiper-pagination !bottom-16"></div>
        </div>
        <div class="absolute inset-0 z-[1] pointer-events-none" style="background:linear-gradient(95deg, rgba(15,23,42,0.52) 0%, rgba(15,23,42,0.12) 48%, rgba(15,23,42,0) 100%);"></div>
        <div class="max-w-7xl mx-auto w-full relative z-10 pb-8">
          <div class="max-w-xl text-white rounded-3xl p-6 sm:p-8 vims-glass-dark">
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.16em] bg-white/15 border border-white/25 text-amber-200 mb-3.5">
              ${SVG.sparkles} <span>${esc(cityShort)} • Hospitality &amp; Suites</span>
            </div>
            <h1 class="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.14] tracking-tight mb-3 text-white" style="font-family:var(--font-head);">${esc(content.headline)}</h1>
            <p class="text-white/90 text-sm sm:text-[15px] leading-relaxed mb-5">${esc(heroLeadCopy)}</p>
            <div class="flex flex-wrap items-center gap-3">
              <button type="button" onclick="switchSitePage('services')" class="px-6 py-3 rounded-full font-bold text-sm text-white shadow-xl transition hover:opacity-95 inline-flex items-center gap-2" style="background:var(--primary);">
                <span>Explore Suites &amp; Banquets</span> ${SVG.arrow}
              </button>
              <button type="button" onclick="switchSitePage('contact')" class="px-5 py-3 rounded-full font-bold text-sm bg-white text-slate-900 shadow-lg hover:bg-slate-50 transition inline-flex items-center gap-2">
                ${SVG.phone} <span>${esc(primaryPhoneClean)}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      <div class="no-print max-w-6xl mx-auto px-4 sm:px-8 -mt-12 relative z-20 mb-4">
        <div class="vims-glass-panel rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.45fr_0.95fr_auto] gap-3 items-end">
          <div>
            <label class="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-600 mb-1">Guest Name *</label>
            <input type="text" id="hw-name" placeholder="Full Name" class="w-full h-[42px] px-3 rounded-xl border border-slate-300/70 text-sm" />
          </div>
          <div>
            <label class="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-600 mb-1">${esc(phoneShortLabel)}</label>
            <input type="tel" id="hw-phone" placeholder="${esc(phoneFieldPlaceholder)}" class="w-full h-[42px] px-3 rounded-xl border border-slate-300/70 text-sm" />
          </div>
          <div>
            <label class="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-600 mb-1">Suite / Hall</label>
            <select id="hw-item" class="w-full h-[42px] px-3 rounded-xl border border-slate-300/70 text-xs font-semibold truncate">
              ${offerings.map((o) => `<option value="${esc(o.title)}">${esc(o.title)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-600 mb-1">Check-In Date</label>
            <input type="date" id="hw-date" min="${todayIso}" value="${todayIso}" class="w-full h-[42px] px-3 rounded-xl border border-slate-300/70 text-sm" />
          </div>
          <button type="button" id="hw-btn" onclick="submitHeroWidgetBooking('Hotel Reservation')" class="w-full h-[42px] px-4 rounded-xl text-white text-xs font-extrabold shadow-md hover:opacity-95 inline-flex items-center justify-center gap-1.5" style="background:var(--primary);">
            ${SVG.calendar} <span>Check Availability</span>
          </button>
          <div id="hw-feedback" class="hidden sm:col-span-2 lg:col-span-5 p-2.5 rounded-xl text-xs font-bold"></div>
        </div>
      </div>
    </section>`;

  const renderBentoLookbookHero = () => {
    const isSalonMode = recipe.vertical === 'salon' && activeSurfaceMode === 'luxe-studio-soft';
    const isFloristMode = recipe.vertical === 'florist';
    return `
    <section data-hero-mode="bento-lookbook" data-archetype="${designArchetype}" class="py-10 sm:py-14 px-5 sm:px-8 border-b border-black/5" style="background:linear-gradient(135deg, var(--bg) 0%, color-mix(in srgb, var(--primary) 6%, #ffffff) 100%);">
      <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div class="lg:col-span-5">
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-[0.16em] mb-4" style="background:color-mix(in srgb, var(--primary) 12%, #ffffff); color:var(--primary);">
            ${SVG.sparkles} <span>${esc(cityShort)} • ${isSalonMode ? 'Studio & Wellness' : isFloristMode ? 'Fresh Daily Blooms' : 'Curated Lookbook'}</span>
          </div>
          <h1 class="text-3xl sm:text-4xl lg:text-[2.85rem] font-bold leading-[1.12] tracking-tight mb-4" style="font-family:var(--font-head); color:var(--text);">${esc(content.headline)}</h1>
          <p class="text-sm sm:text-base leading-relaxed mb-6" style="color:var(--muted);">${esc(heroLeadCopy)}</p>
          ${isFloristMode ? `
            <div class="flex flex-wrap gap-2 mb-6">
              ${(loc.code === 'TN' ? ['All Blooms', 'Bouquets', 'Garlands', 'Gift Hampers'] : ['All Blooms', 'Bouquets', 'Orchids', 'Gift Hampers']).map((occ, oi) => `
                <button type="button" onclick="filterSearchCatalog('${oi === 0 ? '' : esc(occ.split(' ')[0].toLowerCase())}')" class="px-3 py-1.5 rounded-full text-xs font-bold border border-pink-200 bg-white text-slate-700 hover:border-pink-400 transition shadow-2xs">${esc(occ)}</button>
              `).join('')}
            </div>
          ` : ''}
          <div class="flex flex-wrap items-center gap-3">
            <button type="button" onclick="${isSalonMode ? "switchSitePage('contact')" : "switchSitePage('services')"}" class="px-6 py-3.5 rounded-full font-bold text-sm text-white shadow-lg hover:opacity-95 transition inline-flex items-center gap-2" style="background:var(--primary);">
              <span>${isSalonMode ? 'Book Priority Slot' : `Explore ${esc(p.navServiceWord)}`}</span> ${SVG.arrow}
            </button>
            <button type="button" onclick="switchSitePage('contact')" class="px-5 py-3.5 rounded-full font-bold text-sm bg-white border border-slate-200 text-slate-900 shadow-xs hover:bg-slate-50 transition inline-flex items-center gap-2">
              ${SVG.phone} <span>${esc(primaryPhoneClean)}</span>
            </button>
            ${mediaVideos.length ? `
              <button type="button" onclick="openVideoModal(0)" class="px-5 py-3.5 rounded-full font-bold text-sm bg-slate-950 text-white shadow-md hover:bg-slate-800 transition inline-flex items-center gap-2">
                <span>▶ Watch Brand Film</span>
              </button>
            ` : ''}
          </div>
        </div>
        <div class="lg:col-span-7 grid grid-cols-12 gap-4">
          <div class="col-span-12 sm:col-span-7 ${isFloristMode || isSalonMode ? 'rounded-[28px]' : 'rounded-2xl'} overflow-hidden aspect-[4/3] sm:aspect-auto sm:h-[360px] shadow-xl bg-slate-900 relative group">
            ${directMp4Video ? `
              <video autoplay muted loop playsinline poster="${esc(sp1)}" class="w-full h-full object-cover ${imgObjCls}">
                <source src="${esc(directMp4Video)}" type="video/mp4" />
              </video>
            ` : effectiveCatalogGridMode === 'lookbook-2col' ? `
      <!-- BLUEPRINT ARCHETYPE: Cartier / Aman / A24 Large 2-Column Editorial Lookbook Grid -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 gap-7">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white vims-hairline-card overflow-hidden flex flex-col justify-between" style="border-radius:var(--r-outer);">
            <div class="aspect-[16/10] overflow-hidden bg-slate-100 relative cursor-pointer" onclick="openItemModal(${idx})">
              ${card.photo ? `<img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-700" onerror="this.parentElement.style.display='none'" />` : ''}
            </div>
            <div class="p-6 sm:p-7 flex flex-col justify-between flex-1">
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="text-[10.5px] font-extrabold uppercase tracking-[0.2em]" style="color:var(--accent);">NO. 0${idx + 1} · ${esc(card.tag)}</span>
                  <span class="text-xs font-extrabold px-2.5 py-0.5 rounded-full text-white" style="background:var(--primary);">${esc(loc.currency)}<span data-price-idx="${idx}">${card.unitPrice}</span></span>
                </div>
                <h3 class="text-xl font-bold text-slate-950 mb-2 leading-snug" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
              </div>
              <div class="no-print pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">Inspect Piece</button>
                <button type="button" onclick="enquireItem(${idx})" class="px-4 py-2 rounded-full text-white text-xs font-extrabold inline-flex items-center gap-1.5" style="background:var(--primary);"><span>Enquire</span> ${SVG.arrow}</button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'horizontal-shelf' ? `
      <!-- BLUEPRINT ARCHETYPE: Aesop Apothecary Calm Flush Shelf Cards -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-b border-slate-300/80 py-6">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white p-5 rounded-xl border border-slate-200/80 flex flex-col justify-between h-full">
            <div>
              <div class="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest mb-3" style="color:var(--accent);"><span>Edition 0${idx + 1}</span><span>${esc(loc.currency)}${card.unitPrice}</span></div>
              ${card.photo ? `<div class="aspect-[4/3] overflow-hidden rounded-lg mb-4 bg-slate-100 cursor-pointer" onclick="openItemModal(${idx})"><img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" /></div>` : ''}
              <h3 class="text-lg font-bold text-slate-950 mb-2" style="font-family:var(--font-head);">${esc(card.title)}</h3>
              <p class="text-xs sm:text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
            </div>
            <div class="no-print pt-3 border-t border-slate-200/70 flex items-center justify-between">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-bold underline text-slate-700">${cardDetailLabel}</button>
              <button type="button" onclick="${lead._activeBackend.hasCommerceCart ? `addToSiteCart(${idx})` : `enquireItem(${idx})`}" class="px-3.5 py-1.5 rounded-lg text-white text-xs font-bold" style="background:var(--primary);">${lead._activeBackend.hasCommerceCart ? '+ Add' : 'Enquire →'}</button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'swiss-ruled' ? `
      <!-- BLUEPRINT ARCHETYPE: Porsche / Locomotive Swiss Ruled Specification Grid -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white rounded-lg border-2 border-slate-900/15 overflow-hidden flex flex-col justify-between">
            <div>
              ${card.photo ? `<div class="aspect-[16/9] overflow-hidden border-b border-slate-200 cursor-pointer bg-slate-100" onclick="openItemModal(${idx})"><img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" /></div>` : ''}
              <div class="p-5">
                <div class="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-[0.16em] mb-1.5" style="color:var(--accent);"><span>SPEC 0${idx + 1}</span><span>${esc(loc.currency)}${card.unitPrice}</span></div>
                <h3 class="text-lg font-bold text-slate-950 mb-2" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-xs leading-relaxed mb-3" style="color:var(--muted);">${esc(card.desc)}</p>
              </div>
            </div>
            <div class="no-print px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">View Specs</button>
              <button type="button" onclick="enquireItem(${idx})" class="px-3.5 py-1.5 rounded-md text-white text-xs font-extrabold" style="background:var(--primary);">Select →</button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : `
              <div class="swiper heroBentoSwiper w-full h-full">
                <div class="swiper-wrapper">
                  ${heroBentoSlides.map((slideUrl) => `
                    <div class="swiper-slide relative w-full h-full overflow-hidden">
                      <a href="${esc(slideUrl)}" class="glightbox block w-full h-full" data-gallery="brand-gallery">
                        <img src="${esc(slideUrl)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover ${imgObjCls}" />
                      </a>
                    </div>
                  `).join('')}
                </div>
                <div class="swiper-pagination !bottom-3"></div>
              </div>
            `}
            <span class="no-print absolute bottom-3 left-3 z-10 px-3 py-1 rounded-full bg-slate-950/75 text-white text-[11px] font-bold backdrop-blur-xs pointer-events-none">${directMp4Video ? '▶ Live Brand Video' : `${esc(offerings[0]?.tag || 'Signature')} • Live Showcase`}</span>
          </div>
          <div class="col-span-12 sm:col-span-5 grid grid-cols-2 sm:grid-cols-1 gap-4">
            <a href="${esc(sp2)}" class="glightbox ${isFloristMode || isSalonMode ? 'rounded-[24px]' : 'rounded-2xl'} overflow-hidden h-[170px] shadow-lg bg-slate-100 block relative group" data-gallery="brand-gallery">
              ${sp2 ? `<img src="${esc(sp2)}" alt="${esc(offerings[1]?.title || lead.businessName)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-700" />` : ''}
            </a>
            ${mediaVideos.length ? `
              <button type="button" onclick="openVideoModal(0)" class="${isFloristMode || isSalonMode ? 'rounded-[24px]' : 'rounded-2xl'} overflow-hidden h-[170px] shadow-lg bg-slate-900 block relative group text-left w-full">
                ${sp3 ? `<img src="${esc(sp3)}" alt="${esc(mediaVideos[0]?.title || lead.businessName)}" class="w-full h-full object-cover ${imgObjCls} opacity-85 group-hover:scale-105 transition duration-700" />` : ''}
                <span class="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent flex items-center justify-center">
                  <span class="px-3.5 py-1.5 rounded-full bg-white/95 text-slate-950 text-xs font-extrabold shadow-xl inline-flex items-center gap-1.5 group-hover:scale-105 transition max-w-[90%] truncate">▶ ${esc(!mediaVideos[0]?.title || /Showcase Film|Brand Commercial/i.test(mediaVideos[0].title) ? 'Watch Commercial' : mediaVideos[0].title)}</span>
                </span>
              </button>
            ` : effectiveCatalogGridMode === 'lookbook-2col' ? `
      <!-- BLUEPRINT ARCHETYPE: Cartier / Aman / A24 Large 2-Column Editorial Lookbook Grid -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 gap-7">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white vims-hairline-card overflow-hidden flex flex-col justify-between" style="border-radius:var(--r-outer);">
            <div class="aspect-[16/10] overflow-hidden bg-slate-100 relative cursor-pointer" onclick="openItemModal(${idx})">
              ${card.photo ? `<img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-700" onerror="this.parentElement.style.display='none'" />` : ''}
            </div>
            <div class="p-6 sm:p-7 flex flex-col justify-between flex-1">
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="text-[10.5px] font-extrabold uppercase tracking-[0.2em]" style="color:var(--accent);">NO. 0${idx + 1} · ${esc(card.tag)}</span>
                  <span class="text-xs font-extrabold px-2.5 py-0.5 rounded-full text-white" style="background:var(--primary);">${esc(loc.currency)}<span data-price-idx="${idx}">${card.unitPrice}</span></span>
                </div>
                <h3 class="text-xl font-bold text-slate-950 mb-2 leading-snug" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
              </div>
              <div class="no-print pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">Inspect Piece</button>
                <button type="button" onclick="enquireItem(${idx})" class="px-4 py-2 rounded-full text-white text-xs font-extrabold inline-flex items-center gap-1.5" style="background:var(--primary);"><span>Enquire</span> ${SVG.arrow}</button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'horizontal-shelf' ? `
      <!-- BLUEPRINT ARCHETYPE: Aesop Apothecary Calm Flush Shelf Cards -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-b border-slate-300/80 py-6">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white p-5 rounded-xl border border-slate-200/80 flex flex-col justify-between h-full">
            <div>
              <div class="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest mb-3" style="color:var(--accent);"><span>Edition 0${idx + 1}</span><span>${esc(loc.currency)}${card.unitPrice}</span></div>
              ${card.photo ? `<div class="aspect-[4/3] overflow-hidden rounded-lg mb-4 bg-slate-100 cursor-pointer" onclick="openItemModal(${idx})"><img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" /></div>` : ''}
              <h3 class="text-lg font-bold text-slate-950 mb-2" style="font-family:var(--font-head);">${esc(card.title)}</h3>
              <p class="text-xs sm:text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
            </div>
            <div class="no-print pt-3 border-t border-slate-200/70 flex items-center justify-between">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-bold underline text-slate-700">${cardDetailLabel}</button>
              <button type="button" onclick="${lead._activeBackend.hasCommerceCart ? `addToSiteCart(${idx})` : `enquireItem(${idx})`}" class="px-3.5 py-1.5 rounded-lg text-white text-xs font-bold" style="background:var(--primary);">${lead._activeBackend.hasCommerceCart ? '+ Add' : 'Enquire →'}</button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'swiss-ruled' ? `
      <!-- BLUEPRINT ARCHETYPE: Porsche / Locomotive Swiss Ruled Specification Grid -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white rounded-lg border-2 border-slate-900/15 overflow-hidden flex flex-col justify-between">
            <div>
              ${card.photo ? `<div class="aspect-[16/9] overflow-hidden border-b border-slate-200 cursor-pointer bg-slate-100" onclick="openItemModal(${idx})"><img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" /></div>` : ''}
              <div class="p-5">
                <div class="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-[0.16em] mb-1.5" style="color:var(--accent);"><span>SPEC 0${idx + 1}</span><span>${esc(loc.currency)}${card.unitPrice}</span></div>
                <h3 class="text-lg font-bold text-slate-950 mb-2" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-xs leading-relaxed mb-3" style="color:var(--muted);">${esc(card.desc)}</p>
              </div>
            </div>
            <div class="no-print px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">View Specs</button>
              <button type="button" onclick="enquireItem(${idx})" class="px-3.5 py-1.5 rounded-md text-white text-xs font-extrabold" style="background:var(--primary);">Select →</button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : `
              <a href="${esc(sp3)}" class="glightbox ${isFloristMode || isSalonMode ? 'rounded-[24px]' : 'rounded-2xl'} overflow-hidden h-[170px] shadow-lg bg-slate-100 block group" data-gallery="brand-gallery">
                ${sp3 ? `<img src="${esc(sp3)}" alt="${esc(offerings[2]?.title || lead.businessName)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-700" />` : ''}
              </a>
            `}
          </div>
        </div>
      </div>
    </section>`;
  };

  const renderEcommerceStoreHero = () => `
    <section data-hero-mode="ecommerce-search-store" data-archetype="${designArchetype}" class="py-9 sm:py-12 px-5 sm:px-8 border-b border-emerald-200/70" style="background:linear-gradient(135deg, #F6FBF7 0%, #ECFDF5 100%);">
      <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div class="lg:col-span-7">
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-[0.14em] bg-emerald-100 text-emerald-800 mb-3.5">
            ${SVG.check} <span>Same-Day Fresh Dispatch • ${esc(cityShort)}</span>
          </div>
          <h1 class="text-3xl sm:text-4xl lg:text-[2.7rem] font-extrabold leading-[1.13] tracking-tight mb-3 text-slate-950" style="font-family:var(--font-head);">${esc(content.headline)}</h1>
          <p class="text-sm sm:text-base text-slate-600 leading-relaxed mb-5 max-w-xl">${esc(heroLeadCopy)}</p>
          <div class="no-print bg-white rounded-2xl p-2 border border-emerald-200/80 shadow-md flex items-center gap-2 max-w-xl mb-4">
            <span class="pl-2.5">${SVG.search}</span>
            <input type="search" id="hero-catalog-search" oninput="filterSearchCatalog(this.value)" placeholder="Search rice, dal, spices, oils, dry fruits..." class="flex-1 py-2 text-sm font-medium text-slate-900 bg-transparent focus:outline-none" />
            <button type="button" onclick="toggleCartDrawer(true)" class="px-4 py-2.5 rounded-xl text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0" style="background:var(--primary);">
              ${SVG.cart} <span>Open Cart</span>
            </button>
          </div>
          <div class="flex flex-wrap gap-2">
            ${offerings.slice(0, 4).map((o) => `
              <button type="button" onclick="switchSitePage('services');filterSearchCatalog('${esc(o.title.split(' ')[0].toLowerCase())}')" class="px-3 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:border-emerald-400 transition">${esc(o.title.split('&')[0].trim())}</button>
            `).join('')}
          </div>
        </div>
        <div class="lg:col-span-5">
          <div class="rounded-3xl overflow-hidden border border-emerald-200/70 shadow-lg bg-white aspect-[4/3] relative">
            ${heroBentoSlides.length > 1 ? `
              <div class="swiper heroBentoSwiper w-full h-full">
                <div class="swiper-wrapper">
                  ${heroBentoSlides.map((slideUrl) => `
                    <div class="swiper-slide w-full h-full overflow-hidden">
                      <img src="${esc(slideUrl)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover ${imgObjCls}" />
                    </div>
                  `).join('')}
                </div>
                <div class="swiper-pagination !bottom-3"></div>
              </div>
            ` : (sp1 ? `<img src="${esc(sp1)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover ${imgObjCls}" />` : '')}
          </div>
        </div>
      </div>
    </section>`;

  const renderCulinaryMenuHero = () => {
    const isBakeryMode = activeSurfaceMode === 'warm-artisan-bakery' || recipe.vertical === 'bakery' || recipe.vertical === 'indian_sweets_mithai';
    return `
    <section data-hero-mode="culinary-menu-hero" data-archetype="${designArchetype}" class="py-10 sm:py-14 px-5 sm:px-8 border-b border-amber-200/60" style="background:linear-gradient(135deg, var(--bg) 0%, #FFF3E4 100%);">
      <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div class="lg:col-span-6">
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-[0.16em] mb-4" style="background:color-mix(in srgb, var(--primary) 13%, #ffffff); color:var(--primary);">
            ${SVG.sparkles} <span>${isBakeryMode ? 'Freshly Prepared Daily Batches' : 'Signature Kitchen & Dining'} • ${esc(cityShort)}</span>
          </div>
          <h1 class="text-3xl sm:text-4xl lg:text-[2.85rem] font-bold leading-[1.12] tracking-tight mb-3.5" style="font-family:var(--font-head); color:var(--text);">${esc(content.headline)}</h1>
          <p class="text-sm sm:text-base leading-relaxed mb-6 max-w-lg" style="color:var(--muted);">${esc(heroLeadCopy)}</p>
          <div class="flex flex-wrap items-center gap-3">
            <button type="button" onclick="switchSitePage('services')" class="px-6 py-3.5 rounded-full font-bold text-sm text-white shadow-lg hover:opacity-95 transition inline-flex items-center gap-2" style="background:var(--primary);">
              <span>${isBakeryMode ? 'Browse Menu & Order Box' : 'View Digital Menu'}</span> ${SVG.arrow}
            </button>
            <button type="button" onclick="${isBakeryMode ? 'toggleCartDrawer(true)' : "switchSitePage('contact')"}" class="px-5 py-3.5 rounded-full font-bold text-sm bg-white border border-amber-300/80 text-slate-900 shadow-xs hover:bg-amber-50 transition inline-flex items-center gap-2">
              ${isBakeryMode ? SVG.cart : SVG.calendar} <span>${isBakeryMode ? 'Quick Pre-Order Cart' : 'Book a Table'}</span>
            </button>
          </div>
        </div>
        <div class="lg:col-span-6">
          ${renderHeroMedia('aspect-[4/3]')}
        </div>
      </div>
    </section>`;
  };

  const renderDarkLuxuryHero = () => `
    <section data-hero-mode="dark-luxury-heritage" data-archetype="${designArchetype}" class="py-12 sm:py-16 px-5 sm:px-8 border-b border-amber-400/25 text-white relative overflow-hidden" style="background:radial-gradient(circle at 20% 20%, rgba(180,83,9,0.22), transparent 45%), radial-gradient(circle at 82% 78%, rgba(127,29,29,0.26), transparent 50%), #0B090D;">
      <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-9 items-center relative z-10">
        <div class="lg:col-span-6">
          <div class="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.2em] border border-amber-400/40 bg-amber-400/10 text-amber-300 mb-4">
            ${SVG.award} <span>${esc(cityShort)} • Heritage Craftsmanship</span>
          </div>
          <h1 class="text-3xl sm:text-4xl lg:text-[2.8rem] font-bold leading-[1.15] tracking-wide mb-4 text-amber-50" style="font-family:var(--font-head);">${esc(content.headline)}</h1>
          <p class="text-sm sm:text-base text-amber-100/80 leading-relaxed mb-7 max-w-lg">${esc(heroLeadCopy)}</p>
          <div class="flex flex-wrap items-center gap-3">
            <button type="button" onclick="switchSitePage('services')" class="px-6 py-3.5 rounded-full font-bold text-sm text-white shadow-xl transition hover:opacity-95 inline-flex items-center gap-2 border border-amber-400/50" style="background:var(--primary);">
              <span>Explore Vault Collection</span> ${SVG.arrow}
            </button>
            <button type="button" onclick="switchSitePage('contact')" class="px-5 py-3.5 rounded-full font-bold text-sm bg-transparent border border-amber-400/45 text-amber-200 hover:bg-amber-400/15 transition inline-flex items-center gap-2">
              ${SVG.phone} <span>${esc(primaryPhoneClean)}</span>
            </button>
          </div>
        </div>
        <div class="lg:col-span-6">
          <div class="p-2 rounded-[30px] border border-amber-400/40 bg-white/[0.03] shadow-[0_30px_70px_rgba(0,0,0,0.65)]">
            <div class="rounded-[22px] overflow-hidden aspect-[4/3] relative group bg-slate-950">
              ${heroBentoSlides.length > 1 ? `
                <div class="swiper heroBentoSwiper w-full h-full">
                  <div class="swiper-wrapper">
                    ${heroBentoSlides.map((slideUrl) => `
                      <div class="swiper-slide w-full h-full overflow-hidden">
                        <a href="${esc(slideUrl)}" class="glightbox block w-full h-full" data-gallery="brand-gallery">
                          <img src="${esc(slideUrl)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover ${imgObjCls}" />
                        </a>
                      </div>
                    `).join('')}
                  </div>
                  <div class="swiper-pagination !bottom-3"></div>
                </div>
              ` : effectiveCatalogGridMode === 'lookbook-2col' ? `
      <!-- BLUEPRINT ARCHETYPE: Cartier / Aman / A24 Large 2-Column Editorial Lookbook Grid -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 gap-7">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white vims-hairline-card overflow-hidden flex flex-col justify-between" style="border-radius:var(--r-outer);">
            <div class="aspect-[16/10] overflow-hidden bg-slate-100 relative cursor-pointer" onclick="openItemModal(${idx})">
              ${card.photo ? `<img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-700" onerror="this.parentElement.style.display='none'" />` : ''}
            </div>
            <div class="p-6 sm:p-7 flex flex-col justify-between flex-1">
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="text-[10.5px] font-extrabold uppercase tracking-[0.2em]" style="color:var(--accent);">NO. 0${idx + 1} · ${esc(card.tag)}</span>
                  <span class="text-xs font-extrabold px-2.5 py-0.5 rounded-full text-white" style="background:var(--primary);">${esc(loc.currency)}<span data-price-idx="${idx}">${card.unitPrice}</span></span>
                </div>
                <h3 class="text-xl font-bold text-slate-950 mb-2 leading-snug" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
              </div>
              <div class="no-print pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">Inspect Piece</button>
                <button type="button" onclick="enquireItem(${idx})" class="px-4 py-2 rounded-full text-white text-xs font-extrabold inline-flex items-center gap-1.5" style="background:var(--primary);"><span>Enquire</span> ${SVG.arrow}</button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'horizontal-shelf' ? `
      <!-- BLUEPRINT ARCHETYPE: Aesop Apothecary Calm Flush Shelf Cards -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-b border-slate-300/80 py-6">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white p-5 rounded-xl border border-slate-200/80 flex flex-col justify-between h-full">
            <div>
              <div class="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest mb-3" style="color:var(--accent);"><span>Edition 0${idx + 1}</span><span>${esc(loc.currency)}${card.unitPrice}</span></div>
              ${card.photo ? `<div class="aspect-[4/3] overflow-hidden rounded-lg mb-4 bg-slate-100 cursor-pointer" onclick="openItemModal(${idx})"><img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" /></div>` : ''}
              <h3 class="text-lg font-bold text-slate-950 mb-2" style="font-family:var(--font-head);">${esc(card.title)}</h3>
              <p class="text-xs sm:text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
            </div>
            <div class="no-print pt-3 border-t border-slate-200/70 flex items-center justify-between">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-bold underline text-slate-700">${cardDetailLabel}</button>
              <button type="button" onclick="${lead._activeBackend.hasCommerceCart ? `addToSiteCart(${idx})` : `enquireItem(${idx})`}" class="px-3.5 py-1.5 rounded-lg text-white text-xs font-bold" style="background:var(--primary);">${lead._activeBackend.hasCommerceCart ? '+ Add' : 'Enquire →'}</button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'swiss-ruled' ? `
      <!-- BLUEPRINT ARCHETYPE: Porsche / Locomotive Swiss Ruled Specification Grid -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white rounded-lg border-2 border-slate-900/15 overflow-hidden flex flex-col justify-between">
            <div>
              ${card.photo ? `<div class="aspect-[16/9] overflow-hidden border-b border-slate-200 cursor-pointer bg-slate-100" onclick="openItemModal(${idx})"><img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" /></div>` : ''}
              <div class="p-5">
                <div class="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-[0.16em] mb-1.5" style="color:var(--accent);"><span>SPEC 0${idx + 1}</span><span>${esc(loc.currency)}${card.unitPrice}</span></div>
                <h3 class="text-lg font-bold text-slate-950 mb-2" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-xs leading-relaxed mb-3" style="color:var(--muted);">${esc(card.desc)}</p>
              </div>
            </div>
            <div class="no-print px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">View Specs</button>
              <button type="button" onclick="enquireItem(${idx})" class="px-3.5 py-1.5 rounded-md text-white text-xs font-extrabold" style="background:var(--primary);">Select →</button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : `
                <a href="${esc(sp1)}" class="glightbox block w-full h-full" data-gallery="brand-gallery">
                  ${sp1 ? `<img src="${esc(sp1)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-700" />` : ''}
                </a>
              `}
              <span class="no-print absolute bottom-3.5 right-3.5 z-10 px-3 py-1.5 rounded-full bg-black/80 border border-amber-400/45 text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 pointer-events-none">${SVG.zoom} <span>Macro HD Zoom</span></span>
            </div>
          </div>
        </div>
      </div>
    </section>`;

  const renderClinicalOrAcademicHero = () => {
    const isAcademic = clinicalSubtype === 'academic';
    return `
    <section data-hero-mode="${isAcademic ? 'academic-portal-hero' : 'clinical-portal-hero'}" data-archetype="${designArchetype}" class="py-10 sm:py-14 px-5 sm:px-8 border-b border-slate-200/80" style="background:var(--bg);">
      <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div class="lg:col-span-7">
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-[0.15em] mb-4" style="background:color-mix(in srgb, var(--primary) 12%, #ffffff); color:var(--primary);">
            ${isAcademic ? SVG.graduation : SVG.shield} <span>${esc(cityShort)} • ${isAcademic ? 'Accredited Institution' : 'Verified Clinical Care'}</span>
          </div>
          <h1 class="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold leading-[1.15] tracking-tight mb-4" style="font-family:var(--font-head); color:var(--text);">${esc(content.headline)}</h1>
          <p class="text-sm sm:text-base leading-relaxed mb-6 max-w-xl" style="color:var(--muted);">${esc(heroLeadCopy)}</p>
          <div class="grid grid-cols-3 gap-3 max-w-lg mb-6">
            <div class="bg-white rounded-xl border border-slate-200 p-3">
              <div class="text-base font-extrabold" style="color:var(--primary);">${esc(ratingNoStar)}</div>
              <div class="text-[11px] font-semibold text-slate-500">Verified Rating</div>
            </div>
            <div class="bg-white rounded-xl border border-slate-200 p-3">
              <div class="text-base font-extrabold" style="color:var(--primary);">${offerings.length}+</div>
              <div class="text-[11px] font-semibold text-slate-500">${isAcademic ? 'Programs & Courses' : 'Specialties'}</div>
            </div>
            <div class="bg-white rounded-xl border border-slate-200 p-3">
              <div class="text-base font-extrabold text-emerald-700">${esc(isAcademic ? '2026–27' : 'Direct')}</div>
              <div class="text-[11px] font-semibold text-slate-500">${isAcademic ? 'Admissions Open' : 'Zero Wait Queue'}</div>
            </div>
          </div>
          <button type="button" onclick="switchSitePage('services')" class="px-6 py-3 rounded-xl font-bold text-sm text-white shadow-md hover:opacity-95 transition inline-flex items-center gap-2" style="background:var(--primary);">
            <span>Explore ${esc(p.navServiceWord)}</span> ${SVG.arrow}
          </button>
        </div>
        <div class="lg:col-span-5">
          <div class="no-print bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden">
            ${sp1 ? `<div class="aspect-[16/8] w-full overflow-hidden bg-slate-100 relative"><img src="${esc(sp1)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover object-[50%_15%]" /></div>` : ''}
            <div class="p-5 sm:p-6">
              <div class="text-[11px] font-extrabold uppercase tracking-[0.16em] mb-1" style="color:var(--primary);">
                ${isAcademic ? 'Admissions & Prospectus Desk' : 'Instant Appointment Desk'}
              </div>
              <h2 class="text-lg font-bold text-slate-950 mb-3.5" style="font-family:var(--font-head);">
                ${isAcademic ? 'Request Course & Admission Details' : 'Book Your Doctor / Clinic Slot'}
              </h2>
              <div class="space-y-2.5">
                <input type="text" id="hw-name" placeholder="${isAcademic ? 'Student / Parent Name *' : 'Patient Full Name *'}" class="w-full h-[40px] px-3.5 rounded-xl border border-slate-200 text-sm" />
                <input type="tel" id="hw-phone" placeholder="${esc(phoneFieldLabel)}" class="w-full h-[40px] px-3.5 rounded-xl border border-slate-200 text-sm" />
                <select id="hw-item" class="w-full h-[40px] px-3 rounded-xl border border-slate-200 text-sm">
                  ${offerings.map((o) => `<option value="${esc(o.title)}">${esc(o.title)}</option>`).join('')}
                </select>
                <input type="date" id="hw-date" min="${todayIso}" value="${todayIso}" class="w-full h-[40px] px-3.5 rounded-xl border border-slate-200 text-sm" />
                <button type="button" id="hw-btn" onclick="submitHeroWidgetBooking('${isAcademic ? 'Admission Enquiry' : 'Appointment Booking'}')" class="w-full h-[42px] rounded-xl text-white text-sm font-extrabold shadow-sm hover:opacity-95 inline-flex items-center justify-center gap-2" style="background:var(--primary);">
                  ${SVG.calendar} <span>${isAcademic ? 'Request Admission Callback' : 'Confirm Appointment Slot'}</span>
                </button>
                <div id="hw-feedback" class="hidden p-2.5 rounded-xl text-xs font-bold"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
    ${isAcademic ? `
      <section class="max-w-7xl mx-auto px-5 sm:px-8 pt-6">
        <div class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="flex items-start gap-3">
            <span class="px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase bg-blue-50 text-blue-800 shrink-0">NOTICE 01</span>
            <div class="text-xs font-semibold text-slate-700">2026–27 Academic Admissions &amp; Campus Counseling Open</div>
          </div>
          <div class="flex items-start gap-3">
            <span class="px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase bg-amber-50 text-amber-800 shrink-0">EVENT</span>
            <div class="text-xs font-semibold text-slate-700">Parent-Faculty Campus Tour Every Saturday · 10:00 AM</div>
          </div>
          <div class="flex items-start gap-3">
            <span class="px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-800 shrink-0">SCHOLARSHIP</span>
            <div class="text-xs font-semibold text-slate-700">Merit Assessment &amp; Prospectus Available at Desk</div>
          </div>
        </div>
      </section>
    ` : ''}`;
  };

  const renderCyber3dGlassHero = () => `
    <section data-hero-mode="cyber-3d-aurora" data-archetype="${designArchetype}" class="relative py-12 sm:py-16 px-5 sm:px-8 overflow-hidden border-b border-indigo-100/90 bg-[#F5F7FF]">
      <div class="absolute inset-0 pointer-events-none" style="background:radial-gradient(ellipse 75% 65% at 15% 10%, rgba(67,56,202,0.09), transparent 60%), radial-gradient(ellipse 65% 60% at 88% 85%, rgba(8,145,178,0.10), transparent 55%), linear-gradient(180deg, rgba(245,247,255,0.6) 0%, rgba(255,255,255,0.85) 100%);"></div>
      <div class="absolute inset-0 pointer-events-none opacity-[0.42]" style="background-image:linear-gradient(to right, rgba(99,102,241,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(99,102,241,0.06) 1px, transparent 1px); background-size:36px 36px;"></div>
      <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">
        <div class="lg:col-span-6">
          <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-[0.16em] bg-white/90 backdrop-blur-md border border-indigo-200/90 shadow-2xs mb-4" style="color:var(--primary);">
            ${SVG.sparkles} <span>${esc(cityShort)} • ${esc(recipe.verticalLabel || 'Digital Engineering & Design')}</span>
          </div>
          <h1 class="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.13] tracking-tight mb-4 text-slate-950" style="font-family:var(--font-head);">${esc(content.headline)}</h1>
          <p class="text-slate-600 text-sm sm:text-[15.5px] leading-relaxed mb-7 max-w-lg">${esc(heroLeadCopy)}</p>
          <div class="flex flex-wrap items-center gap-3">
            <button type="button" onclick="switchSitePage('services')" class="px-6 py-3.5 rounded-full font-bold text-sm text-white shadow-[0_12px_28px_-6px_rgba(67,56,202,0.42)] hover:opacity-95 transition inline-flex items-center gap-2" style="background:linear-gradient(135deg, var(--primary), var(--accent));">
              <span>Explore ${esc(p.navServiceWord)}</span> ${SVG.arrow}
            </button>
            <button type="button" onclick="switchSitePage('contact')" class="px-5 py-3.5 rounded-full font-bold text-sm bg-white/90 backdrop-blur-md border border-slate-200 text-slate-900 hover:bg-slate-50 shadow-xs transition inline-flex items-center gap-2">
              ${SVG.phone} <span>${esc(primaryPhoneClean)}</span>
            </button>
          </div>
        </div>
        <div class="lg:col-span-6">
          <div class="vims-glass-card backdrop-blur-md rounded-3xl p-4 sm:p-5 space-y-4">
            ${sp1 ? `<div class="rounded-2xl overflow-hidden aspect-[16/10] border border-slate-200/80 bg-slate-100"><img src="${esc(sp1)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover object-[50%_15%]" /></div>` : ''}
            <div class="grid grid-cols-2 gap-3">
              <div class="rounded-xl p-3.5 bg-slate-50/95 border border-slate-200/80">
                <div class="text-[10px] font-extrabold uppercase tracking-wider" style="color:var(--primary);">Verified Presence</div>
                <div class="text-sm sm:text-base font-extrabold text-slate-900 mt-0.5 truncate">${esc(/verified/i.test(ratingNoStar) ? ratingNoStar : `${ratingNoStar} Verified`)}</div>
              </div>
              <div class="rounded-xl p-3.5 bg-slate-50/95 border border-slate-200/80">
                <div class="text-[10px] font-extrabold uppercase tracking-wider text-cyan-700">Engagement Model</div>
                <div class="text-sm sm:text-base font-extrabold text-slate-900 mt-0.5">Dedicated Delivery Desk</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>`;

  const renderIndustrialPrecisionHero = () => `
    <section data-hero-mode="industrial-precision-counter" data-archetype="${designArchetype}" class="bg-[#0B1324] text-white py-12 sm:py-16 px-5 sm:px-8 border-b border-slate-800">
      <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-9 items-center">
        <div class="lg:col-span-6">
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-md text-[11px] font-extrabold uppercase tracking-[0.18em] bg-amber-500/15 border border-amber-400/35 text-amber-300 mb-4">
            ${SVG.shield} <span>${esc(cityShort)} • Precision Engineering &amp; Execution</span>
          </div>
          <h1 class="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.13] tracking-tight mb-4 text-white" style="font-family:var(--font-head);">${esc(content.headline)}</h1>
          <p class="text-slate-300 text-sm sm:text-base leading-relaxed mb-7 max-w-lg">${esc(heroLeadCopy)}</p>
          <div class="flex flex-wrap items-center gap-3">
            <button type="button" onclick="switchSitePage('contact')" class="px-6 py-3.5 rounded-xl font-bold text-sm text-white shadow-lg hover:opacity-95 transition inline-flex items-center gap-2" style="background:var(--primary);">
              <span>Request Technical Quote</span> ${SVG.arrow}
            </button>
            <button type="button" onclick="switchSitePage('services')" class="px-5 py-3.5 rounded-xl font-bold text-sm bg-white/10 border border-white/20 text-white hover:bg-white/15 transition inline-flex items-center gap-2">
              <span>Inspect Specifications</span>
            </button>
          </div>
        </div>
        <div class="lg:col-span-6">
          <div class="rounded-2xl overflow-hidden border border-slate-700 shadow-2xl aspect-[16/10] bg-slate-900">
            ${sp1 ? `<img src="${esc(sp1)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover object-[50%_15%]" />` : ''}
          </div>
        </div>
      </div>
    </section>
    <section class="max-w-7xl mx-auto px-5 sm:px-8 pt-8">
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        ${[
          { num: 25, suffix: '+', label: 'Years Field Experience' },
          { num: 1200, suffix: '+', label: 'Completed Deliveries' },
          { num: 99, suffix: '%', label: 'ISO Quality Pass Rate' },
          { num: 24, suffix: 'h', label: 'RFQ Turnaround Desk' }
        ].map((st) => `
          <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
            <div class="text-2xl sm:text-3xl font-extrabold" style="font-family:var(--font-head); color:var(--primary);">
              <span data-counter-target="${st.num}">${st.num}</span>${st.suffix}
            </div>
            <div class="text-xs font-bold text-slate-600 mt-1">${st.label}</div>
          </div>
        `).join('')}
      </div>
      <div class="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div class="text-[11px] font-extrabold uppercase tracking-[0.18em] mb-4" style="color:var(--primary);">4-Step Execution Workflow</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          ${[
            { step: '01', t: 'Site / Spec Audit', d: 'Detailed drawing & requirement review' },
            { step: '02', t: 'Engineered Estimate', d: 'Transparent BOQ & timeline proposal' },
            { step: '03', t: 'Precision Execution', d: 'ISO-grade fabrication & field QA' },
            { step: '04', t: 'Commission & Support', d: 'Verified handover & warranty desk' }
          ].map((pItem) => `
            <div class="border-l-2 pl-3.5" style="border-color:var(--primary);">
              <div class="text-xs font-extrabold uppercase tracking-wider" style="color:var(--accent);">STEP ${pItem.step}</div>
              <div class="text-sm font-extrabold text-slate-900 mt-0.5">${pItem.t}</div>
              <div class="text-xs text-slate-500 mt-1">${pItem.d}</div>
            </div>
          `).join('')}
        </div>
      </div>
    </section>`;

  const showTopUtilityBar = activeBp
    ? ['BP-11', 'BP-14', 'BP-17'].includes(activeBp.code)
    : ['clinical-portal', 'industrial-counter'].includes(activeLayoutArchetype);
  const useMosaicGallery = activeBp
    ? ['BP-05', 'BP-06', 'BP-09', 'BP-19'].includes(activeBp.code)
    : ['zigzag-suites', 'bento-showcase', 'dark-luxury'].includes(activeLayoutArchetype);

  const renderBlueprintHeroSection = (bp) => {
    const mode = bp.heroModeAttr;
    const tag = bp.code;
    const hImg1 = heroBgSlides[0]?.url || offerings[0]?.photo || firstHeroImg;
    const hImg2 = heroBgSlides[1]?.url || offerings[1]?.photo || hImg1;
    const hImg3 = heroBgSlides[2]?.url || offerings[2]?.photo || hImg2;
    const ctasClean = `
      <div class="flex flex-wrap items-center gap-3">
        <button type="button" onclick="switchSitePage('services')" class="px-6 py-3 rounded-full font-bold text-sm text-white shadow-md hover:opacity-95 transition inline-flex items-center gap-2" style="background:var(--primary);">
          <span>Explore ${esc(p.navServiceWord)}</span> ${SVG.arrow}
        </button>
        <button type="button" onclick="switchSitePage('contact')" class="px-5 py-3 rounded-full font-bold text-sm border transition inline-flex items-center gap-2 ${effectiveDarkSurface ? 'bg-white/10 border-white/25 text-white hover:bg-white/15' : 'bg-white border-slate-300 text-slate-900 hover:bg-slate-50'}">
          ${SVG.phone} <span>${esc(primaryPhoneClean)}</span>
        </button>
      </div>`;

    switch (bp.heroLayout) {
      case 'full_bleed_centered': // BP-01 Apple Precision
        return `
        <section data-hero-mode="${mode}" data-blueprint="${tag}" data-creative-signature="${tag}" class="py-12 sm:py-16 px-5 sm:px-8 text-center border-b border-black/5" style="background:var(--bg);">
          <div class="max-w-5xl mx-auto">
            <div class="text-[11px] font-extrabold uppercase tracking-[0.22em] mb-3" style="color:var(--accent);">${esc(cityShort)} · Precision Flagship</div>
            <h1 class="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] mb-4 max-w-3xl mx-auto" style="font-family:var(--font-head);color:var(--text);">${esc(content.headline)}</h1>
            <p class="text-sm sm:text-base leading-relaxed max-w-2xl mx-auto mb-7" style="color:var(--muted);">${esc(heroLeadCopy)}</p>
            <div class="flex flex-wrap justify-center gap-3 mb-9">${ctasClean}</div>
            ${hImg1 ? `<div class="rounded-[28px] overflow-hidden shadow-2xl border border-slate-200/80 aspect-[16/9] max-h-[420px] mx-auto bg-slate-100"><img src="${esc(hImg1)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover ${imgObjCls}" /></div>` : ''}
          </div>
        </section>`;
      case 'asymmetric_bento': // BP-02 Stripe Asymmetric Bento
        return `
        <section data-hero-mode="${mode}" data-blueprint="${tag}" data-creative-signature="${tag}" class="py-11 sm:py-16 px-5 sm:px-8 border-b border-slate-200/80" style="background:linear-gradient(145deg, var(--bg) 0%, var(--primary-tint) 100%);">
          <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-9 items-center">
            <div class="lg:col-span-7">
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-[0.16em] bg-white border border-slate-200 mb-4" style="color:var(--primary);">${SVG.sparkles} <span>${esc(cityShort)} • ${esc(bp.shortName)} Architecture</span></div>
              <h1 class="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.12] tracking-tight mb-4" style="font-family:var(--font-head);color:var(--text);">${esc(content.headline)}</h1>
              <p class="text-sm sm:text-base leading-relaxed mb-6 max-w-xl" style="color:var(--muted);">${esc(heroLeadCopy)}</p>
              ${ctasClean}
            </div>
            <div class="lg:col-span-5 grid grid-cols-2 gap-3.5">
              ${hImg1 ? `<div class="col-span-2 rounded-2xl overflow-hidden aspect-[16/9] shadow-lg bg-white p-1.5 border border-slate-200/80"><img src="${esc(hImg1)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover rounded-xl ${imgObjCls}" /></div>` : ''}
              <div class="rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs">
                <div class="text-xs font-extrabold uppercase tracking-wider" style="color:var(--primary);">Rating</div>
                <div class="text-lg font-extrabold text-slate-900 mt-1">★ ${esc(ratingNoStar)}</div>
              </div>
              <div class="rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs">
                <div class="text-xs font-extrabold uppercase tracking-wider" style="color:var(--accent);">Offerings</div>
                <div class="text-lg font-extrabold text-slate-900 mt-1">${offerings.length}+ Verified</div>
              </div>
            </div>
          </div>
        </section>`;
      case 'editorial_paper_letter': // BP-03 Basecamp Direct Copy
        return `
        <section data-hero-mode="${mode}" data-blueprint="${tag}" data-creative-signature="${tag}" class="py-11 sm:py-14 px-5 sm:px-8 border-b border-slate-200/80" style="background:var(--bg);">
          <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-9 items-center">
            <div class="lg:col-span-7">
              <div class="text-xs font-extrabold uppercase tracking-[0.2em] mb-3" style="color:var(--accent);">Direct From ${esc(lead.businessName)} · ${esc(cityShort)}</div>
              <h1 class="text-3xl sm:text-4xl lg:text-[2.8rem] font-bold leading-[1.12] tracking-tight mb-4" style="font-family:var(--font-head);color:var(--text);">${esc(content.headline)}</h1>
              <p class="text-sm sm:text-base leading-relaxed mb-5 max-w-xl" style="color:var(--muted);">${esc(heroLeadCopy)}</p>
              <div class="flex flex-wrap gap-2.5 text-xs font-bold mb-6" style="color:var(--text);">
                <span class="px-3 py-1.5 rounded-lg bg-white border border-slate-200">✓ ${esc(loc.hoursLabel)}</span>
                <span class="px-3 py-1.5 rounded-lg bg-white border border-slate-200">✓ Direct Desk Quotes</span>
              </div>
              ${ctasClean}
            </div>
            <div class="lg:col-span-5">
              ${hImg1 ? `<div class="rounded-2xl overflow-hidden shadow-xl border-2 border-slate-900/10 aspect-[4/3] bg-white p-2"><img src="${esc(hImg1)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover rounded-xl ${imgObjCls}" /></div>` : ''}
            </div>
          </div>
        </section>`;
      case 'obsidian_hairline': // BP-04 Linear Obsidian Dark
      case 'monochrome_power': // BP-10 Equinox Monochrome Power
      case 'moody_culinary': // BP-13 Nobu Moody Fine Dining
        return `
        <section data-hero-mode="${mode}" data-blueprint="${tag}" data-creative-signature="${tag}" class="py-12 sm:py-16 px-5 sm:px-8 border-b border-white/10" style="background:var(--bg);color:#f8fafc;">
          <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div class="lg:col-span-6">
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-[0.2em] border border-white/20 bg-white/[0.06] text-amber-300 mb-4">✦ ${esc(cityShort)} · ${esc(bp.name)}</div>
              <h1 class="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.12] tracking-tight mb-4 text-white" style="font-family:var(--font-head);">${esc(content.headline)}</h1>
              <p class="text-sm sm:text-base leading-relaxed text-slate-300 mb-7 max-w-lg">${esc(heroLeadCopy)}</p>
              ${ctasClean}
            </div>
            <div class="lg:col-span-6">
              <div class="rounded-2xl overflow-hidden border border-white/15 p-1.5 bg-white/[0.04] shadow-2xl">
                ${hImg1 ? `<img src="${esc(hImg1)}" alt="${esc(lead.businessName)}" class="w-full aspect-[16/10] object-cover rounded-xl ${imgObjCls}" />` : ''}
              </div>
            </div>
          </div>
        </section>`;
      case 'discovery_category_strip': // BP-05 Airbnb Visual Discovery
        return `
        <section data-hero-mode="${mode}" data-blueprint="${tag}" data-creative-signature="${tag}" class="py-9 sm:py-12 px-5 sm:px-8 border-b border-slate-200/80" style="background:var(--bg);">
          <div class="max-w-7xl mx-auto">
            <div class="no-print flex items-center gap-2 overflow-x-auto no-scrollbar pb-4 mb-6 border-b border-slate-200/70">
              ${offerings.slice(0, 6).map((o, i) => `<button type="button" onclick="openItemModal(${i})" class="px-3.5 py-2 rounded-full border border-slate-200 bg-white hover:border-slate-400 text-xs font-bold text-slate-800 whitespace-nowrap shrink-0 transition">${esc(o.title.split('&')[0].trim())}</button>`).join('')}
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div class="lg:col-span-5">
                <div class="text-[11px] font-extrabold uppercase tracking-[0.18em] mb-2" style="color:var(--primary);">${esc(cityShort)} · Visual Discovery</div>
                <h1 class="text-3xl sm:text-4xl font-bold leading-[1.12] tracking-tight mb-3.5" style="font-family:var(--font-head);color:var(--text);">${esc(content.headline)}</h1>
                <p class="text-sm leading-relaxed mb-6" style="color:var(--muted);">${esc(heroLeadCopy)}</p>
                ${ctasClean}
              </div>
              <div class="lg:col-span-7 grid grid-cols-3 gap-3">
                ${[hImg1, hImg2, hImg3].map((u, idx) => u ? `<a href="${esc(u)}" class="glightbox rounded-2xl overflow-hidden ${idx === 0 ? 'col-span-2 aspect-[16/10]' : 'aspect-[4/5]'} shadow-md bg-slate-100 block" data-gallery="brand-gallery"><img src="${esc(u)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover ${imgObjCls}" /></a>` : '').join('')}
              </div>
            </div>
          </div>
        </section>`;
      case 'architectural_silence': // BP-06 Aman Architectural Luxury
      case 'apothecary_column': // BP-08 Aesop Apothecary Editorial
      case 'ivory_heritage_lookbook': // BP-09 Cartier Heritage Lookbook
        return `
        <section data-hero-mode="${mode}" data-blueprint="${tag}" data-creative-signature="${tag}" class="py-12 sm:py-16 px-5 sm:px-8 border-b border-black/10" style="background:var(--bg);">
          <div class="max-w-7xl mx-auto">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-8">
              <div class="lg:col-span-7">
                <div class="text-[11px] font-extrabold uppercase tracking-[0.22em] mb-2.5" style="color:var(--accent);">${esc(cityShort)} · ${esc(bp.name)}</div>
                <h1 class="text-3xl sm:text-5xl font-semibold leading-[1.1] tracking-tight" style="font-family:var(--font-head);color:var(--text);">${esc(content.headline)}</h1>
              </div>
              <div class="lg:col-span-5">
                <p class="text-sm sm:text-base leading-relaxed mb-5" style="color:var(--muted);">${esc(heroLeadCopy)}</p>
                ${ctasClean}
              </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              ${hImg1 ? `<a href="${esc(hImg1)}" class="glightbox rounded-2xl overflow-hidden aspect-[16/10] shadow-lg border border-black/5 bg-white block" data-gallery="brand-gallery"><img src="${esc(hImg1)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover ${imgObjCls}" /></a>` : ''}
              ${hImg2 ? `<a href="${esc(hImg2)}" class="glightbox rounded-2xl overflow-hidden aspect-[16/10] shadow-lg border border-black/5 bg-white block" data-gallery="brand-gallery"><img src="${esc(hImg2)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover ${imgObjCls}" /></a>` : ''}
            </div>
          </div>
        </section>`;
      case 'edge_luxury_concierge': // BP-07 Four Seasons Cinematic
        return `
        <section data-hero-mode="${mode}" data-blueprint="${tag}" data-creative-signature="${tag}" class="w-full border-b border-slate-200/80" style="background:var(--bg);">
          <div class="max-w-7xl mx-auto px-5 sm:px-8 pt-8 pb-10">
            <div class="w-full rounded-3xl overflow-hidden shadow-2xl border border-slate-200/70 bg-slate-900 h-[280px] sm:h-[380px] mb-6 relative">
              ${hImg1 ? `<img src="${esc(hImg1)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover ${imgObjCls}" />` : ''}
            </div>
            <div class="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div class="lg:col-span-7">
                <div class="text-[11px] font-extrabold uppercase tracking-[0.18em] mb-1.5" style="color:var(--primary);">${esc(cityShort)} · Direct Concierge Desk</div>
                <h1 class="text-2xl sm:text-4xl font-bold leading-tight mb-2" style="font-family:var(--font-head);color:var(--text);">${esc(content.headline)}</h1>
                <p class="text-sm leading-relaxed" style="color:var(--muted);">${esc(heroLeadCopy)}</p>
              </div>
              <div class="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">${ctasClean}</div>
            </div>
          </div>
        </section>`;
      case 'warm_clinical_wellness': // BP-11 Oura Warm Clinical Wellness
        return renderClinicalOrAcademicHero().replace(/data-hero-mode="[^"]*"/, `data-hero-mode="${mode}" data-blueprint="${tag}" data-creative-signature="${tag}"`);
      case 'conversion_emerald': // BP-14 Shopify Conversion Storefront
        return renderEcommerceStoreHero().replace(/data-hero-mode="[^"]*"/, `data-hero-mode="${mode}" data-blueprint="${tag}" data-creative-signature="${tag}"`);
      case 'wide_engineering_strip': // BP-17 Porsche Wide Engineering
      case 'swiss_agency_grid': // BP-20 Locomotive Swiss Agency
        return `
        <section data-hero-mode="${mode}" data-blueprint="${tag}" data-creative-signature="${tag}" class="py-10 sm:py-14 px-5 sm:px-8 border-b border-slate-300/80" style="background:var(--bg);">
          <div class="max-w-7xl mx-auto">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-7 border-b border-slate-300/80 items-end">
              <div class="lg:col-span-8">
                <div class="text-[11px] font-extrabold uppercase tracking-[0.22em] mb-2" style="color:var(--accent);">${esc(tag)} · ${esc(cityShort)}</div>
                <h1 class="text-3xl sm:text-5xl font-bold leading-[1.08] tracking-tight" style="font-family:var(--font-head);color:var(--text);">${esc(content.headline)}</h1>
              </div>
              <div class="lg:col-span-4 space-y-4">
                <p class="text-sm leading-relaxed" style="color:var(--muted);">${esc(heroLeadCopy)}</p>
                ${ctasClean}
              </div>
            </div>
            ${hImg1 ? `<div class="mt-7 w-full rounded-2xl overflow-hidden border border-slate-300/80 h-[260px] sm:h-[360px] bg-white"><img src="${esc(hImg1)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover ${imgObjCls}" /></div>` : ''}
          </div>
        </section>`;
      case 'gallery_masonry': // BP-19 A24 Gallery Lookbook
      case 'blush_tactile_d2c': // BP-18 Glossier Modern D2C
      case 'origin_story_forest': // BP-12 Sweetgreen Artisan Story
      case 'modular_blocks': // BP-15 Notion Modular Clarity
      case 'cobalt_layered': // BP-16 Webflow Dynamic Showcase
      default:
        return `
        <section data-hero-mode="${mode}" data-blueprint="${tag}" data-creative-signature="${tag}" class="py-10 sm:py-14 px-5 sm:px-8 border-b border-black/10" style="background:linear-gradient(135deg, var(--bg) 0%, var(--primary-tint) 100%);">
          <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-9 items-center">
            <div class="lg:col-span-6">
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-[0.16em] bg-white border border-slate-200 mb-4" style="color:var(--primary);">${SVG.sparkles} <span>${esc(cityShort)} · ${esc(bp.shortName)} Edition</span></div>
              <h1 class="text-3xl sm:text-4xl lg:text-[2.85rem] font-bold leading-[1.12] tracking-tight mb-4" style="font-family:var(--font-head);color:var(--text);">${esc(content.headline)}</h1>
              <p class="text-sm sm:text-base leading-relaxed mb-6 max-w-lg" style="color:var(--muted);">${esc(heroLeadCopy)}</p>
              ${ctasClean}
            </div>
            <div class="lg:col-span-6">
              <div class="grid grid-cols-2 gap-3.5">
                ${hImg1 ? `<a href="${esc(hImg1)}" class="glightbox col-span-2 rounded-2xl overflow-hidden aspect-[16/9] shadow-lg bg-white block" data-gallery="brand-gallery"><img src="${esc(hImg1)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover ${imgObjCls}" /></a>` : ''}
                ${hImg2 ? `<a href="${esc(hImg2)}" class="glightbox rounded-2xl overflow-hidden aspect-[4/3] shadow-md bg-white block" data-gallery="brand-gallery"><img src="${esc(hImg2)}" alt="${esc(offerings[0]?.title || lead.businessName)}" class="w-full h-full object-cover ${imgObjCls}" /></a>` : ''}
                ${hImg3 ? `<a href="${esc(hImg3)}" class="glightbox rounded-2xl overflow-hidden aspect-[4/3] shadow-md bg-white block" data-gallery="brand-gallery"><img src="${esc(hImg3)}" alt="${esc(offerings[1]?.title || lead.businessName)}" class="w-full h-full object-cover ${imgObjCls}" /></a>` : ''}
              </div>
            </div>
          </div>
        </section>`;
    }
  };

  const BLUEPRINT_CARD_GEOMETRY_MAP = {
    'bento-split': 'bento-showcase',
    'editorial-rows': 'zigzag-suites',
    'modular-clean': 'clinical-portal',
    'obsidian-hairline': 'dark-luxury',
    'compact-4col': 'compact-store-4col',
    'lookbook-2col': 'lookbook-2col',
    'horizontal-shelf': 'horizontal-shelf',
    'swiss-ruled': 'swiss-ruled'
  };
  const effectiveCatalogGridMode = activeBp
    ? (BLUEPRINT_CARD_GEOMETRY_MAP[activeBp.cardGeometry] || 'bento-showcase')
    : activeCatalogLayout;

  let heroSectionHtml = '';
  if (activeBp) {
    heroSectionHtml = renderBlueprintHeroSection(activeBp);
  } else if (activeLayoutArchetype === 'zigzag-suites') {
    heroSectionHtml = renderHotelZigzagGlassHero();
  } else if (activeLayoutArchetype === 'bento-showcase') {
    heroSectionHtml = renderBentoLookbookHero();
  } else if (activeLayoutArchetype === 'compact-store-4col') {
    heroSectionHtml = renderEcommerceStoreHero();
  } else if (activeLayoutArchetype === 'menu-board') {
    heroSectionHtml = renderCulinaryMenuHero();
  } else if (activeLayoutArchetype === 'dark-luxury') {
    heroSectionHtml = renderDarkLuxuryHero();
  } else if (activeLayoutArchetype === 'clinical-portal') {
    heroSectionHtml = renderClinicalOrAcademicHero();
  } else if (activeLayoutArchetype === 'cyber-3d') {
    heroSectionHtml = renderCyber3dGlassHero();
  } else {
    heroSectionHtml = renderIndustrialPrecisionHero();
  }

  // PATTERN 1: Clean Edge-to-Edge Bright Hero Background Slider + Crisp Frosted Glass Text Panel
  const renderFullBleedHeroSlider = () => `
    <section data-hero-mode="full-bleed-bg-slider" data-archetype="${designArchetype}" class="relative w-full min-h-[490px] sm:min-h-[530px] lg:min-h-[570px] flex items-center py-12 sm:py-16 px-5 sm:px-8 overflow-hidden bg-slate-900">
      <div class="swiper heroBgSwiper absolute inset-0 w-full h-full z-0">
        <div class="swiper-wrapper">
          ${heroBgSlides.map((ph) => `
            <div class="swiper-slide relative w-full h-full overflow-hidden">
              <img src="${esc(ph.url)}" alt="${esc(ph.alt || lead.businessName)}" class="w-full h-full object-cover object-[50%_18%] scale-[1.01] brightness-[1.03] saturate-[1.06]" onerror="this.style.display='none'" />
            </div>
          `).join('')}
        </div>
        <div class="swiper-pagination !bottom-5 !right-6 !left-auto !w-auto"></div>
      </div>
      <div class="absolute inset-0 z-[1] pointer-events-none" style="background:linear-gradient(95deg, rgba(10,15,28,0.42) 0%, rgba(10,15,28,0.08) 46%, rgba(10,15,28,0) 100%);"></div>

      <div class="max-w-7xl mx-auto w-full relative z-10">
        <div class="max-w-xl text-white rounded-3xl p-6 sm:p-8 bg-slate-950/60 backdrop-blur-xl border border-white/15 shadow-[0_24px_64px_rgba(0,0,0,0.28)]">
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.14em] bg-white/12 border border-white/20 text-white/95 mb-4">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            <span>${esc(cityShort)} • Verified Brand</span>
          </div>
          <h1 class="text-2xl sm:text-4xl lg:text-[2.65rem] font-semibold leading-[1.15] tracking-[-0.02em] mb-3.5 text-white" style="font-family:var(--font-head);">${esc(content.headline)}</h1>
          <p class="text-white/90 text-sm sm:text-[15px] leading-relaxed mb-6 max-w-lg">${esc(heroLeadCopy)}</p>
          <div class="flex flex-wrap items-center gap-3">
            <button type="button" onclick="switchSitePage('services')" class="shimmer-cta px-6 py-3 rounded-full font-bold text-sm text-white shadow-xl transition hover:opacity-95 inline-flex items-center gap-2" style="background:var(--primary);">
              <span data-i18n-ta="சேவைகளைப் பார்க்க">Explore ${esc(p.navServiceWord)}</span> ${SVG.arrow}
            </button>
            <button type="button" onclick="switchSitePage('contact')" class="px-5 py-3 rounded-full font-bold text-sm bg-white text-slate-900 shadow-lg hover:bg-slate-50 transition inline-flex items-center gap-2">
              ${SVG.phone} <span>${esc(primaryPhoneClean)}</span>
            </button>
          </div>
        </div>
      </div>
    </section>`;

  // PATTERN 2: Airy Editorial Minimal Split (Clean Crisp Visual + Minimal Typography — Zero Cluttered Boxes!)
  const renderEditorialSplitHero = () => {
    const sp1 = heroBgSlides[0]?.url || offerings[0]?.photo || firstHeroImg;
    return `
    <section data-hero-mode="editorial-split-arch" data-archetype="${designArchetype}" class="py-10 sm:py-14 px-5 sm:px-8 border-b border-black/5" style="background:linear-gradient(135deg, var(--bg) 0%, color-mix(in srgb, var(--primary) 5%, #ffffff) 100%);">
      <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div class="lg:col-span-6">
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-[0.14em] mb-4" style="background:color-mix(in srgb, var(--primary) 10%, #ffffff); color:var(--primary);">
            <span>${esc(cityShort)}</span>
          </div>
          <h1 class="text-3xl sm:text-4xl lg:text-[2.9rem] font-bold leading-[1.12] tracking-tight mb-3.5" style="font-family:var(--font-head); color:var(--text);">${esc(content.headline)}</h1>
          <p class="text-sm sm:text-base leading-relaxed mb-7 max-w-lg" style="color:var(--muted);">${esc(heroLeadCopy)}</p>
          <div class="flex flex-wrap items-center gap-3">
            <button type="button" onclick="switchSitePage('services')" class="shimmer-cta px-6 py-3.5 rounded-full font-bold text-sm text-white shadow-lg hover:opacity-95 transition inline-flex items-center gap-2" style="background:var(--primary);">
              <span>Explore ${esc(p.navServiceWord)}</span> ${SVG.arrow}
            </button>
            <button type="button" onclick="openRazorpayPayModal()" class="px-5 py-3.5 rounded-full font-bold text-sm bg-white border border-slate-300/80 text-slate-900 shadow-xs hover:bg-slate-50 transition inline-flex items-center gap-2">
              <span>${SVG.phone} ${esc(primaryPhoneClean)}</span>
            </button>
          </div>
        </div>
        <div class="lg:col-span-6">
          <div class="rounded-[28px] overflow-hidden shadow-2xl border border-slate-200/70 aspect-[4/3] bg-slate-100">
            ${sp1 ? `<img src="${esc(sp1)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover ${imgObjCls}" />` : ''}
          </div>
        </div>
      </div>
    </section>`;
  };

  // PATTERN 3: Clean Editorial Gallery Diptych (Simple Headline Bar Over Two Pure Uncluttered HD Frames)
  const renderGlassBentoHero = () => {
    const g1 = heroBgSlides[0]?.url || offerings[0]?.photo || firstHeroImg;
    const g2 = heroBgSlides[1]?.url || offerings[1]?.photo || g1;
    return `
    <section data-hero-mode="magazine-glass-bento" data-archetype="${designArchetype}" class="py-10 sm:py-12 px-5 sm:px-8 border-b border-black/5" style="background:var(--surface);">
      <div class="max-w-7xl mx-auto">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pb-7 mb-7 border-b border-slate-200/80">
          <div class="lg:col-span-7">
            <div class="text-[11px] font-extrabold uppercase tracking-[0.18em] mb-2" style="color:var(--primary);">${esc(cityShort)}</div>
            <h1 class="text-3xl sm:text-4xl lg:text-[2.9rem] font-bold leading-[1.12] tracking-tight" style="font-family:var(--font-head); color:var(--text);">${esc(content.headline)}</h1>
          </div>
          <div class="lg:col-span-5">
            <p class="text-sm sm:text-base leading-relaxed mb-4" style="color:var(--muted);">${esc(heroLeadCopy)}</p>
            <div class="flex flex-wrap gap-2.5">
              <button type="button" onclick="switchSitePage('services')" class="px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white shadow-md hover:opacity-95 transition inline-flex items-center gap-2" style="background:var(--primary);">
                <span>Browse ${esc(p.navServiceWord)}</span> ${SVG.arrow}
              </button>
              <button type="button" onclick="switchSitePage('contact')" class="px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm border border-slate-300 text-slate-900 hover:bg-slate-50 transition inline-flex items-center gap-2">
                ${SVG.phone} <span>${esc(primaryPhoneClean)}</span>
              </button>
            </div>
          </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-12 gap-5">
          <a href="${esc(g1)}" class="glightbox md:col-span-7 rounded-3xl overflow-hidden h-[280px] sm:h-[340px] shadow-xl border border-black/5 bg-slate-100 block" data-gallery="brand-gallery">
            ${g1 ? `<img src="${esc(g1)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover ${imgObjCls} hover:scale-[1.03] transition duration-700" />` : ''}
          </a>
          <a href="${esc(g2)}" class="glightbox md:col-span-5 rounded-3xl overflow-hidden h-[280px] sm:h-[340px] shadow-xl border border-black/5 bg-slate-100 block" data-gallery="brand-gallery">
            ${g2 ? `<img src="${esc(g2)}" alt="${esc(offerings[0]?.title || lead.businessName)}" class="w-full h-full object-cover ${imgObjCls} hover:scale-[1.03] transition duration-700" />` : ''}
          </a>
        </div>
      </div>
    </section>`;
  };

  // PATTERN 4: Centered Minimalist Spotlight Hero (Bright Vibrant Image + Frosted Glass Card)
  const renderAtelierCenteredHero = () => `
    <section data-hero-mode="centered-atelier" data-archetype="${designArchetype}" class="relative w-full min-h-[500px] lg:min-h-[560px] flex items-center justify-center text-center py-14 px-5 sm:px-8 overflow-hidden bg-slate-900">
      <div class="swiper heroBgSwiper absolute inset-0 w-full h-full z-0">
        <div class="swiper-wrapper">
          ${heroBgSlides.map((ph) => `
            <div class="swiper-slide relative w-full h-full overflow-hidden">
              <img src="${esc(ph.url)}" alt="${esc(ph.alt || lead.businessName)}" class="w-full h-full object-cover object-[50%_18%] scale-[1.01] brightness-[1.03] saturate-[1.06]" onerror="this.style.display='none'" />
            </div>
          `).join('')}
        </div>
        <div class="swiper-pagination !bottom-5"></div>
      </div>
      <div class="absolute inset-0 z-[1] pointer-events-none" style="background:radial-gradient(circle at 50% 45%, rgba(10,15,28,0.20) 0%, rgba(10,15,28,0.46) 100%);"></div>
      <div class="max-w-2xl mx-auto relative z-10 text-white rounded-3xl p-7 sm:p-10 bg-slate-950/60 backdrop-blur-xl border border-white/18 shadow-[0_24px_64px_rgba(0,0,0,0.30)]">
        <div class="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.18em] bg-white/12 border border-white/25 text-white/95 mb-4">
          <span>${esc(cityShort)}</span>
        </div>
        <h1 class="text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold leading-[1.15] tracking-[-0.02em] mb-3.5 text-white" style="font-family:var(--font-head);">${esc(content.headline)}</h1>
        <p class="text-white/90 text-sm sm:text-base leading-relaxed mb-7 max-w-lg mx-auto">${esc(heroLeadCopy)}</p>
        <div class="flex flex-wrap justify-center items-center gap-3">
          <button type="button" onclick="switchSitePage('services')" class="px-6 py-3.5 rounded-full font-bold text-sm text-white shadow-2xl hover:opacity-95 transition inline-flex items-center gap-2 border border-white/20" style="background:var(--primary);">
            <span>Explore ${esc(p.navServiceWord)}</span> ${SVG.arrow}
          </button>
          <button type="button" onclick="switchSitePage('contact')" class="px-5 py-3.5 rounded-full font-bold text-sm bg-white text-slate-900 shadow-lg hover:bg-slate-50 transition inline-flex items-center gap-2">
            ${SVG.phone} <span>${esc(primaryPhoneClean)}</span>
          </button>
        </div>
      </div>
    </section>`;

  const ARCH_CATALOG_MAP = {
    'zigzag-suites': 'zigzag-suites',
    'bento-showcase': 'bento-showcase',
    'compact-store-4col': 'compact-store-4col',
    'menu-board': 'menu-board',
    'dark-luxury': 'dark-luxury',
    'clinical-portal': 'clinical-portal',
    'cyber-3d': 'cyber-3d',
    'industrial-counter': 'industrial-counter'
  };
  void ARCH_CATALOG_MAP;

  // MS3: Magic UI Specialty Marquee Strip (ONLY rendered for sensory/fashion/tech verticals where recipe.enableMarquee === true!)
  const marqueeHtml = (recipe.enableMarquee && Array.isArray(recipe.marqueeItems) && recipe.marqueeItems.length)
    ? `
      <div class="vims-marquee-band no-print overflow-hidden py-3 border-y border-black/5" style="background:color-mix(in srgb, var(--primary) 7%, var(--surface));">
        <div class="vims-marquee-track flex items-center gap-10 whitespace-nowrap text-xs font-extrabold tracking-wide" style="color:var(--primary);">
          ${[...recipe.marqueeItems, ...recipe.marqueeItems].map((mTxt) => `
            <span class="inline-flex items-center gap-2.5"><span class="w-1.5 h-1.5 rounded-full" style="background:var(--accent);"></span> ${esc(mTxt)}</span>
          `).join('')}
        </div>
      </div>`
    : '';

  // CREATIVE DIRECTOR SIGNATURE INDUSTRY EXPERIENCE BAND (Makes Gold look like a Royal Gold Vault, Silks like Kanchipuram Arches, Sweets like Heritage Mithai House, Wellness like Modern Calm Sanctuary!)
  const archPhotos = [...heroPhotos, ...photoList].filter((x, i, arr) => x && x.url && arr.findIndex(y => y.url === x.url) === i).slice(0, 4);
  let signatureIndustryBandHtml = '';
  if (recipe.vertical === 'jewellery') {
    signatureIndustryBandHtml = `
      <section data-creative-signature="jewellery" class="relative overflow-hidden py-14 md:py-20 px-5 sm:px-8 text-white" style="background:radial-gradient(circle at 18% 15%, rgba(212,175,55,0.22), transparent 45%), radial-gradient(circle at 85% 80%, rgba(180,83,9,0.25), transparent 50%), linear-gradient(155deg, #16070a 0%, #2b0c12 52%, #120608 100%);">
        <div class="max-w-7xl mx-auto">
          <!-- Live Bullion & Hallmark Trust Ribbon -->
          <div class="flex flex-wrap items-center justify-between gap-4 pb-8 mb-10 border-b border-amber-300/20">
            <div>
              <div class="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-400/15 border border-amber-300/35 text-amber-300 text-[11px] font-extrabold uppercase tracking-[0.2em] mb-2.5">
                ✦ BIS 916 HUID CERTIFIED • ${esc(lead.yearsRunning || 'HERITAGE SHOWROOM')}
              </div>
              <h2 class="text-2xl sm:text-4xl font-bold tracking-tight text-amber-50" style="font-family:var(--font-head);">The Royal Gold &amp; Bridal Vault</h2>
            </div>
            <div class="grid grid-cols-3 gap-2.5 sm:gap-3.5 text-left">
              <div class="px-4 py-2.5 rounded-2xl bg-white/[0.06] backdrop-blur-md border border-amber-300/25">
                <div class="text-[10px] font-bold uppercase tracking-wider text-amber-300/85">22K 916 Gold</div>
                <div class="text-sm sm:text-base font-extrabold text-white mt-0.5">Live Bullion Rate</div>
              </div>
              <div class="px-4 py-2.5 rounded-2xl bg-white/[0.06] backdrop-blur-md border border-amber-300/25">
                <div class="text-[10px] font-bold uppercase tracking-wider text-amber-300/85">Diamonds</div>
                <div class="text-sm sm:text-base font-extrabold text-white mt-0.5">IGI / GIA Certified</div>
              </div>
              <div class="px-4 py-2.5 rounded-2xl bg-white/[0.06] backdrop-blur-md border border-amber-300/25">
                <div class="text-[10px] font-bold uppercase tracking-wider text-amber-300/85">Bridal Lounge</div>
                <div class="text-sm sm:text-base font-extrabold text-white mt-0.5">VIP Video Preview</div>
              </div>
            </div>
          </div>

          <!-- Temple-Arch Luxury Bridal & Gold Promenade (Inspired by Saree / Heritage Luxury Showcases!) -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            ${offerings.slice(0, 4).map((it, idx) => `
              <div onclick="openItemModal(${idx})" class="group cursor-pointer relative rounded-t-[130px] rounded-b-3xl p-2 transition duration-500 hover:-translate-y-2" style="background:linear-gradient(180deg, rgba(212,175,55,0.55) 0%, rgba(212,175,55,0.12) 100%);">
                <div class="rounded-t-[124px] rounded-b-[20px] overflow-hidden bg-[#1a0a0d] h-full flex flex-col">
                  <div class="aspect-[4/3] overflow-hidden relative">
                    ${it.photo ? `<img src="${esc(it.photo)}" alt="${esc(it.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-110 transition duration-700" />` : ''}
                    <div class="absolute inset-0 bg-gradient-to-t from-[#1a0a0d] via-transparent to-transparent"></div>
                    <span class="absolute bottom-2.5 left-4 text-[10px] font-extrabold uppercase tracking-[0.2em] text-amber-300">EDITION 0${idx + 1}</span>
                  </div>
                  <div class="p-4 pt-2 flex-1 flex flex-col justify-between">
                    <h3 class="text-base font-bold text-amber-50 leading-snug mb-1.5" style="font-family:var(--font-head);">${esc(it.title)}</h3>
                    <div class="flex items-center justify-between text-[11px] font-bold text-amber-300/90 pt-2 border-t border-amber-300/15">
                      <span>916 HUID Hallmarked</span>
                      <span class="group-hover:translate-x-1 transition">Inspect →</span>
                    </div>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>`;
  } else if (recipe.vertical === 'silk_sarees_handloom' || recipe.vertical === 'boutique') {
    signatureIndustryBandHtml = `
      <section data-creative-signature="silk_heritage" class="relative overflow-hidden py-14 md:py-18 px-5 sm:px-8 text-white" style="background:radial-gradient(circle at 20% 20%, rgba(212,175,55,0.18), transparent 45%), linear-gradient(145deg, #240811 0%, #3d0d1d 55%, #19060c 100%);">
        <div class="max-w-7xl mx-auto">
          <div class="flex flex-wrap items-end justify-between gap-4 mb-9">
            <div>
              <div class="text-[11px] font-extrabold uppercase tracking-[0.22em] text-amber-300 mb-2">✦ HANDLOOM EDITORIAL PROMENADE</div>
              <h2 class="text-2xl sm:text-4xl font-bold text-amber-50" style="font-family:var(--font-head);">Master-Loom Bridal &amp; Festive Drapes</h2>
            </div>
            <button type="button" onclick="switchSitePage('contact')" class="px-5 py-2.5 rounded-full bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-amber-100 text-xs font-extrabold transition">Book Live Video Drape Preview →</button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            ${offerings.slice(0, 4).map((it, idx) => `
              <div onclick="openItemModal(${idx})" class="group cursor-pointer rounded-t-[120px] rounded-b-2xl overflow-hidden border border-amber-300/25 bg-white/[0.05] backdrop-blur-md hover:-translate-y-1.5 transition duration-500">
                <div class="${it.isPortraitProduct ? 'aspect-square' : 'aspect-[4/3]'} overflow-hidden relative">
                  ${it.photo ? `<img src="${esc(it.photo)}" alt="${esc(it.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-110 transition duration-700" />` : ''}
                  <div class="absolute inset-0 bg-gradient-to-t from-[#240811]/85 via-transparent to-transparent"></div>
                </div>
                <div class="p-4">
                  <div class="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300 mb-1">WEAVE 0${idx + 1}</div>
                  <div class="text-sm font-bold text-white leading-snug" style="font-family:var(--font-head);">${esc(it.title)}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>`;
  } else if (recipe.vertical === 'indian_sweets_mithai' || recipe.vertical === 'bakery' || recipe.vertical === 'deli_sub_cafe' || recipe.vertical === 'restaurant') {
    signatureIndustryBandHtml = `
      <section data-creative-signature="culinary_craft" ${isTegakiLooseleafVertical ? 'data-niche-craft="tegaki-looseleaf"' : ''} class="relative overflow-hidden py-12 md:py-16 px-5 sm:px-8 vims-tex-dots" style="background:linear-gradient(135deg, var(--primary-tint) 0%, var(--bg) 100%);">
        <div class="max-w-7xl mx-auto">
          <div class="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <div class="text-[11px] font-extrabold uppercase tracking-[0.2em] mb-1.5" style="color:var(--primary);">✦ FRESH KITCHEN CRAFT • DAILY BATCHES</div>
              <h2 class="text-2xl sm:text-3xl font-bold" style="font-family:var(--font-head); color:var(--text);">Signature House Specialties</h2>
              ${tegakiFlourishSvg ? `<div style="color:var(--accent);">${tegakiFlourishSvg}</div>` : ''}
            </div>
            <span class="px-3.5 py-1.5 rounded-full text-xs font-extrabold border bg-white/85 backdrop-blur-sm" style="border-color:var(--hairline); color:var(--primary);">Freshly Prepared Every Day in ${esc(cityShort)}</span>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            ${offerings.slice(0, 3).map((it, idx) => `
              <div onclick="openItemModal(${idx})" class="group cursor-pointer relative backdrop-blur-md vims-hairline-card hover:-translate-y-1.5 transition duration-400" style="background:${isTegakiLooseleafVertical ? 'var(--ll-card, #fbf6e9)' : 'rgba(255,255,255,0.95)'};border-radius:var(--r-outer);padding:var(--pad-card);">
                <div class="overflow-hidden relative mb-3.5 aspect-[16/10]" style="border-radius:var(--r-inner);">
                  ${it.photo ? `<img src="${esc(it.photo)}" alt="${esc(it.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-700" />` : ''}
                </div>
                <div class="px-2 pb-2">
                  <div class="flex items-center justify-between gap-2 mb-1">
                    <span class="text-[10.5px] font-extrabold uppercase tracking-wider" style="color:var(--primary);">${isTegakiLooseleafVertical ? `Featured · 0${idx + 1}` : `0${idx + 1} · ${esc(it.tag)}`}</span>
                    <span class="text-xs font-extrabold px-2.5 py-0.5 rounded-md text-white shrink-0" style="background:var(--primary);">${esc(loc.currency)}${it.unitPrice}</span>
                  </div>
                  <h3 class="text-base font-extrabold text-slate-950 mb-1" style="font-family:var(--font-head);">${esc(it.title)}</h3>
                  <p class="text-xs text-slate-600 line-clamp-2">${esc(it.desc)}</p>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>`;
  } else {
    // Modern 2026 Glassmorphism Editorial Spotlight Band for Wellness, Healthcare, Florist, Musical, Tech, Real Estate, Industrial, etc.
    signatureIndustryBandHtml = `
      <section data-creative-signature="${esc(recipe.vertical)}" ${isLiquidGlassVertical ? 'data-niche-craft="liquid-glass"' : (isTegakiLooseleafVertical ? 'data-niche-craft="tegaki-looseleaf"' : '')} class="relative overflow-hidden py-12 md:py-16 px-5 sm:px-8">
        <div class="max-w-7xl mx-auto p-7 sm:p-10 text-white relative overflow-hidden shadow-[0_28px_70px_-18px_rgba(15,23,42,0.32)]" style="border-radius:var(--r-outer);background:radial-gradient(circle at 12% 20%, color-mix(in srgb, var(--accent) 30%, transparent), transparent 45%), linear-gradient(135deg, var(--dark) 0%, var(--primary-deep) 100%);">
          <div class="flex flex-wrap items-end justify-between gap-4 mb-8 relative z-10">
            <div>
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-white/20 text-amber-300 text-[10.5px] font-extrabold uppercase tracking-[0.18em] mb-2.5">
                ✦ CURATED FLAGSHIP EXPERIENCE • ${esc(cityShort.toUpperCase())}
              </div>
              <h2 class="text-2xl sm:text-3xl font-bold text-white" style="font-family:var(--font-head);">Crafted Specifically for ${esc(lead.businessName)}</h2>
              ${tegakiFlourishSvg ? `<div class="text-amber-300">${tegakiFlourishSvg}</div>` : ''}
            </div>
            <button type="button" onclick="switchSitePage('contact')" class="px-5 py-2.5 rounded-full bg-white text-slate-950 text-xs font-extrabold shadow-lg hover:bg-slate-100 transition">Book Priority Desk →</button>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-5 relative z-10">
            ${offerings.slice(0, 3).map((it, idx) => `
              <div onclick="openItemModal(${idx})" class="group cursor-pointer bg-white/[0.08] hover:bg-white/[0.14] backdrop-blur-md border border-white/15 transition duration-300" style="border-radius:var(--r-outer);padding:var(--pad-card);box-shadow:inset 0 1px 0 rgba(255,255,255,0.22);">
                <div class="aspect-[16/10] overflow-hidden mb-3 relative" style="border-radius:var(--r-inner);">
                  ${it.photo ? `<img src="${esc(it.photo)}" alt="${esc(it.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-700" />` : ''}
                  <span class="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-slate-950/75 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider">0${idx + 1} · ${esc(it.tag)}</span>
                </div>
                <div class="px-1.5 pb-1">
                  <div class="text-sm font-extrabold text-white mb-1 leading-snug" style="font-family:var(--font-head);">${esc(it.title)}</div>
                  <div class="text-xs text-white/75 line-clamp-2">${esc(it.desc)}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>`;
  }

  const GOOGLE_FONT_QUERY_MAP = {
    'Bricolage Grotesque': 'Bricolage+Grotesque:wght@600;700;800',
    'Cinzel': 'Cinzel:wght@600;700',
    'Cormorant Garamond': 'Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500',
    'DM Sans': 'DM+Sans:wght@400;500;600;700',
    'Fraunces': 'Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,500',
    'Instrument Serif': 'Instrument+Serif:ital@0;1',
    'Inter': 'Inter:wght@400;500;600;700',
    'Merriweather': 'Merriweather:wght@700',
    'Noto Sans Tamil': 'Noto+Sans+Tamil:wght@500;600;700',
    'Outfit': 'Outfit:wght@400;600;700;800',
    'Playfair Display': 'Playfair+Display:ital,wght@0,600;0,700;0,800;1,500',
    'Plus Jakarta Sans': 'Plus+Jakarta+Sans:wght@400;500;600;700;800',
    'Sora': 'Sora:wght@600;700',
    'Space Grotesk': 'Space+Grotesk:wght@500;600;700',
    'Syne': 'Syne:wght@600;700;800'
  };
  const neededFontFamilies = new Set();
  for (const rawFontStr of [activeFontHead, activeFontBody]) {
    const firstMatch = String(rawFontStr || '').split(',').map((t) => t.replace(/['"]/g, '').trim()).find((cleanF) => GOOGLE_FONT_QUERY_MAP[cleanF]);
    if (firstMatch) neededFontFamilies.add(firstMatch);
  }
  if (!neededFontFamilies.size) neededFontFamilies.add('Plus Jakarta Sans');
  if (isTN && neededFontFamilies.size < 3) neededFontFamilies.add('Noto Sans Tamil');
  const googleFontsHref = `https://fonts.googleapis.com/css2?${Array.from(neededFontFamilies).slice(0, 3).map((fn) => `family=${GOOGLE_FONT_QUERY_MAP[fn]}`).join('&')}&display=swap`;
  const isFoodOrBakery = ['indian_sweets_mithai', 'bakery', 'restaurant', 'deli_sub_cafe', 'grocery', 'seafood_agro_food'].includes(recipe.vertical);
  const cardDetailLabel = isFoodOrBakery ? 'Ingredients &amp; Details' : (lead._activeBackend.hasSlotBooking ? 'Program &amp; Session Details' : 'Specifications &amp; Details');
  const formNotesPlaceholder = isFoodOrBakery
    ? 'Share item weights, box quantities, custom message, or delivery timing...'
    : (lead._activeBackend.hasSlotBooking
      ? `Share your preferred consultation time, goals, or special notes for ${lead.businessName}...`
      : `Share project scope, specifications, quantities, or questions for ${lead.businessName}...`);

  return `<!DOCTYPE html>
<html lang="en" class="scroll-smooth" data-vertical="${esc(recipe.vertical)}" data-layout-archetype="${esc(activeLayoutArchetype)}" data-surface-mode="${esc(activeSurfaceMode)}" data-motion="${esc(recipe.motionProfile)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(`${lead.businessName} — ${String(lead.category || '').replace(/([a-z])([A-Z])/g, '$1 $2').trim()} in ${cityShort}`)}</title>
  <meta name="description" content="${esc(heroLeadCopy.slice(0, 160))}" />
  <link rel="icon" href="${esc(faviconHref)}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${esc(`${lead.businessName} — ${cityShort}`)}" />
  <meta property="og:description" content="${esc(heroLeadCopy.slice(0, 160))}" />
  ${firstHeroImg ? `<meta property="og:image" content="${esc(firstHeroImg)}" />` : ''}
  <script type="application/ld+json">${jsonLd}</script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="${googleFontsHref}" rel="stylesheet" />
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css" />
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/glightbox/dist/css/glightbox.min.css" />
  <style>
    ${isTegakiLooseleafVertical ? LOOSELEAF_TOKENS_CSS : ''}
    ${isAnatomyVertical ? ANATOMY_ISO_CSS : ''}
    :root {
      --bg: ${rootBg};
      --surface: ${rootSurface};
      --dark: ${activeDarkHex};
      --primary: ${effectivePrimaryHex};
      --primary-tint: ${primaryTintHex};
      --primary-deep: ${primaryDeepHex};
      --accent: ${activeAccentHex};
      --hairline: ${hairlineCss};
      --specular: ${specularCss};
      --space-unit: 8px;
      --r-outer: 24px;
      --r-inner: 14px;
      --pad-card: 10px;
      --text: ${rootText};
      --muted: ${rootMuted};
      --font-head: ${activeFontHead};
      --font-body: ${activeFontBody};
    }
    body {
      background-color: var(--bg);
      background-image:
        radial-gradient(ellipse 80% 45% at 50% 0%, color-mix(in srgb, var(--primary) 11%, transparent), transparent 70%),
        radial-gradient(circle at 90% 12%, color-mix(in srgb, var(--accent) 8%, transparent), transparent 40%);
      color: var(--text);
      font-family: var(--font-body);
      overflow-x: hidden;
      -webkit-font-smoothing: antialiased;
    }
    /* Pure-CSS lightweight textures + Reduced-Motion + Anatomy / Looseleaf micro-craft */
    .no-scrollbar::-webkit-scrollbar { display: none; }
    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
    h1 { overflow-wrap: anywhere; word-break: normal; }
    @media (max-width: 480px) {
      h1 { font-size: clamp(1.55rem, 6.4vw, 2.05rem) !important; line-height: 1.18 !important; }
    }
    .vims-tex-grid {
      background-image:
        linear-gradient(to right, rgba(15, 23, 42, 0.03) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(15, 23, 42, 0.03) 1px, transparent 1px);
      background-size: 32px 32px;
    }
    .vims-tex-weave {
      background-image: repeating-linear-gradient(
        135deg,
        rgba(180, 83, 9, 0.03) 0px,
        rgba(180, 83, 9, 0.03) 1px,
        transparent 1px,
        transparent 18px
      );
    }
    .vims-tex-dots {
      background-image: radial-gradient(rgba(15, 23, 42, 0.05) 1px, transparent 1px);
      background-size: 20px 20px;
    }
    .vims-hairline-card {
      border: 1px solid var(--hairline);
      box-shadow: inset 0 1px 0 var(--specular), 0 14px 36px -14px rgba(15, 23, 42, 0.09);
    }
    .anatomy-node {
      background-color: #ffffff;
      border-color: var(--hairline);
      color: #1e293b;
    }
    .anatomy-node.is-active {
      background-color: var(--primary) !important;
      border-color: var(--primary) !important;
      color: #ffffff !important;
      box-shadow: 0 6px 16px -4px rgba(15, 23, 42, 0.22);
    }
    .vims-liquid-glass {
      background: linear-gradient(135deg, rgba(255,255,255,0.78) 0%, rgba(255,255,255,0.52) 100%);
      backdrop-filter: blur(18px) saturate(165%);
      -webkit-backdrop-filter: blur(18px) saturate(165%);
      border: 1px solid rgba(255,255,255,0.65);
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.9), 0 20px 44px -16px rgba(15,23,42,0.14);
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
        scroll-behavior: auto !important;
      }
    }
    .official-logo {
      max-height: 46px;
      max-width: 175px;
      width: auto;
      height: auto;
      object-fit: contain;
      display: block;
    }
    /* UI-45 Global Form Input Contrast Lock: Never allow inherited light text on white form controls! */
    input:not([type="checkbox"]):not([type="radio"]):not([type="file"]), select, textarea {
      background-color: #ffffff;
      color: #0f172a;
    }
    input::placeholder, textarea::placeholder {
      color: #94a3b8;
    }
    ${customEdits.polishHeader ? `
    /* Senior Creative Director Auto-Fix: Crisp 72px 1-Row Header Lock */
    header.sticky { height: 72px !important; min-height: 72px !important; max-height: 72px !important; }
    header nav button { white-space: nowrap !important; font-size: 0.84rem !important; line-height: 1.2 !important; }
    ` : ''}
    ${customEdits.normalizeTypography ? `
    /* Senior Creative Director Auto-Fix: Balanced Editorial Heading & Font Scale */
    h1 { font-size: clamp(1.85rem, 2.75vw, 2.7rem) !important; line-height: 1.14 !important; letter-spacing: -0.02em !important; }
    h2 { font-size: clamp(1.4rem, 2.15vw, 2.05rem) !important; line-height: 1.2 !important; }
    ` : ''}
    ${customEdits.polishFooter ? `
    /* Senior Creative Director Auto-Fix: High-Contrast Luxury Brand Footer Lock */
    footer { background: linear-gradient(180deg, #0f172a 0%, #090d16 100%) !important; color: #e2e8f0 !important; border-top: 1px solid rgba(255,255,255,0.14) !important; }
    footer p, footer li, footer div, footer span, footer a { color: #e2e8f0 !important; }
    footer h3, footer h4, footer strong { color: #ffffff !important; }
    ` : ''}
    .nav-tab {
      padding: 6px 14px;
      border-radius: 9999px;
      transition: all 180ms ease;
    }
    .nav-tab:hover { color: #0f172a; }
    .nav-tab.active {
      background: #ffffff;
      color: var(--primary);
      font-weight: 800;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
    }
    .swiper-pagination-bullet-active { background: var(--primary) !important; }
    @keyframes vimsKenBurns {
      0% { transform: scale(1); }
      100% { transform: scale(1.06); }
    }
    .heroBgSwiper .swiper-slide-active img,
    .heroBentoSwiper .swiper-slide-active img,
    .heroSwiper .swiper-slide-active img {
      animation: vimsKenBurns 7.5s ease-in-out infinite alternate;
    }
    details > summary { list-style: none; }
    details > summary::-webkit-details-marker { display: none; }
    ${effectiveDarkSurface ? `
    /* Heritage Luxury (Gold Hairline) Dark Mode (WCAG Contrast Locked) */
    header.sticky { background: rgba(11, 9, 13, 0.92) !important; backdrop-filter: blur(16px) !important; -webkit-backdrop-filter: blur(16px) !important; border-bottom-color: rgba(212,175,55,0.28) !important; }
    header .text-slate-900, header .text-slate-800 { color: #f8fafc !important; }
    header .text-slate-600, header .text-slate-500 { color: #cbd5e1 !important; }
    header #hdr-city-sub { color: #FCD34D !important; }
    header #hdr-cart-btn, header #mob-menu-btn, header #lang-btn { background: rgba(255,255,255,0.12) !important; border-color: rgba(255,255,255,0.28) !important; color: #f8fafc !important; }
    header #hdr-cart-btn:hover, header #mob-menu-btn:hover, header #lang-btn:hover { background: rgba(255,255,255,0.22) !important; }
    header nav { background: rgba(255,255,255,0.08) !important; border-color: rgba(255,255,255,0.14) !important; }
    .vims-marquee-band { background: #141118 !important; border-color: rgba(255,255,255,0.12) !important; }
    .vims-marquee-track { color: #FCD34D !important; }
    .vims-eyebrow { color: #FCD34D !important; border-color: rgba(255,255,255,0.16) !important; }
    #services .cat-pill.bg-white, #services #catalog-search { background: rgba(255,255,255,0.10) !important; border-color: rgba(255,255,255,0.20) !important; color: #f1f5f9 !important; }
    #services .cat-pill.bg-white:hover { background: rgba(255,255,255,0.18) !important; }
    #services #catalog-search::placeholder { color: #94a3b8 !important; }
    #about .bg-amber-50 { background: rgba(245,158,11,0.18) !important; color: #FCD34D !important; border-color: rgba(245,158,11,0.35) !important; }
    #about summary .bg-slate-100 { background: rgba(255,255,255,0.14) !important; color: #f8fafc !important; }
    #home h1, #services h2, #gallery h2, #about h2, #about h3, #about h4, #about summary, #reviews-sec h3, #faq-sec h3, #faq-sec summary { color: #f8fafc !important; }
    .catalog-card, #gallery, #gallery a.glightbox, #about .bg-white, #about details.bg-white, #reviews-sec .bg-white, #faq-sec details.bg-white, #subpage-banner { background-color: #141418 !important; border-color: rgba(255,255,255,0.16) !important; color: #f8fafc !important; }
    header nav button.nav-tab.active { background: var(--primary) !important; color: #ffffff !important; }
    .catalog-card .text-slate-950, .catalog-card .text-slate-900, #about .text-slate-900, #reviews-sec .text-slate-900, #subpage-banner .text-slate-900 { color: #f8fafc !important; }
    .catalog-card .text-slate-700, .catalog-card .text-slate-800, #about .text-slate-700, #reviews-sec .text-slate-700, #gallery .text-slate-800 { color: #e2e8f0 !important; }
    #about .text-slate-500, #reviews-sec .text-slate-500, #gallery .text-slate-500, #subpage-banner .text-slate-700 { color: #cbd5e1 !important; }
    .catalog-card .bg-slate-50\\/85 { background: rgba(255,255,255,0.04) !important; border-top-color: rgba(255,255,255,0.08) !important; }
    ` : activeLayoutArchetype === 'cyber-3d' ? `
    /* Modern Aurora Tech Light Frosted Glassmorphism (Executive Studio Polish) */
    header.sticky { background: rgba(245, 247, 255, 0.84) !important; backdrop-filter: blur(16px) !important; -webkit-backdrop-filter: blur(16px) !important; border-bottom: 1px solid rgba(67, 56, 202, 0.12) !important; }
    ` : ''}
    /* Real Glassmorphism & Industry Surface Mode Styles (MS2) */
    .vims-glass-panel {
      background: rgba(255, 255, 255, 0.82);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.78);
      box-shadow: 0 22px 54px -14px rgba(15, 23, 42, 0.14);
    }
    .vims-glass-dark {
      background: rgba(15, 23, 42, 0.62);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.20);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.28);
    }
    .vims-glass-card {
      background: rgba(255, 255, 255, 0.88);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(67, 56, 202, 0.14);
      box-shadow: 0 20px 48px -14px rgba(15, 23, 42, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.9);
    }
    ${activeSurfaceMode === 'glassmorphic-luxury' ? `
    header.sticky { background: rgba(250, 248, 244, 0.76) !important; backdrop-filter: blur(16px) !important; -webkit-backdrop-filter: blur(16px) !important; }
    .catalog-card { background: rgba(255, 255, 255, 0.85) !important; backdrop-filter: blur(14px); border-radius: 1.5rem; border: 1px solid rgba(180, 83, 9, 0.22); box-shadow: 0 18px 42px -12px rgba(15, 23, 42, 0.10); }
    ` : (activeSurfaceMode === 'soft-botanical-petal' || activeSurfaceMode === 'luxe-studio-soft') ? `
    .catalog-card { border-radius: 1.75rem; border: 1px solid color-mix(in srgb, var(--primary) 13%, #ffffff); box-shadow: 0 20px 44px -14px color-mix(in srgb, var(--primary) 18%, transparent), 0 6px 16px rgba(15,23,42,0.04); }
    ` : activeSurfaceMode === 'editorial-lookbook' ? `
    .catalog-card { border-radius: 1rem; border: 1px solid color-mix(in srgb, var(--primary) 18%, #e2e8f0); box-shadow: 0 8px 24px -10px rgba(15,23,42,0.07); }
    ` : activeSurfaceMode === 'bold-precision-grid' ? `
    .catalog-card { border-radius: 0.875rem; border: 1.5px solid color-mix(in srgb, var(--primary) 20%, #cbd5e1); border-top: 3px solid var(--primary); box-shadow: 0 12px 28px -10px rgba(15,23,42,0.08); }
    ` : effectiveCatalogGridMode === 'lookbook-2col' ? `
      <!-- BLUEPRINT ARCHETYPE: Cartier / Aman / A24 Large 2-Column Editorial Lookbook Grid -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 gap-7">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white vims-hairline-card overflow-hidden flex flex-col justify-between" style="border-radius:var(--r-outer);">
            <div class="aspect-[16/10] overflow-hidden bg-slate-100 relative cursor-pointer" onclick="openItemModal(${idx})">
              ${card.photo ? `<img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-700" onerror="this.parentElement.style.display='none'" />` : ''}
            </div>
            <div class="p-6 sm:p-7 flex flex-col justify-between flex-1">
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="text-[10.5px] font-extrabold uppercase tracking-[0.2em]" style="color:var(--accent);">NO. 0${idx + 1} · ${esc(card.tag)}</span>
                  <span class="text-xs font-extrabold px-2.5 py-0.5 rounded-full text-white" style="background:var(--primary);">${esc(loc.currency)}<span data-price-idx="${idx}">${card.unitPrice}</span></span>
                </div>
                <h3 class="text-xl font-bold text-slate-950 mb-2 leading-snug" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
              </div>
              <div class="no-print pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">Inspect Piece</button>
                <button type="button" onclick="enquireItem(${idx})" class="px-4 py-2 rounded-full text-white text-xs font-extrabold inline-flex items-center gap-1.5" style="background:var(--primary);"><span>Enquire</span> ${SVG.arrow}</button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'horizontal-shelf' ? `
      <!-- BLUEPRINT ARCHETYPE: Aesop Apothecary Calm Flush Shelf Cards -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-b border-slate-300/80 py-6">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white p-5 rounded-xl border border-slate-200/80 flex flex-col justify-between h-full">
            <div>
              <div class="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest mb-3" style="color:var(--accent);"><span>Edition 0${idx + 1}</span><span>${esc(loc.currency)}${card.unitPrice}</span></div>
              ${card.photo ? `<div class="aspect-[4/3] overflow-hidden rounded-lg mb-4 bg-slate-100 cursor-pointer" onclick="openItemModal(${idx})"><img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" /></div>` : ''}
              <h3 class="text-lg font-bold text-slate-950 mb-2" style="font-family:var(--font-head);">${esc(card.title)}</h3>
              <p class="text-xs sm:text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
            </div>
            <div class="no-print pt-3 border-t border-slate-200/70 flex items-center justify-between">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-bold underline text-slate-700">${cardDetailLabel}</button>
              <button type="button" onclick="${lead._activeBackend.hasCommerceCart ? `addToSiteCart(${idx})` : `enquireItem(${idx})`}" class="px-3.5 py-1.5 rounded-lg text-white text-xs font-bold" style="background:var(--primary);">${lead._activeBackend.hasCommerceCart ? '+ Add' : 'Enquire →'}</button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'swiss-ruled' ? `
      <!-- BLUEPRINT ARCHETYPE: Porsche / Locomotive Swiss Ruled Specification Grid -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white rounded-lg border-2 border-slate-900/15 overflow-hidden flex flex-col justify-between">
            <div>
              ${card.photo ? `<div class="aspect-[16/9] overflow-hidden border-b border-slate-200 cursor-pointer bg-slate-100" onclick="openItemModal(${idx})"><img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" /></div>` : ''}
              <div class="p-5">
                <div class="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-[0.16em] mb-1.5" style="color:var(--accent);"><span>SPEC 0${idx + 1}</span><span>${esc(loc.currency)}${card.unitPrice}</span></div>
                <h3 class="text-lg font-bold text-slate-950 mb-2" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-xs leading-relaxed mb-3" style="color:var(--muted);">${esc(card.desc)}</p>
              </div>
            </div>
            <div class="no-print px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">View Specs</button>
              <button type="button" onclick="enquireItem(${idx})" class="px-3.5 py-1.5 rounded-md text-white text-xs font-extrabold" style="background:var(--primary);">Select →</button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : `
    .catalog-card {
      border-radius: 1.35rem;
      border: 1px solid color-mix(in srgb, var(--primary) 14%, rgba(148,163,184,0.28));
      box-shadow: 0 14px 36px -12px rgba(15,23,42,0.09), inset 0 1px 0 rgba(255,255,255,0.8);
    }
    `}
    /* Animated Top Accent Reveal on Card Hover (Nutrifield / Luma Micro-Craft) */
    .catalog-card {
      position: relative;
      transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 280ms cubic-bezier(0.22, 1, 0.36, 1), border-color 280ms ease;
    }
    .catalog-card:hover {
      transform: translateY(-4px);
      border-color: color-mix(in srgb, var(--primary) 34%, rgba(148,163,184,0.35));
      box-shadow: 0 24px 52px -14px rgba(15,23,42,0.16);
    }

    /* MS3: Magic UI Pause-on-Hover Marquee */
    @keyframes vimsMarquee {
      0% { transform: translateX(0); }
      100% { transform: translateX(-50%); }
    }
    .vims-marquee-track {
      width: max-content;
      animation: vimsMarquee 30s linear infinite;
    }
    .vims-marquee-track:hover { animation-play-state: paused; }

    /* MS3: Aceternity UI Subtle Radial Spotlight Card (Active ONLY when data-spotlight="true") */
    .catalog-card[data-spotlight="true"] {
      position: relative;
    }
    .catalog-card[data-spotlight="true"]::before {
      content: '';
      position: absolute;
      inset: 0;
      pointer-events: none;
      border-radius: inherit;
      opacity: 0;
      transition: opacity 220ms ease;
      background: radial-gradient(360px circle at var(--mx, 50%) var(--my, 50%), color-mix(in srgb, var(--primary) 13%, transparent), transparent 65%);
      z-index: 1;
    }
    .catalog-card[data-spotlight="true"]:hover::before { opacity: 1; }

    /* MS4: Barba-inspired Smooth Page View Transition */
    .page-fade-enter {
      animation: pageFadeIn 240ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    @keyframes pageFadeIn {
      from { opacity: 0.35; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }

    /* Skill 18: Clean A4 Printable Brochure Stylesheet */
    @media print {
      body { background: #ffffff !important; color: #000000 !important; }
      .no-print, #mob-drawer, #item-modal, .floating-cta { display: none !important; }
      [data-page-sec] { display: block !important; page-break-inside: avoid; }
      header { position: static !important; border-bottom: 2px solid #000 !important; }
    }
  </style>
</head>
<body class="${bodyTexCls}" ${isLiquidGlassVertical ? 'data-liquid-glass="true"' : ''}>
  ${showTopUtilityBar ? `
  <!-- Top Executive Utility Bar (Clinical & B2B Archetypes Only) -->
  <div class="no-print text-white/85 text-[11.5px] py-2 px-4 sm:px-7 border-b border-white/10" style="background:var(--dark);">
    <div class="max-w-7xl mx-auto flex items-center justify-between gap-3 overflow-hidden">
      <div class="flex items-center gap-4 min-w-0">
        <span class="inline-flex items-center gap-1.5 truncate" title="${esc(fullStreetAddress)}">${SVG.pin} <span class="truncate">${esc(fullStreetAddress)}</span></span>
        <span class="hidden md:inline-flex items-center gap-1.5 text-emerald-300 font-semibold shrink-0"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> ${esc(loc.hoursLabel)}</span>
      </div>
      <div class="flex items-center gap-4 shrink-0">
        <a href="tel:${esc(dialDigits)}" class="inline-flex items-center gap-1.5 font-semibold hover:text-white">${SVG.phone} <span>${esc(primaryPhoneClean)}</span></a>
        <a href="mailto:${esc(displayEmail)}" class="hidden sm:inline-flex items-center gap-1.5 hover:text-white">${SVG.mail} <span>${esc(displayEmail)}</span></a>
      </div>
    </div>
  </div>
  ` : ''}

  <!-- Skill 08: UNBREAKABLE 72px SINGLE-ROW STICKY GLASS HEADER -->
  <header class="sticky top-0 z-40 ${isLiquidGlassVertical && !effectiveDarkSurface ? 'vims-liquid-glass' : 'bg-white/95 backdrop-blur-xl'} border-b border-slate-200/80 h-[72px] shadow-[0_4px_24px_-4px_rgba(15,23,42,0.06)]">
    <div class="max-w-7xl mx-auto px-4 sm:px-7 h-full flex items-center justify-between flex-nowrap gap-3">
      <a href="#home" onclick="switchSitePage('home');return false;" class="flex items-center gap-3 min-w-0 no-underline group">
        ${
          logoUrl
            ? `<div class="px-2.5 py-1 rounded-xl bg-white border border-slate-200/80 shadow-2xs shrink-0"><img src="${esc(logoUrl)}" class="official-logo" alt="${esc(lead.businessName)}" onerror="this.parentElement.style.display='none';this.parentElement.nextElementSibling.style.display='flex';" /></div><div class="hidden shrink-0">${renderBespokeBrandCrestSvg(initials, p.primary, p.accent, recipe.vertical)}</div>`
            : renderBespokeBrandCrestSvg(initials, p.primary, p.accent, recipe.vertical)
        }
        <div class="min-w-0 ${logoUrl ? 'hidden sm:block' : ''}">
          <div class="font-extrabold text-[13.5px] sm:text-[15.5px] text-slate-900 line-clamp-1 max-w-[175px] sm:max-w-[290px] xl:max-w-[340px] tracking-tight" title="${esc(lead.businessName)}">${esc(lead.businessName)}</div>
          <div id="hdr-city-sub" class="text-[11px] font-semibold line-clamp-1 max-w-[175px] sm:max-w-[260px]" style="color:var(--primary);">${esc(cityShort)}</div>
        </div>
      </a>

      <nav class="hidden lg:flex items-center gap-1 bg-slate-100/90 border border-slate-200/75 p-1 rounded-full text-[13px] font-semibold text-slate-600 whitespace-nowrap shrink-0">
        <button type="button" data-nav="home" onclick="switchSitePage('home')" class="nav-tab active" data-i18n-ta="முகப்பு">Home</button>
        <button type="button" data-nav="about" onclick="switchSitePage('about')" class="nav-tab" data-i18n-ta="எங்களைப் பற்றி">About</button>
        <button type="button" data-nav="services" onclick="switchSitePage('services')" class="nav-tab" data-i18n-ta="சேவைகள்">${esc(p.navServiceWord)}</button>
        ${photoList.length > 0 ? `<button type="button" data-nav="gallery" onclick="switchSitePage('gallery')" class="nav-tab" data-i18n-ta="புகைப்படங்கள்">Gallery</button>` : ''}
        <button type="button" data-nav="contact" onclick="switchSitePage('contact')" class="nav-tab" data-i18n-ta="தொடர்புக்கு">Contact</button>
      </nav>

      <div class="no-print flex items-center gap-2 shrink-0">
        ${activeLayoutArchetype === 'compact-store-4col' ? `
          <div class="hidden xl:flex items-center relative">
            <span class="absolute left-2.5 top-1/2 -translate-y-1/2">${SVG.search}</span>
            <input type="search" id="hdr-catalog-search" oninput="filterSearchCatalog(this.value)" placeholder="Search products..." class="pl-8 pr-3 py-1.5 rounded-full border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 w-40 focus:outline-none focus:border-emerald-400" />
          </div>
        ` : ''}
        ${isTN ? `
          <button type="button" id="lang-btn" onclick="toggleSiteLanguage()" class="px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700 whitespace-nowrap transition">
            EN | தமிழ்
          </button>
        ` : ''}
        ${lead._activeBackend && lead._activeBackend.hasCommerceCart ? `
          <button type="button" id="hdr-cart-btn" onclick="toggleCartDrawer(true)" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-900 text-xs font-extrabold shadow-2xs whitespace-nowrap transition" title="View Shopping Cart">
            ${SVG.cart} <span id="hdr-cart-badge-count">0</span>
          </button>
        ` : ''}
        <button type="button" onclick="switchSitePage('contact')" class="hidden lg:inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-white text-xs font-bold shadow-md hover:opacity-95 whitespace-nowrap transition" style="background:var(--primary);">
          ${SVG.phone} <span data-i18n-ta="தொடர்பு கொள்ள">Enquire Now</span>
        </button>
        <button type="button" id="mob-menu-btn" onclick="toggleMobileDrawer(true)" aria-label="Open Menu" class="lg:hidden w-10 h-10 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-800">
          ${SVG.menu}
        </button>
      </div>
    </div>
  </header>

  <!-- Skill 08: Slide-Over Mobile / Compact Drawer Menu -->
  <div id="mob-drawer" class="fixed inset-0 z-50 hidden">
    <div class="absolute inset-0 bg-slate-950/50 backdrop-blur-xs" onclick="toggleMobileDrawer(false)"></div>
    <aside class="absolute right-0 top-0 bottom-0 w-72 max-w-[85vw] bg-white shadow-2xl p-6 flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between pb-4 mb-5 border-b border-slate-100">
          <span class="font-extrabold text-sm text-slate-900 truncate">${esc(lead.businessName)}</span>
          <button type="button" onclick="toggleMobileDrawer(false)" class="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700">${SVG.close}</button>
        </div>
        <div class="flex flex-col gap-1.5 text-sm font-bold text-slate-700">
          <button type="button" onclick="switchSitePage('home');toggleMobileDrawer(false);" class="text-left px-3.5 py-3 rounded-xl hover:bg-slate-100">Home</button>
          <button type="button" onclick="switchSitePage('about');toggleMobileDrawer(false);" class="text-left px-3.5 py-3 rounded-xl hover:bg-slate-100">About Us</button>
          <button type="button" onclick="switchSitePage('services');toggleMobileDrawer(false);" class="text-left px-3.5 py-3 rounded-xl hover:bg-slate-100">${esc(p.navServiceWord)}</button>
          ${photoList.length > 0 ? `<button type="button" onclick="switchSitePage('gallery');toggleMobileDrawer(false);" class="text-left px-3.5 py-3 rounded-xl hover:bg-slate-100">Photo Gallery</button>` : ''}
          <button type="button" onclick="switchSitePage('contact');toggleMobileDrawer(false);" class="text-left px-3.5 py-3 rounded-xl hover:bg-slate-100">Contact &amp; Map</button>
        </div>
      </div>
      <div class="pt-4 border-t border-slate-100 space-y-2.5">
        <a href="tel:${esc(dialDigits)}" class="w-full py-3 px-4 rounded-xl text-white text-xs font-extrabold flex items-center justify-center gap-2" style="background:var(--primary);">
          ${SVG.phone} <span>Call ${esc(primaryPhoneClean)}</span>
        </a>
        ${waDigits.length >= 10 ? `
          <a href="https://wa.me/${esc(waDigits)}" target="_blank" rel="noopener" class="w-full py-3 px-4 rounded-xl bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center gap-2">
            ${SVG.wa} <span>WhatsApp Desk</span>
          </a>
        ` : ''}
      </div>
    </aside>
  </div>

  <!-- Sub-Page Breadcrumb Banner -->
  <div id="subpage-banner" class="hidden bg-white border-b border-slate-200/80 py-5 px-5 sm:px-8">
    <div class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
      <div>
        <div class="text-xs font-semibold text-slate-400 mb-1">
          <button type="button" onclick="switchSitePage('home')" class="hover:underline">Home</button> &nbsp;/&nbsp; <span id="subpage-crumb" class="text-slate-700 font-bold">About</span>
        </div>
        <h2 id="subpage-title" class="text-2xl font-bold text-slate-900" style="font-family:var(--font-head);">About ${esc(lead.businessName)}</h2>
      </div>
      <button type="button" onclick="switchSitePage('home')" class="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50">← Full Overview</button>
    </div>
  </div>

  <!-- MULTI-ARCHETYPE COMPOSABLE HOME & SECTION ENGINE -->
  ${(() => {
    const { analyzeBackendRecipe } = require('./vimsBackendSkillEngine');
    const bk = lead.backendRecipe || analyzeBackendRecipe(lead);
    lead._computedOfferings = offerings;
    const basePrices = bk.taxConfig.baseUnitPrices || [240, 480, 180, 350, 620, 290];
    offerings.forEach((o, i) => { o.unitPrice = o.customUnitPrice || basePrices[i % basePrices.length] || 250; });
    lead._activeBackend = bk;

    const quickBarPullUp = designArchetype === 'calm_advisory_sanctuary' ? '-mt-7 relative z-20' : 'my-8';
    const quickBookingBarHtml = `
      <section class="no-print max-w-7xl mx-auto px-5 sm:px-8 ${quickBarPullUp} gsap-reveal" data-backend-skills="${esc((lead._activeBackend.activeSkillCodes || []).join(','))}">
        <div class="bg-white rounded-2xl shadow-[0_18px_45px_rgba(15,23,42,0.08)] border border-slate-200/85 p-5 md:p-6">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <span class="text-[11px] font-extrabold uppercase tracking-[0.15em]" style="color:var(--primary);" data-i18n-ta="உடனடி முன்பதிவு & ஆர்டர் டெஸ்க்">${lead._activeBackend.hasSlotBooking ? `Live Slot & Reservation Desk (${esc(loc.currency)})` : lead._activeBackend.hasQuoteCrm ? `Instant Project Quotation Desk (${esc(loc.currency)})` : `Quick Order & Callback Desk (${esc(loc.currency)})`}</span>
            <span class="text-xs text-slate-500 font-semibold">Direct Desk: ${esc(primaryPhoneClean)}</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 ${lead._activeBackend.hasSlotBooking ? 'lg:grid-cols-6' : 'lg:grid-cols-5'} gap-3 items-end">
            <div>
              <label class="block text-[11px] font-bold text-slate-500 uppercase mb-1">Your Name *</label>
              <input type="text" id="qb-name" placeholder="Full Name" class="w-full h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:border-slate-400" />
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-500 uppercase mb-1">Phone / WhatsApp *</label>
              <input type="tel" id="qb-phone" placeholder="Mobile Number" class="w-full h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:border-slate-400" />
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-500 uppercase mb-1">${esc(p.navServiceWord)}</label>
              <select id="qb-item" class="w-full h-[44px] px-3 py-0 leading-normal truncate rounded-xl border border-slate-200 text-sm bg-white text-slate-900">
                ${offerings.map((o) => `<option value="${esc(o.title)}">${esc(o.title)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-500 uppercase mb-1">Preferred Date</label>
              <input type="date" id="qb-date" min="${todayIso}" value="${todayIso}" class="w-full h-[44px] px-3.5 py-0 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm" />
            </div>
            ${lead._activeBackend.hasSlotBooking ? `
              <div>
                <label class="block text-[11px] font-bold text-slate-500 uppercase mb-1">Time Slot</label>
                <select id="qb-slot" class="w-full h-[44px] px-3 py-0 leading-normal truncate rounded-xl border border-slate-200 text-sm bg-white text-slate-900">
                  ${lead._activeBackend.timeSlots.map((sl) => `<option value="${esc(sl)}">${esc(sl)}</option>`).join('')}
                </select>
              </div>
            ` : ''}
            <button type="button" id="qb-btn" onclick="submitQuickBarEnquiry()" class="w-full h-[44px] px-4 rounded-xl text-white font-bold text-sm shadow-md hover:opacity-95 transition flex items-center justify-center gap-1.5 whitespace-nowrap" style="background:var(--primary);">
              <span data-i18n-ta="உடனே அனுப்புக">${lead._activeBackend.hasSlotBooking ? 'Book Slot' : lead._activeBackend.hasQuoteCrm ? 'Get Quote' : 'Confirm Now'}</span> ${SVG.arrow}
            </button>
          </div>
          <div id="qb-feedback" class="hidden mt-3 p-3 rounded-xl text-xs font-bold"></div>
        </div>
      </section>`;

    const trustBandHtml = p.trustSectionStyle === 'stat-ribbon' ? `
      <section data-creative-signature="${esc(designArchetype)}" class="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-4 gsap-reveal">
        <div class="rounded-3xl border p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" style="background:var(--surface); border-color:color-mix(in srgb, var(--primary) 18%, rgba(148,163,184,0.25));">
          ${content.pillars.map((pl) => `
            <div class="flex items-start gap-3.5">
              <div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white shadow-sm" style="background:var(--primary);">${pl.icon}</div>
              <div>
                <h3 class="text-sm font-extrabold mb-1" style="color:var(--text);">${esc(pl.title)}</h3>
                <p class="text-xs leading-relaxed" style="color:var(--muted);">${esc(pl.desc)}</p>
              </div>
            </div>
          `).join('')}
        </div>
      </section>
    ` : effectiveCatalogGridMode === 'lookbook-2col' ? `
      <!-- BLUEPRINT ARCHETYPE: Cartier / Aman / A24 Large 2-Column Editorial Lookbook Grid -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 gap-7">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white vims-hairline-card overflow-hidden flex flex-col justify-between" style="border-radius:var(--r-outer);">
            <div class="aspect-[16/10] overflow-hidden bg-slate-100 relative cursor-pointer" onclick="openItemModal(${idx})">
              ${card.photo ? `<img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-700" onerror="this.parentElement.style.display='none'" />` : ''}
            </div>
            <div class="p-6 sm:p-7 flex flex-col justify-between flex-1">
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="text-[10.5px] font-extrabold uppercase tracking-[0.2em]" style="color:var(--accent);">NO. 0${idx + 1} · ${esc(card.tag)}</span>
                  <span class="text-xs font-extrabold px-2.5 py-0.5 rounded-full text-white" style="background:var(--primary);">${esc(loc.currency)}<span data-price-idx="${idx}">${card.unitPrice}</span></span>
                </div>
                <h3 class="text-xl font-bold text-slate-950 mb-2 leading-snug" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
              </div>
              <div class="no-print pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">Inspect Piece</button>
                <button type="button" onclick="enquireItem(${idx})" class="px-4 py-2 rounded-full text-white text-xs font-extrabold inline-flex items-center gap-1.5" style="background:var(--primary);"><span>Enquire</span> ${SVG.arrow}</button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'horizontal-shelf' ? `
      <!-- BLUEPRINT ARCHETYPE: Aesop Apothecary Calm Flush Shelf Cards -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-b border-slate-300/80 py-6">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white p-5 rounded-xl border border-slate-200/80 flex flex-col justify-between h-full">
            <div>
              <div class="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest mb-3" style="color:var(--accent);"><span>Edition 0${idx + 1}</span><span>${esc(loc.currency)}${card.unitPrice}</span></div>
              ${card.photo ? `<div class="aspect-[4/3] overflow-hidden rounded-lg mb-4 bg-slate-100 cursor-pointer" onclick="openItemModal(${idx})"><img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" /></div>` : ''}
              <h3 class="text-lg font-bold text-slate-950 mb-2" style="font-family:var(--font-head);">${esc(card.title)}</h3>
              <p class="text-xs sm:text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
            </div>
            <div class="no-print pt-3 border-t border-slate-200/70 flex items-center justify-between">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-bold underline text-slate-700">${cardDetailLabel}</button>
              <button type="button" onclick="${lead._activeBackend.hasCommerceCart ? `addToSiteCart(${idx})` : `enquireItem(${idx})`}" class="px-3.5 py-1.5 rounded-lg text-white text-xs font-bold" style="background:var(--primary);">${lead._activeBackend.hasCommerceCart ? '+ Add' : 'Enquire →'}</button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'swiss-ruled' ? `
      <!-- BLUEPRINT ARCHETYPE: Porsche / Locomotive Swiss Ruled Specification Grid -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white rounded-lg border-2 border-slate-900/15 overflow-hidden flex flex-col justify-between">
            <div>
              ${card.photo ? `<div class="aspect-[16/9] overflow-hidden border-b border-slate-200 cursor-pointer bg-slate-100" onclick="openItemModal(${idx})"><img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" /></div>` : ''}
              <div class="p-5">
                <div class="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-[0.16em] mb-1.5" style="color:var(--accent);"><span>SPEC 0${idx + 1}</span><span>${esc(loc.currency)}${card.unitPrice}</span></div>
                <h3 class="text-lg font-bold text-slate-950 mb-2" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-xs leading-relaxed mb-3" style="color:var(--muted);">${esc(card.desc)}</p>
              </div>
            </div>
            <div class="no-print px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">View Specs</button>
              <button type="button" onclick="enquireItem(${idx})" class="px-3.5 py-1.5 rounded-md text-white text-xs font-extrabold" style="background:var(--primary);">Select →</button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : `
      <section data-creative-signature="${esc(designArchetype)}" class="max-w-7xl mx-auto px-5 sm:px-8 pt-10 md:pt-14 pb-5 gsap-reveal">
        <div class="rounded-[28px] p-7 sm:p-10 md:p-12 text-white shadow-[0_26px_65px_-15px_rgba(15,23,42,0.28)] relative overflow-hidden" style="background:linear-gradient(135deg, var(--dark) 0%, color-mix(in srgb, var(--primary) 52%, #070b14) 100%);">
          <div class="absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-20 blur-3xl pointer-events-none" style="background:var(--accent);"></div>
          <div class="flex flex-wrap items-end justify-between gap-4 pb-7 mb-7 border-b border-white/12 relative z-10">
            <div>
              <div class="text-[11px] font-extrabold uppercase tracking-[0.2em] text-amber-300 mb-1.5">★ ${esc(ratingNoStar)} • ${esc(lead.yearsRunning || 'Established Reputation')}</div>
              <h2 class="text-2xl sm:text-3xl font-bold tracking-tight" style="font-family:var(--font-head);">Why ${esc(cityShort)} Trusts ${esc(lead.businessName)}</h2>
            </div>
            <a href="tel:${esc(dialDigits)}" class="no-print px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-xs font-extrabold text-white inline-flex items-center gap-2 transition">
              ${SVG.phone} <span>${esc(primaryPhoneClean)}</span>
            </a>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 relative z-10">
            ${content.pillars.map((pl) => `
              <div class="rounded-2xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/15 p-6 transition duration-300 h-full backdrop-blur-xs">
                <div class="w-11 h-11 rounded-xl flex items-center justify-center mb-4 bg-white/15 text-amber-300 shadow-inner">${pl.icon}</div>
                <h3 class="text-[15.5px] font-extrabold text-white mb-1.5">${esc(pl.title)}</h3>
                <p class="text-xs sm:text-sm leading-relaxed text-white/75">${esc(pl.desc)}</p>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;

    const instantActionStripHtml = `
      <section class="no-print max-w-7xl mx-auto px-5 sm:px-8 my-8 gsap-reveal" data-backend-skills="${esc((lead._activeBackend.activeSkillCodes || []).join(','))}">
        <div class="rounded-3xl border border-slate-200/80 bg-white/95 backdrop-blur-md p-6 sm:p-7 shadow-[0_14px_40px_rgba(15,23,42,0.06)] flex flex-wrap items-center justify-between gap-4">
          <div class="min-w-0">
            <div class="text-[10.5px] font-extrabold uppercase tracking-[0.18em] mb-1" style="color:var(--primary);">Direct Priority Concierge • ${esc(cityShort)}</div>
            <div class="text-lg sm:text-xl font-bold text-slate-950" style="font-family:var(--font-head);">${lead._activeBackend.hasSlotBooking ? 'Reserve Your Consultation Slot or Pay Online' : 'Request Custom Quote, Order Online or Speak Directly'}</div>
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            <button type="button" onclick="switchSitePage('contact')" class="px-5 py-2.5 rounded-full text-white text-xs font-extrabold shadow-md hover:opacity-95 transition" style="background:var(--primary);">
              Open Enquiry Form →
            </button>
            <button type="button" onclick="openRazorpayPayModal()" class="px-4 py-2.5 rounded-full border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 transition">
              ${SVG.card} <span>Pay Online</span>
            </button>
          </div>
        </div>
      </section>`;

    lead._archetypeSlotAfterServices = '';
    lead._archetypeSlotAfterAbout = '';
    lead._trustBandHtml = trustBandHtml;
    lead._signatureBandHtml = signatureIndustryBandHtml;
    lead._instantActionStripHtml = instantActionStripHtml;
    lead._heroWrappedHtml = `<div data-page-sec="home" data-archetype="${designArchetype}" ${activeBp ? `data-blueprint="${esc(activeBp.code)}"` : ''}>${heroSectionHtml}\n${marqueeHtml}</div>`;
    if (activeBp) {
      return '';
    }
    if (activeLayoutArchetype === 'compact-store-4col' || activeLayoutArchetype === 'menu-board') {
      lead._archetypeSlotAfterServices = `${signatureIndustryBandHtml}\n${instantActionStripHtml}`;
      return `<div data-page-sec="home" data-archetype="${designArchetype}">${heroSectionHtml}\n${marqueeHtml}</div>`;
    }
    if (activeLayoutArchetype === 'dark-luxury' || activeLayoutArchetype === 'bento-showcase') {
      lead._archetypeSlotAfterAbout = instantActionStripHtml;
      return `<div data-page-sec="home" data-archetype="${designArchetype}">${heroSectionHtml}\n${marqueeHtml}\n${signatureIndustryBandHtml}</div>`;
    }
    if (activeLayoutArchetype === 'industrial-counter' || activeLayoutArchetype === 'cyber-3d') {
      lead._archetypeSlotAfterServices = instantActionStripHtml;
      return `<div data-page-sec="home" data-archetype="${designArchetype}">${heroSectionHtml}\n${trustBandHtml}</div>`;
    }
    if (activeLayoutArchetype === 'zigzag-suites') {
      lead._archetypeSlotAfterServices = instantActionStripHtml;
      return `<div data-page-sec="home" data-archetype="zigzag-suites">${heroSectionHtml}\n${trustBandHtml}</div>`;
    }
    return `<div data-page-sec="home" data-archetype="clinical-portal">${heroSectionHtml}\n${trustBandHtml}</div>`;
  })()}

  ${(() => {
    const SEC_SERVICES = `
  <!-- PAGE SECTION: SERVICES / PRODUCTS CATALOGUE -->
  <section id="services" data-page-sec="home services" class="max-w-7xl mx-auto px-5 sm:px-8 py-11 md:py-14 gsap-reveal">
    <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-7">
      <div>
        <div class="vims-eyebrow inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-[0.16em] mb-2" style="background:color-mix(in srgb, var(--primary) 13%, var(--surface)); color:var(--primary);" data-i18n-ta="சிறப்புப் பிரிவுகள் & தயாரிப்புகள்">${/^signature\b/i.test(p.navServiceWord) ? esc(p.navServiceWord) : `Signature ${esc(p.navServiceWord)}`}</div>
        <h2 class="text-2xl sm:text-3xl font-bold tracking-tight" style="font-family:var(--font-head); color:var(--text);">Explore Our ${esc(p.navServiceWord)}</h2>
      </div>
      <div class="no-print flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
        ${recipe.enableLiveSearch ? `
          <div class="relative w-full sm:w-52 shrink-0">
            <span class="absolute left-3 top-1/2 -translate-y-1/2">${SVG.search}</span>
            <input type="search" id="catalog-search" oninput="filterSearchCatalog(this.value)" placeholder="Search ${esc(p.navServiceWord.toLowerCase())}..." class="pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-slate-400 w-full shadow-2xs" />
          </div>
        ` : ''}
        <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
        ${(() => {
          const isAcad = activeLayoutArchetype === 'clinical-portal' && clinicalSubtype === 'academic';
          const isMed = activeLayoutArchetype === 'clinical-portal' && clinicalSubtype !== 'academic';
          const isSalon = activeSurfaceMode === 'luxe-studio-soft';
          const labels = isAcad
            ? [`All Courses (${offerings.length})`, 'Core Academics', 'Campus & Labs', 'Admissions']
            : isMed
              ? [`All Departments (${offerings.length})`, 'Specialist Care', 'Diagnostics', 'Outpatient & Surgery']
              : isSalon
                ? [`All Treatments (${offerings.length})`, 'Signature Rituals', 'Popular Care', 'Packages']
                : [`All (${offerings.length})`, 'Signature', 'Popular', 'Custom & Bulk'];
          return `
        <button type="button" onclick="filterCatalog('ALL', this)" class="cat-pill shrink-0 whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-bold text-white shadow-xs transition" style="background:var(--primary);">${labels[0]}</button>
        <button type="button" onclick="filterCatalog('Signature', this)" class="cat-pill shrink-0 whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition">${labels[1]}</button>
        <button type="button" onclick="filterCatalog('Popular', this)" class="cat-pill shrink-0 whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition">${labels[2]}</button>
        <button type="button" onclick="filterCatalog('Custom', this)" class="cat-pill shrink-0 whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition">${labels[3]}</button>`;
        })()}
        <button type="button" onclick="printBrochure()" class="shrink-0 whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 inline-flex items-center gap-1.5 transition" title="Save or Print Company Profile PDF">
          ${SVG.print} <span>Brochure PDF</span>
        </button>
        </div>
      </div>
    </div>

    ${effectiveCatalogGridMode === 'menu-board' ? `
      <!-- ARCHETYPE 4: 2-Column Clean Menu Board (no broken dotted leaders or unstyled yellow pills) -->
      <div id="catalog-grid" class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        ${offerings.map((card, idx) => {
          const usMenuPacks = regUpper === 'US' ? ['Box of 6', 'Dozen', 'Party Box'] : ['250g', '500g', '1kg'];
          const portionOpts = (Array.isArray(card.packSizes) && card.packSizes.length && regUpper !== 'US')
            ? card.packSizes
            : ((recipe.vertical === 'bakery' || recipe.vertical === 'indian_sweets_mithai') ? usMenuPacks : []);
          return `
          <article
            data-cat="${esc(card.tag)}"
            data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}"
            class="catalog-card group bg-white vims-hairline-card p-5 flex items-start gap-4 hover:shadow-lg transition"
            style="border-radius:var(--r-outer);"
          >
            ${card.photo ? `
              <div class="w-24 h-24 sm:w-28 sm:h-28 overflow-hidden shrink-0 bg-slate-100 cursor-pointer relative" style="border-radius:var(--r-inner);" onclick="openItemModal(${idx})">
                <img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" onerror="this.parentElement.style.display='none'" />
              </div>
            ` : ''}
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-3 mb-1.5">
                <h3 class="text-base sm:text-[17px] font-extrabold text-slate-950 leading-snug cursor-pointer hover:underline" style="font-family:var(--font-head);" onclick="openItemModal(${idx})">${esc(card.title)}</h3>
                <span class="shrink-0 font-extrabold text-sm px-2.5 py-0.5 rounded-lg text-white" style="background:var(--primary);">${esc(loc.currency)}<span data-price-idx="${idx}">${card.unitPrice}</span></span>
              </div>
              <p class="text-xs sm:text-sm leading-relaxed mb-2.5" style="color:var(--muted);">${esc(card.desc)}</p>
              ${portionOpts.length ? `
                <div class="no-print flex flex-wrap gap-1.5 mb-3" data-pack-group="${idx}">
                  ${portionOpts.map((pk, pIdx) => `
                    <button type="button" onclick="selectPackSize(${idx}, '${esc(pk)}', this)" class="pack-pill px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border transition ${pIdx === 0 ? 'text-white border-transparent' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}" style="${pIdx === 0 ? 'background:var(--primary);' : ''}">${esc(pk)}</button>
                  `).join('')}
                </div>
              ` : ''}
              <div class="no-print flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                <button type="button" onclick="openItemModal(${idx})" class="text-xs font-bold text-slate-700 hover:underline">${cardDetailLabel}</button>
                ${lead._activeBackend.hasCommerceCart
                  ? `<button type="button" onclick="addToSiteCart(${idx})" class="px-3.5 py-1.5 rounded-xl text-white text-xs font-extrabold shadow-xs hover:opacity-95" style="background:var(--primary);">+ Pre-Order / Cart</button>`
                  : `<button type="button" onclick="enquireItem(${idx})" class="px-3.5 py-1.5 rounded-xl text-white text-xs font-extrabold shadow-xs hover:opacity-95" style="background:var(--primary);">${recipe.vertical === 'restaurant' ? 'Book Table / Order →' : 'Enquire Now →'}</button>`
                }
              </div>
            </div>
          </article>
        `;
        }).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'zigzag-suites' ? `
      <!-- ARCHETYPE 1: Hotel / Resort Alternating Split Zigzag Suite & Banquet Rows -->
      <div id="catalog-grid" class="space-y-8">
        ${offerings.map((card, idx) => `
          <article
            data-cat="${esc(card.tag)}"
            data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}"
            class="catalog-card group rounded-3xl overflow-hidden shadow-md hover:shadow-xl transition grid grid-cols-1 lg:grid-cols-12 items-stretch"
          >
            <div class="lg:col-span-5 ${idx % 2 === 1 ? 'lg:order-2' : ''} aspect-[16/10] lg:aspect-[4/3] lg:self-center lg:m-4 lg:rounded-2xl overflow-hidden bg-slate-100 relative cursor-pointer" onclick="openItemModal(${idx})">
              ${card.photo ? `<img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" onerror="this.style.display='none'" />` : ''}
              <span class="absolute top-4 left-4 px-3 py-1 rounded-full bg-slate-950/80 text-white text-[10.5px] font-extrabold uppercase tracking-wider">${recipe.vertical === 'hospitality' ? `SUITE 0${idx + 1}` : (recipe.vertical === 'travel_tourism' ? `PACKAGE 0${idx + 1}` : `0${idx + 1}`)} • ${esc(card.tag)}</span>
            </div>
            <div class="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between gap-3 mb-2">
                  <h3 class="text-xl sm:text-2xl font-bold text-slate-950" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                  <span class="shrink-0 font-extrabold text-sm px-3 py-1 rounded-full text-white" style="background:var(--primary);">${esc(loc.currency)}${card.unitPrice}</span>
                </div>
                <p class="text-sm sm:text-[15px] leading-relaxed mb-5" style="color:var(--muted);">${esc(card.desc)}</p>
                <div class="flex flex-wrap gap-2 mb-6">
                  ${card.specs.map((sp) => `<span class="px-3 py-1 rounded-full text-xs font-semibold border border-slate-200/80 text-slate-700">✓ ${esc(sp)}</span>`).join('')}
                </div>
              </div>
              <div class="no-print flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200/70">
                <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">${recipe.vertical === 'hospitality' ? 'Inspect Suite &amp; Tariff →' : (recipe.vertical === 'travel_tourism' ? 'Inspect Route &amp; Fare →' : 'Inspect Details →')}</button>
                <button type="button" onclick="enquireItem(${idx})" class="px-5 py-2.5 rounded-full text-white text-xs font-extrabold shadow-sm inline-flex items-center gap-1.5" style="background:var(--primary);"><span>Check Availability</span> ${SVG.arrow}</button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'compact-store-4col' ? `
      <!-- ARCHETYPE 3: Grocery 4-Column Compact E-Commerce Product Storefront -->
      <div id="catalog-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        ${offerings.map((card, idx) => {
          const usStorePacks = regUpper === 'US' ? ['Standard', 'Family Pack', 'Bulk'] : ['500g', '1kg', 'Bulk'];
          const pSizes = (Array.isArray(card.packSizes) && card.packSizes.length && regUpper !== 'US') ? card.packSizes : usStorePacks;
          return `
          <article
            data-cat="${esc(card.tag)}"
            data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}"
            class="catalog-card group bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-lg transition flex flex-col justify-between"
          >
            <div>
              <div class="aspect-square overflow-hidden bg-slate-100 relative cursor-pointer" onclick="openItemModal(${idx})">
                ${card.photo ? `<img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" onerror="this.parentElement.style.display='none'" />` : ''}
                <span class="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-extrabold uppercase">In Stock</span>
              </div>
              <div class="p-4">
                <div class="flex items-center justify-between gap-2 mb-1.5">
                  <span class="text-[10px] font-extrabold uppercase tracking-wider" style="color:var(--primary);">${esc(card.tag)}</span>
                  <span class="shrink-0 font-extrabold text-xs px-2.5 py-0.5 rounded-md text-white" style="background:var(--primary);">${esc(loc.currency)}<span data-price-idx="${idx}">${card.unitPrice}</span></span>
                </div>
                <h3 class="text-sm sm:text-[15.5px] font-extrabold text-slate-950 mb-1.5 line-clamp-2" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-xs leading-relaxed line-clamp-2 mb-3" style="color:var(--muted);">${esc(card.desc)}</p>
                <div class="no-print flex flex-wrap gap-1 mb-2" data-pack-group="${idx}">
                  ${pSizes.map((pk, pIdx) => `
                    <button type="button" onclick="selectPackSize(${idx}, '${esc(pk)}', this)" class="pack-pill px-2 py-0.5 rounded text-[10.5px] font-bold border ${pIdx === 0 ? 'text-white border-transparent' : 'bg-slate-50 text-slate-700 border-slate-200'}" style="${pIdx === 0 ? 'background:var(--primary);' : ''}">${esc(pk)}</button>
                  `).join('')}
                </div>
              </div>
            </div>
            <div class="no-print p-3.5 pt-0 flex gap-2">
              <button type="button" onclick="addToSiteCart(${idx})" class="w-full py-2 rounded-xl text-white text-xs font-extrabold shadow-xs hover:opacity-95 inline-flex items-center justify-center gap-1.5" style="background:var(--primary);">
                ${SVG.cart} <span>+ Add to Cart</span>
              </button>
            </div>
          </article>
        `;
        }).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'clinical-portal' ? `
      <!-- ARCHETYPE 6: Hospital / Clinic & School / College 2-Column Structured Department / Course Cards -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 gap-6">
        ${offerings.map((card, idx) => `
          <article
            data-cat="${esc(card.tag)}"
            data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}"
            class="catalog-card group bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs hover:shadow-lg transition flex flex-col justify-between"
          >
            <div>
              <div class="flex items-start gap-4 mb-4">
                ${card.photo ? `<img src="${esc(card.photo)}" alt="${esc(card.title)}" onclick="openItemModal(${idx})" class="w-20 h-20 rounded-2xl object-cover ${imgObjCls} shrink-0 cursor-pointer border border-slate-200/60" onerror="this.style.display='none'" />` : ''}
                <div>
                  <span class="inline-block px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider mb-1.5" style="background:color-mix(in srgb, var(--primary) 12%, white); color:var(--primary);">${esc(card.tag)}</span>
                  <h3 class="text-lg font-extrabold text-slate-950 leading-snug" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                </div>
              </div>
              <p class="text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
              <ul class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs font-semibold text-slate-700 mb-5">
                ${card.specs.map((sp) => `<li class="flex items-center gap-1.5"><span style="color:var(--primary);">✓</span> <span>${esc(sp)}</span></li>`).join('')}
              </ul>
            </div>
            <div class="no-print pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">${clinicalSubtype === 'academic' ? 'Curriculum & Fees' : 'Department Details'}</button>
              <button type="button" onclick="enquireItem(${idx})" class="px-4 py-2 rounded-xl text-white text-xs font-extrabold inline-flex items-center gap-1.5" style="background:var(--primary);">
                <span>${clinicalSubtype === 'academic' ? 'Apply / Enquire' : 'Book Appointment'}</span> ${SVG.arrow}
              </button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'dark-luxury' ? `
      <!-- ARCHETYPE 5: Jewellery / Gold Heritage Dark Luxury Gold-Hairline Gallery Grid -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        ${offerings.map((card, idx) => `
          <article
            data-cat="${esc(card.tag)}"
            data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}"
            data-spotlight="true"
            class="catalog-card group rounded-2xl overflow-hidden flex flex-col justify-between h-full"
          >
            <div class="relative z-10">
              ${card.photo ? `
                <div class="aspect-[4/3] overflow-hidden relative bg-[#0b090d]">
                  <a href="${esc(card.photo)}" class="glightbox block w-full h-full" data-gallery="brand-gallery" data-description="${esc(card.title)}">
                    <img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-700" onerror="this.parentElement.style.display='none'" />
                  </a>
                  <span class="no-print absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full bg-black/75 border border-amber-400/40 text-amber-200 text-[10px] font-bold inline-flex items-center gap-1 pointer-events-none">${SVG.zoom} <span>Macro View</span></span>
                </div>
              ` : ''}
              <div class="p-6">
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-amber-300">EDITION 0${idx + 1} · ${esc(card.tag)}</span>
                  <span class="px-2.5 py-0.5 rounded-full text-xs font-bold border border-amber-400/40 text-amber-200">${esc(loc.currency)}${card.unitPrice}</span>
                </div>
                <h3 class="text-lg font-bold text-amber-50 mb-2 leading-snug" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-sm leading-relaxed mb-4 text-slate-300">${esc(card.desc)}</p>
                <ul class="space-y-1.5 text-xs font-medium text-amber-100/85">
                  ${card.specs.slice(0, 2).map((sp) => `<li class="flex items-center gap-2"><span class="text-amber-300">✦</span> <span>${esc(sp)}</span></li>`).join('')}
                </ul>
              </div>
            </div>
            <div class="no-print relative z-10 px-6 py-4 border-t border-amber-400/20 flex items-center justify-between gap-2 bg-black/25">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-amber-200 hover:underline">View Purity Specs</button>
              <button type="button" onclick="enquireItem(${idx})" class="px-4 py-2 rounded-full text-white text-xs font-extrabold border border-amber-400/40 inline-flex items-center gap-1.5" style="background:var(--primary);">
                <span>Book Vault Visit</span> ${SVG.arrow}
              </button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'cyber-3d' ? `
      <!-- ARCHETYPE 7: Tech / Startup Executive Light Glassmorphism Studio Cards -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        ${offerings.map((card, idx) => `
          <article
            data-cat="${esc(card.tag)}"
            data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}"
            data-spotlight="true"
            class="catalog-card vims-glass-card backdrop-blur-md group rounded-2xl overflow-hidden flex flex-col justify-between h-full"
          >
            <div>
              ${card.photo ? `
                <div class="aspect-[16/9] overflow-hidden bg-slate-100 relative cursor-pointer border-b border-slate-200/70" onclick="openItemModal(${idx})">
                  <img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover object-[50%_15%] group-hover:scale-105 transition duration-500" onerror="this.parentElement.style.display='none'" />
                  <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md border border-indigo-200/80 text-[10px] font-extrabold uppercase tracking-wider shadow-2xs" style="color:var(--primary);">0${idx + 1} · ${esc(card.tag)}</span>
                </div>
              ` : ''}
              <div class="p-6 relative z-10">
                ${!card.photo ? `<div class="mb-2.5"><span class="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-indigo-50 border border-indigo-200/80" style="color:var(--primary);">0${idx + 1} · ${esc(card.tag)}</span></div>` : ''}
                <h3 class="text-lg sm:text-xl font-bold text-slate-950 mb-2 leading-snug" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">${esc(card.desc)}</p>
                <ul class="space-y-1.5 text-xs text-slate-700 font-medium">
                  ${card.specs.slice(0, 3).map((sp) => `<li class="flex items-center gap-2"><span class="text-indigo-600 font-bold">✓</span> <span>${esc(sp)}</span></li>`).join('')}
                </ul>
              </div>
            </div>
            <div class="no-print px-6 py-4 bg-slate-50/85 border-t border-slate-200/70 flex items-center justify-between gap-2 relative z-10">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold hover:underline" style="color:var(--primary);">Architecture Specs →</button>
              <button type="button" onclick="enquireItem(${idx})" class="px-4 py-2 rounded-full text-white text-xs font-extrabold shadow-xs hover:opacity-95 transition" style="background:linear-gradient(135deg, var(--primary), var(--accent));">Request Scope</button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'industrial-counter' ? `
      <!-- ARCHETYPE 8: Industrial / Builders Precision Technical Specification Cards -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        ${offerings.map((card, idx) => `
          <article
            data-cat="${esc(card.tag)}"
            data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}"
            class="catalog-card group bg-white rounded-xl overflow-hidden flex flex-col justify-between h-full"
          >
            <div>
              ${card.photo ? `
                <div class="aspect-[16/9] overflow-hidden bg-slate-900 relative cursor-pointer" onclick="openItemModal(${idx})">
                  <img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover object-[50%_15%] group-hover:scale-105 transition duration-500" onerror="this.parentElement.style.display='none'" />
                  <span class="absolute top-3 left-3 px-2.5 py-1 rounded bg-slate-950/85 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider">SPEC 0${idx + 1}</span>
                </div>
              ` : ''}
              <div class="p-5">
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="text-[10.5px] font-extrabold uppercase tracking-wider" style="color:var(--primary);">${esc(card.tag)} Grade</span>
                  <span class="text-xs font-extrabold text-slate-900">Est. ${esc(loc.currency)}${card.unitPrice}</span>
                </div>
                <h3 class="text-lg font-extrabold text-slate-950 mb-2 leading-snug" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-xs sm:text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
                <div class="rounded-lg bg-slate-50 border border-slate-200/80 divide-y divide-slate-200/70 text-xs">
                  ${card.specs.slice(0, 3).map((sp, si) => `
                    <div class="px-3 py-1.5 flex items-center justify-between gap-2">
                      <span class="text-slate-500 font-semibold">Spec 0${si + 1}</span>
                      <span class="text-slate-800 font-bold text-right">${esc(sp)}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>
            <div class="no-print px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">Full Spec Sheet</button>
              <button type="button" onclick="enquireItem(${idx})" class="px-4 py-2 rounded-lg text-white text-xs font-extrabold inline-flex items-center gap-1.5" style="background:var(--primary);">
                <span>Request RFQ</span> ${SVG.arrow}
              </button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'lookbook-2col' ? `
      <!-- BLUEPRINT ARCHETYPE: Cartier / Aman / A24 Large 2-Column Editorial Lookbook Grid -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 gap-7">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white vims-hairline-card overflow-hidden flex flex-col justify-between" style="border-radius:var(--r-outer);">
            <div class="aspect-[16/10] overflow-hidden bg-slate-100 relative cursor-pointer" onclick="openItemModal(${idx})">
              ${card.photo ? `<img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-700" onerror="this.parentElement.style.display='none'" />` : ''}
            </div>
            <div class="p-6 sm:p-7 flex flex-col justify-between flex-1">
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="text-[10.5px] font-extrabold uppercase tracking-[0.2em]" style="color:var(--accent);">NO. 0${idx + 1} · ${esc(card.tag)}</span>
                  <span class="text-xs font-extrabold px-2.5 py-0.5 rounded-full text-white" style="background:var(--primary);">${esc(loc.currency)}<span data-price-idx="${idx}">${card.unitPrice}</span></span>
                </div>
                <h3 class="text-xl font-bold text-slate-950 mb-2 leading-snug" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
              </div>
              <div class="no-print pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">Inspect Piece</button>
                <button type="button" onclick="enquireItem(${idx})" class="px-4 py-2 rounded-full text-white text-xs font-extrabold inline-flex items-center gap-1.5" style="background:var(--primary);"><span>Enquire</span> ${SVG.arrow}</button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'horizontal-shelf' ? `
      <!-- BLUEPRINT ARCHETYPE: Aesop Apothecary Calm Flush Shelf Cards -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-b border-slate-300/80 py-6">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white p-5 rounded-xl border border-slate-200/80 flex flex-col justify-between h-full">
            <div>
              <div class="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest mb-3" style="color:var(--accent);"><span>Edition 0${idx + 1}</span><span>${esc(loc.currency)}${card.unitPrice}</span></div>
              ${card.photo ? `<div class="aspect-[4/3] overflow-hidden rounded-lg mb-4 bg-slate-100 cursor-pointer" onclick="openItemModal(${idx})"><img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" /></div>` : ''}
              <h3 class="text-lg font-bold text-slate-950 mb-2" style="font-family:var(--font-head);">${esc(card.title)}</h3>
              <p class="text-xs sm:text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
            </div>
            <div class="no-print pt-3 border-t border-slate-200/70 flex items-center justify-between">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-bold underline text-slate-700">${cardDetailLabel}</button>
              <button type="button" onclick="${lead._activeBackend.hasCommerceCart ? `addToSiteCart(${idx})` : `enquireItem(${idx})`}" class="px-3.5 py-1.5 rounded-lg text-white text-xs font-bold" style="background:var(--primary);">${lead._activeBackend.hasCommerceCart ? '+ Add' : 'Enquire →'}</button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'swiss-ruled' ? `
      <!-- BLUEPRINT ARCHETYPE: Porsche / Locomotive Swiss Ruled Specification Grid -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white rounded-lg border-2 border-slate-900/15 overflow-hidden flex flex-col justify-between">
            <div>
              ${card.photo ? `<div class="aspect-[16/9] overflow-hidden border-b border-slate-200 cursor-pointer bg-slate-100" onclick="openItemModal(${idx})"><img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" /></div>` : ''}
              <div class="p-5">
                <div class="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-[0.16em] mb-1.5" style="color:var(--accent);"><span>SPEC 0${idx + 1}</span><span>${esc(loc.currency)}${card.unitPrice}</span></div>
                <h3 class="text-lg font-bold text-slate-950 mb-2" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-xs leading-relaxed mb-3" style="color:var(--muted);">${esc(card.desc)}</p>
              </div>
            </div>
            <div class="no-print px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">View Specs</button>
              <button type="button" onclick="enquireItem(${idx})" class="px-3.5 py-1.5 rounded-md text-white text-xs font-extrabold" style="background:var(--primary);">Select →</button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : `
      <!-- ARCHETYPE 2: Asymmetric Bento Showcase Grid (Florist Soft Petal / Boutique Lookbook / Salon Soft UI) -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        ${offerings.map((card, idx) => `
          <article
            data-cat="${esc(card.tag)}"
            data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}"
            data-spotlight="${recipe.enableSpotlight ? 'true' : 'false'}"
            class="catalog-card group bg-white overflow-hidden flex ${idx === 0 ? 'lg:col-span-2 lg:flex-row flex-col' : 'flex-col'} justify-between h-full"
          >
            <div class="${idx === 0 ? 'lg:w-1/2' : ''} overflow-hidden bg-slate-100 relative cursor-pointer ${idx === 0 ? 'aspect-[16/10] lg:aspect-[4/3] lg:self-center lg:m-4 lg:rounded-2xl' : (card.isPortraitProduct ? 'aspect-square' : 'aspect-[4/3]')}" onclick="openItemModal(${idx})">
              ${card.photo ? `<img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-700" onerror="this.parentElement.style.display='none'" />` : ''}
            </div>
            <div class="${idx === 0 ? 'lg:w-1/2 p-7' : 'p-6'} flex flex-col justify-between flex-1">
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="text-[10.5px] font-extrabold uppercase tracking-wider" style="color:var(--primary);">0${idx + 1} · ${esc(card.tag)}</span>
                  <span class="px-2.5 py-0.5 rounded-full text-white text-xs font-extrabold shrink-0" style="background:var(--primary);">${esc(loc.currency)}<span data-price-idx="${idx}">${card.unitPrice}</span></span>
                </div>
                <h3 class="text-lg sm:text-xl font-bold text-slate-950 mb-2 leading-snug" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
                <ul class="space-y-1.5 text-xs font-medium text-slate-700 mb-4">
                  ${card.specs.slice(0, 2).map((sp) => `<li class="flex items-center gap-2"><span class="w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-extrabold text-white shrink-0" style="background:var(--primary);">✓</span> <span>${esc(sp)}</span></li>`).join('')}
                </ul>
              </div>
              <div class="no-print pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">View Details</button>
                ${lead._activeBackend.hasCommerceCart
                  ? `<button type="button" onclick="addToSiteCart(${idx})" class="px-4 py-2 rounded-full text-white text-xs font-extrabold shadow-xs hover:opacity-95" style="background:var(--primary);">+ Add Order</button>`
                  : `<button type="button" onclick="enquireItem(${idx})" class="px-4 py-2 rounded-full text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm hover:opacity-95" style="background:var(--primary);"><span>${recipe.enableSlotBookingModal ? 'Book Slot' : 'Enquire Now'}</span> ${SVG.arrow}</button>`
                }
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    `}
  </section>
  `;
    const SEC_GALLERY = photoList.length > 0 ? `
  <!-- PAGE SECTION: PHOTO GALLERY -->
    <section id="gallery" data-page-sec="home gallery" class="py-11 md:py-14 bg-white border-y border-slate-200/80 gsap-reveal">
      <div class="max-w-7xl mx-auto px-5 sm:px-8">
        <div class="flex flex-wrap items-end justify-between gap-4 mb-7">
          <div>
            <div class="vims-eyebrow text-[11px] font-extrabold uppercase tracking-[0.18em] mb-1.5" style="color:var(--primary);" data-i18n-ta="புகைப்படத் தொகுப்பு">Visual Showcase</div>
            <h2 class="text-2xl sm:text-3xl font-bold tracking-tight" style="font-family:var(--font-head); color:var(--text);">Inside ${esc(lead.businessName)}</h2>
          </div>
          <span class="text-xs font-semibold text-slate-500">Click any photograph for Full-Screen High Definition View</span>
        </div>
        ${useMosaicGallery ? `
          <div class="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            ${photoList.slice(0, 6).map((ph, idx) => {
              const rawAlt = String(ph.alt || '').trim();
              const isValidAlt = rawAlt.length >= 5 && !/\.(jpg|jpeg|png|webp|gif)|[_-]\d{2,}|live rendered|slider|homepage|gallery|services|untitled/i.test(rawAlt);
              const cleanCaption = isValidAlt ? rawAlt : (offerings[idx % offerings.length]?.title || lead.businessName);
              const spanCls = idx === 0 ? 'col-span-2 aspect-[16/9]' : 'aspect-[4/3]';
              return `
                <a href="${esc(ph.url)}" class="glightbox group block bg-white vims-hairline-card overflow-hidden hover:shadow-xl transition ${idx === 0 ? 'col-span-2' : ''}" style="border-radius:var(--r-outer);" data-gallery="brand-gallery" data-description="${esc(cleanCaption)}">
                  <div class="${spanCls} overflow-hidden relative bg-slate-100">
                    <img src="${esc(ph.url)}" alt="${esc(cleanCaption)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" onerror="this.closest('a').style.display='none'" />
                  </div>
                </a>`;
            }).join('')}
          </div>
        ` : effectiveCatalogGridMode === 'lookbook-2col' ? `
      <!-- BLUEPRINT ARCHETYPE: Cartier / Aman / A24 Large 2-Column Editorial Lookbook Grid -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 gap-7">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white vims-hairline-card overflow-hidden flex flex-col justify-between" style="border-radius:var(--r-outer);">
            <div class="aspect-[16/10] overflow-hidden bg-slate-100 relative cursor-pointer" onclick="openItemModal(${idx})">
              ${card.photo ? `<img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-700" onerror="this.parentElement.style.display='none'" />` : ''}
            </div>
            <div class="p-6 sm:p-7 flex flex-col justify-between flex-1">
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="text-[10.5px] font-extrabold uppercase tracking-[0.2em]" style="color:var(--accent);">NO. 0${idx + 1} · ${esc(card.tag)}</span>
                  <span class="text-xs font-extrabold px-2.5 py-0.5 rounded-full text-white" style="background:var(--primary);">${esc(loc.currency)}<span data-price-idx="${idx}">${card.unitPrice}</span></span>
                </div>
                <h3 class="text-xl font-bold text-slate-950 mb-2 leading-snug" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
              </div>
              <div class="no-print pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">Inspect Piece</button>
                <button type="button" onclick="enquireItem(${idx})" class="px-4 py-2 rounded-full text-white text-xs font-extrabold inline-flex items-center gap-1.5" style="background:var(--primary);"><span>Enquire</span> ${SVG.arrow}</button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'horizontal-shelf' ? `
      <!-- BLUEPRINT ARCHETYPE: Aesop Apothecary Calm Flush Shelf Cards -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-b border-slate-300/80 py-6">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white p-5 rounded-xl border border-slate-200/80 flex flex-col justify-between h-full">
            <div>
              <div class="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest mb-3" style="color:var(--accent);"><span>Edition 0${idx + 1}</span><span>${esc(loc.currency)}${card.unitPrice}</span></div>
              ${card.photo ? `<div class="aspect-[4/3] overflow-hidden rounded-lg mb-4 bg-slate-100 cursor-pointer" onclick="openItemModal(${idx})"><img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" /></div>` : ''}
              <h3 class="text-lg font-bold text-slate-950 mb-2" style="font-family:var(--font-head);">${esc(card.title)}</h3>
              <p class="text-xs sm:text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
            </div>
            <div class="no-print pt-3 border-t border-slate-200/70 flex items-center justify-between">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-bold underline text-slate-700">${cardDetailLabel}</button>
              <button type="button" onclick="${lead._activeBackend.hasCommerceCart ? `addToSiteCart(${idx})` : `enquireItem(${idx})`}" class="px-3.5 py-1.5 rounded-lg text-white text-xs font-bold" style="background:var(--primary);">${lead._activeBackend.hasCommerceCart ? '+ Add' : 'Enquire →'}</button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'swiss-ruled' ? `
      <!-- BLUEPRINT ARCHETYPE: Porsche / Locomotive Swiss Ruled Specification Grid -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white rounded-lg border-2 border-slate-900/15 overflow-hidden flex flex-col justify-between">
            <div>
              ${card.photo ? `<div class="aspect-[16/9] overflow-hidden border-b border-slate-200 cursor-pointer bg-slate-100" onclick="openItemModal(${idx})"><img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" /></div>` : ''}
              <div class="p-5">
                <div class="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-[0.16em] mb-1.5" style="color:var(--accent);"><span>SPEC 0${idx + 1}</span><span>${esc(loc.currency)}${card.unitPrice}</span></div>
                <h3 class="text-lg font-bold text-slate-950 mb-2" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-xs leading-relaxed mb-3" style="color:var(--muted);">${esc(card.desc)}</p>
              </div>
            </div>
            <div class="no-print px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">View Specs</button>
              <button type="button" onclick="enquireItem(${idx})" class="px-3.5 py-1.5 rounded-md text-white text-xs font-extrabold" style="background:var(--primary);">Select →</button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : `
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          ${photoList.slice(0, 8).map((ph, idx) => {
            const rawAlt = String(ph.alt || '').trim();
            const isValidAlt = rawAlt.length >= 5 && !/\.(jpg|jpeg|png|webp|gif)|[_-]\d{2,}|live rendered|slider|homepage|gallery|services|untitled/i.test(rawAlt);
            const cleanCaption = isValidAlt ? rawAlt : (offerings[idx % offerings.length]?.title || lead.businessName);
            return `
            <a href="${esc(ph.url)}" class="glightbox group block bg-white vims-hairline-card overflow-hidden hover:shadow-xl transition" style="border-radius:var(--r-outer);padding:6px;" data-gallery="brand-gallery" data-description="${esc(cleanCaption)}">
              <div class="aspect-[4/3] overflow-hidden relative bg-slate-100" style="border-radius:var(--r-inner);">
                <img src="${esc(ph.url)}" alt="${esc(cleanCaption)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" onerror="this.closest('a').style.display='none'" />
              </div>
              <div class="px-2 pt-2.5 pb-1.5 text-xs font-bold text-slate-800 truncate">${esc(cleanCaption)}</div>
            </a>`;
          }).join('')}
        </div>
        `}
        ${mediaVideos.length ? `
          <div class="mt-10 pt-8 border-t border-slate-200/80">
            <div class="flex flex-wrap items-end justify-between gap-3 mb-5">
              <div>
                <div class="vims-eyebrow text-[11px] font-extrabold uppercase tracking-[0.18em] mb-1" style="color:var(--primary);">Featured Commercials &amp; Films</div>
                <h3 class="text-xl sm:text-2xl font-bold tracking-tight" style="font-family:var(--font-head); color:var(--text);">Official Brand Showcase Videos</h3>
              </div>
              <span class="text-xs font-semibold text-slate-500">Click any film to watch inside our HD Cinema Player</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-${Math.min(3, Math.max(2, mediaVideos.length))} gap-5">
              ${mediaVideos.map((vid, vIdx) => {
                const thumb = vid.thumbUrl || [sp1, sp2, sp3, firstHeroImg].filter(Boolean)[vIdx % Math.max(1, [sp1, sp2, sp3, firstHeroImg].filter(Boolean).length)] || firstHeroImg;
                return `
                  <button type="button" onclick="openVideoModal(${vIdx})" class="group text-left bg-white rounded-3xl overflow-hidden border border-slate-200/85 shadow-sm hover:shadow-xl transition">
                    <div class="aspect-video relative overflow-hidden bg-slate-950">
                      ${thumb ? `<img src="${esc(thumb)}" alt="${esc(vid.title || lead.businessName)}" class="w-full h-full object-cover ${imgObjCls} opacity-85 group-hover:scale-105 transition duration-500" onerror="this.style.display='none'" />` : ''}
                      <div class="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent flex flex-col items-center justify-center p-4">
                        <span class="w-14 h-14 rounded-full bg-white/95 text-slate-950 shadow-2xl flex items-center justify-center text-lg font-extrabold group-hover:scale-110 transition">▶</span>
                        <span class="mt-2.5 px-3 py-1 rounded-full bg-slate-950/80 border border-white/20 text-white text-[11px] font-bold tracking-wide backdrop-blur-xs">Watch Commercial Film</span>
                      </div>
                    </div>
                    <div class="p-4 flex items-center justify-between gap-3">
                      <span class="text-xs sm:text-sm font-extrabold text-slate-900 truncate">${esc(vid.title || `${lead.businessName} Showcase`)}</span>
                      <span class="text-[10.5px] font-extrabold uppercase tracking-wider shrink-0" style="color:var(--primary);">${vid.kind === 'mp4' ? 'HD Video' : 'Video →'}</span>
                    </div>
                  </button>`;
              }).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    </section>
  ` : '';
    const SEC_ABOUT = `
  <!-- PAGE SECTION: ABOUT US & 3-STEP WORKFLOW -->
  <section id="about" data-page-sec="home about" class="max-w-7xl mx-auto px-5 sm:px-8 py-11 md:py-14 gsap-reveal">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      <div class="${showThreeStepGuide ? 'lg:col-span-6' : 'lg:col-span-7'}">
        <div class="vims-eyebrow text-[11px] font-extrabold uppercase tracking-[0.18em] mb-1.5" style="color:var(--primary);" data-i18n-ta="எங்கள் வரலாறு & தரம்">About &amp; Quality Promise</div>
        <h2 class="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight mb-5" style="font-family:var(--font-head);">${esc(lead.businessName)}</h2>
        <div class="space-y-4 text-sm md:text-[15.5px] leading-relaxed mb-6" style="color:var(--muted);">
          ${aboutParas.map((par) => `<p>${esc(par)}</p>`).join('')}
        </div>
        <div class="inline-flex flex-wrap items-center gap-3 px-4 py-2.5 rounded-xl bg-white border border-slate-200/80 text-xs font-bold text-slate-700 shadow-2xs">
          <span class="vims-eyebrow" style="color:var(--primary);">✓ ${esc(lead.yearsRunning || 'Established Studio')}</span>
          <span class="text-slate-300">|</span>
          <span>★ ${esc(ratingNoStar)}</span>
          <span class="text-slate-300">|</span>
          <span>${esc(cityShort)} Direct Desk</span>
        </div>
      </div>

      ${showThreeStepGuide ? `
        <div class="lg:col-span-6 ${isLiquidGlassVertical ? 'vims-liquid-glass' : 'bg-white'} vims-hairline-card p-6 md:p-8" style="border-radius:var(--r-outer);" ${(isAnatomyVertical || isBlueprintProcessVertical) ? 'data-niche-craft="anatomy-diagram"' : ''}>
          <div class="flex items-center justify-between gap-2 mb-2">
            <div class="vims-eyebrow text-[11px] font-extrabold uppercase tracking-[0.18em]" style="color:var(--primary);">${isAnatomyVertical ? 'Interactive Isometric Architecture' : (isBlueprintProcessVertical ? 'Interactive Execution Flow' : 'How We Serve You')}</div>
            ${(isAnatomyVertical || isBlueprintProcessVertical) ? '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border shrink-0" style="background:var(--primary-tint);color:var(--primary);border-color:var(--hairline);">Tap Step</span>' : ''}
          </div>
          <h3 class="text-xl font-bold mb-4 text-slate-900" style="font-family:var(--font-head);">${(isAnatomyVertical || isBlueprintProcessVertical) ? `${esc(lead.businessName)} • Process Blueprint` : 'Simple 3-Step Experience'}</h3>
          ${(isAnatomyVertical || isBlueprintProcessVertical) ? `
            ${isAnatomyVertical ? `<div class="iso mb-4 rounded-2xl border p-3 bg-slate-50/80" data-theme="light" style="border-color:var(--hairline);">${buildAnatomyIsoSvg(content.process, effectivePrimaryHex, 0)}</div>` : ''}
            <div class="grid grid-cols-3 gap-2 mb-4 relative">
              ${content.process.map((st, idx) => `
                <button type="button" data-anatomy-btn="${idx}" data-active="${idx === 0 ? 'true' : 'false'}" aria-pressed="${idx === 0 ? 'true' : 'false'}" onclick="selectAnatomyStage(${idx})" class="anatomy-node text-left p-3 rounded-xl border transition cursor-pointer ${idx === 0 ? 'is-active text-white shadow-md' : 'bg-white text-slate-800 hover:bg-slate-50'}" style="border-color:${idx === 0 ? 'var(--primary)' : 'var(--hairline)'};background-color:${idx === 0 ? 'var(--primary)' : '#ffffff'};color:${idx === 0 ? '#ffffff' : '#1e293b'};">
                  <div class="text-[10px] font-extrabold uppercase tracking-wider opacity-85">STAGE ${esc(st.step)}</div>
                  <div class="text-xs font-extrabold mt-0.5 line-clamp-2">${esc(st.title)}</div>
                </button>
              `).join('')}
            </div>
            <div id="anatomy-detail-card" class="rounded-2xl p-4 sm:p-5 border bg-slate-50/95" style="border-color:var(--hairline);">
              <div id="anatomy-detail-step" class="text-[10.5px] font-extrabold uppercase tracking-wider mb-1" style="color:var(--primary);">STEP ${esc(content.process[0]?.step || '01')} VERIFIED WORKFLOW</div>
              <h4 id="anatomy-detail-title" class="text-base font-extrabold text-slate-900 mb-1.5">${esc(content.process[0]?.title || '')}</h4>
              <p id="anatomy-detail-desc" class="text-xs sm:text-sm leading-relaxed text-slate-600">${esc(content.process[0]?.desc || '')}</p>
            </div>
          ` : `
            <div class="space-y-5">
              ${content.process.map((st) => `
                <div class="flex items-start gap-4">
                  <div class="w-9 h-9 rounded-xl text-white font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5" style="background:var(--primary);">${esc(st.step)}</div>
                  <div>
                    <h4 class="text-sm font-extrabold text-slate-900 mb-1">${esc(st.title)}</h4>
                    <p class="text-xs sm:text-sm leading-relaxed" style="color:var(--muted);">${esc(st.desc)}</p>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      ` : effectiveCatalogGridMode === 'lookbook-2col' ? `
      <!-- BLUEPRINT ARCHETYPE: Cartier / Aman / A24 Large 2-Column Editorial Lookbook Grid -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 gap-7">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white vims-hairline-card overflow-hidden flex flex-col justify-between" style="border-radius:var(--r-outer);">
            <div class="aspect-[16/10] overflow-hidden bg-slate-100 relative cursor-pointer" onclick="openItemModal(${idx})">
              ${card.photo ? `<img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-700" onerror="this.parentElement.style.display='none'" />` : ''}
            </div>
            <div class="p-6 sm:p-7 flex flex-col justify-between flex-1">
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="text-[10.5px] font-extrabold uppercase tracking-[0.2em]" style="color:var(--accent);">NO. 0${idx + 1} · ${esc(card.tag)}</span>
                  <span class="text-xs font-extrabold px-2.5 py-0.5 rounded-full text-white" style="background:var(--primary);">${esc(loc.currency)}<span data-price-idx="${idx}">${card.unitPrice}</span></span>
                </div>
                <h3 class="text-xl font-bold text-slate-950 mb-2 leading-snug" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
              </div>
              <div class="no-print pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">Inspect Piece</button>
                <button type="button" onclick="enquireItem(${idx})" class="px-4 py-2 rounded-full text-white text-xs font-extrabold inline-flex items-center gap-1.5" style="background:var(--primary);"><span>Enquire</span> ${SVG.arrow}</button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'horizontal-shelf' ? `
      <!-- BLUEPRINT ARCHETYPE: Aesop Apothecary Calm Flush Shelf Cards -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-b border-slate-300/80 py-6">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white p-5 rounded-xl border border-slate-200/80 flex flex-col justify-between h-full">
            <div>
              <div class="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest mb-3" style="color:var(--accent);"><span>Edition 0${idx + 1}</span><span>${esc(loc.currency)}${card.unitPrice}</span></div>
              ${card.photo ? `<div class="aspect-[4/3] overflow-hidden rounded-lg mb-4 bg-slate-100 cursor-pointer" onclick="openItemModal(${idx})"><img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" /></div>` : ''}
              <h3 class="text-lg font-bold text-slate-950 mb-2" style="font-family:var(--font-head);">${esc(card.title)}</h3>
              <p class="text-xs sm:text-sm leading-relaxed mb-4" style="color:var(--muted);">${esc(card.desc)}</p>
            </div>
            <div class="no-print pt-3 border-t border-slate-200/70 flex items-center justify-between">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-bold underline text-slate-700">${cardDetailLabel}</button>
              <button type="button" onclick="${lead._activeBackend.hasCommerceCart ? `addToSiteCart(${idx})` : `enquireItem(${idx})`}" class="px-3.5 py-1.5 rounded-lg text-white text-xs font-bold" style="background:var(--primary);">${lead._activeBackend.hasCommerceCart ? '+ Add' : 'Enquire →'}</button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : effectiveCatalogGridMode === 'swiss-ruled' ? `
      <!-- BLUEPRINT ARCHETYPE: Porsche / Locomotive Swiss Ruled Specification Grid -->
      <div id="catalog-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        ${offerings.map((card, idx) => `
          <article data-cat="${esc(card.tag)}" data-search="${esc(`${card.title} ${card.desc} ${(card.specs || []).join(' ')}`.toLowerCase())}" class="catalog-card group bg-white rounded-lg border-2 border-slate-900/15 overflow-hidden flex flex-col justify-between">
            <div>
              ${card.photo ? `<div class="aspect-[16/9] overflow-hidden border-b border-slate-200 cursor-pointer bg-slate-100" onclick="openItemModal(${idx})"><img src="${esc(card.photo)}" alt="${esc(card.title)}" class="w-full h-full object-cover ${imgObjCls} group-hover:scale-105 transition duration-500" /></div>` : ''}
              <div class="p-5">
                <div class="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-[0.16em] mb-1.5" style="color:var(--accent);"><span>SPEC 0${idx + 1}</span><span>${esc(loc.currency)}${card.unitPrice}</span></div>
                <h3 class="text-lg font-bold text-slate-950 mb-2" style="font-family:var(--font-head);">${esc(card.title)}</h3>
                <p class="text-xs leading-relaxed mb-3" style="color:var(--muted);">${esc(card.desc)}</p>
              </div>
            </div>
            <div class="no-print px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button type="button" onclick="openItemModal(${idx})" class="text-xs font-extrabold text-slate-700 hover:underline">View Specs</button>
              <button type="button" onclick="enquireItem(${idx})" class="px-3.5 py-1.5 rounded-md text-white text-xs font-extrabold" style="background:var(--primary);">Select →</button>
            </div>
          </article>
        `).join('')}
      </div>
    ` : `
        <div class="lg:col-span-5 rounded-3xl overflow-hidden border border-slate-200/80 shadow-lg bg-slate-100 aspect-[4/3] relative">
          ${(() => {
            const aboutPhoto = photoList.find((ph) => ph?.url && !heroUsedBaseUrls.has(String(ph.url).split('?')[0])) || heroBgSlides[1] || heroBgSlides[0];
            return aboutPhoto ? `<img src="${esc(aboutPhoto.url)}" alt="${esc(lead.businessName)}" class="w-full h-full object-cover ${imgObjCls}" />` : '';
          })()}
          <div class="px-4 py-2.5 bg-white/95 border-t border-slate-200/80 text-slate-800 text-xs font-bold">${esc(lead.businessName)} • ${esc(cityShort)}</div>
        </div>
      `}
    </div>
  </section>
  `;
    const SEC_REVIEWS = `
    <section id="reviews-sec" data-page-sec="home about" class="max-w-7xl mx-auto px-5 sm:px-8 py-8 gsap-reveal">
      <div class="flex items-end justify-between gap-4 mb-4">
        <div>
          <div class="vims-eyebrow text-[11px] font-extrabold uppercase tracking-[0.18em] mb-1" style="color:var(--primary);">Client Feedback</div>
          <h3 class="text-xl sm:text-2xl font-bold tracking-tight" style="font-family:var(--font-head);">What Clients Say</h3>
        </div>
        <span class="text-xs font-extrabold px-3 py-1 rounded-full border border-slate-200 bg-white text-slate-700">★ ${esc(ratingNoStar)}</span>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        ${content.reviews.slice(0, 3).map((rv) => `
          <div class="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col justify-between gap-3">
            <p class="text-[13px] leading-snug text-slate-700">"${esc(rv.text)}"</p>
            <div class="flex items-center justify-between pt-2.5 border-t border-slate-100">
              <div class="flex items-center gap-2 min-w-0">
                <span class="w-6 h-6 rounded-full text-white text-[10px] font-extrabold flex items-center justify-center shrink-0" style="background:var(--primary);">${esc(String(rv.author || 'C')[0].toUpperCase())}</span>
                <div class="min-w-0">
                  <div class="text-xs font-extrabold text-slate-900 truncate">${esc(rv.author)}</div>
                  <div class="text-[10.5px] text-slate-500 truncate">${esc(rv.role)} • ${esc(cityShort)}</div>
                </div>
              </div>
              <span class="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/70 shrink-0">★ 5.0</span>
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    </section>
  `;
    const SEC_FAQ = `
    <section id="faq-sec" data-page-sec="home about" class="max-w-7xl mx-auto px-5 sm:px-8 pb-10 gsap-reveal">
    <div class="max-w-4xl">
      <div class="vims-eyebrow text-[11px] font-extrabold uppercase tracking-[0.18em] mb-1" style="color:var(--primary);">Helpful Information</div>
      <h3 class="text-xl sm:text-2xl font-bold mb-4" style="font-family:var(--font-head);">Quick Answers</h3>
      <div class="space-y-2.5">
        ${content.faqs.map((f, i) => `
          <details class="group bg-white rounded-xl border border-slate-200/80 px-4 py-3.5 shadow-2xs" ${i === 0 ? 'open' : ''}>
            <summary class="cursor-pointer font-bold text-sm text-slate-900 flex items-center justify-between gap-4">
              <span>${esc(f.q)}</span>
              <span class="w-6 h-6 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold group-open:rotate-45 transition shrink-0">+</span>
            </summary>
            <p class="mt-2.5 pt-2.5 border-t border-slate-100 text-xs sm:text-sm leading-relaxed" style="color:var(--muted);">${esc(f.a)}</p>
          </details>
        `).join('')}
      </div>
    </div>
  </section>
  `;
    const SEC_CONTACT = `
  <!-- PAGE SECTION: CONTACT, LIVE EMBEDDED INTERACTIVE MAP & WORKING SQLITE FORM -->
  <section id="contact" data-page-sec="home contact" class="max-w-7xl mx-auto px-5 sm:px-8 pb-14 gsap-reveal">
    <div class="rounded-3xl overflow-hidden shadow-[0_22px_55px_rgba(15,23,42,0.08)] border border-slate-200/85 bg-white grid grid-cols-1 lg:grid-cols-12">
      <div class="lg:col-span-5 p-7 sm:p-9 text-white flex flex-col justify-between" style="background:linear-gradient(145deg, ${p.dark} 0%, color-mix(in srgb, var(--primary) 62%, #090d16) 100%);">
        <div>
          <div class="text-[11px] font-bold uppercase tracking-[0.18em] text-white/70 mb-2">Location &amp; Direct Desk</div>
          <h3 class="text-2xl font-bold mb-3" style="font-family:var(--font-head);">${esc(lead.businessName)}</h3>
          <div class="space-y-3 text-sm mb-6">
            <div class="flex items-start gap-2.5">${SVG.pin} <span class="text-white/95 leading-snug">${esc(fullStreetAddress)}</span></div>
            <div class="flex items-center gap-2.5">${SVG.clock} <span class="text-amber-300 font-semibold">${esc(loc.hoursLabel)}</span></div>
            <div class="flex items-center gap-2.5">${SVG.phone} <a href="tel:${esc(dialDigits)}" class="font-bold text-white underline">${esc(primaryPhoneClean)}</a></div>
            <div class="flex items-center gap-2.5">${SVG.mail} <a href="mailto:${esc(displayEmail)}" class="text-white/90 break-all">${esc(displayEmail)}</a></div>
          </div>

          <div
            class="no-print relative rounded-2xl overflow-hidden border border-white/25 shadow-lg bg-slate-100 h-56 mb-4"
            title="Official Location Map"
          >
            <iframe
              title="Location Map for ${esc(lead.businessName)}"
              src="https://maps.google.com/maps?q=${mapQuery}&t=&z=15&ie=UTF8&iwloc=&output=embed"
              class="w-full h-full border-0 bg-slate-100"
              loading="eager"
              referrerpolicy="no-referrer-when-downgrade"
            ></iframe>
          </div>
        </div>
        <a href="${esc(lead.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${mapQuery}`)}" target="_blank" rel="noopener" class="no-print inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition">
          ${SVG.pin} <span>Open Turn-by-Turn Directions in Google Maps ↗</span>
        </a>
        ${isMapPosterVertical && mapPosterTheme ? `
          <div data-niche-craft="map-to-poster" data-maptoposter-theme="${esc(mapPosterTheme.name)}" class="no-print mt-4 rounded-2xl p-4 border relative overflow-hidden" style="background:${esc(mapPosterTheme.bg)};color:${esc(mapPosterTheme.text)};border-color:${esc(hexToRgba(mapPosterTheme.gradient_color || effectivePrimaryHex, 0.45))};">
            <svg class="absolute -right-2 -bottom-2 w-24 h-20 opacity-20 pointer-events-none" viewBox="0 0 100 80" fill="none" aria-hidden="true">
              <path d="M5 20 Q 35 5, 70 25 T 95 45 M10 55 Q 45 35, 85 65" stroke="${esc(mapPosterTheme.text || '#ffffff')}" stroke-width="1.8" stroke-dasharray="3 3"/>
              <circle cx="52" cy="36" r="4" fill="${esc(mapPosterTheme.gradient_color || '#f59e0b')}"/>
            </svg>
            <div class="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-current/15 relative z-10">
              <span class="text-[10px] font-extrabold uppercase tracking-[0.2em] opacity-85">CITY ATLAS • ${esc(String(mapPosterTheme.name).replace(/_/g, ' ').toUpperCase())}</span>
              <span class="text-[10px] font-bold opacity-80">${esc(loc.schemaCountry)} · ${esc(cityShort)}</span>
            </div>
            <div class="text-sm font-extrabold tracking-tight relative z-10">${esc(cityShort)} Landmark Precinct</div>
            <div class="text-xs opacity-85 mt-0.5 truncate relative z-10">${esc(fullStreetAddress)}</div>
          </div>
        ` : ''}
      </div>

      <div class="lg:col-span-7 p-7 sm:p-10 bg-white text-slate-900">
        <div class="text-[11px] font-extrabold uppercase tracking-[0.18em] mb-1.5" style="color:var(--primary);" data-i18n-ta="நேரடி தகவல் & ஆர்டர் படிவம்">Priority Order, Enquiry &amp; Callback Desk</div>
        <h3 class="text-2xl font-bold mb-2 text-slate-950" style="font-family:var(--font-head);" data-i18n-ta="உங்கள் தேவையை இங்கே அனுப்புங்கள்">Send an Official Enquiry</h3>
        <p class="text-xs sm:text-sm text-slate-500 mb-6">Your request is logged directly with ${esc(lead.businessName)}'s priority desk for immediate follow-up.</p>

        <input type="text" id="f-hp" class="hidden" tabindex="-1" autocomplete="off" />

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
            <input type="text" id="f-name" class="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-400" placeholder="Enter your name" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">${esc(phoneFieldLabel)}</label>
            <input type="tel" id="f-phone" class="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-400" placeholder="${esc(phoneFieldPlaceholder)}" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Requirement / Item</label>
            <input type="text" id="f-subj" class="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-400" placeholder="e.g. ${esc(offerings[0]?.title || lead.category)}" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">${esc(dateFieldLabel)}</label>
            <input type="date" id="f-date" min="${todayIso}" value="${todayIso}" class="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-400" />
          </div>
        </div>

        ${lead._activeBackend.hasFileUpload ? `
          <div class="mb-4">
            <label class="block text-xs font-bold text-slate-700 mb-1">${esc(lead._activeBackend.uploadLabel)}</label>
            <input type="file" id="f-file" accept="image/*,.pdf" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50" />
          </div>
        ` : ''}

        <div class="mb-5">
          <label class="block text-xs font-bold text-slate-700 mb-1">Additional Details</label>
          <textarea id="f-msg" rows="3" class="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-400" placeholder="${esc(formNotesPlaceholder)}"></textarea>
        </div>

        <div class="no-print grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <button type="button" id="f-submit-btn" onclick="submitLeadForm(false)" class="w-full py-3.5 px-6 rounded-xl text-white font-bold text-sm shadow-md hover:opacity-95 transition inline-flex items-center justify-center gap-2" style="background:var(--primary);">
            <span id="f-submit-txt" data-i18n-ta="விவரம் பதிவு செய்க">${lead._activeBackend.hasQuoteCrm ? 'Request Official Quotation' : 'Submit Priority Request'}</span> ${SVG.arrow}
          </button>
          <button type="button" onclick="openRazorpayPayModal()" class="w-full py-3.5 px-6 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-900 font-bold text-xs sm:text-sm transition inline-flex items-center justify-center gap-2">
            ${SVG.card} <span>${esc(onlineCheckoutLabel)}</span>
          </button>
        </div>
        <div id="f-feedback" class="hidden mt-4 p-4 rounded-xl text-xs font-bold"></div>
      </div>
    </div>
  </section>
  `;
    if (activeBp) {
      const SECTION_BLOCKS = {
        hero: lead._heroWrappedHtml || '',
        trust: lead._trustBandHtml || '',
        signature: lead._signatureBandHtml || '',
        services: SEC_SERVICES,
        gallery: SEC_GALLERY,
        about: SEC_ABOUT,
        reviews: SEC_REVIEWS,
        faq: SEC_FAQ,
        contact: SEC_CONTACT
      };
      const seq = Array.isArray(activeBp.sectionOrder) ? [...activeBp.sectionOrder] : ['hero', 'services', 'gallery', 'about', 'reviews', 'faq', 'contact'];
      for (const reqKey of ['hero', 'services', 'gallery', 'about', 'reviews', 'faq', 'contact']) {
        if (!seq.includes(reqKey)) seq.push(reqKey);
      }
      return seq.map((k) => SECTION_BLOCKS[k] || '').filter(Boolean).join('\n');
    }
    return [
      SEC_SERVICES,
      lead._archetypeSlotAfterServices || '',
      SEC_GALLERY,
      SEC_ABOUT,
      SEC_REVIEWS,
      SEC_FAQ,
      lead._archetypeSlotAfterAbout || '',
      SEC_CONTACT
    ].filter(Boolean).join('\n');
  })()}

  <!-- Skill 09 + BS-13: 4-Column Executive Footer + Mandatory Legal Policies (Privacy / Terms / Refund) -->
  <footer class="text-white/80 pt-12 pb-20 px-5 sm:px-8 text-xs border-t border-white/10" style="background:var(--dark);">
    <div class="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-9 border-b border-white/10">
      <div>
        <div class="text-white font-extrabold text-base mb-2">${esc(lead.businessName)}</div>
        <p class="text-white/65 leading-relaxed mb-3">${esc(lead.category)} — ${esc(fullStreetAddress)}.</p>
        <div class="text-emerald-300 font-semibold mb-2.5">${esc(loc.hoursLabel)}</div>
        ${(lead.instagramUrl || lead.facebookUrl || (lead.youtubeUrl && !/results\?search_query/i.test(lead.youtubeUrl)) || (lead.linkedinUrl && !/search\/results/i.test(lead.linkedinUrl))) ? `
          <div class="no-print flex flex-wrap gap-2 pt-1 text-[11px] font-semibold">
            ${lead.instagramUrl ? `<a href="${esc(lead.instagramUrl)}" target="_blank" rel="noopener" class="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white">Instagram ↗</a>` : ''}
            ${lead.facebookUrl ? `<a href="${esc(lead.facebookUrl)}" target="_blank" rel="noopener" class="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white">Facebook ↗</a>` : ''}
            ${(lead.youtubeUrl && !/results\?search_query/i.test(lead.youtubeUrl)) ? `<a href="${esc(lead.youtubeUrl)}" target="_blank" rel="noopener" class="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white">YouTube ↗</a>` : ''}
            ${(lead.linkedinUrl && !/search\/results/i.test(lead.linkedinUrl)) ? `<a href="${esc(lead.linkedinUrl)}" target="_blank" rel="noopener" class="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white">LinkedIn ↗</a>` : ''}
          </div>
        ` : ''}
      </div>
      <div>
        <div class="text-white font-bold uppercase tracking-wider text-[11px] mb-3">Navigation &amp; Policies</div>
        <ul class="space-y-2">
          <li><button type="button" onclick="switchSitePage('home')" class="hover:text-white">Home Overview</button></li>
          <li><button type="button" onclick="switchSitePage('about')" class="hover:text-white">About &amp; Quality</button></li>
          <li><button type="button" onclick="switchSitePage('services')" class="hover:text-white">${esc(p.navServiceWord)}</button></li>
          ${photoList.length > 0 ? `<li><button type="button" onclick="switchSitePage('gallery')" class="hover:text-white">Visual Gallery</button></li>` : ''}
          <li><button type="button" onclick="switchSitePage('contact')" class="hover:text-white">Contact &amp; Map</button></li>
          <li class="pt-1 border-t border-white/10 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-white/70">
            <button type="button" onclick="openLegalPolicyModal('privacy')" class="hover:text-white underline underline-offset-2">Privacy Policy</button>
            <button type="button" onclick="openLegalPolicyModal('terms')" class="hover:text-white underline underline-offset-2">Terms</button>
            <button type="button" onclick="openLegalPolicyModal('refund')" class="hover:text-white underline underline-offset-2">Refund &amp; Delivery</button>
          </li>
        </ul>
      </div>
      <div>
        <div class="text-white font-bold uppercase tracking-wider text-[11px] mb-3">Featured ${esc(p.navServiceWord)}</div>
        <ul class="space-y-2 text-white/70">
          ${offerings.slice(0, 4).map((o, idx) => `<li><button type="button" onclick="openItemModal(${idx})" class="hover:text-white text-left truncate max-w-full">${esc(o.title)}</button></li>`).join('')}
        </ul>
      </div>
      <div>
        <div class="text-white font-bold uppercase tracking-wider text-[11px] mb-3">Official Contact</div>
        <div class="space-y-2 text-white/75 mb-4">
          <div class="leading-snug">${esc(fullStreetAddress)}</div>
          <div><a href="tel:${esc(dialDigits)}" class="text-white font-bold hover:underline">${esc(primaryPhoneClean)}</a></div>
          <div class="break-all">${esc(displayEmail)}</div>
        </div>
        <div class="no-print flex flex-wrap gap-2">
          <button type="button" onclick="openRazorpayPayModal()" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5">${SVG.card} <span>Pay Online</span></button>
          <button type="button" onclick="printBrochure()" class="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold">Brochure PDF</button>
        </div>
      </div>
    </div>
    <div class="max-w-7xl mx-auto pt-5 flex flex-wrap justify-between items-center gap-3 text-white/60">
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span>© ${new Date().getFullYear()} ${esc(lead.businessName)}. All rights reserved.</span>
        <button type="button" onclick="openLegalPolicyModal('privacy')" class="hover:text-white underline underline-offset-2">Privacy Policy</button>
        <button type="button" onclick="openLegalPolicyModal('terms')" class="hover:text-white underline underline-offset-2">Terms &amp; Conditions</button>
        <button type="button" onclick="openLegalPolicyModal('refund')" class="hover:text-white underline underline-offset-2">Refund &amp; Delivery Policy</button>
        <span class="px-2.5 py-1 rounded-md bg-white/10 text-emerald-300 text-[11px] font-semibold">🔒 ${esc(require('./vimsSecuritySkillEngine').analyzeSecurityRecipe(lead).privacyFooterBadge)}</span>
      </div>
      <button type="button" onclick="window.scrollTo({top:0,behavior:'smooth'})" class="no-print text-white/75 hover:text-white font-semibold">↑ Back to Top</button>
    </div>
  </footer>

  <!-- BS-13: Mandatory Personalized Legal Compliance Modal (Privacy Policy, Terms & Conditions, Refund & Delivery Policy) -->
  <div id="legal-policy-modal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 overflow-y-auto overscroll-contain">
    <div class="fixed inset-0 bg-slate-950/65 backdrop-blur-xs" onclick="closeLegalPolicyModal()"></div>
    <div class="relative z-10 bg-white text-slate-900 rounded-3xl max-w-2xl w-full max-h-[84vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden overscroll-contain my-auto">
      <div class="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
        <div>
          <div class="text-[10.5px] font-extrabold uppercase tracking-wider" style="color:var(--primary);">Official Legal &amp; Customer Protection Policy</div>
          <h3 id="legal-modal-title" class="text-lg font-extrabold text-slate-900">Privacy Policy</h3>
        </div>
        <button type="button" onclick="closeLegalPolicyModal()" class="w-8 h-8 rounded-full bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-700">${SVG.close}</button>
      </div>
      <div class="px-6 pt-3 pb-2 border-b border-slate-100 flex flex-wrap gap-2 text-xs font-bold bg-white">
        <button type="button" data-legal-tab="privacy" onclick="openLegalPolicyModal('privacy')" class="px-3 py-1.5 rounded-lg border border-slate-200">Privacy Policy</button>
        <button type="button" data-legal-tab="terms" onclick="openLegalPolicyModal('terms')" class="px-3 py-1.5 rounded-lg border border-slate-200">Terms &amp; Conditions</button>
        <button type="button" data-legal-tab="refund" onclick="openLegalPolicyModal('refund')" class="px-3 py-1.5 rounded-lg border border-slate-200">Refund &amp; Delivery Policy</button>
      </div>
      <div id="legal-modal-body" class="vims-modal-scroll p-6 overflow-y-auto text-xs sm:text-sm text-slate-700 leading-relaxed space-y-3.5"></div>
      <div class="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 text-xs text-slate-500">
        <span class="truncate">${esc(lead.businessName)} • ${esc(primaryPhoneClean)}</span>
        <button type="button" onclick="closeLegalPolicyModal()" class="px-4 py-2 rounded-xl text-white font-bold shrink-0" style="background:var(--primary);">Close</button>
      </div>
    </div>
  </div>

  <!-- BS-05: Conditional Slide-Over Shopping / Pharmacy Cart Drawer (Rendered ONLY when hasCommerceCart === true!) -->
  ${lead._activeBackend.hasCommerceCart ? `
    <div id="cart-drawer" class="fixed inset-0 z-50 hidden overscroll-contain">
      <div class="fixed inset-0 bg-slate-950/55 backdrop-blur-xs" onclick="toggleCartDrawer(false)"></div>
      <aside class="vims-modal-scroll absolute right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-2xl p-6 flex flex-col justify-between overflow-y-auto overscroll-contain">
        <div>
          <div class="flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
            <div>
              <div class="text-[11px] font-extrabold uppercase tracking-wider" style="color:var(--primary);">Online Order Cart</div>
              <h3 class="text-lg font-extrabold text-slate-900">${esc(lead.businessName)}</h3>
            </div>
            <button type="button" onclick="toggleCartDrawer(false)" class="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">${SVG.close}</button>
          </div>
          <div id="cart-items-list" class="space-y-3 mb-4 text-xs"></div>
          <div id="cart-totals" class="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 text-xs space-y-1.5 mb-4"></div>
          <div class="space-y-3">
            <input type="text" id="cart-name" placeholder="Your Full Name *" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs" />
            <input type="tel" id="cart-phone" placeholder="${esc(phoneFieldLabel)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs" />
            <input type="text" id="cart-addr" placeholder="Delivery Address / Pickup Note" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs" />
            ${lead._activeBackend.hasFileUpload ? `
              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-1">${esc(lead._activeBackend.uploadLabel)}</label>
                <input type="file" id="cart-rx-file" accept="image/*,.pdf" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50" />
              </div>
            ` : ''}
          </div>
          <div id="cart-feedback" class="hidden mt-3 p-3 rounded-xl text-xs font-bold"></div>
        </div>
        <div class="pt-4 border-t border-slate-200 mt-4 space-y-2.5">
          <button type="button" id="cart-rzp-btn" onclick="payCartWithRazorpay()" class="w-full py-3.5 px-5 rounded-xl text-white text-xs font-extrabold shadow-lg hover:opacity-95 transition inline-flex items-center justify-center gap-2" style="background:var(--primary);">
            ${SVG.card} <span>${isIndiaRegion ? 'Pay Online via Razorpay →' : 'Secure Online Checkout →'}</span>
          </button>
          <button type="button" id="cart-checkout-btn" onclick="submitSiteCartOrder()" class="w-full py-2.5 px-5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold transition">
            Place Order (Pay on Delivery / Invoice) →
          </button>
        </div>
      </aside>
    </div>
  ` : ''}

  <!-- Universal Razorpay Online Payment Modal (Active on 100% of ALL Developed Websites!) -->
  <div id="rzp-pay-modal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 overflow-y-auto overscroll-contain">
    <div class="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onclick="closeRazorpayPayModal()"></div>
    <div class="vims-modal-scroll relative z-10 bg-white rounded-3xl max-w-md w-full max-h-[88vh] overflow-y-auto overscroll-contain p-6 sm:p-7 shadow-2xl border border-slate-200 my-auto">
      <div class="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
        <div>
          <div class="text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-700">🔒 ${isIndiaRegion ? 'Razorpay Verified Gateway' : 'Secure Verified Checkout'}</div>
          <h3 class="text-lg font-extrabold text-slate-900">${esc(lead.businessName)}</h3>
        </div>
        <button type="button" onclick="closeRazorpayPayModal()" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700">${SVG.close}</button>
      </div>
      <div class="space-y-3 text-xs">
        <div>
          <label class="block font-bold text-slate-700 mb-1">Your Full Name *</label>
          <input type="text" id="rzp-name" placeholder="Enter your name" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200" />
        </div>
        <div>
          <label class="block font-bold text-slate-700 mb-1">${esc(phoneFieldLabel)}</label>
          <input type="tel" id="rzp-phone" placeholder="${esc(phoneFieldPlaceholder)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200" />
        </div>
        <div>
          <label class="block font-bold text-slate-700 mb-1">Payment Purpose / Item</label>
          <input type="text" id="rzp-desc" value="${esc(offerings[0]?.title || `${lead.businessName} Booking / Order Advance`)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200" />
        </div>
        <div>
          <label class="block font-bold text-slate-700 mb-1">Amount (INR ₹)</label>
          <input type="number" id="rzp-amount" min="1" step="1" value="${esc(lead._activeBackend.taxConfig.baseUnitPrices[0] || 500)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-extrabold text-sm text-slate-900" />
        </div>
      </div>
      <div id="rzp-feedback" class="hidden mt-3 p-3 rounded-xl text-xs font-bold"></div>
      <button type="button" id="rzp-launch-btn" onclick="launchDirectRazorpayCheckout()" class="mt-4 w-full py-3.5 px-5 rounded-xl text-white text-xs sm:text-sm font-extrabold shadow-lg hover:opacity-95 transition" style="background:var(--primary);">
        ${isIndiaRegion ? 'Proceed to Razorpay Checkout →' : 'Proceed to Secure Checkout →'}
      </button>
    </div>
  </div>

  <!-- Skill 09: Interactive Item Detail Modal Popup -->
  <div id="item-modal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 overflow-y-auto overscroll-contain">
    <div class="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onclick="closeItemModal()"></div>
    <div class="vims-modal-scroll relative z-10 bg-white rounded-3xl max-w-lg w-full max-h-[88vh] overflow-y-auto overscroll-contain shadow-2xl border border-slate-200 my-auto">
      <div id="m-img-wrap" class="w-full h-52 sm:h-56 bg-slate-100 overflow-hidden hidden">
        <img id="m-img" src="${esc(sp1 || firstHeroImg || 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7')}" alt="${esc(lead.businessName)}" class="w-full h-full block object-cover ${imgObjCls}" />
      </div>
      <div class="p-6 sm:p-7">
        <div class="flex items-center justify-between gap-2 mb-2">
          <span id="m-tag" class="px-2.5 py-0.5 rounded-md text-[10.5px] font-extrabold uppercase tracking-wider" style="background:color-mix(in srgb, var(--primary) 12%, white); color:var(--primary);"></span>
          <button type="button" onclick="closeItemModal()" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700">${SVG.close}</button>
        </div>
        <h3 id="m-title" class="text-xl font-extrabold text-slate-900 mb-2.5"></h3>
        <p id="m-desc" class="text-sm text-slate-600 leading-relaxed mb-4"></p>
        <div class="bg-slate-50 rounded-2xl p-4 mb-5 border border-slate-100">
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Key Highlights</div>
          <ul id="m-specs" class="space-y-1.5 text-xs font-semibold text-slate-700"></ul>
        </div>
        <div class="flex flex-wrap gap-2.5">
          <button type="button" id="m-enq-btn" class="flex-1 py-3 px-4 rounded-xl text-white text-xs font-extrabold shadow-md hover:opacity-95 transition" style="background:var(--primary);">
            ${lead._activeBackend.hasCommerceCart ? '+ Add to Order Cart' : 'Order / Enquire About This →'}
          </button>
          <button type="button" id="m-rzp-btn" onclick="closeItemModal(); openRazorpayPayModal(document.getElementById('m-title').textContent)" class="py-3 px-4 rounded-xl bg-slate-900 text-white text-xs font-extrabold hover:bg-slate-800 inline-flex items-center gap-1.5">
            ${SVG.card} <span>Pay Online</span>
          </button>
          <a href="tel:${esc(dialDigits)}" class="py-3 px-4 rounded-xl border border-slate-200 text-slate-800 text-xs font-bold hover:bg-slate-50">
            Call Desk
          </a>
        </div>
      </div>
    </div>
  </div>

  <!-- Cinema Brand Video Showcase Modal -->
  <div id="video-modal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 overflow-y-auto overscroll-contain">
    <div class="fixed inset-0 bg-slate-950/80 backdrop-blur-sm" onclick="closeVideoModal()"></div>
    <div class="vims-modal-scroll relative z-10 bg-slate-950 rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl border border-white/15 my-auto">
      <div class="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 text-white">
        <span id="vm-title" class="text-sm font-extrabold truncate">${esc(lead.businessName)} • Brand Showcase Film</span>
        <button type="button" onclick="closeVideoModal()" class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white">${SVG.close}</button>
      </div>
      <div id="vm-player" class="w-full aspect-video bg-black flex items-center justify-center"></div>
    </div>
  </div>

  <!-- Unobstructed 2026 Design: Direct WhatsApp & Call Desk live in Header, Hero & Footer (zero floating corner overlays!) -->

  <!-- Official Razorpay Checkout SDK + Lightweight Slider/Lightbox (+ Conditional GSAP ScrollTrigger!) -->
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/glightbox/dist/js/glightbox.min.js"></script>
  ${recipe.enableGsapReveal ? `
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js" defer></script>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js" defer></script>
  ` : ''}
  <script>
    const SITE_SLUG = "${esc(lead.slug)}";
    const WA_DIGITS = "${esc(waDigits)}";
    const BIZ_NAME = "${esc(lead.businessName)}";
    const DESK_PHONE = "${esc(primaryPhoneClean)}";
    const BIZ_EMAIL = "${esc(displayEmail)}";
    const BIZ_ADDR = "${esc(fullStreetAddress)}";
    const IS_INDIA_REGION = ${isIndiaRegion ? 'true' : 'false'};
    const PRIVACY_STATUTE = "${esc(require('./vimsSecuritySkillEngine').analyzeSecurityRecipe(lead).privacyFooterBadge)}";
    const OFFERINGS_DATA = ${JSON.stringify(offerings)};
    const MEDIA_VIDEOS_DATA = ${JSON.stringify(mediaVideos)};
    const BACKEND_FLAGS = ${JSON.stringify({
      hasCommerceCart: lead._activeBackend.hasCommerceCart,
      hasSlotBooking: lead._activeBackend.hasSlotBooking,
      hasQuoteCrm: lead._activeBackend.hasQuoteCrm,
      hasFileUpload: lead._activeBackend.hasFileUpload,
      currency: lead._activeBackend.taxConfig.currency,
      taxRate: lead._activeBackend.taxConfig.taxRate,
      taxLabel: lead._activeBackend.taxConfig.taxLabel
    })};
    const SELECTED_PACKS = {};
    const SITE_CART = [];
    let currentLang = 'en';

    // BS-10: Sync Backend Manifest & Live Prices + Record Pageview
    fetch('/api/site-backend/' + SITE_SLUG + '/manifest')
      .then((r) => r.json())
      .then((d) => {
        if (d && Array.isArray(d.catalog)) {
          d.catalog.forEach((row) => {
            if (OFFERINGS_DATA[row.item_index]) {
              OFFERINGS_DATA[row.item_index].unitPrice = Number(row.unit_price);
              const badge = document.querySelector('[data-price-idx="' + row.item_index + '"]');
              if (badge) badge.textContent = row.unit_price;
            }
          });
        }
      })
      .catch(() => {});

    function readFileAsDataUri(inputEl) {
      return new Promise((resolve) => {
        const f = inputEl && inputEl.files && inputEl.files[0];
        if (!f) return resolve({ data: '', name: '' });
        const reader = new FileReader();
        reader.onload = () => resolve({ data: String(reader.result || ''), name: f.name });
        reader.onerror = () => resolve({ data: '', name: '' });
        reader.readAsDataURL(f);
      });
    }

    // BS-05: Commerce / Pharmacy Cart Functions
    function syncBackgroundScrollLock() {
      const ids = ['item-modal', 'video-modal', 'rzp-pay-modal', 'legal-policy-modal', 'cart-drawer'];
      const anyOpen = ids.some((id) => {
        const el = document.getElementById(id);
        return el && !el.classList.contains('hidden');
      });
      if (anyOpen) {
        if (!window.__vimsScrollLockAttached) {
          window.__vimsScrollLockAttached = true;
          window.__vimsModalWheelGuard = (ev) => {
            const dlg = ev.target && ev.target.closest ? ev.target.closest('.vims-modal-scroll') : null;
            if (!dlg || dlg.scrollHeight <= dlg.clientHeight + 2) {
              ev.preventDefault();
              return;
            }
            const atTop = dlg.scrollTop <= 0 && ev.deltaY < 0;
            const atBottom = dlg.scrollTop + dlg.clientHeight >= dlg.scrollHeight - 1 && ev.deltaY > 0;
            if (atTop || atBottom) ev.preventDefault();
          };
          window.addEventListener('wheel', window.__vimsModalWheelGuard, { passive: false, capture: true });
          window.addEventListener('touchmove', window.__vimsModalWheelGuard, { passive: false, capture: true });
        }
        document.documentElement.style.overflow = 'hidden';
        document.body.style.overflow = 'hidden';
      } else {
        if (window.__vimsScrollLockAttached && window.__vimsModalWheelGuard) {
          window.removeEventListener('wheel', window.__vimsModalWheelGuard, { capture: true });
          window.removeEventListener('touchmove', window.__vimsModalWheelGuard, { capture: true });
          window.__vimsScrollLockAttached = false;
        }
        document.documentElement.style.overflow = '';
        document.body.style.overflow = '';
      }
    }

    function toggleCartDrawer(open) {
      const dr = document.getElementById('cart-drawer');
      if (!dr) return;
      dr.classList.toggle('hidden', !open);
      if (open) renderCartDrawer();
      syncBackgroundScrollLock();
    }

    function addToSiteCart(idx) {
      const item = OFFERINGS_DATA[idx];
      if (!item) return;
      const pk = SELECTED_PACKS[idx] || (item.packSizes ? item.packSizes[0] : 'Standard');
      const existing = SITE_CART.find((c) => c.itemIndex === idx && c.pack === pk);
      if (existing) existing.qty += 1;
      else SITE_CART.push({ itemIndex: idx, title: item.title, pack: pk, unitPrice: Number(item.unitPrice) || 250, qty: 1 });
      const totalQty = SITE_CART.reduce((s, x) => s + x.qty, 0);
      const bdg = document.getElementById('cart-badge-count');
      if (bdg) bdg.textContent = totalQty;
      const hBdg = document.getElementById('hdr-cart-badge-count');
      if (hBdg) hBdg.textContent = totalQty;
      toggleCartDrawer(true);
    }

    function changeCartQty(cIdx, delta) {
      if (!SITE_CART[cIdx]) return;
      SITE_CART[cIdx].qty += delta;
      if (SITE_CART[cIdx].qty <= 0) SITE_CART.splice(cIdx, 1);
      const totalQty = SITE_CART.reduce((s, x) => s + x.qty, 0);
      const bdg = document.getElementById('cart-badge-count');
      if (bdg) bdg.textContent = totalQty;
      const hBdg = document.getElementById('hdr-cart-badge-count');
      if (hBdg) hBdg.textContent = totalQty;
      renderCartDrawer();
    }

    function renderCartDrawer() {
      const listEl = document.getElementById('cart-items-list');
      const totEl = document.getElementById('cart-totals');
      if (!listEl || !totEl) return;
      if (!SITE_CART.length) {
        listEl.innerHTML = '<div class="p-6 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl">Your cart is empty. Click "+ Add to Cart" on any item.</div>';
        totEl.innerHTML = '';
        return;
      }
      let sub = 0;
      listEl.innerHTML = SITE_CART.map((c, i) => {
        const line = c.unitPrice * c.qty;
        sub += line;
        return '<div class="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 bg-white">' +
          '<div class="min-w-0"><div class="font-bold text-slate-900 truncate">' + c.title + '</div><div class="text-[11px] text-slate-500">' + c.pack + ' • ' + BACKEND_FLAGS.currency + c.unitPrice + '</div></div>' +
          '<div class="flex items-center gap-1.5 shrink-0">' +
          '<button type="button" onclick="changeCartQty(' + i + ',-1)" class="w-6 h-6 rounded bg-slate-100 font-bold">-</button>' +
          '<span class="font-extrabold w-5 text-center">' + c.qty + '</span>' +
          '<button type="button" onclick="changeCartQty(' + i + ',1)" class="w-6 h-6 rounded bg-slate-100 font-bold">+</button>' +
          '</div></div>';
      }).join('');
      const tax = Math.round(sub * BACKEND_FLAGS.taxRate * 100) / 100;
      const grand = Math.round((sub + tax) * 100) / 100;
      totEl.innerHTML =
        '<div class="flex justify-between"><span>Subtotal</span><strong>' + BACKEND_FLAGS.currency + sub.toFixed(2) + '</strong></div>' +
        '<div class="flex justify-between text-slate-500"><span>' + BACKEND_FLAGS.taxLabel + '</span><span>' + BACKEND_FLAGS.currency + tax.toFixed(2) + '</span></div>' +
        '<div class="flex justify-between text-sm pt-1.5 border-t border-slate-200 font-extrabold text-slate-900"><span>Grand Total</span><span>' + BACKEND_FLAGS.currency + grand.toFixed(2) + '</span></div>';
    }

    // Universal Razorpay Checkout Launcher (Used by Cart Checkout AND Direct Online Payment Modal on ALL Websites!)
    function openRazorpayPayModal(prefillPurpose) {
      const m = document.getElementById('rzp-pay-modal');
      if (!m) return;
      const fName = document.getElementById('f-name')?.value.trim() || '';
      const fPhone = document.getElementById('f-phone')?.value.trim() || '';
      const fSubj = prefillPurpose || document.getElementById('f-subj')?.value.trim() || '';
      if (fName && document.getElementById('rzp-name')) document.getElementById('rzp-name').value = fName;
      if (fPhone && document.getElementById('rzp-phone')) document.getElementById('rzp-phone').value = fPhone;
      if (fSubj && document.getElementById('rzp-desc')) document.getElementById('rzp-desc').value = fSubj;
      const fb = document.getElementById('rzp-feedback');
      if (fb) fb.classList.add('hidden');
      m.classList.remove('hidden');
      m.classList.add('flex');
      syncBackgroundScrollLock();
    }

    function closeRazorpayPayModal() {
      const m = document.getElementById('rzp-pay-modal');
      if (!m) return;
      m.classList.add('hidden');
      m.classList.remove('flex');
      syncBackgroundScrollLock();
    }

    async function openRazorpayPopupFromServerOrder(orderPayload, feedbackEl, btnEl, origLabel, onPaidSuccess) {
      if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Opening Razorpay...'; }
      try {
        const res = await fetch('/api/site-backend/' + SITE_SLUG + '/razorpay-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(orderPayload)
        });
        const d = await res.json();
        if (!d.ok) {
          feedbackEl.className = 'mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold';
          feedbackEl.textContent = d.error || 'Could not initialize Razorpay.';
          if (btnEl) { btnEl.disabled = false; btnEl.textContent = origLabel; }
          return;
        }
        if (typeof Razorpay === 'undefined') {
          feedbackEl.className = 'mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold';
          feedbackEl.textContent = 'Razorpay Checkout SDK is still loading. Please try again.';
          if (btnEl) { btnEl.disabled = false; btnEl.textContent = origLabel; }
          return;
        }
        const cleanBizTitle = String(d.businessName || BIZ_NAME || 'Online Store')
          .replace(/&amp;/g, '&')
          .replace(/&#39;/g, "'")
          .replace(/&quot;/g, '"');
        const rzpInstance = new Razorpay({
          key: d.keyId,
          amount: d.amountPaise,
          currency: 'INR',
          name: cleanBizTitle,
          description: d.description || (cleanBizTitle + ' Online Payment'),
          order_id: d.razorpayOrderId,
          method: {
            upi: true,
            card: true,
            netbanking: true,
            wallet: true
          },
          config: {
            display: {
              blocks: {
                qr_scanner: {
                  name: 'Scan UPI QR Code (GPay / PhonePe / Paytm)',
                  instruments: [
                    {
                      method: 'upi',
                      flows: ['qr']
                    }
                  ]
                },
                cards_netbanking: {
                  name: 'Card / Netbanking',
                  instruments: [
                    { method: 'card' },
                    { method: 'netbanking' }
                  ]
                }
              },
              sequence: ['block.qr_scanner', 'block.cards_netbanking'],
              preferences: {
                show_default_blocks: false
              }
            }
          },
          prefill: {
            name: orderPayload.customerName || '',
            contact: orderPayload.customerPhone || ''
          },
          theme: {
            color: getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '#0f172a'
          },
          modal: {
            ondismiss: function () {
              feedbackEl.className = 'mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold';
              feedbackEl.textContent = 'Razorpay checkout window closed (Order ID: ' + d.razorpayOrderId + '). No amount was charged.';
              if (btnEl) { btnEl.disabled = false; btnEl.textContent = origLabel; }
            }
          },
          handler: async function (response) {
            try {
              const vRes = await fetch('/api/site-backend/' + SITE_SLUG + '/razorpay-verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(response)
              });
              const vData = await vRes.json();
              if (vData.ok) {
                if (typeof onPaidSuccess === 'function') onPaidSuccess(vData);
                feedbackEl.className = 'mt-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold';
                feedbackEl.innerHTML = '✓ Payment Verified (<strong>' + vData.razorpayPaymentId + '</strong>)! <a target="_blank" href="' + vData.receiptUrl + '" class="underline ml-1">Open Paid Receipt ↗</a>';
              } else {
                feedbackEl.className = 'mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold';
                feedbackEl.textContent = vData.error || 'Signature verification failed.';
              }
            } catch (err) {
              feedbackEl.className = 'mt-3 p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold';
              feedbackEl.textContent = 'Verification network error.';
            } finally {
              if (btnEl) { btnEl.disabled = false; btnEl.textContent = origLabel; }
            }
          }
        });
        rzpInstance.open();
      } catch (e) {
        feedbackEl.className = 'mt-3 p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold';
        feedbackEl.textContent = 'Network error initializing Razorpay.';
        if (btnEl) { btnEl.disabled = false; btnEl.textContent = origLabel; }
      }
    }

    async function launchDirectRazorpayCheckout() {
      const fb = document.getElementById('rzp-feedback');
      const btn = document.getElementById('rzp-launch-btn');
      const customerName = document.getElementById('rzp-name')?.value.trim() || '';
      const customerPhone = document.getElementById('rzp-phone')?.value.trim() || '';
      const description = document.getElementById('rzp-desc')?.value.trim() || (BIZ_NAME + ' Online Payment');
      const amount = Number(document.getElementById('rzp-amount')?.value || 500);
      await openRazorpayPopupFromServerOrder(
        { purpose: 'ONLINE_PAYMENT', customerName, customerPhone, description, amount },
        fb,
        btn,
        ${JSON.stringify(isIndiaRegion ? 'Proceed to Razorpay Checkout →' : 'Proceed to Secure Checkout →')}
      );
    }

    async function payCartWithRazorpay() {
      const fb = document.getElementById('cart-feedback');
      const btn = document.getElementById('cart-rzp-btn');
      if (!SITE_CART.length) {
        fb.className = 'mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold';
        fb.textContent = 'Your cart is empty. Please add at least one item first.';
        return;
      }
      const customerName = document.getElementById('cart-name')?.value.trim() || '';
      const customerPhone = document.getElementById('cart-phone')?.value.trim() || '';
      const deliveryAddress = document.getElementById('cart-addr')?.value.trim() || '';
      const rx = await readFileAsDataUri(document.getElementById('cart-rx-file'));
      await openRazorpayPopupFromServerOrder(
        {
          purpose: 'CART',
          customerName,
          customerPhone,
          deliveryAddress,
          items: SITE_CART,
          attachmentData: rx.data,
          attachmentName: rx.name
        },
        fb,
        btn,
        ${JSON.stringify(isIndiaRegion ? 'Pay Online via Razorpay →' : 'Secure Online Checkout →')},
        function () {
          SITE_CART.length = 0;
          const bdg = document.getElementById('cart-badge-count');
          if (bdg) bdg.textContent = '0';
          renderCartDrawer();
        }
      );
    }

    async function submitSiteCartOrder() {
      const fb = document.getElementById('cart-feedback');
      const btn = document.getElementById('cart-checkout-btn');
      const customerName = document.getElementById('cart-name')?.value.trim() || '';
      const customerPhone = document.getElementById('cart-phone')?.value.trim() || '';
      const deliveryAddress = document.getElementById('cart-addr')?.value.trim() || '';
      const rx = await readFileAsDataUri(document.getElementById('cart-rx-file'));

      if (btn) { btn.disabled = true; btn.textContent = 'Processing Order...'; }
      try {
        const res = await fetch('/api/site-backend/' + SITE_SLUG + '/order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName,
            customerPhone,
            deliveryAddress,
            items: SITE_CART,
            attachmentData: rx.data,
            attachmentName: rx.name
          })
        });
        const d = await res.json();
        if (!d.ok) {
          fb.className = 'mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold';
          fb.textContent = d.error || 'Could not place order.';
        } else {
          SITE_CART.length = 0;
          const bdg = document.getElementById('cart-badge-count');
          if (bdg) bdg.textContent = '0';
          renderCartDrawer();
          fb.className = 'mt-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold';
          fb.innerHTML = '✓ Order Confirmed (<strong>' + d.orderRef + '</strong>)! <a target="_blank" href="' + d.receiptUrl + '" class="underline ml-1">Open Printable Invoice ↗</a>';
        }
      } catch (e) {
        fb.className = 'mt-3 p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold';
        fb.textContent = 'Network error — please call ' + DESK_PHONE;
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Place Order (Pay on Delivery / Invoice) →'; }
      }
    }

    // Skill 04 + MS4 Barba-inspired Smooth 5-Page Multi-View Router
    function switchSitePage(page) {
      const valid = ['home', 'about', 'services', 'gallery', 'contact'].includes(page) ? page : 'home';
      document.querySelectorAll('[data-page-sec]').forEach((sec) => {
        const scopes = (sec.getAttribute('data-page-sec') || '').split(/\\s+/);
        const show = scopes.includes(valid);
        sec.style.display = show ? '' : 'none';
        if (show) {
          sec.classList.remove('page-fade-enter');
          void sec.offsetWidth;
          sec.classList.add('page-fade-enter');
        }
      });
      document.querySelectorAll('[data-nav]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-nav') === valid);
      });
      const banner = document.getElementById('subpage-banner');
      const titles = {
        about: 'About ' + BIZ_NAME,
        services: '${esc(p.navServiceWord)} — ' + BIZ_NAME,
        gallery: 'Visual Gallery — ' + BIZ_NAME,
        contact: 'Contact & Directions — ' + BIZ_NAME
      };
      if (banner) {
        if (valid === 'home') {
          banner.classList.add('hidden');
        } else {
          banner.classList.remove('hidden');
          document.getElementById('subpage-crumb').textContent = valid.charAt(0).toUpperCase() + valid.slice(1);
          document.getElementById('subpage-title').textContent = titles[valid] || BIZ_NAME;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function toggleMobileDrawer(open) {
      const dr = document.getElementById('mob-drawer');
      if (dr) dr.classList.toggle('hidden', !open);
    }

    function toggleSiteLanguage() {
      currentLang = currentLang === 'en' ? 'ta' : 'en';
      document.querySelectorAll('[data-i18n-ta]').forEach((el) => {
        if (!el.dataset.i18nEn) el.dataset.i18nEn = el.textContent;
        el.textContent = currentLang === 'ta' ? el.dataset.i18nTa : el.dataset.i18nEn;
      });
      const btn = document.getElementById('lang-btn');
      if (btn) btn.textContent = currentLang === 'ta' ? 'தமிழ் ✓ | EN' : 'EN | தமிழ்';
    }

    function selectPackSize(cardIdx, packLabel, btn) {
      SELECTED_PACKS[cardIdx] = packLabel;
      const grp = document.querySelector('[data-pack-group="' + cardIdx + '"]');
      if (grp) {
        grp.querySelectorAll('.pack-pill').forEach((b) => {
          b.style.background = '#f8fafc';
          b.style.color = '#334155';
        });
      }
      if (btn) {
        btn.style.background = 'var(--primary)';
        btn.style.color = '#ffffff';
      }
    }

    function filterSearchCatalog(q) {
      const term = String(q || '').toLowerCase().trim();
      document.querySelectorAll('.catalog-card').forEach((card) => {
        const hay = card.getAttribute('data-search') || '';
        card.style.display = (!term || hay.includes(term)) ? '' : 'none';
      });
    }

    function filterCatalog(cat, clickedBtn) {
      const searchEl = document.getElementById('catalog-search');
      if (searchEl) searchEl.value = '';
      document.querySelectorAll('.catalog-card').forEach((card) => {
        card.style.display = (cat === 'ALL' || card.getAttribute('data-cat') === cat) ? '' : 'none';
      });
      document.querySelectorAll('.cat-pill').forEach((b) => {
        b.style.background = '#ffffff';
        b.style.color = '#334155';
      });
      if (clickedBtn) {
        clickedBtn.style.background = 'var(--primary)';
        clickedBtn.style.color = '#ffffff';
      }
    }

    function openItemModal(idx) {
      const item = OFFERINGS_DATA[idx];
      if (!item) return;
      const pk = SELECTED_PACKS[idx] || (item.packSizes ? item.packSizes[0] : '');
      document.getElementById('m-tag').textContent = item.tag || 'Featured';
      document.getElementById('m-title').textContent = item.title + (pk ? ' (' + pk + ')' : '');
      document.getElementById('m-desc').textContent = item.desc;
      document.getElementById('m-specs').innerHTML = (item.specs || []).map((s) => '<li>✓ ' + s + '</li>').join('');
      const imgWrap = document.getElementById('m-img-wrap');
      const imgEl = document.getElementById('m-img');
      if (item.photo) {
        imgEl.src = item.photo;
        imgWrap.classList.remove('hidden');
      } else {
        imgWrap.classList.add('hidden');
      }
      document.getElementById('m-enq-btn').onclick = () => {
        closeItemModal();
        if (BACKEND_FLAGS.hasCommerceCart) addToSiteCart(idx);
        else enquireItem(idx);
      };
      const modal = document.getElementById('item-modal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      modal.scrollTop = 0;
      const innerDlg = modal.querySelector('div.overflow-y-auto');
      if (innerDlg) innerDlg.scrollTop = 0;
      syncBackgroundScrollLock();
    }

    function closeItemModal() {
      const modal = document.getElementById('item-modal');
      if (!modal) return;
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      syncBackgroundScrollLock();
    }

    // BS-13: Interactive Legal Policy Modal (Privacy Policy, Terms & Conditions, Refund & Delivery Policy)
    const LEGAL_POLICY_DOCS = {
      privacy: {
        title: 'Privacy Policy — ' + BIZ_NAME,
        html:
          '<p><strong>1. Data Controller & Official Contact:</strong> This website is operated for <strong>' + BIZ_NAME + '</strong>, located at ' + BIZ_ADDR + ' (Official Desk: ' + DESK_PHONE + ' | ' + BIZ_EMAIL + ').</p>' +
          '<p><strong>2. Information We Collect:</strong> We collect only the contact and order/appointment details you voluntarily submit (such as your name, ${isIndiaRegion ? 'mobile/WhatsApp number' : 'phone number'}, delivery address, and requested items or dates) strictly to fulfil your order, reservation, or enquiry.</p>' +
          '<p><strong>3. Payment Security:</strong> Online payments are processed exclusively through PCI-DSS Level-1 encrypted ${isIndiaRegion ? 'Razorpay Checkout (UPI / Cards / NetBanking)' : 'Secure Online Checkout'}. ' + BIZ_NAME + ' never stores your card numbers, ${isIndiaRegion ? 'UPI PINs, ' : ''}or banking credentials on our servers.</p>' +
          '<p><strong>4. Data Protection & Statutory Rights:</strong> Your personal data is never sold or rented to third-party marketers and is protected in accordance with <strong>' + PRIVACY_STATUTE + '</strong>. To request data access, correction, or deletion, contact ' + BIZ_EMAIL + ' or call ' + DESK_PHONE + '.</p>'
      },
      terms: {
        title: 'Terms & Conditions — ' + BIZ_NAME,
        html:
          '<p><strong>1. Official Offerings & Pricing:</strong> All product/service descriptions, pack weights, and indicative tariffs displayed on ' + BIZ_NAME + ' are subject to live stock/slot availability and applicable statutory taxes (' + BACKEND_FLAGS.taxLabel + ').</p>' +
          '<p><strong>2. Order & Booking Confirmation:</strong> Submitting an online cart order, slot reservation, or Razorpay advance generates an official reference number and receipt. Our priority desk at ' + DESK_PHONE + ' may contact you to confirm custom specifications or dispatch schedules.</p>' +
          '<p><strong>3. Brand & Content Authenticity:</strong> All trademarks, brand logos, product names, and photographs belong to <strong>' + BIZ_NAME + '</strong> and their respective rights holders. Unauthorised commercial reproduction is prohibited.</p>' +
          '<p><strong>4. Customer Conduct & Jurisdiction:</strong> Fraudulent bookings, automated bot submissions, or misuse of payment gateways are strictly blocked. Any disputes are subject to the local jurisdiction of ' + BIZ_ADDR + '.</p>'
      },
      refund: {
        title: 'Refund, Cancellation & Delivery Policy — ' + BIZ_NAME,
        html:
          '<p><strong>1. Order / Appointment Cancellation:</strong> You may request cancellation or rescheduling by calling <strong>' + DESK_PHONE + '</strong> or emailing <strong>' + BIZ_EMAIL + '</strong> before dispatch, kitchen preparation, or scheduled appointment commencement.</p>' +
          '<p><strong>2. Quality Assurance & Replacement:</strong> Fresh food/mithai, custom-prepared items, and perishable goods are hygienically packed per batch. In the unlikely event of transit damage or wrong item delivery, please notify our desk within 24 hours with your order reference for prompt replacement or resolution.</p>' +
          '<p><strong>3. Delivery & Pickup Timelines:</strong> Local orders and confirmed bookings are fulfilled during official operating hours from ' + BIZ_ADDR + '. Delivery timelines vary by locality and bulk order quantity.</p>' +
          '<p><strong>4. Refund Processing:</strong> Approved refunds for eligible online payments made via Razorpay are credited back to the original payment source (UPI / Bank Card / NetBanking) within <strong>5–7 working days</strong>.</p>'
      }
    };

    function openLegalPolicyModal(kind) {
      const key = LEGAL_POLICY_DOCS[kind] ? kind : 'privacy';
      const doc = LEGAL_POLICY_DOCS[key];
      const modal = document.getElementById('legal-policy-modal');
      if (!modal) return;
      document.getElementById('legal-modal-title').textContent = doc.title;
      document.getElementById('legal-modal-body').innerHTML = doc.html;
      document.querySelectorAll('[data-legal-tab]').forEach((btn) => {
        const active = btn.getAttribute('data-legal-tab') === key;
        btn.style.background = active ? 'var(--primary)' : '#ffffff';
        btn.style.color = active ? '#ffffff' : '#334155';
        btn.style.borderColor = active ? 'var(--primary)' : '#e2e8f0';
      });
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      syncBackgroundScrollLock();
    }

    function closeLegalPolicyModal() {
      const modal = document.getElementById('legal-policy-modal');
      if (!modal) return;
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      syncBackgroundScrollLock();
    }

    function openVideoModal(idx) {
      const v = MEDIA_VIDEOS_DATA[idx || 0];
      const modal = document.getElementById('video-modal');
      const player = document.getElementById('vm-player');
      const titleEl = document.getElementById('vm-title');
      if (!v || !modal || !player) return;
      if (titleEl) titleEl.textContent = v.title || (BIZ_NAME + ' • Brand Showcase Film');
      player.innerHTML = '';
      if (v.kind === 'mp4') {
        const video = document.createElement('video');
        video.src = v.embedUrl;
        video.controls = true;
        video.autoplay = true;
        video.playsInline = true;
        video.className = 'w-full h-full object-contain bg-black';
        player.appendChild(video);
      } else {
        const sep = String(v.embedUrl || '').includes('?') ? '&' : '?';
        const frame = document.createElement('iframe');
        frame.src = v.embedUrl + sep + 'autoplay=1&rel=0';
        frame.title = v.title || BIZ_NAME;
        frame.className = 'w-full h-full border-0';
        frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
        frame.allowFullscreen = true;
        player.appendChild(frame);
      }
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      syncBackgroundScrollLock();
    }

    function closeVideoModal() {
      const modal = document.getElementById('video-modal');
      const player = document.getElementById('vm-player');
      if (player) player.innerHTML = '';
      if (!modal) return;
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      syncBackgroundScrollLock();
    }

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        closeItemModal();
        closeVideoModal();
        closeRazorpayPayModal();
        closeLegalPolicyModal();
        toggleCartDrawer(false);
        toggleMobileDrawer(false);
      }
    });

    function enquireItem(idx) {
      const item = OFFERINGS_DATA[idx];
      const pk = SELECTED_PACKS[idx] || (item?.packSizes ? item.packSizes[0] : '');
      switchSitePage('contact');
      setTimeout(() => {
        const subj = document.getElementById('f-subj');
        if (subj && item) subj.value = item.title + (pk ? ' — Pack: ' + pk : '');
        document.getElementById('f-name')?.focus();
      }, 250);
    }

    function printBrochure() {
      switchSitePage('home');
      setTimeout(() => window.print(), 200);
    }

    async function postEnquiryPayload(payload, feedbackEl, btnEl, endpointOverride) {
      if (!payload.customerName || payload.customerName.length < 2) {
        feedbackEl.className = 'mt-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold';
        feedbackEl.textContent = 'Please enter your full name.';
        return null;
      }
      const digits = String(payload.customerPhone || '').replace(/\\D/g, '');
      if (digits.length < 7) {
        feedbackEl.className = 'mt-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold';
        feedbackEl.textContent = 'Please enter a valid mobile or phone number.';
        return null;
      }

      const origTxt = btnEl ? btnEl.innerHTML : '';
      if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Submitting...'; }

      try {
        const targetUrl = endpointOverride || ('/api/site-enquiry/' + SITE_SLUG);
        const res = await fetch(targetUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!data.ok) {
          feedbackEl.className = 'mt-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold';
          feedbackEl.textContent = data.error || 'Could not process request.';
          return null;
        }
        const refCode = data.bookingRef || data.quoteRef || (data.enquiryId ? ('#ENQ-' + data.enquiryId) : 'Confirmed');
        feedbackEl.className = 'mt-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold';
        feedbackEl.innerHTML = '✓ Confirmed (<strong>' + refCode + '</strong>)! Thank you ' + payload.customerName + '.' +
          (data.receiptUrl ? ' <a target="_blank" href="' + data.receiptUrl + '" class="underline ml-1">Open Printable Slip ↗</a>' : '');
        return data;
      } catch (e) {
        feedbackEl.className = 'mt-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold';
        feedbackEl.textContent = '✓ Request noted! Please call ' + DESK_PHONE + ' for immediate assistance.';
        return { ok: true };
      } finally {
        if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = origTxt; }
      }
    }

    async function submitQuickBarEnquiry() {
      const fb = document.getElementById('qb-feedback');
      const btn = document.getElementById('qb-btn');
      if (BACKEND_FLAGS.hasSlotBooking) {
        await postEnquiryPayload({
          customerName: document.getElementById('qb-name')?.value.trim() || '',
          customerPhone: document.getElementById('qb-phone')?.value.trim() || '',
          serviceName: document.getElementById('qb-item')?.value || '',
          bookingDate: document.getElementById('qb-date')?.value || '',
          timeSlot: document.getElementById('qb-slot')?.value || ''
        }, fb, btn, '/api/site-backend/' + SITE_SLUG + '/booking');
        return;
      }
      if (BACKEND_FLAGS.hasQuoteCrm) {
        await postEnquiryPayload({
          customerName: document.getElementById('qb-name')?.value.trim() || '',
          customerPhone: document.getElementById('qb-phone')?.value.trim() || '',
          serviceScope: document.getElementById('qb-item')?.value || '',
          preferredDate: document.getElementById('qb-date')?.value || ''
        }, fb, btn, '/api/site-backend/' + SITE_SLUG + '/quote');
        return;
      }
      await postEnquiryPayload({
        customerName: document.getElementById('qb-name')?.value.trim() || '',
        customerPhone: document.getElementById('qb-phone')?.value.trim() || '',
        requirement: document.getElementById('qb-item')?.value || '',
        preferredDate: document.getElementById('qb-date')?.value || '',
        message: 'Submitted via Quick Priority Bar'
      }, fb, btn);
    }

    async function submitHeroWidgetBooking(purposeLabel) {
      const fb = document.getElementById('hw-feedback');
      const btn = document.getElementById('hw-btn');
      const name = document.getElementById('hw-name')?.value.trim() || '';
      const phone = document.getElementById('hw-phone')?.value.trim() || '';
      const item = document.getElementById('hw-item')?.value || purposeLabel;
      const dt = document.getElementById('hw-date')?.value || '';
      if (!name || phone.replace(/\\D/g, '').length < 7) {
        if (fb) {
          fb.classList.remove('hidden');
          fb.className = 'mt-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold sm:col-span-2 lg:col-span-5';
          fb.textContent = 'Please enter your name and valid phone / WhatsApp number.';
        }
        return;
      }
      if (BACKEND_FLAGS.hasSlotBooking) {
        await postEnquiryPayload({
          customerName: name,
          customerPhone: phone,
          serviceName: item,
          bookingDate: dt,
          timeSlot: 'Morning (10:00 AM)'
        }, fb, btn, '/api/site-backend/' + SITE_SLUG + '/booking');
        return;
      }
      await postEnquiryPayload({
        customerName: name,
        customerPhone: phone,
        requirement: item,
        preferredDate: dt,
        message: purposeLabel + ' submitted via Hero Desk'
      }, fb, btn);
    }

    async function submitLeadForm(openWa) {
      if (document.getElementById('f-hp')?.value) return;
      const att = await readFileAsDataUri(document.getElementById('f-file'));
      const payload = {
        customerName: document.getElementById('f-name')?.value.trim() || '',
        customerPhone: document.getElementById('f-phone')?.value.trim() || '',
        requirement: document.getElementById('f-subj')?.value.trim() || '',
        serviceScope: document.getElementById('f-subj')?.value.trim() || '',
        preferredDate: document.getElementById('f-date')?.value || '',
        message: document.getElementById('f-msg')?.value.trim() || '',
        notes: document.getElementById('f-msg')?.value.trim() || '',
        attachmentData: att.data,
        attachmentName: att.name
      };
      const fb = document.getElementById('f-feedback');
      const endpoint = BACKEND_FLAGS.hasQuoteCrm ? ('/api/site-backend/' + SITE_SLUG + '/quote') : null;
      const res = await postEnquiryPayload(payload, fb, document.getElementById('f-submit-btn'), endpoint);
      if (res && openWa && WA_DIGITS.length >= 10) {
        const txt = 'Hello ' + BIZ_NAME + ', Name: ' + payload.customerName + ' | Phone: ' + payload.customerPhone + ' | Re: ' + payload.requirement + ' (' + payload.preferredDate + ') | ' + payload.message;
        window.open('https://wa.me/' + WA_DIGITS + '?text=' + encodeURIComponent(txt), '_blank');
      }
    }

    // 100% Native GPU Hardware-Accelerated Smooth Scrolling (Zero Wheel Hijacking!)
    document.documentElement.style.scrollBehavior = 'smooth';

    document.querySelectorAll('.catalog-card[data-spotlight="true"]').forEach((card) => {
      let cachedRect = null;
      let rafPending = false;
      card.addEventListener('mouseenter', () => { cachedRect = card.getBoundingClientRect(); }, { passive: true });
      card.addEventListener('mousemove', (e) => {
        if (rafPending || !cachedRect) return;
        rafPending = true;
        const cx = e.clientX, cy = e.clientY;
        requestAnimationFrame(() => {
          card.style.setProperty('--mx', (cx - cachedRect.left) + 'px');
          card.style.setProperty('--my', (cy - cachedRect.top) + 'px');
          rafPending = false;
        });
      }, { passive: true });
    });

    /* Architectural dot/canvas loop removed for clean executive tech surface */

    if (typeof Swiper !== 'undefined') {
      if (document.querySelector('.heroBentoSwiper')) {
        new Swiper('.heroBentoSwiper', {
          effect: 'fade',
          fadeEffect: { crossFade: true },
          loop: ${heroBentoSlides.length > 1 ? 'true' : 'false'},
          speed: 900,
          passiveListeners: true,
          autoplay: { delay: 3200, disableOnInteraction: false },
          pagination: { el: '.heroBentoSwiper .swiper-pagination', clickable: true }
        });
      }
      if (document.querySelector('.heroBgSwiper')) {
        new Swiper('.heroBgSwiper', {
          effect: 'fade',
          fadeEffect: { crossFade: true },
          loop: ${heroBgSlides.length > 1 ? 'true' : 'false'},
          speed: 1100,
          passiveListeners: true,
          autoplay: { delay: 4200, disableOnInteraction: false },
          pagination: { el: '.heroBgSwiper .swiper-pagination', clickable: true }
        });
      }
      if (document.querySelector('.heroSwiper')) {
        new Swiper('.heroSwiper', {
          loop: ${heroPhotos.length > 1 ? 'true' : 'false'},
          passiveListeners: true,
          touchReleaseOnEdges: true,
          autoplay: { delay: 3800, disableOnInteraction: false },
          pagination: { el: '.heroSwiper .swiper-pagination', clickable: true }
        });
      }
      if (document.querySelector('.gallerySwiper')) {
        new Swiper('.gallerySwiper', {
          slidesPerView: 1.15,
          spaceBetween: 20,
          passiveListeners: true,
          touchReleaseOnEdges: true,
          autoplay: { delay: 3400, disableOnInteraction: false },
          pagination: { el: '.gallerySwiper .swiper-pagination', clickable: true },
          breakpoints: { 640: { slidesPerView: 2.15 }, 1024: { slidesPerView: 3.15 } }
        });
      }
    }

    if (typeof GLightbox !== 'undefined') {
      GLightbox({ selector: '.glightbox', touchNavigation: true, loop: true });
    }

    const ANATOMY_STAGES = ${JSON.stringify(content.process || [])};
    function selectAnatomyStage(idx) {
      const targetIdx = Math.max(0, Number(idx) || 0);
      const stage = ANATOMY_STAGES[targetIdx] || ANATOMY_STAGES[0];
      if (!stage) return;
      document.querySelectorAll('.anatomy-node').forEach((btn, i) => {
        const attrVal = btn.getAttribute('data-anatomy-btn');
        const btnIdx = attrVal !== null ? Number(attrVal) : i;
        const active = btnIdx === targetIdx;
        btn.setAttribute('data-active', active ? 'true' : 'false');
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        btn.style.backgroundColor = active ? 'var(--primary)' : '#ffffff';
        btn.style.borderColor = active ? 'var(--primary)' : 'var(--hairline)';
        btn.style.color = active ? '#ffffff' : '#1e293b';
        btn.classList.toggle('is-active', active);
        btn.classList.toggle('text-white', active);
        btn.classList.toggle('shadow-md', active);
        btn.classList.toggle('shadow-sm', active);
        btn.classList.toggle('bg-white', !active);
        btn.classList.toggle('text-slate-800', !active);
        btn.classList.toggle('hover:bg-slate-50', !active);
      });
      document.querySelectorAll('.iso-svg .iso-solid').forEach((node, i) => {
        if (i === targetIdx) node.setAttribute('data-lit', '');
        else node.removeAttribute('data-lit');
      });
      const stepEl = document.getElementById('anatomy-detail-step');
      const titleEl = document.getElementById('anatomy-detail-title');
      const descEl = document.getElementById('anatomy-detail-desc');
      if (stepEl) stepEl.textContent = 'STEP ' + (stage.step || ('0' + (targetIdx + 1))) + ' VERIFIED WORKFLOW';
      if (titleEl) titleEl.textContent = stage.title || '';
      if (descEl) descEl.textContent = stage.desc || '';
    }

    // Zero-Jank Reduced-Motion-Safe GSAP ScrollTrigger + IntersectionObserver Reveal
    const prefersReducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    window.addEventListener('DOMContentLoaded', () => {
      if (!prefersReducedMotion && ${recipe.enableGsapReveal ? 'true' : 'false'} && typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
        try {
          gsap.registerPlugin(ScrollTrigger);
          gsap.utils.toArray('.gsap-reveal').forEach((sec) => {
            gsap.fromTo(sec, { y: 12, opacity: 0.94 }, {
              y: 0, opacity: 1, duration: 0.45, ease: 'power2.out', clearProps: 'transform,opacity',
              scrollTrigger: { trigger: sec, start: 'top 90%', once: true }
            });
          });
        } catch (e) {}
      } else if ('IntersectionObserver' in window && ${recipe.enableGsapReveal ? 'true' : 'false'} && !prefersReducedMotion) {
        const revealEls = document.querySelectorAll('.gsap-reveal');
        revealEls.forEach((el) => {
          el.style.transition = 'opacity 0.38s ease-out, transform 0.38s ease-out';
        });
        const io = new IntersectionObserver((entries) => {
          entries.forEach((en) => {
            if (en.isIntersecting) {
              en.target.style.opacity = '1';
              en.target.style.transform = 'translateY(0)';
              io.unobserve(en.target);
            }
          });
        }, { threshold: 0.06 });
        revealEls.forEach((el) => io.observe(el));
      }

      if ('IntersectionObserver' in window && !prefersReducedMotion) {
        const counterEls = document.querySelectorAll('[data-counter-target]');
        if (counterEls.length) {
          const cio = new IntersectionObserver((entries) => {
            entries.forEach((en) => {
              if (!en.isIntersecting) return;
              const target = parseInt(en.target.getAttribute('data-counter-target'), 10) || 0;
              const start = Math.max(0, Math.floor(target * 0.2));
              let cur = start;
              const step = Math.max(1, Math.ceil((target - start) / 18));
              const tick = () => {
                cur = Math.min(target, cur + step);
                en.target.textContent = String(cur);
                if (cur < target) requestAnimationFrame(tick);
              };
              requestAnimationFrame(tick);
              cio.unobserve(en.target);
            });
          }, { threshold: 0.25 });
          counterEls.forEach((el) => cio.observe(el));
        }
      }
    });
  </script>
</body>
</html>`;
}

module.exports = {
  detectIndustryType,
  pickBrandPalette,
  buildAuthenticWebsiteHTML
};

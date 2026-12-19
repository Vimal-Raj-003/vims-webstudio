const fs = require('fs');
const path = require('path');
const https = require('https');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const BUNDLED_BE_SKILLS_DIR = path.join(__dirname, '..', 'vims-skills', 'vims-enterprise-web-architect', 'backend-microservices');
const BACKEND_MICROSERVICES_DIR = fs.existsSync(BUNDLED_BE_SKILLS_DIR)
  ? BUNDLED_BE_SKILLS_DIR
  : 'c:/Users/CT/gemini/.agents/skills/vims-enterprise-web-architect/backend-microservices';
const BACKEND_DB_PATH = path.join(__dirname, '..', 'vims_site_backends.db');
const PORTAL_ENV_PATH = path.join(__dirname, '..', '.env');

// Load Razorpay Key ID & Secret strictly on Server-Side from .env (SS-10 Zero Secret Leak!)
function loadRazorpayCredentials() {
  let keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  let keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if ((!keyId || !keySecret) && fs.existsSync(PORTAL_ENV_PATH)) {
    try {
      const raw = fs.readFileSync(PORTAL_ENV_PATH, 'utf8');
      for (const line of raw.split(/\r?\n/)) {
        const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
        if (!m) continue;
        const k = m[1];
        const v = m[2].replace(/^['"]|['"]$/g, '').trim();
        if (k === 'RAZORPAY_KEY_ID' && !keyId) keyId = v;
        if (k === 'RAZORPAY_KEY_SECRET' && !keySecret) keySecret = v;
      }
    } catch (e) {}
  }
  return { keyId, keySecret, enabled: Boolean(keyId && keySecret) };
}

function callRazorpayOrdersApi({ keyId, keySecret, amountPaise, currency, receipt, notes }) {
  return new Promise((resolve) => {
    const payload = JSON.stringify({
      amount: Math.max(100, Math.round(Number(amountPaise) || 10000)),
      currency: currency || 'INR',
      receipt: String(receipt || `rcpt_${Date.now()}`).slice(0, 40),
      notes: notes || {}
    });
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const req = https.request({
      hostname: 'api.razorpay.com',
      port: 443,
      path: '/v1/orders',
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      },
      timeout: 12000
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data || '{}');
          if (res.statusCode >= 200 && res.statusCode < 300 && parsed.id) {
            return resolve({ ok: true, order: parsed });
          }
          return resolve({ ok: false, status: res.statusCode, error: parsed?.error?.description || 'Razorpay order error' });
        } catch (e) {
          return resolve({ ok: false, error: 'Invalid response from Razorpay API' });
        }
      });
    });
    req.on('error', (err) => resolve({ ok: false, error: err.message || 'Razorpay network error' }));
    req.on('timeout', () => { req.destroy(); resolve({ ok: false, error: 'Razorpay API timeout' }); });
    req.write(payload);
    req.end();
  });
}

// Convert non-INR display totals to INR so Razorpay ALWAYS enables Live UPI QR Scanner across TN, US, DB & AU!
const INR_CONVERSION_RATES = {
  INR: 1,
  AED: 23,
  USD: 85,
  AUD: 55,
  GBP: 108,
  EUR: 92,
  CAD: 62,
  SGD: 63,
  SAR: 22.6
};

async function createSmartRazorpayOrder({ keyId, keySecret, amountMajor, preferredCurrency, receipt, notes }) {
  const safeMajor = Math.max(1, Number(amountMajor) || 500);
  const origCode = String(preferredCurrency || 'INR').toUpperCase();
  const rate = INR_CONVERSION_RATES[origCode] || 1;
  const inrMajor = Math.max(1, Math.round(safeMajor * rate));
  const amountPaise = Math.max(100, inrMajor * 100);

  // Always create Razorpay order in INR so UPI QR Scanner ('flows': ['qr']) is 100% active!
  return callRazorpayOrdersApi({
    keyId,
    keySecret,
    amountPaise,
    currency: 'INR',
    receipt,
    notes: {
      ...(notes || {}),
      display_currency: origCode,
      display_amount: String(safeMajor)
    }
  });
}

// ============================================================================
// STANDALONE TOP-10 PURE BACKEND SKILL ENGINE (100% Separate from Frontend!)
// Zero Hosting / Deployment Mingling. Localhost + Per-Business Isolated Tables.
// ============================================================================
const siteDb = new DatabaseSync(BACKEND_DB_PATH);

siteDb.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS site_catalog_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    site_slug TEXT NOT NULL,
    item_index INTEGER NOT NULL,
    title TEXT NOT NULL,
    category_tag TEXT DEFAULT 'Signature',
    unit_price REAL NOT NULL DEFAULT 250,
    pack_label TEXT DEFAULT 'Standard',
    stock_qty INTEGER NOT NULL DEFAULT 50,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(site_slug, item_index)
  );

  CREATE TABLE IF NOT EXISTS site_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_ref TEXT UNIQUE NOT NULL,
    site_slug TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT DEFAULT '',
    delivery_address TEXT DEFAULT '',
    items_json TEXT NOT NULL,
    subtotal REAL NOT NULL DEFAULT 0,
    tax_amount REAL NOT NULL DEFAULT 0,
    total_amount REAL NOT NULL DEFAULT 0,
    currency_symbol TEXT NOT NULL DEFAULT '₹',
    attachment_file TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    order_status TEXT NOT NULL DEFAULT 'NEW_ORDER',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS site_bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_ref TEXT UNIQUE NOT NULL,
    site_slug TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    service_name TEXT NOT NULL,
    booking_date TEXT NOT NULL,
    time_slot TEXT NOT NULL,
    guests_or_notes TEXT DEFAULT '',
    attachment_file TEXT DEFAULT '',
    booking_status TEXT NOT NULL DEFAULT 'CONFIRMED',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS site_crm_quotes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    quote_ref TEXT UNIQUE NOT NULL,
    site_slug TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT DEFAULT '',
    service_scope TEXT NOT NULL,
    preferred_date TEXT DEFAULT '',
    attachment_file TEXT DEFAULT '',
    pipeline_stage TEXT NOT NULL DEFAULT 'NEW_LEAD',
    notes TEXT DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS site_analytics (
    site_slug TEXT PRIMARY KEY,
    page_views INTEGER NOT NULL DEFAULT 0,
    orders_count INTEGER NOT NULL DEFAULT 0,
    bookings_count INTEGER NOT NULL DEFAULT 0,
    quotes_count INTEGER NOT NULL DEFAULT 0,
    enquiries_count INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

const TOP_10_BACKEND_SKILLS_REGISTRY = [
  { code: 'BS-01', name: 'Node.js Modular Microservice Router', repo: 'wshobson/agents (nodejs-backend-patterns)' },
  { code: 'BS-02', name: 'REST API + Search, Filter & Pagination', repo: 'wshobson/agents (api-design-principles)' },
  { code: 'BS-03', name: 'Dynamic Relational Schema (SQLite / Drizzle)', repo: 'nack-github/agent-skills (database-design)' },
  { code: 'BS-04', name: 'Conditional Owner /admin CMS & PIN Auth', repo: 'directus/agent-skills + better-auth/skills' },
  { code: 'BS-05', name: 'Commerce Cart, Variants & Stock Engine', repo: 'medusajs/medusa-agent-skills' },
  { code: 'BS-06', name: 'Slot, Room & Calendar Booking Engine', repo: 'calcom/cal.com' },
  { code: 'BS-07', name: 'Lead CRM & Quotation Pipeline', repo: 'twentyhq/twenty' },
  { code: 'BS-08', name: 'Zod Validation + Global Currency & Tax Engine', repo: 'colinhacks/zod + dinerojs/dinero.js' },
  { code: 'BS-09', name: 'Printable Invoice/Slip + CSV Export + File Upload', repo: 'foliojs/pdfkit + anthropics/skills' },
  { code: 'BS-10', name: 'SMTP Email + WhatsApp Sync + Analytics Counter', repo: 'nodemailer/nodemailer + taskforcesh/bullmq' },
  { code: 'BS-11', name: 'AEO & Rich JSON-LD Schema Graph Engine', repo: 'coreyhaines31/marketingskills (schema + seo)' },
  { code: 'BS-12', name: 'BillionMail Conversion Funnel & Lead Sync', repo: 'BillionMail + VIMS Funnel Engine' },
  { code: 'BS-13', name: 'Mandatory Legal Policies Modal (Privacy/Terms/Refund) & Verified Map', repo: 'DPDP/CCPA/PDPL Compliance + Maps Embed' },
  { code: 'BS-14', name: 'Live Backend Endpoint Functional Smoke-Test & Razorpay Gateway Verification', repo: 'VIMS Quality Lock MS9' }
];

let cachedBackendDocs = null;
function loadBackend10SkillDocuments() {
  if (cachedBackendDocs && Date.now() - cachedBackendDocs.loadedAt < 60000) {
    return cachedBackendDocs;
  }
  const docs = [];
  try {
    if (fs.existsSync(BACKEND_MICROSERVICES_DIR)) {
      const files = fs.readdirSync(BACKEND_MICROSERVICES_DIR).filter((f) => f.endsWith('.md')).sort();
      for (const file of files) {
        const content = fs.readFileSync(path.join(BACKEND_MICROSERVICES_DIR, file), 'utf8');
        const titleM = content.match(/^#\s+(.+)$/m);
        docs.push({
          id: file.replace(/\.md$/i, ''),
          file,
          title: titleM ? titleM[1].trim() : file
        });
      }
    }
  } catch (e) {}

  cachedBackendDocs = {
    loadedAt: Date.now(),
    count: docs.length,
    top10Count: TOP_10_BACKEND_SKILLS_REGISTRY.length,
    docs
  };
  return cachedBackendDocs;
}

// BS-08: Global Multi-Country Currency, Tax & Timezone Resolver (Ready for TN, US, Dubai, AU + any future country!)
function getGlobalTaxAndCurrencyConfig(regionCode = 'TN') {
  const r = String(regionCode || 'TN').toUpperCase();
  const map = {
    TN: { currency: '₹', code: 'INR', taxLabel: 'GST (5%)', taxRate: 0.05, timezone: 'Asia/Kolkata', baseUnitPrices: [240, 480, 180, 350, 620, 290] },
    IN: { currency: '₹', code: 'INR', taxLabel: 'GST (5%)', taxRate: 0.05, timezone: 'Asia/Kolkata', baseUnitPrices: [240, 480, 180, 350, 620, 290] },
    DUBAI: { currency: 'AED', code: 'AED', taxLabel: 'UAE VAT (5%)', taxRate: 0.05, timezone: 'Asia/Dubai', baseUnitPrices: [45, 95, 65, 120, 180, 75] },
    AU: { currency: 'A$', code: 'AUD', taxLabel: 'AU GST (10%)', taxRate: 0.10, timezone: 'Australia/Sydney', baseUnitPrices: [18, 34, 24, 48, 65, 29] },
    US: { currency: '$', code: 'USD', taxLabel: 'Sales Tax (8%)', taxRate: 0.08, timezone: 'America/Chicago', baseUnitPrices: [16, 32, 22, 45, 60, 25] },
    UK: { currency: '£', code: 'GBP', taxLabel: 'UK VAT (20%)', taxRate: 0.20, timezone: 'Europe/London', baseUnitPrices: [14, 28, 19, 40, 55, 22] },
    EU: { currency: '€', code: 'EUR', taxLabel: 'EU VAT (19%)', taxRate: 0.19, timezone: 'Europe/Berlin', baseUnitPrices: [15, 30, 20, 42, 58, 24] },
    SG: { currency: 'S$', code: 'SGD', taxLabel: 'SG GST (9%)', taxRate: 0.09, timezone: 'Asia/Singapore', baseUnitPrices: [18, 36, 25, 48, 68, 28] },
    CA: { currency: 'CA$', code: 'CAD', taxLabel: 'GST (5%)', taxRate: 0.05, timezone: 'America/Toronto', baseUnitPrices: [18, 35, 24, 46, 64, 27] },
    SA: { currency: 'SAR', code: 'SAR', taxLabel: 'VAT (15%)', taxRate: 0.15, timezone: 'Asia/Riyadh', baseUnitPrices: [48, 98, 68, 125, 190, 80] }
  };
  return map[r] || map.TN;
}

// ============================================================================
// SMART MULTI-FEATURE BACKEND ANALYZER (Never One-Size-Fits-All!)
// Inspects the business's category, name, custom instructions & scraped site text:
// • Hospital + Pharmacy -> BOTH Slot Booking + Medicine Cart + Prescription Upload + Admin!
// • Simple Info / Notary / Brochure Desk -> Lightweight Enquiry + Alerts ONLY (Admin OFF, Cart OFF)!
// ============================================================================
function analyzeBackendRecipe(lead = {}, recipeArg = null) {
  const audit = lead.liveAuditData || {};
  const scrapedText = [
    ...(audit.extractedHeadings || []),
    ...(audit.aboutParagraphs || [])
  ].join(' ');

  const ov = lead.skillOverrides || null;
  const typedBackendNote = (ov && typeof ov.customBackendText === 'string') ? ov.customBackendText.trim() : '';

  const fullText = `${lead.businessName || ''} ${lead.category || ''} ${lead.customInstruction || ''} ${typedBackendNote} ${lead.oldWebsiteUrl || ''} ${scrapedText}`.toLowerCase();
  const vertical = recipeArg?.vertical || lead.frontendRecipe?.vertical || '';

  // 1. Detect Simple Info / Visiting-Card / Brochure-Only Businesses (Should NOT get bloated Admin/Cart!)
  const isSimpleInfoOffice =
    /notary|typing|xerox|stamp\s*vendor|astrolog|trust\b|association|charity|ngo\b|temple\s*info|directory|visiting|consultant\s*desk|advocate\s*chamber/.test(fullText) &&
    !/shop|store|mart|pharmacy|medicine|cart|hotel|hospital|bakery|boutique/.test(fullText);

  // 2. Detect Commerce / Online Ordering Capability (BS-05)
  // Includes retail verticals PLUS hybrid cases like "Hospital + Online Pharmacy/Medicines" or "Restaurant + Online Takeaway"!
  const retailVerticals = new Set([
    'grocery', 'silk_sarees_handloom', 'boutique', 'indian_sweets_mithai', 'bakery', 'jewellery', 'florist', 'deli_sub_cafe', 'restaurant',
    'perfume_cosmetics', 'electronics_appliances', 'furniture_decor', 'seafood_agro_food', 'musical_instruments', 'handicrafts_gifts',
    'catering_events_food', 'pharmacy_diagnostic_lab'
  ]);
  const mentionsEcommerceOrPharmacy =
    /pharmacy|medicine|medicines|medical\s*store|chemist|drug\s*store|order\s*online|e-?commerce|buy\s*online|cart\b|shopping|supermarket|grocery|maligai|payaru|saree|pattu|kanchipuram|handloom|silks|churidar|boutique|bakery|cake|sweet|mithai|mysurpa|halwa|laddu|savories|perfume|oud\b|appliance|seafood|furniture|optical\s*store|pet\s*supplies|musical|veena|violin|guitar|crochet|handicraft|catering/.test(fullText);

  let hasCommerceCart = !isSimpleInfoOffice && (retailVerticals.has(vertical) || mentionsEcommerceOrPharmacy);

  // 3. Detect Time-Slot / Room / Table Booking Capability (BS-06)
  const bookingVerticals = new Set([
    'healthcare', 'dental_optical', 'pet_veterinary', 'hospitality',
    'salon', 'fitness_sports', 'restaurant', 'travel_tourism', 'wellness_advisory',
    'wedding_photography_events', 'pharmacy_diagnostic_lab', 'catering_events_food'
  ]);
  const mentionsBooking =
    /hospital|clinic|doctor|dental|scan|diagnostic|hotel|resort|residency|lodge|salon|spa\b|makeup|restaurant|dining|tour|safari|appointment|booking|slot\b|check-?in|wellness|advisory\s*desk|consultation|photography|sleeper\s*bus/.test(fullText);

  let hasSlotBooking = !isSimpleInfoOffice && (bookingVerticals.has(vertical) || mentionsBooking);

  // 4. Detect B2B / Project Quotation CRM Capability (BS-07)
  const quoteVerticals = new Set([
    'home_trades', 'real_estate_interior', 'automotive',
    'events_signage_media', 'tech', 'industrial', 'legal_finance',
    'parcel_courier_logistics', 'building_materials_hardware', 'solar_cctv_power'
  ]);
  let hasQuoteCrm = !isSimpleInfoOffice && !hasCommerceCart && !hasSlotBooking && (quoteVerticals.has(vertical) || /quote|rfq|crm|lead\s*pipeline/.test(fullText));

  // 5. Detect Attachment / Prescription / Spec Upload Capability (BS-09)
  // NEVER show "Upload Doctor Prescription" on tech, wellness advisory, salon, hotel, or non-medical sites!
  const isClinicalOrPharmacy =
    ['healthcare', 'dental_optical', 'pharmacy_diagnostic_lab'].includes(vertical) ||
    (['grocery', 'general_commercial'].includes(vertical) && /\b(pharmacy|chemist|medical\s*store|medicine\s*shop)\b/.test(fullText));
  const isEngineeringSpec =
    ['building_materials_hardware', 'solar_cctv_power'].includes(vertical) ||
    (['events_signage_media', 'real_estate_interior', 'industrial', 'home_trades'].includes(vertical) &&
    /\b(print|signage|cnc|architect|interior|roofing|builder|fabrication|boq|hardware|solar|cement|plywood)\b/.test(fullText));
  let hasFileUpload = isClinicalOrPharmacy || isEngineeringSpec;
  const uploadLabel = isClinicalOrPharmacy
    ? 'Upload Doctor Prescription / Clinical Report (Optional)'
    : 'Upload Reference Photo / Project Specification (Optional)';

  // 6. Conditional Owner /admin CMS Rule (BS-04)
  let needsOwnerAdmin = !isSimpleInfoOffice && (hasCommerceCart || hasSlotBooking || hasQuoteCrm || /\badmin\b|cms|inventory|stock/.test(fullText));

  // Apply explicit User Manual Backend Skill Selection from Skills Vault Page when mode === 'custom'
  if (ov && ov.mode === 'custom' && Array.isArray(ov.backendCodes) && ov.backendCodes.length > 0) {
    const bSet = new Set(ov.backendCodes);
    hasCommerceCart = bSet.has('BS-05') || (typedBackendNote && /cart|order|ecommerce|medicine|shop/i.test(typedBackendNote));
    hasSlotBooking = bSet.has('BS-06') || (typedBackendNote && /book|slot|appointment|room/i.test(typedBackendNote));
    hasQuoteCrm = bSet.has('BS-07') || (typedBackendNote && /quote|rfq|crm/i.test(typedBackendNote));
    hasFileUpload = bSet.has('BS-09') || (typedBackendNote && /upload|prescription|file|pdf/i.test(typedBackendNote));
    needsOwnerAdmin = bSet.has('BS-04') || (typedBackendNote && /admin|cms|stock/i.test(typedBackendNote));
  }

  const taxCfg = getGlobalTaxAndCurrencyConfig(lead.region);

  const activeSkillCodes = ['BS-01', 'BS-02', 'BS-03', 'BS-08', 'BS-10', 'BS-11', 'BS-12', 'BS-13', 'BS-14'];
  const activeSkillNames = [
    'Node.js Microservice Router',
    'REST API + Filter',
    'SQLite Relational DB',
    `Zod Validation + ${taxCfg.code} Tax Engine`,
    'SMTP/WhatsApp Alerts + Analytics',
    'AEO & Rich JSON-LD Schema Graph Engine',
    'BillionMail Conversion Funnel & Lead Sync',
    'Mandatory Legal Policies (Privacy/Terms/Refund) & Verified Map',
    'Live Backend Endpoint Functional Smoke-Test & Razorpay Verification'
  ];

  if (hasCommerceCart) {
    activeSkillCodes.push('BS-05');
    activeSkillNames.push('Medusa Commerce Cart & Stock Engine');
  }
  if (hasSlotBooking) {
    activeSkillCodes.push('BS-06');
    activeSkillNames.push('Cal.com Slot/Room Reservation Engine');
  }
  if (hasQuoteCrm) {
    activeSkillCodes.push('BS-07');
    activeSkillNames.push('Twenty Lead CRM & Quotation Pipeline');
  }
  if (needsOwnerAdmin) {
    activeSkillCodes.push('BS-04', 'BS-09');
    activeSkillNames.push('Owner /admin CMS (PIN Protected)', 'Printable Invoice/Slip + CSV Export' + (hasFileUpload ? ' + File Upload' : ''));
  } else if (hasFileUpload) {
    activeSkillCodes.push('BS-09');
    activeSkillNames.push('Attachment Upload + Printable Slip');
  }

  // Compute default Owner PIN (last 4 digits of business phone, fallback '2026')
  const phoneDigits = String(lead.phone || '').replace(/\D/g, '');
  const ownerPin = phoneDigits.length >= 4 ? phoneDigits.slice(-4) : '2026';

  const profile = {
    hasCommerceCart,
    hasSlotBooking,
    hasQuoteCrm,
    hasFileUpload,
    uploadLabel,
    needsOwnerAdmin,
    isSimpleInfoOffice,
    ownerPin,
    taxConfig: taxCfg,
    timeSlots: vertical === 'hospitality'
      ? ['12:00 PM Standard Check-In', '02:00 PM Afternoon Check-In', '06:00 PM Evening Arrival', 'Full-Day Banquet Slot']
      : ['09:30 AM', '11:00 AM', '12:30 PM', '03:00 PM', '05:00 PM', '07:00 PM'],
    activeSkillCodes,
    activeSkillNames,
    skippedSkillCount: TOP_10_BACKEND_SKILLS_REGISTRY.length - new Set(activeSkillCodes).size
  };

  lead.backendRecipe = profile;
  return profile;
}

// Seed or sync per-site catalog items in SQLite when a site with Commerce Cart is built
function seedSiteBackendCatalog(lead, offerings = []) {
  const slug = lead.slug || lead.id;
  if (!slug) return;
  const profile = lead.backendRecipe || analyzeBackendRecipe(lead);

  // Ensure analytics row exists
  siteDb.prepare(`
    INSERT INTO site_analytics (site_slug, page_views) VALUES (?, 0)
    ON CONFLICT(site_slug) DO NOTHING
  `).run(slug);

  if (!profile.hasCommerceCart || !Array.isArray(offerings) || !offerings.length) return;

  const upsertStmt = siteDb.prepare(`
    INSERT INTO site_catalog_items (site_slug, item_index, title, category_tag, unit_price, pack_label, stock_qty)
    VALUES (?, ?, ?, ?, ?, ?, 50)
    ON CONFLICT(site_slug, item_index) DO UPDATE SET
      title = excluded.title,
      category_tag = excluded.category_tag,
      pack_label = excluded.pack_label
  `);

  const basePrices = profile.taxConfig.baseUnitPrices;
  for (let i = 0; i < offerings.length; i++) {
    const off = offerings[i];
    const pack = Array.isArray(off.packSizes) && off.packSizes.length ? off.packSizes[0] : 'Standard';
    const price = basePrices[i % basePrices.length] || 250;
    upsertStmt.run(slug, i, String(off.title || `Item ${i + 1}`), String(off.tag || 'Signature'), price, pack);
  }
}

function getSiteCatalogItems(slug) {
  return siteDb.prepare('SELECT * FROM site_catalog_items WHERE site_slug = ? ORDER BY item_index ASC').all(slug);
}

function incrementSiteMetric(slug, col = 'page_views') {
  const allowed = new Set(['page_views', 'orders_count', 'bookings_count', 'quotes_count', 'enquiries_count']);
  if (!allowed.has(col) || !slug) return;
  siteDb.prepare(`
    INSERT INTO site_analytics (site_slug, ${col}) VALUES (?, 1)
    ON CONFLICT(site_slug) DO UPDATE SET ${col} = ${col} + 1, updated_at = CURRENT_TIMESTAMP
  `).run(slug);
}

function escHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// BS-04: Generate Conditional Owner /admin Portal ONLY when needsOwnerAdmin === true!
function writeConditionalBackendAdminPortal(lead, repoDir, offerings = [], baseDomain = 'vimsenterprise.com') {
  const profile = lead.backendRecipe || analyzeBackendRecipe(lead);
  seedSiteBackendCatalog(lead, offerings);

  const canonicalBase = `https://${lead.shortSubdomain || lead.slug}.${baseDomain}`;
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${canonicalBase}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>
  <url><loc>${canonicalBase}/#about</loc><changefreq>monthly</changefreq><priority>0.8</priority></url>
  <url><loc>${canonicalBase}/#services</loc><changefreq>weekly</changefreq><priority>0.9</priority></url>
  <url><loc>${canonicalBase}/#gallery</loc><changefreq>monthly</changefreq><priority>0.7</priority></url>
  <url><loc>${canonicalBase}/#contact</loc><changefreq>monthly</changefreq><priority>0.9</priority></url>
</urlset>`;
  fs.writeFileSync(path.join(repoDir, 'sitemap.xml'), sitemapXml, 'utf8');
  fs.writeFileSync(path.join(repoDir, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${canonicalBase}/sitemap.xml\n`, 'utf8');

  const adminFile = path.join(repoDir, 'admin.html');
  if (!profile.needsOwnerAdmin) {
    // Simple informational / brochure business: DO NOT force an unneeded Admin CMS!
    if (fs.existsSync(adminFile)) {
      try { fs.unlinkSync(adminFile); } catch (e) {}
    }
    return { adminCreated: false, reason: 'Simple informational business — lightweight enquiry backend active without CMS bloat' };
  }

  const adminHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escHtml(lead.businessName)} — Owner Backend CMS</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>body{font-family:'Plus Jakarta Sans',system-ui,sans-serif;background:#f8fafc;color:#0f172a;}</style>
</head>
<body class="min-h-screen">
  <header class="bg-slate-900 text-white border-b border-slate-800">
    <div class="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
      <div class="min-w-0">
        <div class="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Owner Backend CMS (${escHtml(profile.activeSkillCodes.join(' • '))})</div>
        <h1 class="text-base sm:text-lg font-extrabold truncate">${escHtml(lead.businessName)}</h1>
      </div>
      <div class="flex items-center gap-2.5 shrink-0">
        <a href="/api/site-backend/${escHtml(lead.slug)}/export.csv" class="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold">⬇ Export CSV</a>
        <a href="/hosted/${escHtml(lead.slug)}" class="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold">← Live Website</a>
      </div>
    </div>
  </header>

  <main class="max-w-6xl mx-auto px-6 py-8 space-y-8">
    <!-- Owner PIN Lock Bar (BS-04 Better-Auth Session Guard) -->
    <div class="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
      <div class="text-xs text-slate-600">
        <strong class="text-slate-900">Owner Access PIN</strong> (Default: last 4 digits of official phone <code class="px-1.5 py-0.5 rounded bg-slate-100 font-bold">${escHtml(profile.ownerPin)}</code>) — required to update stock, prices, or statuses.
      </div>
      <div class="flex items-center gap-2">
        <input type="password" id="adm-pin" value="${escHtml(profile.ownerPin)}" placeholder="Owner PIN" class="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold w-28" />
        <button onclick="loadAllAdminData()" class="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold">↻ Sync Live Data</button>
      </div>
    </div>

    <!-- Live Analytics Strip (BS-10) -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
      <div class="bg-white rounded-2xl border border-slate-200 p-5">
        <div class="text-[11px] font-bold uppercase text-slate-400">Website Views</div>
        <div id="st-views" class="text-2xl font-extrabold mt-1">0</div>
      </div>
      <div class="bg-white rounded-2xl border border-slate-200 p-5">
        <div class="text-[11px] font-bold uppercase text-slate-400">${profile.hasCommerceCart ? 'Store / Pharmacy Orders' : 'Active Pipeline'}</div>
        <div id="st-orders" class="text-2xl font-extrabold text-emerald-700 mt-1">0</div>
      </div>
      <div class="bg-white rounded-2xl border border-slate-200 p-5">
        <div class="text-[11px] font-bold uppercase text-slate-400">${profile.hasSlotBooking ? 'Slot / Room Bookings' : 'Quotes / RFQs'}</div>
        <div id="st-bookings" class="text-2xl font-extrabold text-blue-700 mt-1">0</div>
      </div>
      <div class="bg-white rounded-2xl border border-slate-200 p-5">
        <div class="text-[11px] font-bold uppercase text-slate-400">Direct Enquiries</div>
        <div id="st-enq" class="text-2xl font-extrabold text-slate-900 mt-1">0</div>
      </div>
    </div>

    ${profile.hasCommerceCart ? `
      <!-- BS-05: Commerce Orders & Inventory Table -->
      <section class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 class="font-extrabold text-sm sm:text-base">🛒 Online Orders &amp; Prescriptions (${escHtml(profile.taxConfig.currency)})</h2>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs sm:text-sm">
            <thead class="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
              <tr><th class="px-5 py-3">Order Ref</th><th class="px-5 py-3">Customer</th><th class="px-5 py-3">Items</th><th class="px-5 py-3">Total</th><th class="px-5 py-3">Attachment / Slip</th><th class="px-5 py-3">Status</th></tr>
            </thead>
            <tbody id="tbl-orders" class="divide-y divide-slate-100"></tbody>
          </table>
        </div>
      </section>

      <section class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div class="px-6 py-4 border-b border-slate-100">
          <h2 class="font-extrabold text-sm sm:text-base">📦 Product / Medicine Stock &amp; Price Manager</h2>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs sm:text-sm">
            <thead class="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
              <tr><th class="px-5 py-3">Item</th><th class="px-5 py-3">Pack</th><th class="px-5 py-3">Unit Price (${escHtml(profile.taxConfig.currency)})</th><th class="px-5 py-3">Stock Qty</th><th class="px-5 py-3">Save</th></tr>
            </thead>
            <tbody id="tbl-catalog" class="divide-y divide-slate-100"></tbody>
          </table>
        </div>
      </section>
    ` : ''}

    ${profile.hasSlotBooking ? `
      <!-- BS-06: Appointment / Room Slot Bookings Table -->
      <section class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div class="px-6 py-4 border-b border-slate-100">
          <h2 class="font-extrabold text-sm sm:text-base">📅 Confirmed Appointments &amp; Reservations</h2>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs sm:text-sm">
            <thead class="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
              <tr><th class="px-5 py-3">Booking Ref</th><th class="px-5 py-3">Customer</th><th class="px-5 py-3">Service / Room</th><th class="px-5 py-3">Date &amp; Slot</th><th class="px-5 py-3">Slip</th><th class="px-5 py-3">Status</th></tr>
            </thead>
            <tbody id="tbl-bookings" class="divide-y divide-slate-100"></tbody>
          </table>
        </div>
      </section>
    ` : ''}

    ${profile.hasQuoteCrm ? `
      <!-- BS-07: B2B / Contractor Quotation CRM Pipeline -->
      <section class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div class="px-6 py-4 border-b border-slate-100">
          <h2 class="font-extrabold text-sm sm:text-base">📋 Quotation &amp; Lead CRM Pipeline</h2>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs sm:text-sm">
            <thead class="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
              <tr><th class="px-5 py-3">Quote Ref</th><th class="px-5 py-3">Client</th><th class="px-5 py-3">Scope</th><th class="px-5 py-3">Notes</th><th class="px-5 py-3">Stage</th></tr>
            </thead>
            <tbody id="tbl-quotes" class="divide-y divide-slate-100"></tbody>
          </table>
        </div>
      </section>
    ` : ''}

    <!-- Direct Website Enquiries -->
    <section class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
      <div class="px-6 py-4 border-b border-slate-100">
        <h2 class="font-extrabold text-sm sm:text-base">✉️ Direct Customer Enquiries</h2>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs sm:text-sm">
          <thead class="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
            <tr><th class="px-5 py-3">Ref</th><th class="px-5 py-3">Name</th><th class="px-5 py-3">Phone</th><th class="px-5 py-3">Requirement</th><th class="px-5 py-3">Message</th></tr>
          </thead>
          <tbody id="tbl-enq" class="divide-y divide-slate-100"></tbody>
        </table>
      </div>
    </section>
  </main>

  <script>
    const SLUG = "${escHtml(lead.slug)}";
    function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
    function getPin(){return document.getElementById('adm-pin')?.value.trim() || '';}

    async function updateRecord(kind, refOrId, payload) {
      const res = await fetch('/api/site-backend/' + SLUG + '/admin-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Pin': getPin() },
        body: JSON.stringify({ kind, refOrId, ...payload })
      });
      const d = await res.json();
      if (!d.ok) alert(d.error || 'Invalid Owner PIN');
      else loadAllAdminData();
    }

    async function loadAllAdminData() {
      const [bRes, eRes] = await Promise.all([
        fetch('/api/site-backend/' + SLUG + '/admin-data?_t=' + Date.now(), { headers: { 'X-Admin-Pin': getPin() } }).then(r => r.json()),
        fetch('/api/site-enquiries/' + SLUG + '?_t=' + Date.now()).then(r => r.json())
      ]);
      const an = bRes.analytics || {};
      const enqs = eRes.enquiries || [];
      document.getElementById('st-views').textContent = an.page_views || 0;
      document.getElementById('st-orders').textContent = (bRes.orders || []).length;
      document.getElementById('st-bookings').textContent = ((bRes.bookings || []).length + (bRes.quotes || []).length);
      document.getElementById('st-enq').textContent = enqs.length;

      const tOrd = document.getElementById('tbl-orders');
      if (tOrd) {
        const rows = bRes.orders || [];
        tOrd.innerHTML = rows.length ? rows.map(o => {
          let items = []; try { items = JSON.parse(o.items_json || '[]'); } catch(e){}
          const summary = items.map(i => esc(i.title) + ' ×' + i.qty).join(', ');
          return '<tr><td class="px-5 py-3 font-bold text-emerald-700">' + esc(o.order_ref) + '</td>' +
            '<td class="px-5 py-3"><strong>' + esc(o.customer_name) + '</strong><div class="text-xs text-slate-500">' + esc(o.customer_phone) + '</div></td>' +
            '<td class="px-5 py-3 max-w-xs">' + summary + '</td>' +
            '<td class="px-5 py-3 font-extrabold">' + esc(o.currency_symbol) + Number(o.total_amount).toFixed(2) + '</td>' +
            '<td class="px-5 py-3 space-x-2"><a target="_blank" href="/api/site-backend/' + SLUG + '/receipt/' + esc(o.order_ref) + '" class="text-blue-600 font-bold underline">Invoice</a>' +
            (o.attachment_file ? ' <a target="_blank" href="' + esc(o.attachment_file) + '" class="text-purple-600 font-bold underline">Rx/File</a>' : '') + '</td>' +
            '<td class="px-5 py-3"><select onchange="updateRecord(\\'order\\',\\'' + esc(o.order_ref) + '\\',{status:this.value})" class="border rounded px-2 py-1 text-xs font-bold">' +
            ['NEW_ORDER','PACKED','DISPATCHED','COMPLETED'].map(s => '<option ' + (o.order_status===s?'selected':'') + '>' + s + '</option>').join('') +
            '</select></td></tr>';
        }).join('') : '<tr><td colspan="6" class="px-5 py-6 text-center text-slate-400">No orders placed yet.</td></tr>';
      }

      const tCat = document.getElementById('tbl-catalog');
      if (tCat) {
        const items = bRes.catalog || [];
        tCat.innerHTML = items.map(it => '<tr>' +
          '<td class="px-5 py-3 font-bold">' + esc(it.title) + '</td>' +
          '<td class="px-5 py-3 text-slate-500">' + esc(it.pack_label) + '</td>' +
          '<td class="px-5 py-3"><input id="pr-' + it.id + '" type="number" step="0.5" value="' + it.unit_price + '" class="border rounded px-2 py-1 w-24 font-bold" /></td>' +
          '<td class="px-5 py-3"><input id="st-' + it.id + '" type="number" value="' + it.stock_qty + '" class="border rounded px-2 py-1 w-20 font-bold" /></td>' +
          '<td class="px-5 py-3"><button onclick="updateRecord(\\'catalog\\',' + it.id + ',{unitPrice:document.getElementById(\\'pr-' + it.id + '\\').value,stockQty:document.getElementById(\\'st-' + it.id + '\\').value})" class="px-3 py-1 rounded bg-slate-900 text-white text-xs font-bold">Save</button></td></tr>'
        ).join('');
      }

      const tBkg = document.getElementById('tbl-bookings');
      if (tBkg) {
        const rows = bRes.bookings || [];
        tBkg.innerHTML = rows.length ? rows.map(b => '<tr>' +
          '<td class="px-5 py-3 font-bold text-blue-700">' + esc(b.booking_ref) + '</td>' +
          '<td class="px-5 py-3"><strong>' + esc(b.customer_name) + '</strong><div class="text-xs text-slate-500">' + esc(b.customer_phone) + '</div></td>' +
          '<td class="px-5 py-3">' + esc(b.service_name) + '</td>' +
          '<td class="px-5 py-3 font-bold">' + esc(b.booking_date) + ' • ' + esc(b.time_slot) + '</td>' +
          '<td class="px-5 py-3"><a target="_blank" href="/api/site-backend/' + SLUG + '/receipt/' + esc(b.booking_ref) + '" class="text-blue-600 font-bold underline">Slip</a></td>' +
          '<td class="px-5 py-3"><select onchange="updateRecord(\\'booking\\',\\'' + esc(b.booking_ref) + '\\',{status:this.value})" class="border rounded px-2 py-1 text-xs font-bold">' +
          ['CONFIRMED','COMPLETED','CANCELLED'].map(s => '<option ' + (b.booking_status===s?'selected':'') + '>' + s + '</option>').join('') +
          '</select></td></tr>'
        ).join('') : '<tr><td colspan="6" class="px-5 py-6 text-center text-slate-400">No slot bookings yet.</td></tr>';
      }

      const tQt = document.getElementById('tbl-quotes');
      if (tQt) {
        const rows = bRes.quotes || [];
        tQt.innerHTML = rows.length ? rows.map(q => '<tr>' +
          '<td class="px-5 py-3 font-bold text-amber-700">' + esc(q.quote_ref) + '</td>' +
          '<td class="px-5 py-3"><strong>' + esc(q.customer_name) + '</strong><div class="text-xs text-slate-500">' + esc(q.customer_phone) + '</div></td>' +
          '<td class="px-5 py-3 font-semibold">' + esc(q.service_scope) + '</td>' +
          '<td class="px-5 py-3 max-w-xs">' + esc(q.notes || '-') + '</td>' +
          '<td class="px-5 py-3"><select onchange="updateRecord(\\'quote\\',\\'' + esc(q.quote_ref) + '\\',{status:this.value})" class="border rounded px-2 py-1 text-xs font-bold">' +
          ['NEW_LEAD','QUOTED','CONFIRMED','COMPLETED'].map(s => '<option ' + (q.pipeline_stage===s?'selected':'') + '>' + s + '</option>').join('') +
          '</select></td></tr>'
        ).join('') : '<tr><td colspan="5" class="px-5 py-6 text-center text-slate-400">No quote requests yet.</td></tr>';
      }

      const tEnq = document.getElementById('tbl-enq');
      if (tEnq) {
        tEnq.innerHTML = enqs.length ? enqs.map(r => '<tr>' +
          '<td class="px-5 py-3 font-bold text-slate-600">#ENQ-' + r.id + '</td>' +
          '<td class="px-5 py-3 font-bold">' + esc(r.customer_name) + '</td>' +
          '<td class="px-5 py-3">' + esc(r.customer_phone) + '</td>' +
          '<td class="px-5 py-3">' + esc(r.requirement || '-') + '</td>' +
          '<td class="px-5 py-3 max-w-xs">' + esc(r.message || '-') + '</td></tr>'
        ).join('') : '<tr><td colspan="5" class="px-5 py-6 text-center text-slate-400">No direct enquiries yet.</td></tr>';
      }
    }
    loadAllAdminData();
  </script>
</body>
</html>`;
  fs.writeFileSync(adminFile, adminHtml, 'utf8');
  return { adminCreated: true, ownerPin: profile.ownerPin };
}

// Save optional base64 prescription / specification attachment AFTER Magic-Byte Malware Scan (SS-06)!
function saveOptionalAttachment(attachmentDataUri, attachmentName, siteSlug, generatedSitesDir, req = null) {
  if (!attachmentDataUri) return { ok: true, url: '' };
  const { scanUploadMagicBytes } = require('./vimsSecuritySkillEngine');
  const scan = scanUploadMagicBytes(attachmentDataUri, siteSlug, req);
  if (!scan.ok) {
    return { ok: false, error: scan.error };
  }
  if (!scan.buffer) return { ok: true, url: '' };
  try {
    const upDir = path.join(generatedSitesDir, siteSlug, 'assets', 'uploads');
    fs.mkdirSync(upDir, { recursive: true });
    const safeName = `rx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}${scan.ext}`;
    fs.writeFileSync(path.join(upDir, safeName), scan.buffer);
    return { ok: true, url: `/hosted/${siteSlug}/assets/uploads/${safeName}` };
  } catch (e) {
    return { ok: false, error: 'Could not save uploaded file.' };
  }
}

function sendJsonRes(res, status, obj) {
  const { getSecurityHeaders } = require('./vimsSecuritySkillEngine');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...getSecurityHeaders({ isPrivate: true })
  });
  res.end(JSON.stringify(obj));
}

// ============================================================================
// UNIFIED HTTP ROUTER FOR /api/site-backend/:slug/* (Protected by Security Vault!)
// ============================================================================
async function handleSiteBackendApi(req, res, pathname, parsedUrl, { getLeadBySlug, readJsonBody, getSiteEnquiries, generatedSitesDir }) {
  const sec = require('./vimsSecuritySkillEngine');
  const rest = pathname.replace(/^\/api\/site-backend\//, '').replace(/\/$/, '');
  const parts = rest.split('/').filter(Boolean);
  const slug = parts[0] || '';
  const action = parts[1] || 'manifest';
  const param = parts[2] || '';

  if (!slug || /[^a-zA-Z0-9_-]/.test(slug)) return sendJsonRes(res, 400, { ok: false, error: 'Invalid site identifier' });
  const lead = getLeadBySlug(slug);
  if (!lead) return sendJsonRes(res, 404, { ok: false, error: 'Business site not found' });

  const rl = sec.checkRateLimit(req, `site-backend:${action}`, req.method === 'POST' ? 25 : 90, slug);
  if (!rl.allowed) return sendJsonRes(res, 429, { ok: false, error: rl.error });

  const profile = lead.backendRecipe || analyzeBackendRecipe(lead);
  const secProfile = sec.analyzeSecurityRecipe(lead);

  // 1. GET /api/site-backend/:slug/manifest
  if (req.method === 'GET' && action === 'manifest') {
    incrementSiteMetric(slug, 'page_views');
    const catalog = profile.hasCommerceCart ? getSiteCatalogItems(slug) : [];
    const bookedSlots = profile.hasSlotBooking
      ? siteDb.prepare("SELECT booking_date, time_slot FROM site_bookings WHERE site_slug = ? AND booking_status != 'CANCELLED'").all(slug)
      : [];
    const analytics = siteDb.prepare('SELECT * FROM site_analytics WHERE site_slug = ?').get(slug) || { page_views: 1 };
    return sendJsonRes(res, 200, {
      ok: true,
      slug,
      capabilities: {
        hasCommerceCart: profile.hasCommerceCart,
        hasSlotBooking: profile.hasSlotBooking,
        hasQuoteCrm: profile.hasQuoteCrm,
        hasFileUpload: profile.hasFileUpload,
        needsOwnerAdmin: profile.needsOwnerAdmin,
        activeSkillCodes: profile.activeSkillCodes
      },
      securityShield: {
        privacyLawCode: secProfile.privacyLawCode,
        activeSecuritySkills: secProfile.activeSkillCodes
      },
      taxConfig: profile.taxConfig,
      catalog,
      bookedSlots,
      analytics
    });
  }

  // 2. POST /api/site-backend/:slug/order (BS-05 + SS-01/04/06/08 Price Integrity & Malware Scan!)
  if (req.method === 'POST' && action === 'order') {
    if (!profile.hasCommerceCart) {
      return sendJsonRes(res, 400, { ok: false, error: 'Commerce Cart is not enabled for this business type.' });
    }
    const rawBody = await readJsonBody(req);
    const body = sec.sanitizePayloadDeep(rawBody, slug, sec.getClientIp(req));
    const botCheck = sec.validateAntiBotAndInput(body, slug, req);
    if (!botCheck.ok) {
      if (botCheck.silentDrop) return sendJsonRes(res, 200, { ok: true });
      return sendJsonRes(res, botCheck.status || 400, { ok: false, error: botCheck.error });
    }

    const customerName = String(body.customerName || '').trim().slice(0, 80);
    const customerPhone = String(body.customerPhone || '').trim().slice(0, 28);
    if (customerName.length < 2 || customerPhone.replace(/\D/g, '').length < 7) {
      return sendJsonRes(res, 400, { ok: false, error: 'Valid customer name and phone number are required.' });
    }

    const reqItems = Array.isArray(body.items) ? body.items : [];
    if (!reqItems.length) {
      return sendJsonRes(res, 400, { ok: false, error: 'Cart is empty. Please add at least one item.' });
    }

    const savedUp = saveOptionalAttachment(body.attachmentData, body.attachmentName, slug, generatedSitesDir, req);
    if (!savedUp.ok) {
      return sendJsonRes(res, 400, { ok: false, error: savedUp.error });
    }

    const dbCatalog = getSiteCatalogItems(slug);
    let subtotal = 0;
    const normalizedItems = [];
    for (const it of reqItems) {
      const qty = Math.max(1, Math.min(99, parseInt(it.qty, 10) || 1));
      const matched = dbCatalog.find((c) => c.item_index === Number(it.itemIndex) || c.title === it.title);
      // SS-08 E-Commerce Price Integrity Lock: NEVER trust client unitPrice! Strictly enforce DB catalog price or base tier!
      const serverFallbackPrice = profile.taxConfig.baseUnitPrices[0] || 240;
      const unitPrice = matched ? Number(matched.unit_price) : serverFallbackPrice;
      if (it.unitPrice !== undefined && Number(it.unitPrice) !== unitPrice) {
        sec.logSecurityEvent(slug, 'PRICE_TAMPER_BLOCKED', sec.getClientIp(req), `Ignored client price ${it.unitPrice}, enforced server price ${unitPrice}`);
      }
      if (matched && matched.stock_qty < qty) {
        return sendJsonRes(res, 409, { ok: false, error: `${matched.title} currently has only ${matched.stock_qty} in stock.` });
      }
      if (matched) {
        siteDb.prepare('UPDATE site_catalog_items SET stock_qty = MAX(0, stock_qty - ?) WHERE id = ?').run(qty, matched.id);
      }
      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;
      normalizedItems.push({
        title: String(it.title || matched?.title || 'Item'),
        pack: String(it.pack || matched?.pack_label || 'Standard'),
        qty,
        unitPrice,
        lineTotal
      });
    }

    const taxAmount = Math.round(subtotal * profile.taxConfig.taxRate * 100) / 100;
    const totalAmount = Math.round((subtotal + taxAmount) * 100) / 100;
    const orderRef = `ORD-${Date.now().toString(36).toUpperCase().slice(-5)}`;

    siteDb.prepare(`
      INSERT INTO site_orders (order_ref, site_slug, customer_name, customer_phone, customer_email, delivery_address, items_json, subtotal, tax_amount, total_amount, currency_symbol, attachment_file, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      orderRef, slug, customerName, customerPhone,
      String(body.customerEmail || '').trim(),
      String(body.deliveryAddress || '').trim().slice(0, 240),
      JSON.stringify(normalizedItems),
      subtotal, taxAmount, totalAmount, profile.taxConfig.currency,
      savedUp.url, String(body.notes || '').trim().slice(0, 300)
    );
    incrementSiteMetric(slug, 'orders_count');

    return sendJsonRes(res, 201, {
      ok: true,
      orderRef,
      subtotal,
      taxAmount,
      totalAmount,
      currency: profile.taxConfig.currency,
      receiptUrl: `/api/site-backend/${slug}/receipt/${orderRef}`
    });
  }

  // 3. POST /api/site-backend/:slug/booking (BS-06 + SS-01/04/06!)
  if (req.method === 'POST' && action === 'booking') {
    if (!profile.hasSlotBooking) {
      return sendJsonRes(res, 400, { ok: false, error: 'Slot booking is not enabled for this business type.' });
    }
    const rawBody = await readJsonBody(req);
    const body = sec.sanitizePayloadDeep(rawBody, slug, sec.getClientIp(req));
    const botCheck = sec.validateAntiBotAndInput(body, slug, req);
    if (!botCheck.ok) {
      if (botCheck.silentDrop) return sendJsonRes(res, 200, { ok: true });
      return sendJsonRes(res, botCheck.status || 400, { ok: false, error: botCheck.error });
    }

    const customerName = String(body.customerName || '').trim().slice(0, 80);
    const customerPhone = String(body.customerPhone || '').trim().slice(0, 28);
    const serviceName = String(body.serviceName || 'General Appointment').trim().slice(0, 120);
    const bookingDate = String(body.bookingDate || new Date().toISOString().split('T')[0]).trim();
    const timeSlot = String(body.timeSlot || profile.timeSlots[0]).trim();

    if (customerName.length < 2 || customerPhone.replace(/\D/g, '').length < 7) {
      return sendJsonRes(res, 400, { ok: false, error: 'Valid name and phone number are required.' });
    }

    const savedUp = saveOptionalAttachment(body.attachmentData, body.attachmentName, slug, generatedSitesDir, req);
    if (!savedUp.ok) return sendJsonRes(res, 400, { ok: false, error: savedUp.error });

    const existing = siteDb.prepare(
      "SELECT booking_ref FROM site_bookings WHERE site_slug = ? AND service_name = ? AND booking_date = ? AND time_slot = ? AND booking_status != 'CANCELLED'"
    ).get(slug, serviceName, bookingDate, timeSlot);
    if (existing) {
      return sendJsonRes(res, 409, {
        ok: false,
        error: `That slot (${bookingDate} at ${timeSlot}) is already reserved. Please pick another time slot.`
      });
    }

    const bookingRef = `BKG-${Date.now().toString(36).toUpperCase().slice(-5)}`;
    siteDb.prepare(`
      INSERT INTO site_bookings (booking_ref, site_slug, customer_name, customer_phone, service_name, booking_date, time_slot, guests_or_notes, attachment_file)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(bookingRef, slug, customerName, customerPhone, serviceName, bookingDate, timeSlot, String(body.notes || '').trim().slice(0, 300), savedUp.url);
    incrementSiteMetric(slug, 'bookings_count');

    return sendJsonRes(res, 201, {
      ok: true,
      bookingRef,
      bookingDate,
      timeSlot,
      receiptUrl: `/api/site-backend/${slug}/receipt/${bookingRef}`
    });
  }

  // 4. POST /api/site-backend/:slug/quote (BS-07 + SS-01/04/06!)
  if (req.method === 'POST' && action === 'quote') {
    const rawBody = await readJsonBody(req);
    const body = sec.sanitizePayloadDeep(rawBody, slug, sec.getClientIp(req));
    const botCheck = sec.validateAntiBotAndInput(body, slug, req);
    if (!botCheck.ok) {
      if (botCheck.silentDrop) return sendJsonRes(res, 200, { ok: true });
      return sendJsonRes(res, botCheck.status || 400, { ok: false, error: botCheck.error });
    }

    const customerName = String(body.customerName || '').trim().slice(0, 80);
    const customerPhone = String(body.customerPhone || '').trim().slice(0, 28);
    const serviceScope = String(body.serviceScope || body.requirement || lead.category).trim().slice(0, 140);
    if (customerName.length < 2 || customerPhone.replace(/\D/g, '').length < 7) {
      return sendJsonRes(res, 400, { ok: false, error: 'Valid name and phone number are required.' });
    }

    const savedUp = saveOptionalAttachment(body.attachmentData, body.attachmentName, slug, generatedSitesDir, req);
    if (!savedUp.ok) return sendJsonRes(res, 400, { ok: false, error: savedUp.error });

    const quoteRef = `RFQ-${Date.now().toString(36).toUpperCase().slice(-5)}`;
    siteDb.prepare(`
      INSERT INTO site_crm_quotes (quote_ref, site_slug, customer_name, customer_phone, customer_email, service_scope, preferred_date, attachment_file, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      quoteRef, slug, customerName, customerPhone,
      String(body.customerEmail || '').trim(),
      serviceScope, String(body.preferredDate || ''), savedUp.url,
      String(body.notes || body.message || '').trim().slice(0, 400)
    );
    incrementSiteMetric(slug, 'quotes_count');
    return sendJsonRes(res, 201, { ok: true, quoteRef, receiptUrl: `/api/site-backend/${slug}/receipt/${quoteRef}` });
  }

  // 5. GET /api/site-backend/:slug/admin-data (BS-04 + SS-05 Timing-Safe PIN Auth!)
  if (req.method === 'GET' && action === 'admin-data') {
    const pinHeader = String(req.headers['x-admin-pin'] || '').trim();
    const authRes = sec.verifyOwnerPinSecure(req, slug, pinHeader, profile.ownerPin);
    if (!authRes.ok) {
      return sendJsonRes(res, authRes.status || 403, { ok: false, error: authRes.error });
    }
    const orders = siteDb.prepare('SELECT * FROM site_orders WHERE site_slug = ? ORDER BY id DESC LIMIT 100').all(slug);
    const bookings = siteDb.prepare('SELECT * FROM site_bookings WHERE site_slug = ? ORDER BY id DESC LIMIT 100').all(slug);
    const quotes = siteDb.prepare('SELECT * FROM site_crm_quotes WHERE site_slug = ? ORDER BY id DESC LIMIT 100').all(slug);
    const catalog = getSiteCatalogItems(slug);
    const analytics = siteDb.prepare('SELECT * FROM site_analytics WHERE site_slug = ?').get(slug) || {};
    return sendJsonRes(res, 200, { ok: true, orders, bookings, quotes, catalog, analytics });
  }

  // 6. POST /api/site-backend/:slug/admin-update (BS-04 + SS-05 Brute-Force Lockout!)
  if (req.method === 'POST' && action === 'admin-update') {
    const pinHeader = String(req.headers['x-admin-pin'] || '').trim();
    const authRes = sec.verifyOwnerPinSecure(req, slug, pinHeader, profile.ownerPin);
    if (!authRes.ok) {
      return sendJsonRes(res, authRes.status || 403, { ok: false, error: authRes.error });
    }
    const rawBody = await readJsonBody(req);
    const body = sec.sanitizePayloadDeep(rawBody, slug, sec.getClientIp(req));
    if (body.kind === 'order') {
      siteDb.prepare('UPDATE site_orders SET order_status = ? WHERE site_slug = ? AND order_ref = ?').run(String(body.status || 'CONFIRMED'), slug, String(body.refOrId));
    } else if (body.kind === 'booking') {
      siteDb.prepare('UPDATE site_bookings SET booking_status = ? WHERE site_slug = ? AND booking_ref = ?').run(String(body.status || 'CONFIRMED'), slug, String(body.refOrId));
    } else if (body.kind === 'quote') {
      siteDb.prepare('UPDATE site_crm_quotes SET pipeline_stage = ? WHERE site_slug = ? AND quote_ref = ?').run(String(body.status || 'QUOTED'), slug, String(body.refOrId));
    } else if (body.kind === 'catalog') {
      siteDb.prepare('UPDATE site_catalog_items SET unit_price = ?, stock_qty = ?, updated_at = CURRENT_TIMESTAMP WHERE site_slug = ? AND id = ?')
        .run(Math.max(1, Number(body.unitPrice) || 100), Math.max(0, parseInt(body.stockQty, 10) || 0), slug, Number(body.refOrId));
    }
    return sendJsonRes(res, 200, { ok: true });
  }

  // 7. GET /api/site-backend/:slug/export.csv (BS-09 1-Click Excel/CSV Export)
  if (req.method === 'GET' && action === 'export.csv') {
    const orders = siteDb.prepare('SELECT * FROM site_orders WHERE site_slug = ? ORDER BY id DESC').all(slug);
    const bookings = siteDb.prepare('SELECT * FROM site_bookings WHERE site_slug = ? ORDER BY id DESC').all(slug);
    const quotes = siteDb.prepare('SELECT * FROM site_crm_quotes WHERE site_slug = ? ORDER BY id DESC').all(slug);
    const enquiries = typeof getSiteEnquiries === 'function' ? getSiteEnquiries(slug) : [];
    const csvEsc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

    const lines = ['Type,Reference,Customer Name,Phone,Summary,Amount_or_Slot,Status,Created At'];
    for (const o of orders) {
      lines.push(['ORDER', o.order_ref, o.customer_name, o.customer_phone, o.items_json, `${o.currency_symbol}${o.total_amount}`, o.order_status, o.created_at].map(csvEsc).join(','));
    }
    for (const b of bookings) {
      lines.push(['BOOKING', b.booking_ref, b.customer_name, b.customer_phone, b.service_name, `${b.booking_date} ${b.time_slot}`, b.booking_status, b.created_at].map(csvEsc).join(','));
    }
    for (const q of quotes) {
      lines.push(['QUOTE', q.quote_ref, q.customer_name, q.customer_phone, q.service_scope, q.preferred_date, q.pipeline_stage, q.created_at].map(csvEsc).join(','));
    }
    for (const e of enquiries) {
      lines.push(['ENQUIRY', `ENQ-${e.id}`, e.customer_name, e.customer_phone, e.requirement, e.preferred_date, 'RECEIVED', e.created_at].map(csvEsc).join(','));
    }
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${slug}-records.csv"`
    });
    return res.end(lines.join('\n'));
  }

  // 8. POST /api/site-backend/:slug/razorpay-order (Universal Razorpay Checkout for ALL Websites!)
  if (req.method === 'POST' && action === 'razorpay-order') {
    const rzp = loadRazorpayCredentials();
    if (!rzp.enabled) {
      return sendJsonRes(res, 503, { ok: false, error: 'Razorpay credentials are not configured on server.' });
    }
    const rawBody = await readJsonBody(req);
    const body = sec.sanitizePayloadDeep(rawBody, slug, sec.getClientIp(req));
    const botCheck = sec.validateAntiBotAndInput(body, slug, req);
    if (!botCheck.ok) {
      if (botCheck.silentDrop) return sendJsonRes(res, 200, { ok: true });
      return sendJsonRes(res, botCheck.status || 400, { ok: false, error: botCheck.error });
    }

    const customerName = String(body.customerName || 'Guest Customer').trim().slice(0, 80);
    const customerPhone = String(body.customerPhone || '').trim().slice(0, 28);
    if (customerName.length < 2 || customerPhone.replace(/\D/g, '').length < 7) {
      return sendJsonRes(res, 400, { ok: false, error: 'Please enter your name and valid mobile number before Razorpay checkout.' });
    }

    const purpose = String(body.purpose || (profile.hasCommerceCart ? 'CART' : 'ONLINE_PAYMENT')).toUpperCase().slice(0, 40);
    let computedAmount = 0;
    let itemSummary = String(body.description || body.requirement || `${lead.businessName} Online Payment`).trim().slice(0, 180);
    let linkedOrderRef = String(body.linkedRef || '').trim();

    if (purpose === 'CART' && Array.isArray(body.items) && body.items.length > 0) {
      // SS-08 Price Integrity Lock: Compute exact cart total from SQLite catalog on server!
      const dbCatalog = getSiteCatalogItems(slug);
      let subtotal = 0;
      const normalizedItems = [];
      for (const it of body.items) {
        const qty = Math.max(1, Math.min(99, parseInt(it.qty, 10) || 1));
        const matched = dbCatalog.find((c) => c.item_index === Number(it.itemIndex) || c.title === it.title);
        const serverFallbackPrice = profile.taxConfig.baseUnitPrices[0] || 240;
        const unitPrice = matched ? Number(matched.unit_price) : serverFallbackPrice;
        if (it.unitPrice !== undefined && Number(it.unitPrice) !== unitPrice) {
          sec.logSecurityEvent(slug, 'PRICE_TAMPER_BLOCKED', sec.getClientIp(req), `Razorpay checkout ignored client price ${it.unitPrice}, enforced ${unitPrice}`);
        }
        const lineTotal = unitPrice * qty;
        subtotal += lineTotal;
        normalizedItems.push({
          title: String(it.title || matched?.title || 'Item'),
          pack: String(it.pack || matched?.pack_label || 'Standard'),
          qty,
          unitPrice,
          lineTotal
        });
      }
      const taxAmount = Math.round(subtotal * profile.taxConfig.taxRate * 100) / 100;
      computedAmount = Math.round((subtotal + taxAmount) * 100) / 100;
      itemSummary = normalizedItems.map((i) => `${i.title} x${i.qty}`).join(', ').slice(0, 180);

      // Pre-create pending order row so invoice is ready immediately upon payment or demo inspection
      linkedOrderRef = `ORD-${Date.now().toString(36).toUpperCase().slice(-5)}`;
      const savedUp = saveOptionalAttachment(body.attachmentData, body.attachmentName, slug, generatedSitesDir, req);
      if (!savedUp.ok) return sendJsonRes(res, 400, { ok: false, error: savedUp.error });

      siteDb.prepare(`
        INSERT INTO site_orders (order_ref, site_slug, customer_name, customer_phone, customer_email, delivery_address, items_json, subtotal, tax_amount, total_amount, currency_symbol, attachment_file, notes, order_status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'RAZORPAY_INITIATED')
      `).run(
        linkedOrderRef, slug, customerName, customerPhone,
        String(body.customerEmail || '').trim(),
        String(body.deliveryAddress || '').trim().slice(0, 240),
        JSON.stringify(normalizedItems),
        subtotal, taxAmount, computedAmount, profile.taxConfig.currency,
        savedUp.url, 'Razorpay Online Checkout'
      );
      incrementSiteMetric(slug, 'orders_count');
    } else {
      const requestedAmount = Number(body.amount);
      computedAmount = Number.isFinite(requestedAmount) && requestedAmount >= 1
        ? Math.min(500000, Math.round(requestedAmount * 100) / 100)
        : (profile.taxConfig.baseUnitPrices[0] || 500);
    }

    const paymentRef = `PAY-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    const rzpRes = await createSmartRazorpayOrder({
      keyId: rzp.keyId,
      keySecret: rzp.keySecret,
      amountMajor: computedAmount,
      preferredCurrency: profile.taxConfig.code || 'INR',
      receipt: paymentRef,
      notes: {
        site_slug: slug,
        business_name: String(lead.businessName || '').slice(0, 60),
        linked_ref: linkedOrderRef || paymentRef
      }
    });

    if (!rzpRes.ok || !rzpRes.order) {
      return sendJsonRes(res, 502, { ok: false, error: rzpRes.error || 'Could not initialize Razorpay checkout.' });
    }

    siteDb.prepare(`
      INSERT INTO site_payments (payment_ref, site_slug, purpose, linked_ref, customer_name, customer_phone, summary, amount, currency, razorpay_order_id, payment_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ORDER_CREATED')
    `).run(
      paymentRef, slug, purpose, linkedOrderRef, customerName, customerPhone,
      itemSummary, computedAmount, rzpRes.order.currency || 'INR', rzpRes.order.id
    );

    return sendJsonRes(res, 201, {
      ok: true,
      keyId: rzp.keyId,
      razorpayOrderId: rzpRes.order.id,
      amountPaise: rzpRes.order.amount,
      currency: rzpRes.order.currency,
      paymentRef,
      linkedOrderRef,
      businessName: lead.businessName,
      description: itemSummary,
      receiptUrl: `/api/site-backend/${slug}/receipt/${linkedOrderRef || paymentRef}`
    });
  }

  // 9. POST /api/site-backend/:slug/razorpay-verify (HMAC-SHA256 Cryptographic Signature Verification!)
  if (req.method === 'POST' && action === 'razorpay-verify') {
    const rzp = loadRazorpayCredentials();
    if (!rzp.enabled) {
      return sendJsonRes(res, 503, { ok: false, error: 'Razorpay credentials are not configured.' });
    }
    const rawBody = await readJsonBody(req);
    const orderId = String(rawBody.razorpay_order_id || '').trim();
    const paymentId = String(rawBody.razorpay_payment_id || '').trim();
    const signature = String(rawBody.razorpay_signature || '').trim();

    if (!orderId || !paymentId || !signature) {
      return sendJsonRes(res, 400, { ok: false, error: 'Missing Razorpay verification parameters.' });
    }

    const expectedSig = crypto
      .createHmac('sha256', rzp.keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const sigBufA = Buffer.from(signature, 'utf8');
    const sigBufB = Buffer.from(expectedSig, 'utf8');
    const isValid = sigBufA.length === sigBufB.length && crypto.timingSafeEqual(sigBufA, sigBufB);

    if (!isValid) {
      sec.logSecurityEvent(slug, 'RAZORPAY_SIGNATURE_FORGED', sec.getClientIp(req), `Invalid HMAC signature for order ${orderId}`);
      return sendJsonRes(res, 400, { ok: false, error: 'Invalid payment signature. Verification failed.' });
    }

    const payRow = siteDb.prepare('SELECT * FROM site_payments WHERE site_slug = ? AND razorpay_order_id = ?').get(slug, orderId);
    if (payRow) {
      siteDb.prepare("UPDATE site_payments SET razorpay_payment_id = ?, payment_status = 'PAID' WHERE id = ?").run(paymentId, payRow.id);
      if (payRow.linked_ref && payRow.linked_ref.startsWith('ORD-')) {
        siteDb.prepare("UPDATE site_orders SET order_status = 'PAID_RAZORPAY' WHERE site_slug = ? AND order_ref = ?").run(slug, payRow.linked_ref);
      } else if (payRow.linked_ref && payRow.linked_ref.startsWith('BKG-')) {
        siteDb.prepare("UPDATE site_bookings SET booking_status = 'PAID_CONFIRMED' WHERE site_slug = ? AND booking_ref = ?").run(slug, payRow.linked_ref);
      }
    }

    const finalRef = payRow?.linked_ref || payRow?.payment_ref || orderId;
    return sendJsonRes(res, 200, {
      ok: true,
      status: 'PAID',
      paymentRef: payRow?.payment_ref || finalRef,
      razorpayPaymentId: paymentId,
      receiptUrl: `/api/site-backend/${slug}/receipt/${finalRef}`
    });
  }

  // 10. GET /api/site-backend/:slug/receipt/:ref (BS-09 Printable Digital Invoice / Booking / Razorpay Slip)
  if (req.method === 'GET' && action === 'receipt' && param) {
    const ord = siteDb.prepare('SELECT * FROM site_orders WHERE site_slug = ? AND order_ref = ?').get(slug, param);
    const bkg = !ord ? siteDb.prepare('SELECT * FROM site_bookings WHERE site_slug = ? AND booking_ref = ?').get(slug, param) : null;
    const qt = (!ord && !bkg) ? siteDb.prepare('SELECT * FROM site_crm_quotes WHERE site_slug = ? AND quote_ref = ?').get(slug, param) : null;
    const pay = (!ord && !bkg && !qt) ? siteDb.prepare('SELECT * FROM site_payments WHERE site_slug = ? AND payment_ref = ?').get(slug, param) : null;

    if (!ord && !bkg && !qt && !pay) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Receipt not found');
    }

    let bodyHtml = '';
    if (ord) {
      const items = JSON.parse(ord.items_json || '[]');
      bodyHtml = `
        <div style="margin-bottom:18px;font-size:14px;">
          <strong>Order Ref:</strong> ${escHtml(ord.order_ref)} &nbsp;|&nbsp; <strong>Status:</strong> ${escHtml(ord.order_status)}<br/>
          <strong>Customer:</strong> ${escHtml(ord.customer_name)} (${escHtml(ord.customer_phone)})
          ${ord.delivery_address ? `<br/><strong>Delivery Address:</strong> ${escHtml(ord.delivery_address)}` : ''}
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;">
          <thead><tr style="background:#f1f5f9;text-align:left;"><th style="padding:8px;border:1px solid #cbd5e1;">Item</th><th style="padding:8px;border:1px solid #cbd5e1;">Pack</th><th style="padding:8px;border:1px solid #cbd5e1;">Qty</th><th style="padding:8px;border:1px solid #cbd5e1;">Total</th></tr></thead>
          <tbody>
            ${items.map((i) => `<tr><td style="padding:8px;border:1px solid #cbd5e1;">${escHtml(i.title)}</td><td style="padding:8px;border:1px solid #cbd5e1;">${escHtml(i.pack)}</td><td style="padding:8px;border:1px solid #cbd5e1;">${i.qty}</td><td style="padding:8px;border:1px solid #cbd5e1;">${escHtml(ord.currency_symbol)}${Number(i.lineTotal).toFixed(2)}</td></tr>`).join('')}
          </tbody>
        </table>
        <div style="text-align:right;font-size:14px;line-height:1.7;">
          Subtotal: <strong>${escHtml(ord.currency_symbol)}${Number(ord.subtotal).toFixed(2)}</strong><br/>
          ${escHtml(profile.taxConfig.taxLabel)}: <strong>${escHtml(profile.taxConfig.taxLabel ? ord.tax_amount : 0)}</strong><br/>
          <span style="font-size:18px;">Grand Total: <strong>${escHtml(ord.currency_symbol)}${Number(ord.total_amount).toFixed(2)}</strong></span>
        </div>`;
    } else if (bkg) {
      bodyHtml = `
        <div style="font-size:14px;line-height:1.9;">
          <strong>Booking Reference:</strong> ${escHtml(bkg.booking_ref)}<br/>
          <strong>Guest / Patient Name:</strong> ${escHtml(bkg.customer_name)} (${escHtml(bkg.customer_phone)})<br/>
          <strong>Service / Room:</strong> ${escHtml(bkg.service_name)}<br/>
          <strong>Confirmed Date &amp; Slot:</strong> ${escHtml(bkg.booking_date)} at ${escHtml(bkg.time_slot)}<br/>
          <strong>Status:</strong> ${escHtml(bkg.booking_status)}
        </div>`;
    } else if (qt) {
      bodyHtml = `
        <div style="font-size:14px;line-height:1.9;">
          <strong>Quotation Request Ref:</strong> ${escHtml(qt.quote_ref)}<br/>
          <strong>Client Name:</strong> ${escHtml(qt.customer_name)} (${escHtml(qt.customer_phone)})<br/>
          <strong>Project / Scope:</strong> ${escHtml(qt.service_scope)}<br/>
          <strong>Pipeline Status:</strong> ${escHtml(qt.pipeline_stage)}
        </div>`;
    } else if (pay) {
      bodyHtml = `
        <div style="font-size:14px;line-height:1.9;">
          <strong>Payment Reference:</strong> ${escHtml(pay.payment_ref)}<br/>
          <strong>Razorpay Order ID:</strong> ${escHtml(pay.razorpay_order_id)}<br/>
          ${pay.razorpay_payment_id ? `<strong>Razorpay Payment ID:</strong> ${escHtml(pay.razorpay_payment_id)}<br/>` : ''}
          <strong>Customer:</strong> ${escHtml(pay.customer_name)} (${escHtml(pay.customer_phone)})<br/>
          <strong>Purpose:</strong> ${escHtml(pay.summary || pay.purpose)}<br/>
          <strong>Amount:</strong> ${escHtml(pay.currency)} ${Number(pay.amount).toFixed(2)}<br/>
          <strong>Payment Status:</strong> ${escHtml(pay.payment_status)}
        </div>`;
    }

    const slipHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>Receipt ${escHtml(param)} — ${escHtml(lead.businessName)}</title></head>
      <body style="font-family:system-ui,sans-serif;background:#f8fafc;padding:30px;color:#0f172a;">
        <div style="max-width:640px;margin:0 auto;background:#fff;border:1px solid #cbd5e1;border-radius:16px;padding:32px;">
          <div style="display:flex;justify-content:space-between;align-items:start;border-bottom:2px solid #0f172a;padding-bottom:14px;margin-bottom:20px;">
            <div>
              <h1 style="margin:0;font-size:20px;">${escHtml(lead.businessName)}</h1>
              <div style="font-size:12px;color:#475569;margin-top:4px;">${escHtml(lead.city)} • ${escHtml(lead.phone)}</div>
            </div>
            <button onclick="window.print()" style="padding:8px 14px;border-radius:8px;background:#0f172a;color:#fff;border:0;font-weight:700;cursor:pointer;">Print / Save PDF</button>
          </div>
          ${bodyHtml}
          <div style="margin-top:24px;padding-top:12px;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;">
            Official computer-generated acknowledgment from ${escHtml(lead.businessName)}.
          </div>
        </div>
      </body></html>`;
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(slipHtml);
  }

  return sendJsonRes(res, 404, { ok: false, error: 'Unknown backend action' });
}

siteDb.exec(`
  CREATE TABLE IF NOT EXISTS site_payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    payment_ref TEXT UNIQUE NOT NULL,
    site_slug TEXT NOT NULL,
    purpose TEXT NOT NULL DEFAULT 'ONLINE_PAYMENT',
    linked_ref TEXT DEFAULT '',
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    summary TEXT DEFAULT '',
    amount REAL NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'INR',
    razorpay_order_id TEXT NOT NULL,
    razorpay_payment_id TEXT DEFAULT '',
    payment_status TEXT NOT NULL DEFAULT 'ORDER_CREATED',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

module.exports = {
  TOP_10_BACKEND_SKILLS_REGISTRY,
  loadBackend10SkillDocuments,
  loadRazorpayCredentials,
  getGlobalTaxAndCurrencyConfig,
  analyzeBackendRecipe,
  seedSiteBackendCatalog,
  incrementSiteMetric,
  writeConditionalBackendAdminPortal,
  handleSiteBackendApi
};

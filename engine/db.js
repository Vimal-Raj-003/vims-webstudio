const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const DB_PATH = path.join(__dirname, '..', 'vims_webstudio.db');
const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS engine_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS businesses (
    id TEXT PRIMARY KEY,
    region TEXT NOT NULL,
    business_name TEXT NOT NULL,
    data_json TEXT NOT NULL,
    website_developed INTEGER DEFAULT 0,
    approved_ok INTEGER DEFAULT 0,
    email_status TEXT DEFAULT 'not_sent',
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS seen_fingerprints (
    fingerprint TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS tracking_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    meta_json TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

function normalizeBrandKey(name) {
  return String(name || '')
    .toLowerCase()
    .split(/[—–\-|,(]/)[0]
    .replace(/\b(pvt|private|ltd|limited|llc|inc|corp|corporation|co|group|the)\b/g, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

function normalizeDomainKey(urlStr) {
  if (!urlStr || !/\.[a-z]{2,}/i.test(urlStr) || /no\s*(active\s*)?website/i.test(urlStr)) return '';
  return String(urlStr)
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .split('?')[0]
    .trim();
}

function normalizePhoneKey(phoneStr) {
  const digits = String(phoneStr || '').split('/')[0].replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : '';
}

function buildFingerprints(lead) {
  const fps = [];
  const reg = (lead.region || 'TN').toUpperCase();
  const brand = normalizeBrandKey(lead.businessName);
  if (brand && brand.length >= 3) {
    fps.push(`brand:${reg}:${brand}`);
  }
  const dom = normalizeDomainKey(lead.oldWebsiteUrl);
  if (dom && dom.length >= 4) {
    fps.push(`domain:${dom}`);
  }
  const ph = normalizePhoneKey(lead.phone);
  if (ph) {
    fps.push(`phone:${ph}`);
  }
  if (lead.placeId) {
    fps.push(`place:${lead.placeId}`);
  }
  return fps;
}

function hasAnyFingerprint(lead) {
  const fps = buildFingerprints(lead);
  const stmt = db.prepare('SELECT 1 FROM seen_fingerprints WHERE fingerprint = ? LIMIT 1');
  for (const fp of fps) {
    if (stmt.get(fp)) return true;
  }
  return false;
}

function registerFingerprints(lead) {
  if (!lead || !lead.id) return;
  const fps = buildFingerprints(lead);
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO seen_fingerprints (fingerprint, business_id)
    VALUES (?, ?)
  `);
  for (const fp of fps) {
    stmt.run(fp, lead.id);
  }
}

function getSetting(key, fallback = '') {
  const row = db.prepare('SELECT value FROM engine_settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

function setSetting(key, value) {
  db.prepare(`
    INSERT INTO engine_settings (key, value, updated_at)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
  `).run(key, String(value ?? ''));
}

function getAllSettings() {
  const rows = db.prepare('SELECT key, value FROM engine_settings').all();
  const out = {};
  for (const r of rows) out[r.key] = r.value;
  return out;
}

function upsertBusiness(lead) {
  if (!lead || !lead.id) return;
  db.prepare(`
    INSERT INTO businesses (id, region, business_name, data_json, website_developed, approved_ok, email_status, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET
      region = excluded.region,
      business_name = excluded.business_name,
      data_json = excluded.data_json,
      website_developed = excluded.website_developed,
      approved_ok = excluded.approved_ok,
      email_status = excluded.email_status,
      updated_at = CURRENT_TIMESTAMP
  `).run(
    lead.id,
    lead.region || 'TN',
    lead.businessName || '',
    JSON.stringify(lead),
    lead.websiteDeveloped ? 1 : 0,
    lead.approvedOk ? 1 : 0,
    lead.emailStatus || 'not_sent'
  );
  registerFingerprints(lead);
}

function loadAllBusinesses() {
  const rows = db.prepare('SELECT data_json FROM businesses ORDER BY rowid ASC').all();
  const out = [];
  const seenLocal = new Set();
  for (const r of rows) {
    try {
      const parsed = JSON.parse(r.data_json);
      const fps = buildFingerprints(parsed);
      if (fps.some(fp => seenLocal.has(fp))) continue;
      fps.forEach(fp => seenLocal.add(fp));
      registerFingerprints(parsed);
      out.push(parsed);
    } catch (e) {}
  }
  return out;
}

function resetDevelopedAndEmails() {
  const rows = db.prepare('SELECT id, data_json FROM businesses').all();
  for (const r of rows) {
    try {
      const lead = JSON.parse(r.data_json);
      lead.websiteDeveloped = false;
      lead.approvedOk = false;
      lead.emailStatus = 'not_sent';
      lead.emailSentAt = null;
      lead.emailViewedAt = null;
      lead.emailRepliedAt = null;
      lead.clientReplyText = null;
      lead.auditedDone = false;
      lead.liveAuditData = null;
      lead.aiGeneratedHtml = null;
      lead.builtWithEngine = null;
      upsertBusiness(lead);
    } catch (e) {}
  }
  db.exec('DELETE FROM tracking_events');
}

function logTrackingEvent(leadId, eventType, meta = {}) {
  db.prepare(`
    INSERT INTO tracking_events (lead_id, event_type, meta_json)
    VALUES (?, ?, ?)
  `).run(leadId, eventType, JSON.stringify(meta));
}

function getDbStats() {
  const bizCount = db.prepare('SELECT COUNT(*) AS cnt FROM businesses').get().cnt;
  const eventsCount = db.prepare('SELECT COUNT(*) AS cnt FROM tracking_events').get().cnt;
  return {
    dbPath: DB_PATH,
    totalStoredBusinesses: bizCount,
    totalTrackingEvents: eventsCount
  };
}

function purgeFakeNominatimRows() {
  const rows = db.prepare('SELECT id, data_json FROM businesses').all();
  const delBiz = db.prepare('DELETE FROM businesses WHERE id = ?');
  const delFp = db.prepare('DELETE FROM seen_fingerprints WHERE business_id = ?');
  let removed = 0;

  for (const r of rows) {
    try {
      const lead = JSON.parse(r.data_json);
      const isPolluted =
        /Listed in (TN|US) Directory|On Official Website/i.test(lead.phone || '') ||
        /666666|1800123/i.test(lead.phone || '') ||
        /4\.2 ★ \(Verified Live\)|4\.2 ★ \(Map Verified\)/i.test(lead.rating || '') ||
        /\b(hotel\s*tamilnadu|tamil\s*nadu\s*tourism|holidify|trawell|drishti\s*ias|india\s*map|hosuronline|srinagar|houseboat|kashmir|virudhunagar,\s*virudhunagar|tirupattur\s*district|infostart|grt\s*regency|apollo\s*hospital|kalyan\s*jewel|joyalukkas|jos\s*alukkas)\b/i.test(lead.businessName || '') ||
        /infostart\.ru|houseboats|trawell\.in|virudhunagar\.in|tirupatturdistrict\.com/i.test(lead.oldWebsiteUrl || '') ||
        (!lead.hasWebsite && /^(tn|us)-(live|dist)-/i.test(lead.id || ''));

      if (isPolluted) {
        delBiz.run(r.id);
        delFp.run(r.id);
        removed++;
      }
    } catch (e) {}
  }
  return removed;
}

// Skill 14: Persistent SQLite Storage for Customer Enquiries & Bookings on Generated Websites
db.exec(`
  CREATE TABLE IF NOT EXISTS client_enquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    site_slug TEXT NOT NULL,
    business_id TEXT,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT,
    requirement TEXT,
    preferred_date TEXT,
    message TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );
`);

function insertSiteEnquiry({ siteSlug, businessId = '', customerName, customerPhone, customerEmail = '', requirement = '', preferredDate = '', message = '' }) {
  const info = db.prepare(`
    INSERT INTO client_enquiries (site_slug, business_id, customer_name, customer_phone, customer_email, requirement, preferred_date, message)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    String(siteSlug || ''),
    String(businessId || ''),
    String(customerName || '').slice(0, 120),
    String(customerPhone || '').slice(0, 40),
    String(customerEmail || '').slice(0, 120),
    String(requirement || '').slice(0, 160),
    String(preferredDate || '').slice(0, 40),
    String(message || '').slice(0, 800)
  );
  return Number(info.lastInsertRowid || 1);
}

function getSiteEnquiries(siteSlug) {
  return db.prepare(`
    SELECT id, site_slug, customer_name, customer_phone, customer_email, requirement, preferred_date, message, created_at
    FROM client_enquiries
    WHERE site_slug = ?
    ORDER BY id DESC
    LIMIT 200
  `).all(String(siteSlug || ''));
}

module.exports = {
  db,
  DB_PATH,
  normalizeBrandKey,
  normalizeDomainKey,
  buildFingerprints,
  hasAnyFingerprint,
  registerFingerprints,
  getSetting,
  setSetting,
  getAllSettings,
  upsertBusiness,
  loadAllBusinesses,
  resetDevelopedAndEmails,
  purgeFakeNominatimRows,
  logTrackingEvent,
  getDbStats,
  insertSiteEnquiry,
  getSiteEnquiries
};

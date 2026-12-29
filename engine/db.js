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

  CREATE TABLE IF NOT EXISTS sent_business_locks (
    lock_key TEXT PRIMARY KEY,
    lead_id TEXT NOT NULL,
    recipient_email TEXT NOT NULL,
    region TEXT DEFAULT 'TN',
    is_auto INTEGER DEFAULT 0,
    sent_day TEXT DEFAULT (date('now', 'localtime')),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_id TEXT NOT NULL,
    business_name TEXT DEFAULT '',
    event_type TEXT NOT NULL,
    scenario_key TEXT DEFAULT '',
    scenario_label TEXT DEFAULT '',
    title TEXT NOT NULL,
    detail TEXT DEFAULT '',
    client_reply TEXT DEFAULT '',
    suggested_subject TEXT DEFAULT '',
    suggested_reply TEXT DEFAULT '',
    recipient_email TEXT DEFAULT '',
    reply_sent INTEGER DEFAULT 0,
    is_urgent INTEGER DEFAULT 0,
    is_read INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS processed_inbox_messages (
    msg_id TEXT PRIMARY KEY,
    lead_id TEXT DEFAULT '',
    scenario_key TEXT DEFAULT '',
    processed_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS scheduled_reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_id TEXT NOT NULL,
    business_name TEXT DEFAULT '',
    recipient_email TEXT NOT NULL,
    scenario_key TEXT NOT NULL,
    timing_label TEXT DEFAULT '',
    client_reply_snippet TEXT DEFAULT '',
    due_at_ms INTEGER NOT NULL,
    due_at_label TEXT DEFAULT '',
    status TEXT DEFAULT 'pending',
    sent_at TEXT DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS blueprint_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_id TEXT DEFAULT '',
    business_name TEXT DEFAULT '',
    vertical TEXT DEFAULT '',
    blueprint_code TEXT NOT NULL,
    region TEXT DEFAULT 'TN',
    mode TEXT DEFAULT 'AUTO_UNIQUE',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);
try { db.exec("ALTER TABLE sent_business_locks ADD COLUMN region TEXT DEFAULT 'TN'"); } catch (e) {}

let hasFts5Support = false;
try {
  db.exec(`
    CREATE VIRTUAL TABLE IF NOT EXISTS businesses_fts USING fts5(
      business_id UNINDEXED,
      search_text
    );
  `);
  hasFts5Support = true;
} catch (e) {
  hasFts5Support = false;
}

function buildFtsSearchText(lead = {}) {
  return [
    lead.businessName,
    lead.category,
    Array.isArray(lead.categories) ? lead.categories.join(' ') : '',
    lead.area,
    lead.city,
    lead.district,
    lead.districtName,
    lead.stateName,
    lead.countryName,
    lead.pincode,
    lead.address,
    lead.phone,
    lead.email,
    lead.oldWebsiteUrl
  ].filter(Boolean).join(' ');
}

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
  const last10 = digits.length >= 10 ? digits.slice(-10) : '';
  // Ignore shared placeholder numbers so different businesses are NEVER merged into one
  if (!last10 || /^(9840000000|2145550100|4300000|0000000000)$/.test(last10) || /0000000$/.test(last10) || /5550100$/.test(last10)) return '';
  return last10;
}

function buildFingerprints(lead) {
  const fps = [];
  const reg = (lead.region || 'TN').toUpperCase();
  const locKey = String(lead.district || lead.city || '').split(',')[0].toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16);
  const brand = normalizeBrandKey(lead.businessName);
  if (brand && brand.length >= 3) {
    fps.push(locKey ? `brand:${reg}:${locKey}:${brand}` : `brand:${reg}:${brand}`);
  }
  const dom = normalizeDomainKey(lead.oldWebsiteUrl);
  if (dom && dom.length >= 4) {
    fps.push(`domain:${dom}`);
  }
  const ph = normalizePhoneKey(lead.phone);
  if (ph) {
    fps.push(`phone:${ph}`);
  }
  const em = String(lead.ownerEmail || lead.email || '').trim().toLowerCase();
  if (em && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) && !/^(info|contact)@site\d+\.com$/i.test(em)) {
    fps.push(`email:${em}`);
  }
  if (lead.placeId) {
    fps.push(`place:${lead.placeId}`);
  }
  return fps;
}

function buildSendLockKeys(lead = {}, recipientEmail = '') {
  const keys = [];
  if (lead.id) keys.push(`id:${lead.id}`);
  for (const fp of buildFingerprints(lead)) {
    keys.push(fp);
  }
  const cleanRecip = String(recipientEmail || lead.ownerEmail || lead.email || '').trim().toLowerCase();
  if (cleanRecip && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanRecip)) {
    keys.push(`recip:${cleanRecip}`);
  }
  return Array.from(new Set(keys));
}

function isBusinessAlreadyEmailed(lead = {}, recipientEmail = '') {
  if (!lead) return false;
  if (lead.approvedOk || (lead.emailStatus && lead.emailStatus !== 'not_sent')) return true;
  const keys = buildSendLockKeys(lead, recipientEmail);
  const stmt = db.prepare('SELECT 1 FROM sent_business_locks WHERE lock_key = ? LIMIT 1');
  for (const k of keys) {
    if (stmt.get(k)) return true;
  }
  return false;
}

function lockEmailedBusiness(lead = {}, recipientEmail = '', isAuto = false) {
  if (!lead || !lead.id) return;
  const cleanRecip = String(recipientEmail || lead.ownerEmail || lead.email || '').trim().toLowerCase();
  const reg = String(lead.region || 'TN').toUpperCase().trim() || 'TN';
  const keys = buildSendLockKeys(lead, cleanRecip);
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO sent_business_locks (lock_key, lead_id, recipient_email, region, is_auto, sent_day)
    VALUES (?, ?, ?, ?, ?, date('now', 'localtime'))
  `);
  for (const k of keys) {
    stmt.run(k, lead.id, cleanRecip, reg, isAuto ? 1 : 0);
  }
}

function getAutoSentCountToday() {
  const row = db.prepare(`
    SELECT COUNT(DISTINCT lead_id) AS cnt
    FROM sent_business_locks
    WHERE sent_day = date('now', 'localtime') AND is_auto = 1
  `).get();
  return row ? (Number(row.cnt) || 0) : 0;
}

function getAutoSentCountsByRegionToday() {
  const counts = { TN: 0, DUBAI: 0, AU: 0, US: 0, total: 0 };
  const rows = db.prepare(`
    SELECT COALESCE(NULLIF(s.region, ''), b.region, 'TN') AS reg, COUNT(DISTINCT s.lead_id) AS cnt
    FROM sent_business_locks s
    LEFT JOIN businesses b ON b.id = s.lead_id
    WHERE s.sent_day = date('now', 'localtime') AND s.is_auto = 1
    GROUP BY reg
  `).all();
  for (const r of rows) {
    const up = String(r.reg || 'TN').toUpperCase().trim();
    const k = (up === 'UAE' || up === 'DB') ? 'DUBAI' : (up === 'USA' ? 'US' : (up === 'AUS' ? 'AU' : up));
    const n = Number(r.cnt) || 0;
    if (k in counts) counts[k] += n;
    counts.total += n;
  }
  return counts;
}

function getSentDayMapByLeadId() {
  const rows = db.prepare(`
    SELECT lead_id, MAX(sent_day) AS sent_day, MAX(is_auto) AS is_auto
    FROM sent_business_locks
    GROUP BY lead_id
  `).all();
  const map = new Map();
  for (const r of rows) {
    map.set(r.lead_id, { sentDay: r.sent_day, isAuto: Boolean(r.is_auto) });
  }
  return map;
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
  if (hasFts5Support) {
    try {
      db.prepare('DELETE FROM businesses_fts WHERE business_id = ?').run(lead.id);
      db.prepare('INSERT INTO businesses_fts (business_id, search_text) VALUES (?, ?)').run(lead.id, buildFtsSearchText(lead));
    } catch (e) {}
  }
}

function rebuildFtsIndex() {
  if (!hasFts5Support) return { ok: false, count: 0 };
  const rows = db.prepare('SELECT id, data_json FROM businesses').all();
  db.exec('DELETE FROM businesses_fts');
  const ins = db.prepare('INSERT INTO businesses_fts (business_id, search_text) VALUES (?, ?)');
  let cnt = 0;
  for (const r of rows) {
    try {
      ins.run(r.id, buildFtsSearchText(JSON.parse(r.data_json)));
      cnt++;
    } catch (e) {}
  }
  return { ok: true, count: cnt };
}

function searchBusinessIdsByFts(queryTerms = [], limit = 15000) {
  if (!hasFts5Support || !Array.isArray(queryTerms) || !queryTerms.length) return null;
  try {
    const cleanTerms = queryTerms
      .map((t) => String(t || '').replace(/[^a-zA-Z0-9\s]/g, ' ').trim())
      .filter((t) => t.length >= 2);
    if (!cleanTerms.length) return null;
    const matchExpr = cleanTerms.map((t) => `"${t}"*`).join(' OR ');
    const rows = db.prepare('SELECT business_id FROM businesses_fts WHERE businesses_fts MATCH ? LIMIT ?').all(matchExpr, Math.max(100, Number(limit) || 15000));
    return new Set(rows.map((r) => r.business_id));
  } catch (e) {
    return null;
  }
}

function loadAllBusinesses() {
  const rows = db.prepare('SELECT data_json FROM businesses ORDER BY website_developed DESC, approved_ok DESC, rowid ASC').all();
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
  db.exec('DELETE FROM sent_business_locks');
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

function addNotification(item = {}) {
  const res = db.prepare(`
    INSERT INTO notifications (
      lead_id, business_name, event_type, scenario_key, scenario_label,
      title, detail, client_reply, suggested_subject, suggested_reply,
      recipient_email, reply_sent, is_urgent, is_read
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
  `).run(
    String(item.leadId || ''),
    String(item.businessName || ''),
    String(item.eventType || 'info'),
    String(item.scenarioKey || ''),
    String(item.scenarioLabel || ''),
    String(item.title || 'Update'),
    String(item.detail || ''),
    String(item.clientReply || ''),
    String(item.suggestedSubject || ''),
    String(item.suggestedReply || ''),
    String(item.recipientEmail || ''),
    item.replySent ? 1 : 0,
    item.isUrgent ? 1 : 0
  );
  return Number(res.lastInsertRowid || 0);
}

function listNotifications(limit = 60) {
  return db.prepare(`
    SELECT id, lead_id AS leadId, business_name AS businessName, event_type AS eventType,
           scenario_key AS scenarioKey, scenario_label AS scenarioLabel,
           title, detail, client_reply AS clientReply,
           suggested_subject AS suggestedSubject, suggested_reply AS suggestedReply,
           recipient_email AS recipientEmail, reply_sent AS replySent,
           is_urgent AS isUrgent, is_read AS isRead, created_at AS createdAt
    FROM notifications
    ORDER BY id DESC
    LIMIT ?
  `).all(Math.max(1, Math.min(200, Number(limit) || 60)));
}

function getUnreadNotificationCount() {
  const r = db.prepare('SELECT COUNT(*) AS cnt FROM notifications WHERE is_read = 0').get();
  return r ? (Number(r.cnt) || 0) : 0;
}

function markNotificationsRead(id = null) {
  if (id) {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(Number(id));
  } else {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE is_read = 0').run();
  }
}

function markNotificationReplySent(id) {
  if (!id) return;
  db.prepare('UPDATE notifications SET reply_sent = 1, is_read = 1 WHERE id = ?').run(Number(id));
}

function isInboxMessageProcessed(msgId) {
  if (!msgId) return false;
  return Boolean(db.prepare('SELECT 1 FROM processed_inbox_messages WHERE msg_id = ? LIMIT 1').get(String(msgId)));
}

function markInboxMessageProcessed(msgId, leadId = '', scenarioKey = '') {
  if (!msgId) return;
  db.prepare(`
    INSERT OR IGNORE INTO processed_inbox_messages (msg_id, lead_id, scenario_key)
    VALUES (?, ?, ?)
  `).run(String(msgId), String(leadId || ''), String(scenarioKey || ''));
}

function cancelPendingReminders(leadId) {
  if (!leadId) return;
  db.prepare(`UPDATE scheduled_reminders SET status = 'cancelled' WHERE lead_id = ? AND status = 'pending'`).run(String(leadId));
}

function scheduleLeadReminder({ leadId, businessName = '', recipientEmail = '', scenarioKey = 'buy_later', timingLabel = '', clientReplySnippet = '', dueAtMs = 0, dueAtLabel = '' }) {
  if (!leadId || !recipientEmail || !dueAtMs) return 0;
  cancelPendingReminders(leadId);
  const res = db.prepare(`
    INSERT INTO scheduled_reminders (lead_id, business_name, recipient_email, scenario_key, timing_label, client_reply_snippet, due_at_ms, due_at_label, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')
  `).run(
    String(leadId),
    String(businessName || ''),
    String(recipientEmail).trim(),
    String(scenarioKey || 'buy_later'),
    String(timingLabel || ''),
    String(clientReplySnippet || '').slice(0, 300),
    Number(dueAtMs),
    String(dueAtLabel || '')
  );
  return Number(res.lastInsertRowid || 0);
}

function getDueScheduledReminders(nowMs = Date.now()) {
  return db.prepare(`
    SELECT id, lead_id AS leadId, business_name AS businessName, recipient_email AS recipientEmail,
           scenario_key AS scenarioKey, timing_label AS timingLabel,
           client_reply_snippet AS clientReplySnippet, due_at_ms AS dueAtMs, due_at_label AS dueAtLabel
    FROM scheduled_reminders
    WHERE status = 'pending' AND due_at_ms <= ?
    ORDER BY due_at_ms ASC
    LIMIT 25
  `).all(Number(nowMs));
}

function markScheduledReminderSent(id, sentAtLabel = '') {
  if (!id) return;
  db.prepare(`UPDATE scheduled_reminders SET status = 'sent', sent_at = ? WHERE id = ?`).run(String(sentAtLabel || ''), Number(id));
}

function listScheduledReminders(limit = 60) {
  return db.prepare(`
    SELECT id, lead_id AS leadId, business_name AS businessName, recipient_email AS recipientEmail,
           scenario_key AS scenarioKey, timing_label AS timingLabel,
           client_reply_snippet AS clientReplySnippet, due_at_ms AS dueAtMs, due_at_label AS dueAtLabel,
           status, sent_at AS sentAt, created_at AS createdAt
    FROM scheduled_reminders
    ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, due_at_ms ASC
    LIMIT ?
  `).all(Math.max(1, Math.min(200, Number(limit) || 60)));
}

function recordBlueprintHistory({ leadId = '', businessName = '', vertical = '', blueprintCode = '', region = 'TN', mode = 'AUTO_UNIQUE' } = {}) {
  const code = String(blueprintCode || '').trim().toUpperCase();
  if (!code) return 0;
  const res = db.prepare(`
    INSERT INTO blueprint_history (lead_id, business_name, vertical, blueprint_code, region, mode)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(String(leadId || ''), String(businessName || ''), String(vertical || ''), code, String(region || 'TN'), String(mode || 'AUTO_UNIQUE'));
  return Number(res.lastInsertRowid || 0);
}

function getRecentBlueprintCodes(limit = 10) {
  const rows = db.prepare(`
    SELECT blueprint_code AS blueprintCode
    FROM blueprint_history
    ORDER BY id DESC
    LIMIT ?
  `).all(Math.max(1, Math.min(50, Number(limit) || 10)));
  return rows.map((r) => String(r.blueprintCode || '').toUpperCase()).filter(Boolean);
}

module.exports = {
  db,
  DB_PATH,
  normalizeBrandKey,
  normalizeDomainKey,
  buildFingerprints,
  hasAnyFingerprint,
  registerFingerprints,
  isBusinessAlreadyEmailed,
  lockEmailedBusiness,
  getAutoSentCountToday,
  getAutoSentCountsByRegionToday,
  getSentDayMapByLeadId,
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
  getSiteEnquiries,
  addNotification,
  listNotifications,
  getUnreadNotificationCount,
  markNotificationsRead,
  markNotificationReplySent,
  isInboxMessageProcessed,
  markInboxMessageProcessed,
  cancelPendingReminders,
  scheduleLeadReminder,
  getDueScheduledReminders,
  markScheduledReminderSent,
  listScheduledReminders,
  recordBlueprintHistory,
  getRecentBlueprintCodes,
  rebuildFtsIndex,
  searchBusinessIdsByFts
};

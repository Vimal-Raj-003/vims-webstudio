const https = require('https');
const http = require('http');

const REGION_BADGES = {
  DUBAI: '🇦🇪 DUBAI CLIENT',
  UAE: '🇦🇪 DUBAI CLIENT',
  DB: '🇦🇪 DUBAI CLIENT',
  TN: '🇮🇳 TN CLIENT',
  US: '🇺🇸 US CLIENT',
  USA: '🇺🇸 US CLIENT',
  AU: '🇦🇺 AUSTRALIA CLIENT',
  AUS: '🇦🇺 AUSTRALIA CLIENT'
};

function getRegionBadge(region = 'TN') {
  const up = String(region || 'TN').toUpperCase().trim();
  return REGION_BADGES[up] || `🌍 ${up} CLIENT`;
}

function normalizeZulipSite(raw = '') {
  const s = String(raw || '').trim().replace(/\/+$/, '');
  if (!s) return '';
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
}

function sendPrivateZulipDm({ siteUrl, botEmail, botApiKey, toEmail, content }) {
  return new Promise((resolve) => {
    const cleanSite = normalizeZulipSite(siteUrl);
    const cleanBot = String(botEmail || '').trim();
    const cleanKey = String(botApiKey || '').trim();
    const cleanTo = String(toEmail || '').trim();
    if (!cleanSite || !cleanBot || !cleanKey || !cleanTo || !content) {
      return resolve({ ok: false, skipped: true, error: 'Missing Zulip URL, Bot Email, Bot API Key, or Jayasri Email' });
    }
    try {
      const target = new URL(`${cleanSite}/api/v1/messages`);
      const params = new URLSearchParams({
        type: 'direct',
        to: JSON.stringify([cleanTo]),
        content: String(content).slice(0, 9500)
      });
      const bodyStr = params.toString();
      const auth = Buffer.from(`${cleanBot}:${cleanKey}`).toString('base64');
      const lib = target.protocol === 'http:' ? http : https;

      const req = lib.request({
        hostname: target.hostname,
        port: target.port || (target.protocol === 'http:' ? 80 : 443),
        path: target.pathname + target.search,
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': Buffer.byteLength(bodyStr)
        },
        timeout: 12000
      }, (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          let parsed = null;
          try { parsed = JSON.parse(text); } catch (e) {}
          if (res.statusCode >= 200 && res.statusCode < 300 && (!parsed || parsed.result === 'success')) {
            return resolve({ ok: true, id: parsed && parsed.id ? parsed.id : null, recipient: cleanTo });
          }
          return resolve({ ok: false, status: res.statusCode, error: (parsed && parsed.msg) || text.slice(0, 220) || `HTTP ${res.statusCode}` });
        });
      });
      req.on('timeout', () => { req.destroy(); resolve({ ok: false, error: 'Zulip API timeout' }); });
      req.on('error', (err) => resolve({ ok: false, error: err.message }));
      req.write(bodyStr);
      req.end();
    } catch (err) {
      resolve({ ok: false, error: err.message });
    }
  });
}

function formatLeadZulipDm({ eventType = 'client_replied', lead = {}, scenarioLabel = '', clientReply = '', timingLabel = '', dueAtLabel = '', autoSent = false, publicOrigin = '' }) {
  const badge = getRegionBadge(lead.region);
  const biz = String(lead.businessName || 'Business').trim();
  const slug = lead.shortSubdomain || lead.slug || lead.id || '';
  const liveUrl = lead.deployedLiveUrl || (slug && publicOrigin ? `${publicOrigin.replace(/\/$/, '')}/hosted/${slug}` : '');
  const clientEmail = lead.lastSentEmail || (Array.isArray(lead.sentRecipients) && lead.sentRecipients[0]) || lead.ownerEmail || lead.email || '—';
  const clientPhone = lead.phone || '—';

  let header = `💬 **${badge} REPLIED**`;
  if (eventType === 'hot_ok_reply') header = `🔥 **HOT LEAD (${badge}) SAID OK!**`;
  else if (eventType === 'email_viewed') header = `👁️ **${badge} VIEWED WEBSITE/EMAIL**`;
  else if (eventType === 'scheduled_reminder_sent') header = `⏰ **AUTO-REMINDER SENT (${badge})**`;

  const lines = [
    header,
    `• **Business:** ${biz} (${lead.city || lead.region || ''})`,
    `• **Client Email:** ${clientEmail} | **Phone:** ${clientPhone}`,
    scenarioLabel ? `• **Scenario:** ${scenarioLabel}` : '',
    clientReply ? `• **Client Message:** "${String(clientReply).trim().slice(0, 450)}"` : '',
    timingLabel ? `• **Auto-Reminder Scheduled:** ${timingLabel}${dueAtLabel ? ` (${dueAtLabel})` : ''}` : '',
    eventType === 'client_replied' || eventType === 'hot_ok_reply'
      ? `• **Auto-Reply Status:** ${autoSent ? '✅ Tailored reply sent via BillionMail' : '⏳ Waiting in WebStudio Alerts (1-click approve)'}`
      : '',
    liveUrl ? `• **Preview Link:** ${liveUrl}` : ''
  ].filter(Boolean);

  return lines.join('\n');
}

module.exports = {
  getRegionBadge,
  sendPrivateZulipDm,
  formatLeadZulipDm
};

const https = require('https');

function postJson(urlStr, headers, bodyObj, timeoutMs = 28000) {
  return new Promise((resolve) => {
    let parsed;
    try {
      parsed = new URL(urlStr);
    } catch (e) {
      return resolve({ ok: false, error: 'Invalid URL', data: null });
    }

    const payload = JSON.stringify(bodyObj);
    const req = https.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || 443,
        path: parsed.pathname + parsed.search,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
          ...headers
        },
        timeout: timeoutMs
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => { raw += c.toString('utf8'); });
        res.on('end', () => {
          try {
            const parsedData = raw ? JSON.parse(raw) : {};
            resolve({
              ok: res.statusCode >= 200 && res.statusCode < 300,
              status: res.statusCode,
              data: parsedData,
              error: res.statusCode >= 400 ? (parsedData.error?.message || raw.slice(0, 220)) : null
            });
          } catch (e) {
            resolve({ ok: false, status: res.statusCode, data: null, error: 'Invalid JSON' });
          }
        });
      }
    );

    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, error: 'AI API timeout', data: null });
    });
    req.on('error', (err) => {
      resolve({ ok: false, error: err.message, data: null });
    });

    req.write(payload);
    req.end();
  });
}

function extractHtmlFromAiText(text) {
  if (!text || typeof text !== 'string') return null;
  const fenced = text.match(/```(?:html)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : text).trim();
  if (candidate.toLowerCase().includes('<!doctype html') || candidate.toLowerCase().includes('<html')) {
    return candidate;
  }
  return null;
}

function buildAiWebsitePrompt(lead) {
  const audit = lead.liveAuditData || {};
  const headings = (audit.extractedHeadings || []).join(' | ') || 'None';
  const nav = (audit.extractedNavItems || []).join(' | ') || 'Services, About, Contact';
  return `You are a world-class 2026 web designer & frontend engineer.
Create ONE complete, self-contained, ultra-modern, mobile-responsive 2026 HTML5 website (with inline <style> and Google Font Plus Jakarta Sans) for this REAL business:

- Business Name: ${lead.businessName}
- Category: ${lead.category}
- Location / Area: ${lead.city}
- Rating & Trust: ${lead.rating || lead.businessStrength}
- Established: ${lead.yearsRunning}
- Verified Phone: ${lead.phone}
- Verified Email: ${lead.email}
- Existing Website Title: ${audit.pageTitle || lead.businessName}
- Existing Website Description: ${audit.metaDescription || ''}
- Real Topics/Offerings Found: ${headings}
- Navigation Items Found: ${nav}
- Requested Design Style: ${lead.customInstruction || 'Auto-Match Industry Style'}
- Target Subdomain: https://${lead.shortSubdomain}.vimsenterprise.com

Requirements:
1. Output ONLY valid, complete HTML starting with <!DOCTYPE html> and ending with </html>.
2. Include CDN links for Swiper.js v11 (auto-sliding horizontal product/service cards with HD Unsplash photography) AND Three.js r128 (an interactive 60fps 3D rotating showcase relevant to ${lead.category}, draggable by mouse/touch).
3. Include an auto-crossfading Ken-Burns HD hero background image slideshow (3-4 curated Unsplash photos matching ${lead.category}), glassmorphic sticky navbar, live marquee ticker, interactive booking/quote form with JS confirmation, and dark footer with real phone/email.
4. Use ONLY real business details above (zero lorem ipsum).`;
}

async function generateWebsiteWithLiveAI(lead, { provider, settings }) {
  const prompt = buildAiWebsitePrompt(lead);

  // 1. Gemini API (Antigravity)
  if ((provider === 'antigravity' || (!settings.openaiApiKey && !settings.claudeApiKey)) && settings.geminiApiKey) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(settings.geminiApiKey.trim())}`;
    const res = await postJson(url, {}, {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.55, maxOutputTokens: 6000 }
    });
    const txt = res.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const html = extractHtmlFromAiText(txt);
    if (html) return { ok: true, engine: 'Live Gemini 2.0 Flash AI', html };
  }

  // 2. OpenAI ChatGPT API
  if ((provider === 'chatgpt' || (!settings.geminiApiKey && !settings.claudeApiKey)) && settings.openaiApiKey) {
    const res = await postJson(
      'https://api.openai.com/v1/chat/completions',
      { Authorization: `Bearer ${settings.openaiApiKey.trim()}` },
      {
        model: 'gpt-4o-mini',
        temperature: 0.55,
        messages: [{ role: 'user', content: prompt }]
      }
    );
    const txt = res.data?.choices?.[0]?.message?.content || '';
    const html = extractHtmlFromAiText(txt);
    if (html) return { ok: true, engine: 'Live OpenAI GPT-4o AI', html };
  }

  // 3. Anthropic Claude API
  if ((provider === 'claude' || (!settings.geminiApiKey && !settings.openaiApiKey)) && settings.claudeApiKey) {
    const res = await postJson(
      'https://api.anthropic.com/v1/messages',
      {
        'x-api-key': settings.claudeApiKey.trim(),
        'anthropic-version': '2023-06-01'
      },
      {
        model: 'claude-3-5-sonnet-latest',
        max_tokens: 6000,
        messages: [{ role: 'user', content: prompt }]
      }
    );
    const txt = res.data?.content?.[0]?.text || '';
    const html = extractHtmlFromAiText(txt);
    if (html) return { ok: true, engine: 'Live Claude 3.5 AI', html };
  }

  return { ok: false, engine: 'Built-in 2026 Engine', html: null };
}

module.exports = {
  generateWebsiteWithLiveAI
};

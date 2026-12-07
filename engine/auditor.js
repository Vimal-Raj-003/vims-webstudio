const http = require('http');
const https = require('https');

function fetchUrlHtmlSafe(targetUrl, redirectDepth = 0) {
  return new Promise((resolve) => {
    if (!targetUrl || !/^https?:\/\//i.test(targetUrl) || redirectDepth > 3) {
      return resolve({ ok: false, status: 0, html: '', finalUrl: targetUrl || '', elapsedMs: 0 });
    }
    const start = Date.now();
    let parsed;
    try {
      parsed = new URL(targetUrl);
    } catch (e) {
      return resolve({ ok: false, status: 0, html: '', finalUrl: targetUrl, elapsedMs: 0 });
    }
    const client = parsed.protocol === 'https:' ? https : http;
    let done = false;
    const finish = (val) => {
      if (done) return;
      done = true;
      resolve(val);
    };

    const req = client.get(
      {
        hostname: parsed.hostname,
        port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
        path: parsed.pathname + parsed.search,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml'
        },
        rejectUnauthorized: false,
        timeout: 5000
      },
      (res) => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
          res.resume();
          try {
            const nextUrl = new URL(res.headers.location, targetUrl).href;
            return fetchUrlHtmlSafe(nextUrl, redirectDepth + 1).then(finish);
          } catch (e) {
            return finish({ ok: false, status: res.statusCode, html: '', finalUrl: targetUrl, elapsedMs: Date.now() - start });
          }
        }
        let html = '';
        res.on('data', (chunk) => {
          if (html.length < 220000) html += chunk.toString('utf8');
        });
        res.on('end', () => {
          finish({
            ok: res.statusCode >= 200 && res.statusCode < 400,
            status: res.statusCode || 200,
            html,
            finalUrl: targetUrl,
            elapsedMs: Date.now() - start
          });
        });
      }
    );

    req.on('timeout', () => {
      req.destroy();
      finish({ ok: false, status: 0, html: '', finalUrl: targetUrl, elapsedMs: Date.now() - start });
    });
    req.on('error', () => {
      finish({ ok: false, status: 0, html: '', finalUrl: targetUrl, elapsedMs: Date.now() - start });
    });
  });
}

function stripHtmlTags(str) {
  return String(str || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

async function crawlAndAuditBusinessWebsite(lead, { hostingerIp, baseDomain }) {
  const hasRealUrl = lead.hasWebsite && /^https?:\/\//i.test(lead.oldWebsiteUrl || '');
  let fetchRes = { ok: false, status: 0, html: '', finalUrl: lead.oldWebsiteUrl || '', elapsedMs: 0 };

  if (hasRealUrl) {
    fetchRes = await fetchUrlHtmlSafe(lead.oldWebsiteUrl);
    if (!fetchRes.ok && lead.oldWebsiteUrl.startsWith('https://')) {
      fetchRes = await fetchUrlHtmlSafe(lead.oldWebsiteUrl.replace(/^https:\/\//i, 'http://'));
    }
  }

  const html = fetchRes.html || '';
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const metaDescMatch =
    html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']description["']/i);
  const hasViewportMeta = /<meta[^>]*name=["']viewport["']/i.test(html);
  const usesHttps = /^https:\/\//i.test(fetchRes.finalUrl || lead.oldWebsiteUrl || '');
  const hasLegacyTables = (html.match(/<table/gi) || []).length >= 3;
  const hasOldJquery = /jquery[-.]1\./i.test(html) || /\.swf/i.test(html);
  const hasBrokenJsRedirect = /window\.location|meta\s+http-equiv=["']refresh["']/i.test(html) && html.length < 18000;

  const headings = [];
  const hRegex = /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi;
  let hm;
  while ((hm = hRegex.exec(html)) !== null && headings.length < 8) {
    const clean = stripHtmlTags(hm[1]);
    if (clean.length >= 4 && clean.length <= 72 && !headings.includes(clean)) {
      headings.push(clean);
    }
  }

  const navItems = [];
  const aRegex = /<a[^>]*>([\s\S]*?)<\/a>/gi;
  let am;
  while ((am = aRegex.exec(html)) !== null && navItems.length < 7) {
    const clean = stripHtmlTags(am[1]);
    if (
      clean.length >= 3 &&
      clean.length <= 26 &&
      !/^(home|click|here|more|read more|login|sign in|http|www)/i.test(clean) &&
      !navItems.includes(clean)
    ) {
      navItems.push(clean);
    }
  }

  // Extract direct YouTube / LinkedIn links from their actual site if present
  const ytMatch = html.match(/https?:\/\/(?:www\.)?(?:youtube\.com\/(?:@|channel\/|c\/|user\/)[^\s"'<>]+|youtu\.be\/[^\s"'<>]+)/i);
  const liMatch = html.match(/https?:\/\/(?:www\.)?linkedin\.com\/(?:company|in)\/[^\s"'<>]+/i);
  if (ytMatch && ytMatch[0]) lead.youtubeUrl = ytMatch[0];
  if (liMatch && liMatch[0]) lead.linkedinUrl = liMatch[0];

  // Extract real banner / product / showroom images from their live website
  const extractedImages = [];
  const ogImgMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
  if (ogImgMatch && ogImgMatch[1]) {
    try { extractedImages.push(new URL(ogImgMatch[1], fetchRes.finalUrl || lead.oldWebsiteUrl).href); } catch (e) {}
  }
  const imgRegex = /<img[^>]*src=["']([^"']+)["'][^>]*>/gi;
  let im;
  while ((im = imgRegex.exec(html)) !== null && extractedImages.length < 8) {
    const rawSrc = im[1].trim();
    if (!rawSrc || /^data:/i.test(rawSrc)) continue;
    if (/(logo|icon|sprite|spacer|blank|pixel|loader|spinner|arrow|facebook|twitter|whatsapp|linkedin|\.gif)/i.test(rawSrc)) continue;
    if (!/\.(jpg|jpeg|png|webp)(\?|$)/i.test(rawSrc)) continue;
    try {
      const absUrl = new URL(rawSrc, fetchRes.finalUrl || lead.oldWebsiteUrl).href;
      if (!extractedImages.includes(absUrl)) extractedImages.push(absUrl);
    } catch (e) {}
  }

  const emailMatches = (html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []).filter(
    e => !/(example|sentry|wixpress|schema|w3\.org|\.png|\.jpg|\.webp)/i.test(e)
  );
  const discoveredEmail = emailMatches[0] || lead.email;

  const pageTitle = titleMatch ? stripHtmlTags(titleMatch[1]).slice(0, 90) : `${lead.businessName} (${lead.city})`;
  const metaDescription = metaDescMatch
    ? stripHtmlTags(metaDescMatch[1]).slice(0, 220)
    : `${lead.businessName} — ${lead.category} in ${lead.city}.`;

  let outdatedScore = 62;
  const detectedFlaws = [];
  if (!hasRealUrl) {
    outdatedScore = 98;
    detectedFlaws.push('No official modern website live yet — losing direct Google search & mobile customers');
  } else {
    if (!usesHttps) {
      outdatedScore += 14;
      detectedFlaws.push('Insecure HTTP connection (browser warns "Not Secure")');
    }
    if (!hasViewportMeta) {
      outdatedScore += 12;
      detectedFlaws.push('Not mobile-responsive (missing viewport meta tag for phones)');
    }
    if (hasLegacyTables) {
      outdatedScore += 8;
      detectedFlaws.push('Outdated HTML <table> layout instead of responsive 2026 CSS Grid');
    }
    if (hasOldJquery) {
      outdatedScore += 10;
      detectedFlaws.push('Legacy jQuery 1.x / Adobe Flash (.swf) scripts from 2012–2015');
    }
    if (hasBrokenJsRedirect || html.length < 4500) {
      outdatedScore += 12;
      detectedFlaws.push('Broken JS redirect / thin static HTML with missing online catalog');
    }
    if (detectedFlaws.length === 0) {
      detectedFlaws.push('Older layout lacking modern 2026 conversion flow, WhatsApp/instant booking & fast mobile UX');
    }
  }
  outdatedScore = Math.min(99, outdatedScore);

  const proposedImprovements = [
    `Brand-new 2026 responsive website engineered from ${lead.businessName}'s real business data`,
    `Modern HTTPS, mobile-first navigation, instant quote/booking portal & SEO schema`,
    `Verified contact integration (${lead.phone} • ${discoveredEmail})`,
    `Auto-staged for Hostinger VPS (${hostingerIp}) + https://${lead.shortSubdomain}.${baseDomain}`
  ];

  lead.auditedDone = true;
  if (discoveredEmail && (!lead.email || lead.email.startsWith('contact@') || lead.email.startsWith('info@'))) {
    lead.email = discoveredEmail;
  }

  lead.liveAuditData = {
    fetchedLive: !!fetchRes.ok,
    httpStatus: fetchRes.status || (hasRealUrl ? 'Timeout/Blocked' : 'No Website'),
    finalUrl: fetchRes.finalUrl || lead.oldWebsiteUrl,
    responseTimeMs: fetchRes.elapsedMs || 0,
    pageSizeKb: html ? Math.max(1, Math.round(html.length / 1024)) : 0,
    usesHttps,
    hasViewportMeta,
    outdatedScore,
    pageTitle,
    metaDescription,
    extractedHeadings: headings,
    extractedNavItems: navItems,
    extractedImages,
    discoveredEmail,
    detectedFlaws,
    proposedImprovements,
    auditedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  };

  return lead.liveAuditData;
}

module.exports = {
  crawlAndAuditBusinessWebsite
};

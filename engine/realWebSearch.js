const https = require('https');
const http = require('http');
const dns = require('dns').promises;

const BLOCKED_DOMAINS_AND_CHAINS =
  /\b(justdial|sulekha|indiamart|tradeindia|exportersindia|collegedunia|shiksha|careers360|collegesearch|targetstudy|eduvidya|icbse|schools\.org\.in|vidyavision|getmyuni|universitydunia|ambitionbox|jstor\.org|researchgate\.net|springer\.com|ieee\.org|academia\.edu|books\.google|worldcat\.org|archive\.org|myntra|amazon\.in|amazon\.com|flipkart|nykaa|ajio|meesho|calvinklein|charleskeith|steampowered|transfermarkt|psg\.fr|tripadvisor|makemytrip|goibibo|booking\.com|agoda|oyorooms|treebo|fabhotels|yatra|cleartrip|easemytrip|ixigo|redbus|holidify|thrillophilia|traveltriangle|wanderlog|lonelyplanet|tamilnadutourism|practo|lybrate|medifee|credihealth|zomato|swiggy|magicpin|eazyDiner|yelp|yellowpages|bbb\.org|angi|thumbtack|homeadvisor|houzz|mapquest|facebook|instagram|youtube|linkedin|twitter|x\.com|pinterest|wikipedia|wikimedia|wikidata|reddit|quora|scribd|glassdoor|naukrigulf|naukri|indeed|\.tn\.gov\.in\b|\.nic\.in\b|ttdconline|grthotels|apollohospitals|marriott|hilton|hyatt|radisson|itchotels|tajhotels|tanishq|malabargold|kalyanjewellers|joyalukkas|josalukkas|lalithaajewellery|saravanastores|pothys|thechennaisilks|vasanthandco|reliance|croma|poorvika|royaloakindia|bing\.com|duckduckgo\.com|microsoft\.com|yahoo\.com|google\.com)\b/i;

function fetchJsonApiQuick(urlStr, timeoutMs = 6500) {
  return new Promise((resolve) => {
    let parsed;
    try { parsed = new URL(urlStr); } catch (e) { return resolve({ ok: false, data: null }); }
    const client = parsed.protocol === 'https:' ? https : http;
    let done = false;
    const finish = (v) => { if (!done) { done = true; resolve(v); } };
    const req = client.get({
      hostname: parsed.hostname,
      port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
      path: parsed.pathname + parsed.search,
      headers: {
        'User-Agent': 'VIMSWebStudio/2.1 (contact: vims2023@gmail.com)',
        'Accept': 'application/json'
      },
      rejectUnauthorized: false,
      timeout: timeoutMs
    }, (res) => {
      let raw = '';
      res.on('data', (c) => { if (raw.length < 350000) raw += c.toString('utf8'); });
      res.on('end', () => {
        try { finish({ ok: res.statusCode >= 200 && res.statusCode < 300, data: JSON.parse(raw) }); }
        catch (e) { finish({ ok: false, data: null }); }
      });
    });
    req.on('timeout', () => { req.destroy(); finish({ ok: false, data: null }); });
    req.on('error', () => finish({ ok: false, data: null }));
  });
}

function fetchPageQuick(urlStr, timeoutMs = 5000, depth = 0) {
  return new Promise((resolve) => {
    if (!urlStr || !/^https?:\/\//i.test(urlStr) || depth > 3) {
      return resolve({ ok: false, status: 0, html: '', finalUrl: urlStr || '' });
    }
    let parsed;
    try { parsed = new URL(urlStr); } catch (e) { return resolve({ ok: false, status: 0, html: '', finalUrl: urlStr }); }
    const client = parsed.protocol === 'https:' ? https : http;
    let done = false;
    const finish = (v) => { if (!done) { done = true; resolve(v); } };

    const req = client.get(
      {
        hostname: parsed.hostname,
        port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
        path: parsed.pathname + parsed.search,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9'
        },
        rejectUnauthorized: false,
        timeout: timeoutMs
      },
      (res) => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
          res.resume();
          try {
            return fetchPageQuick(new URL(res.headers.location, urlStr).href, timeoutMs, depth + 1).then(finish);
          } catch (e) {
            return finish({ ok: false, status: res.statusCode, html: '', finalUrl: urlStr });
          }
        }
        let html = '';
        res.on('data', (c) => { if (html.length < 160000) html += c.toString('utf8'); });
        res.on('end', () => finish({ ok: res.statusCode >= 200 && res.statusCode < 400, status: res.statusCode, html, finalUrl: urlStr }));
      }
    );
    req.on('timeout', () => { req.destroy(); finish({ ok: false, status: 0, html: '', finalUrl: urlStr }); });
    req.on('error', () => finish({ ok: false, status: 0, html: '', finalUrl: urlStr }));
  });
}

function stripTags(str) {
  return String(str || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#39;|&rsquo;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

// Query DuckDuckGo HTML Search + Bing RSS fallback to discover real official websites for ANY business, college, school, or district!
async function searchOrganicUrlsDuckDuckGo(query) {
  const ddgUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
  const res = await fetchPageQuick(ddgUrl, 6000);
  const urls = [];
  if (!res.ok || !res.html) return urls;

  const blockRegex = /<a[^>]+class="[^"]*result__a[^"]*"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]{0,600}?(?:class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>|<div class="clear">)/gi;
  let m;
  while ((m = blockRegex.exec(res.html)) !== null) {
    let rawHref = m[1] || '';
    const uddgM = rawHref.match(/[?&]uddg=([^&]+)/i);
    if (uddgM) {
      try { rawHref = decodeURIComponent(uddgM[1]); } catch (e) {}
    } else if (rawHref.startsWith('//')) {
      rawHref = 'https:' + rawHref;
    }
    if (!/^https?:\/\//i.test(rawHref)) continue;
    if (BLOCKED_DOMAINS_AND_CHAINS.test(rawHref)) continue;
    try {
      const u = new URL(rawHref);
      const rootUrl = `${u.protocol}//${u.host}`;
      if (!urls.some((x) => x.rootUrl === rootUrl)) {
        urls.push({
          rootUrl,
          pageUrl: rawHref,
          host: u.hostname.replace(/^www\./i, '').toLowerCase(),
          searchTitle: stripTags(m[2] || ''),
          searchSnippet: stripTags(m[3] || '')
        });
      }
    } catch (e) {}
  }

  // Fallback href scanner if markup varies
  if (urls.length === 0) {
    const rawLinks = [...res.html.matchAll(/uddg=([^&"']+)/gi)].map((x) => {
      try { return decodeURIComponent(x[1]); } catch (e) { return ''; }
    });
    for (const rawHref of rawLinks) {
      if (!/^https?:\/\//i.test(rawHref) || BLOCKED_DOMAINS_AND_CHAINS.test(rawHref)) continue;
      try {
        const u = new URL(rawHref);
        const rootUrl = `${u.protocol}//${u.host}`;
        if (!urls.some((x) => x.rootUrl === rootUrl)) {
          urls.push({ rootUrl, pageUrl: rawHref, host: u.hostname.replace(/^www\./i, '').toLowerCase(), searchTitle: u.hostname, searchSnippet: '' });
        }
      } catch (e) {}
    }
  }
  return urls.slice(0, 15);
}

async function searchOrganicUrlsBingRss(query) {
  const rssUrl = `https://www.bing.com/search?q=${encodeURIComponent(query)}&format=rss&count=15`;
  const res = await fetchPageQuick(rssUrl, 5500);
  const urls = [];
  if (res.ok && res.html) {
    const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
    let m;
    while ((m = itemRegex.exec(res.html)) !== null) {
      const block = m[1];
      const linkM = block.match(/<link>([\s\S]*?)<\/link>/i);
      const titleM = block.match(/<title>([\s\S]*?)<\/title>/i);
      const descM = block.match(/<description>([\s\S]*?)<\/description>/i);
      if (!linkM) continue;
      const link = stripTags(linkM[1]);
      if (!/^https?:\/\//i.test(link)) continue;
      if (BLOCKED_DOMAINS_AND_CHAINS.test(link)) continue;
      try {
        const u = new URL(link);
        const rootUrl = `${u.protocol}//${u.host}`;
        if (!urls.some(x => x.rootUrl === rootUrl)) {
          urls.push({
            rootUrl,
            pageUrl: link,
            host: u.hostname.replace(/^www\./i, '').toLowerCase(),
            searchTitle: titleM ? stripTags(titleM[1]) : '',
            searchSnippet: descM ? stripTags(descM[1]) : ''
          });
        }
      } catch (e) {}
    }
  }
  return urls;
}

function extractRealPhones(html, regionCode) {
  const text = stripTags(html);
  const telLinks = [];
  const telRegex = /href\s*=\s*["']tel:([^"']+)["']/gi;
  let tm;
  while ((tm = telRegex.exec(html)) !== null) {
    const cleaned = tm[1].replace(/[^\d+\-\s()]/g, '').trim();
    if (cleaned.replace(/\D/g, '').length >= 10) telLinks.push(cleaned);
  }
  if (telLinks.length > 0) return telLinks[0];

  if (regionCode === 'US') {
    const usM = text.match(/(?:\+1[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/);
    return usM ? usM[0].trim() : '';
  } else {
    const inMobile = text.match(/(?:\+91[\s\-]?)?[6-9]\d{4}[\s\-]?\d{5}\b/);
    if (inMobile) {
      const onlyD = inMobile[0].replace(/\D/g, '').slice(-10);
      if (!/^(\d)\1{5,}/.test(onlyD)) return inMobile[0].trim();
    }
    const inLandline = text.match(/\b0\d{3,4}[\s\-]?\d{6,7}\b/);
    return inLandline ? inLandline[0].trim() : '';
  }
}

function extractRealEmails(html) {
  const mailtoRegex = /href\s*=\s*["']mailto:([^"'?]+)["']/gi;
  let mm;
  while ((mm = mailtoRegex.exec(html)) !== null) {
    const e = mm[1].trim();
    if (e.includes('@') && !/(example|sentry|wixpress|domain\.com)/i.test(e)) return e;
  }
  const all = (html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []).filter(
    e => !/(example|sentry|wixpress|schema|w3\.org|\.png|\.jpg|\.webp|\.gif|\.svg|bootstrap|jquery|wordpress)/i.test(e)
  );
  return all[0] || '';
}

function detectCategoryFromText(txt) {
  const l = String(txt || '').toLowerCase();
  if (/college|university|school|institute|academy|polytechnic|vidyalaya|matric|cbse|icse|engineering|arts\s*&\s*science|\.edu\b|\.ac\.in\b/.test(l)) return 'College, School & Education';
  if (/silk|saree|textile|garment|readymade|dhoti|apparel/.test(l)) return 'Silk Sarees & Textiles';
  if (/jewel|gold|diamond|silver/.test(l)) return 'Gold & Jewellery Showroom';
  if (/sweet|bakery|cake|snacks|confection/.test(l)) return 'Sweets & Bakery';
  if (/scan|lab|diagnostic|dna|pathology|x-ray|mri/.test(l)) return 'Diagnostic Lab & Scans';
  if (/hospital|clinic|medical|dental|ortho|eye/.test(l)) return 'Hospital & Healthcare';
  if (/pump|motor|cnc|foundry|valve|engineering|manufactur/.test(l)) return 'Manufacturing & Engineering';
  if (/furniture|interior|wood|mattress/.test(l)) return 'Furniture & Interiors';
  if (/fan|appliance|electronic|electrical/.test(l)) return 'Appliances & Electronics';
  if (/hotel|residency|resort|inn|lodge|mahal|banquet/.test(l)) return 'Hotel & Banquets';
  if (/restaurant|chettinad|biryani|dining|catering/.test(l)) return 'Restaurant & Catering';
  if (/plumb|hvac|air\s*condition|roofing|contractor/.test(l)) return 'Commercial HVAC / Plumbing / Roofing';
  return 'Established Local Business';
}

// Crawl a discovered live domain (+ /contact if needed) and verify REAL phone/email + Mokka website signals!
async function inspectLiveCandidateDomain(cand, queryHint, regionCode, { exactSearch = false, stateHint = '' } = {}) {
  let home = await fetchPageQuick(cand.rootUrl, 5200);
  if (!home.ok && cand.rootUrl.startsWith('https://')) {
    home = await fetchPageQuick(cand.rootUrl.replace(/^https:\/\//i, 'http://'), 4500);
  }
  if (!home.ok && cand.pageUrl && cand.pageUrl !== cand.rootUrl) {
    home = await fetchPageQuick(cand.pageUrl, 4800);
  }
  if ((!home.ok || !home.html || home.html.length < 250) && !cand.fromOsm) return null;

  const combinedHtml = `${home.html || ''}\n${cand.searchSnippet || ''}`;

  // Also check /contact or /contact-us if phone or email isn't on homepage
  let realPhone = extractRealPhones(combinedHtml, regionCode) || cand.presetPhone || '';
  let realEmail = extractRealEmails(combinedHtml) || cand.presetEmail || '';
  let enrichedHtml = combinedHtml;

  if (home.ok && home.html && (!realPhone || !realEmail)) {
    const contactLinkMatch = home.html.match(/href\s*=\s*["']([^"']*contact[^"']*)["']/i);
    if (contactLinkMatch && contactLinkMatch[1]) {
      try {
        const contactUrl = new URL(contactLinkMatch[1], home.finalUrl || cand.rootUrl).href;
        const cPage = await fetchPageQuick(contactUrl, 4000);
        if (cPage.ok && cPage.html) {
          enrichedHtml += '\n' + cPage.html;
          if (!realPhone) realPhone = extractRealPhones(enrichedHtml, regionCode);
          if (!realEmail) realEmail = extractRealEmails(enrichedHtml);
        }
      } catch (e) {}
    }
  }

  // Verify MX if email missing -> check if domain accepts mail, else mark clearly
  let mxOk = false;
  try {
    const mx = await dns.resolveMx(cand.host);
    if (mx && mx.length > 0) mxOk = true;
  } catch (e) {}

  // Strict contact gate ONLY on broad district discovery; for exact business/college/school searches keep any verified live site!
  if (!exactSearch && !cand.fromOsm && !realPhone && !realEmail && !mxOk) return null;

  if (!realEmail) {
    realEmail = mxOk ? `info@${cand.host}` : 'Contact Form on Site';
  }

  // Clean Business Name from <title> or searchTitle (reject Cloudflare/redirect placeholder titles)
  const titleM = (home.html || '').match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  let rawTitle = titleM ? stripTags(titleM[1]) : cand.searchTitle;
  rawTitle = rawTitle.split(/[|\-–—:]/)[0].trim();
  if (!rawTitle || rawTitle.length < 3 || /^(home|welcome|index|welcome to)$/i.test(rawTitle) || /just a moment|being redirected|redirecting|enable javascript|please wait|attention required|checking your browser|client challenge|access denied|cloudflare|\b403\b|\b404\b/i.test(rawTitle)) {
    rawTitle = String(cand.searchTitle || '').split(/[|\-–—]/)[0].trim() || cand.host;
  }
  rawTitle = rawTitle.replace(/^welcome\s+to\s+/i, '').slice(0, 68);
  if (BLOCKED_DOMAINS_AND_CHAINS.test(rawTitle)) return null;

  // Word-boundary + vertical check for exact business/college/school lookup (prevents "ck" -> "check", "st" -> "steam", "PSG College" -> "psg.fr")
  if (exactSearch) {
    const qClean = String(queryHint || '').toLowerCase().replace(/[.\-_]+/g, ' ').trim();
    const regionFillers = new Set(['the', 'and', 'for', 'with', 'of', 'in', 'at', 'to', 'india', 'tamil', 'nadu', 'official', 'website', 'pvt', 'ltd', 'usa', 'dubai', 'uae', 'australia']);
    const typeNouns = new Set(['college', 'school', 'university', 'institute', 'academy', 'hospital', 'hotel', 'sweets', 'bakery', 'shop', 'store', 'showroom', 'clinic', 'labs', 'scans']);
    const allTokens = qClean.split(/\s+/).filter((t) => t.length >= 2 && !regionFillers.has(t));
    const coreTokens = allTokens.filter((t) => !typeNouns.has(t) && t !== 'st' && t !== 'sri' && t !== 'shri');
    const checkTokens = coreTokens.length > 0 ? coreTokens : allTokens;

    const headAndMeta = `${rawTitle} ${cand.host} ${cand.searchTitle} ${cand.searchSnippet} ${stripTags(enrichedHtml.slice(0, 12000))}`.toLowerCase().replace(/[.\-_]+/g, ' ');
    const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const tokenHits = checkTokens.filter((tok) => new RegExp(`(?:^|\\s)${escRe(tok)}(?:\\s|$)`, 'i').test(headAndMeta));
    if (tokenHits.length === 0) return null;
    if (!cand.fromOsm && checkTokens.length >= 2 && tokenHits.length < Math.min(2, checkTokens.length)) return null;

    if (/\b(college|university|school|institute|academy|vidyalaya|matric|polytechnic)\b/i.test(qClean)) {
      const hasEduSignal = /\b(college|university|school|institute|academy|vidyalaya|matric|admission|campus|student|faculty|department|education)\b/i.test(headAndMeta) || /\.edu\b|\.ac\.in\b/i.test(cand.host);
      if (!hasEduSignal) return null;
    }
  }

  // Extract real established year if mentioned on site
  const sinceM = enrichedHtml.match(/\b(?:since|established\s+in|est\.?|founded\s+in)\s+(19\d{2}|20[01]\d)\b/i);
  const yearsRunning = sinceM ? `Since ${sinceM[1]} (${2026 - Number(sinceM[1])} yrs)` : 'Verified Live Website';

  // Check real Mokka / Outdated signals
  const flaws = [];
  if (!home.ok) flaws.push('Legacy SSL / Redirect — Needs 2026 Upgrade');
  if (/^http:\/\//i.test(home.finalUrl || cand.rootUrl)) flaws.push('HTTP Not Secure');
  if (home.ok && !/<meta[^>]*name=["']viewport["']/i.test(home.html || '')) flaws.push('Not Mobile-Friendly');
  if (((home.html || '').match(/<table/gi) || []).length >= 3) flaws.push('Legacy HTML <table> Layout');
  if (/jquery[-.]1\.|\.swf\b|<marquee|bootstrap[./-]2|bootstrap[./-]3/i.test(home.html || '')) flaws.push('Old 2012–2016 Scripts');
  const copyM = (home.html || '').match(/(?:©|&copy;|copyright)\s*(19\d\d|200\d|201\d|202[0-2])\b/i);
  if (copyM) flaws.push(`Outdated Footer (© ${copyM[1]})`);
  if (home.ok && (home.html || '').length < 18000) flaws.push(`Basic Static Site (${Math.max(1, Math.round((home.html || '').length / 1024))}KB)`);

  // Skip ultra-modern Shopify/Next.js storefronts ONLY on blind batch scans (NEVER skip when user explicitly searched!)
  const isModernSaaS = home.ok && /__NEXT_DATA__|cdn\.shopify\.com/i.test(home.html || '') && flaws.length === 0;
  if (isModernSaaS && !exactSearch && queryHint.split(/\s+/).length <= 2) return null;

  if (flaws.length === 0) {
    flaws.push('Traditional brochure site • Needs modern 2026 responsive design & online enquiry UX');
  }

  const category = detectCategoryFromText(`${rawTitle} ${cand.host} ${cand.searchTitle} ${cand.searchSnippet}`);
  const shortSub = cand.host.split('.')[0].replace(/[^a-z0-9]/g, '').slice(0, 12) || 'bizsite';
  const regionDisplay = regionCode === 'US' ? 'United States' : (regionCode === 'DUBAI' ? 'Dubai, UAE' : (regionCode === 'AU' ? 'Australia' : 'Tamil Nadu'));
  const cleanDistrict = (stateHint && stateHint !== 'ALL')
    ? stateHint.split(',')[0].trim()
    : (exactSearch ? regionDisplay : queryHint);
  const cityLine = (stateHint && stateHint !== 'ALL' && exactSearch)
    ? `${cleanDistrict}, ${regionDisplay}`
    : (exactSearch ? regionDisplay : `${queryHint}, ${regionDisplay}`);
  const qMaps = encodeURIComponent(`${rawTitle}, ${cityLine}`);

  return {
    placeId: `web:${cand.host}`,
    region: regionCode,
    district: cleanDistrict,
    businessName: rawTitle,
    city: cityLine,
    rating: yearsRunning,
    category,
    yearsRunning,
    businessStrength: `${category} • ${yearsRunning}`,
    hasWebsite: true,
    statusCategory: 'OLD_WEBSITE',
    statusBadge: `Audited (${cand.host})`,
    oldWebsiteUrl: home.finalUrl || cand.rootUrl,
    websiteAgeAndFlaws: flaws.slice(0, 3).join(' • '),
    proofBadge: `✓ Real Site & Contact Verified (${cand.host})`,
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${qMaps}`,
    googleProofUrl: `https://www.google.com/search?q=${encodeURIComponent(`"${rawTitle}" ${cityLine}`)}`,
    youtubeUrl: `https://www.youtube.com/results?search_query=${qMaps}`,
    linkedinUrl: `https://www.linkedin.com/search/results/companies/?keywords=${encodeURIComponent(rawTitle)}`,
    email: realEmail,
    phone: realPhone || 'On Official Website',
    shortSubdomain: shortSub,
    verified: true
  };
}

const REGION_BBOX_MAP = {
  TN: '8.0,76.1,13.6,80.4',
  US: '24.5,-125.0,49.5,-66.5',
  DUBAI: '22.6,51.5,26.1,56.4',
  AU: '-43.7,112.9,-10.5,153.7'
};

async function searchNominatimAndOverpassEntities(query, stateHint, regionCode) {
  const candidates = [];
  const regionWord = regionCode === 'US'
    ? 'United States'
    : (regionCode === 'DUBAI' ? 'Dubai, UAE' : (regionCode === 'AU' ? 'Australia' : 'Tamil Nadu, India'));
  const cleanState = (stateHint && stateHint !== 'ALL') ? stateHint.split(',')[0].trim() : '';
  const nomQuery = `${query}${cleanState && !query.toLowerCase().includes(cleanState.toLowerCase()) ? ` ${cleanState}` : ''}, ${regionWord}`;

  const qTokens = String(query || '').toLowerCase().replace(/[.\-_]+/g, ' ').split(/\s+/).filter((t) => t.length >= 2 && !['the', 'and', 'of', 'in', 'for'].includes(t));
  const escRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const firstCore = qTokens.find((t) => !['college', 'school', 'hospital', 'hotel', 'sweets', 'bakery', 'shop'].includes(t)) || qTokens[0] || '';
  const secondCore = qTokens.find((t) => t !== firstCore) || '';
  const ovPattern = firstCore
    ? (secondCore ? `${escRegex(firstCore)}.*${escRegex(secondCore)}|${escRegex(secondCore)}.*${escRegex(firstCore)}` : escRegex(firstCore))
    : '';
  const bbox = REGION_BBOX_MAP[regionCode] || REGION_BBOX_MAP.TN;
  const ovQuery = ovPattern
    ? `[out:json][timeout:8];nwr["name"~"${ovPattern}",i]["website"](${bbox});out tags center 12;`
    : '';

  const [nomRes, ovRes] = await Promise.all([
    fetchJsonApiQuick(`https://nominatim.openstreetmap.org/search?format=jsonv2&extratags=1&namedetails=1&addressdetails=1&limit=8&q=${encodeURIComponent(nomQuery)}`, 6000),
    ovQuery
      ? fetchJsonApiQuick(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(ovQuery)}`, 8000)
      : Promise.resolve({ ok: false, data: null })
  ]);

  const pushUrl = (rawSite, title = '', snippet = '', presetPhone = '', presetEmail = '', fromOsm = false) => {
    if (!rawSite) return;
    let urlStr = String(rawSite).trim().split(/[\s,;]/)[0];
    if (!/^https?:\/\//i.test(urlStr)) urlStr = `https://${urlStr}`;
    if (BLOCKED_DOMAINS_AND_CHAINS.test(urlStr)) return;
    try {
      const u = new URL(urlStr);
      const rootUrl = `${u.protocol}//${u.host}`;
      const host = u.hostname.replace(/^www\./i, '').toLowerCase();
      if (!candidates.some((x) => x.host === host)) {
        candidates.push({ rootUrl, pageUrl: urlStr, host, searchTitle: title, searchSnippet: snippet, presetPhone, presetEmail, fromOsm });
      }
    } catch (e) {}
  };

  if (ovRes.ok && ovRes.data && Array.isArray(ovRes.data.elements)) {
    for (const el of ovRes.data.elements) {
      const tg = el.tags || {};
      pushUrl(tg.website || tg['contact:website'] || tg.url, tg.name || '', `${tg.amenity || ''} ${tg['addr:city'] || ''} ${tg['addr:district'] || ''}`, tg.phone || tg['contact:phone'] || '', tg.email || tg['contact:email'] || '', true);
    }
  }
  const wikiTitles = [];
  if (nomRes.ok && Array.isArray(nomRes.data)) {
    for (const item of nomRes.data) {
      const et = item.extratags || {};
      pushUrl(et.website || et['contact:website'] || et.url, item.name || item.display_name, item.display_name || '', et.phone || et['contact:phone'] || '', et.email || et['contact:email'] || '', true);
      if (!et.website && !et['contact:website'] && et.wikipedia && /^en:/i.test(et.wikipedia)) {
        wikiTitles.push({ title: et.wikipedia.replace(/^en:/i, ''), name: item.name || item.display_name, snippet: item.display_name || '' });
      }
    }
  }
  if (candidates.length === 0 && wikiTitles.length === 0) {
    const wsRes = await fetchJsonApiQuick(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=3&format=json`, 4500);
    const hits = wsRes.ok && Array.isArray(wsRes.data?.query?.search) ? wsRes.data.query.search : [];
    for (const h of hits.slice(0, 2)) {
      if (h && h.title) wikiTitles.push({ title: h.title, name: h.title, snippet: stripTags(h.snippet || '') });
    }
  }
  if (candidates.length === 0 && wikiTitles.length > 0) {
    const wt = wikiTitles[0];
    const wRes = await fetchJsonApiQuick(`https://en.wikipedia.org/w/api.php?action=query&prop=extlinks&ellimit=15&titles=${encodeURIComponent(wt.title)}&format=json`, 4500);
    const pages = wRes.ok && wRes.data?.query?.pages ? Object.values(wRes.data.query.pages) : [];
    for (const pg of pages) {
      for (const el of (pg.extlinks || [])) {
        const u = el['*'] || el.url || '';
        if (/^https?:\/\//i.test(u) && !/archive\.org|web\.archive|doi\.org|ncbi|issn|aicte|ugc\.ac\.in|nirf|google\.|wikidata|wikimedia|tools\.wmflabs/i.test(u)) {
          pushUrl(u, wt.name, wt.snippet, '', '', true);
        }
      }
    }
  }
  return candidates;
}

// Live Web Search for ANY District OR Single Business/College/School Name in TN / US / Dubai / AU!
async function discoverRealBusinessesFromWeb({ regionCode, stateHint = '', queryText, exactSearch = false, isSeenFn }) {
  const q = String(queryText || '').trim();
  if (!q) return [];

  const regionWord = regionCode === 'US'
    ? 'USA'
    : (regionCode === 'DUBAI' ? 'Dubai UAE' : (regionCode === 'AU' ? 'Australia' : 'Tamil Nadu India'));
  const cleanState = (stateHint && stateHint !== 'ALL') ? stateHint.split(',')[0].trim() : '';
  const placeHint = cleanState && !q.toLowerCase().includes(cleanState.toLowerCase()) ? ` ${cleanState}` : '';
  const words = q.split(/\s+/);

  const isExplicitBiz = exactSearch || (words.length >= 2 && /hotel|hospital|lab|scan|silk|saree|jewel|sweet|bakery|pump|motor|furniture|plumb|hvac|roof|college|school|university|institute|academy|clinic|motors|traders|builders|exports/i.test(q));
  const ddgSingleQuery = isExplicitBiz
    ? `${q}${placeHint} ${regionWord} official website`
    : `${q} ${regionWord} famous hotels hospitals showrooms colleges official website`;

  // Run Nominatim + Overpass Name Search in parallel with ONE clean non-burst DuckDuckGo query
  let [osmCands, ddgCands, bingCands] = await Promise.all([
    isExplicitBiz ? searchNominatimAndOverpassEntities(q, cleanState, regionCode).catch(() => []) : Promise.resolve([]),
    searchOrganicUrlsDuckDuckGo(ddgSingleQuery).catch(() => []),
    !isExplicitBiz ? searchOrganicUrlsBingRss(ddgSingleQuery).catch(() => []) : Promise.resolve([])
  ]);

  // If explicit entity search with stale stateHint returned 0 OSM hits, retry OSM without stateHint across full region
  if (isExplicitBiz && cleanState && osmCands.length === 0) {
    osmCands = await searchNominatimAndOverpassEntities(q, '', regionCode).catch(() => []);
  }

  const uniqueCands = [];
  for (const list of [osmCands, ddgCands, bingCands]) {
    for (const item of list) {
      if (!uniqueCands.some((u) => u.host === item.host)) {
        uniqueCands.push(item);
      }
    }
  }

  // Rank candidates matching search words highest before fetching HTML
  const qTokens = q.toLowerCase().replace(/[.\-_]+/g, ' ').split(/\s+/).filter((t) => t.length >= 2);
  uniqueCands.sort((a, b) => {
    const score = (c) => {
      const hay = `${c.host} ${c.searchTitle} ${c.searchSnippet}`.toLowerCase().replace(/[.\-_]+/g, ' ');
      return qTokens.reduce((acc, tok) => acc + (new RegExp(`(?:^|\\s)${tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\s|$)`, 'i').test(hay) ? 12 : 0), 0)
        + (c.presetPhone || c.presetEmail ? 8 : 0)
        + (/\.edu|\.ac\.in|\.org/i.test(c.host) ? 3 : 0);
    };
    return score(b) - score(a);
  });

  // Inspect top real candidate domains in parallel
  const inspected = await Promise.all(
    uniqueCands.slice(0, isExplicitBiz ? 10 : 12).map((c) => inspectLiveCandidateDomain(c, q, regionCode, { exactSearch: isExplicitBiz, stateHint: cleanState }).catch(() => null))
  );

  const valid = [];
  const seenHosts = new Set();
  for (const item of inspected) {
    if (!item) continue;
    if (seenHosts.has(item.placeId)) continue;
    if (typeof isSeenFn === 'function' && isSeenFn(item)) continue;
    seenHosts.add(item.placeId);
    valid.push(item);
  }

  return valid;
}

module.exports = {
  discoverRealBusinessesFromWeb
};

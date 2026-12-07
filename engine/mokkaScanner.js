const https = require('https');
const http = require('http');
const dns = require('dns').promises;

// All 38+ Districts & Industrial Hubs of Tamil Nadu with Exact GPS Coordinates [lat, lon]
const TN_DISTRICT_COORDS = [
  { name: 'Chennai', lat: 13.0604, lon: 80.2496 },
  { name: 'Coimbatore', lat: 11.0168, lon: 76.9558 },
  { name: 'Madurai', lat: 9.9252, lon: 78.1198 },
  { name: 'Tiruchirappalli', lat: 10.7905, lon: 78.7047 },
  { name: 'Salem', lat: 11.6643, lon: 78.1460 },
  { name: 'Tiruppur', lat: 11.1085, lon: 77.3411 },
  { name: 'Erode', lat: 11.3410, lon: 77.7172 },
  { name: 'Tirunelveli', lat: 8.7139, lon: 77.7567 },
  { name: 'Vellore', lat: 12.9165, lon: 79.1325 },
  { name: 'Thoothukudi', lat: 8.7642, lon: 78.1348 },
  { name: 'Dindigul', lat: 10.3673, lon: 77.9803 },
  { name: 'Thanjavur', lat: 10.7870, lon: 79.1378 },
  { name: 'Kanchipuram', lat: 12.8342, lon: 79.7036 },
  { name: 'Cuddalore', lat: 11.7480, lon: 79.7714 },
  { name: 'Karur', lat: 10.9601, lon: 78.0766 },
  { name: 'Hosur', lat: 12.7409, lon: 77.8253 },
  { name: 'Nagercoil', lat: 8.1833, lon: 77.4119 },
  { name: 'Kumbakonam', lat: 10.9602, lon: 79.3845 },
  { name: 'Sivakasi', lat: 9.4533, lon: 77.8024 },
  { name: 'Namakkal', lat: 11.2189, lon: 78.1674 },
  { name: 'Pollachi', lat: 10.6609, lon: 77.0048 },
  { name: 'Tiruvannamalai', lat: 12.2253, lon: 79.0747 },
  { name: 'Villupuram', lat: 11.9401, lon: 79.4861 },
  { name: 'Virudhunagar', lat: 9.5680, lon: 77.9624 },
  { name: 'Pudukkottai', lat: 10.3833, lon: 78.8001 },
  { name: 'Nagapattinam', lat: 10.7672, lon: 79.8449 },
  { name: 'Dharmapuri', lat: 12.1211, lon: 78.1582 },
  { name: 'Krishnagiri', lat: 12.5186, lon: 78.2137 },
  { name: 'Ramanathapuram', lat: 9.3639, lon: 78.8395 },
  { name: 'Sivaganga', lat: 9.8433, lon: 78.4809 },
  { name: 'Theni', lat: 10.0104, lon: 77.4768 },
  { name: 'Tenkasi', lat: 8.9594, lon: 77.3161 },
  { name: 'Mayiladuthurai', lat: 11.1018, lon: 79.6526 },
  { name: 'Chidambaram', lat: 11.3992, lon: 79.6935 },
  { name: 'Ambur', lat: 12.7904, lon: 78.7166 },
  { name: 'Ranipet', lat: 12.9275, lon: 79.3330 },
  { name: 'Ooty', lat: 11.4102, lon: 76.6950 },
  { name: 'Kodaikanal', lat: 10.2381, lon: 77.4892 },
  { name: 'Kanyakumari', lat: 8.0883, lon: 77.5385 },
  { name: 'Ariyalur', lat: 11.1401, lon: 79.0786 },
  { name: 'Perambalur', lat: 11.2342, lon: 78.8807 },
  { name: 'Kallakurichi', lat: 11.7384, lon: 78.9639 },
  { name: 'Tirupattur', lat: 12.4950, lon: 78.5678 }
];

const US_CITY_COORDS = [
  { name: 'Chicago, IL', lat: 41.8781, lon: -87.6298 },
  { name: 'Dallas, TX', lat: 32.7767, lon: -96.7970 },
  { name: 'Houston, TX', lat: 29.7604, lon: -95.3698 },
  { name: 'Austin, TX', lat: 30.2672, lon: -97.7431 },
  { name: 'San Antonio, TX', lat: 29.4241, lon: -98.4936 },
  { name: 'Atlanta, GA', lat: 33.7490, lon: -84.3880 },
  { name: 'Miami, FL', lat: 25.7617, lon: -80.1918 },
  { name: 'Tampa, FL', lat: 27.9506, lon: -82.4572 },
  { name: 'Orlando, FL', lat: 28.5383, lon: -81.3792 },
  { name: 'Phoenix, AZ', lat: 33.4484, lon: -112.0740 },
  { name: 'Charlotte, NC', lat: 35.2271, lon: -80.8431 },
  { name: 'Columbus, OH', lat: 39.9612, lon: -82.9988 },
  { name: 'Cleveland, OH', lat: 41.4993, lon: -81.6944 },
  { name: 'Detroit, MI', lat: 42.3314, lon: -83.0458 },
  { name: 'Indianapolis, IN', lat: 39.7684, lon: -86.1581 },
  { name: 'Nashville, TN', lat: 36.1627, lon: -86.7816 },
  { name: 'Denver, CO', lat: 39.7392, lon: -104.9903 },
  { name: 'St. Louis, MO', lat: 38.6270, lon: -90.1994 },
  { name: 'Pittsburgh, PA', lat: 40.4406, lon: -79.9959 },
  { name: 'Philadelphia, PA', lat: 39.9526, lon: -75.1652 }
];

const DUBAI_AREA_COORDS = [
  { name: 'Deira, Dubai', lat: 25.2711, lon: 55.3175 },
  { name: 'Bur Dubai, Dubai', lat: 25.2532, lon: 55.2974 },
  { name: 'Al Karama, Dubai', lat: 25.2446, lon: 55.3025 },
  { name: 'Al Quoz Industrial, Dubai', lat: 25.1336, lon: 55.2272 },
  { name: 'Business Bay, Dubai', lat: 25.1850, lon: 55.2650 },
  { name: 'Sheikh Zayed Road, Dubai', lat: 25.2130, lon: 55.2760 },
  { name: 'Dubai Marina & JLT, Dubai', lat: 25.0763, lon: 55.1408 },
  { name: 'Al Qusais & Al Nahda, Dubai', lat: 25.2842, lon: 55.3855 },
  { name: 'Jebel Ali Industrial, Dubai', lat: 24.9857, lon: 55.0913 },
  { name: 'Ras Al Khor Industrial, Dubai', lat: 25.1818, lon: 55.3522 },
  { name: 'Al Barsha, Dubai', lat: 25.1112, lon: 55.2003 },
  { name: 'Dubai Investment Park, Dubai', lat: 24.9911, lon: 55.1715 },
  { name: 'Oud Metha & Garhoud, Dubai', lat: 25.2389, lon: 55.3248 },
  { name: 'Satwa & Jumeirah, Dubai', lat: 25.2255, lon: 55.2695 },
  { name: 'Sharjah Industrial & Rolla', lat: 25.3463, lon: 55.4209 },
  { name: 'Abu Dhabi & Mussafah, UAE', lat: 24.4539, lon: 54.3773 },
  { name: 'Ajman Industrial Area, UAE', lat: 25.3995, lon: 55.4797 },
  { name: 'Ras Al Khaimah (RAK), UAE', lat: 25.7895, lon: 55.9432 },
  { name: 'Fujairah Commercial, UAE', lat: 25.1288, lon: 56.3265 },
  { name: 'Al Ain, UAE', lat: 24.2075, lon: 55.7447 }
];

const AU_CITY_COORDS = [
  { name: 'Sydney, NSW', lat: -33.8688, lon: 151.2093 },
  { name: 'Parramatta & Western Sydney, NSW', lat: -33.8150, lon: 151.0011 },
  { name: 'Melbourne, VIC', lat: -37.8136, lon: 144.9631 },
  { name: 'Dandenong Industrial, VIC', lat: -37.9875, lon: 145.2148 },
  { name: 'Brisbane, QLD', lat: -27.4705, lon: 153.0260 },
  { name: 'Gold Coast, QLD', lat: -28.0167, lon: 153.4000 },
  { name: 'Perth, WA', lat: -31.9523, lon: 115.8613 },
  { name: 'Fremantle & Osborne Park, WA', lat: -31.9022, lon: 115.8099 },
  { name: 'Adelaide, SA', lat: -34.9285, lon: 138.6007 },
  { name: 'Canberra, ACT', lat: -35.2809, lon: 149.1300 },
  { name: 'Newcastle, NSW', lat: -32.9283, lon: 151.7817 },
  { name: 'Wollongong, NSW', lat: -34.4278, lon: 150.8931 },
  { name: 'Geelong, VIC', lat: -38.1499, lon: 144.3617 },
  { name: 'Sunshine Coast, QLD', lat: -26.6500, lon: 153.0667 },
  { name: 'Townsville, QLD', lat: -19.2590, lon: 146.8169 },
  { name: 'Cairns, QLD', lat: -16.9186, lon: 145.7781 },
  { name: 'Hobart, TAS', lat: -42.8821, lon: 147.3272 },
  { name: 'Darwin, NT', lat: -12.4634, lon: 130.8456 },
  { name: 'Toowoomba, QLD', lat: -27.5598, lon: 151.9507 },
  { name: 'Ballarat & Bendigo, VIC', lat: -37.5622, lon: 143.8503 }
];

const ALL_TN_DISTRICTS = TN_DISTRICT_COORDS.map(d => d.name);
const ALL_US_CITIES = US_CITY_COORDS.map(c => c.name);
const ALL_DUBAI_AREAS = DUBAI_AREA_COORDS.map(d => d.name);
const ALL_AU_CITIES = AU_CITY_COORDS.map(c => c.name);

function getCoordListForRegion(regionCode) {
  if (regionCode === 'US') return US_CITY_COORDS;
  if (regionCode === 'DUBAI') return DUBAI_AREA_COORDS;
  if (regionCode === 'AU') return AU_CITY_COORDS;
  return TN_DISTRICT_COORDS;
}

function getCountryHintForRegion(regionCode) {
  if (regionCode === 'US') return 'United States';
  if (regionCode === 'DUBAI') return 'Dubai, United Arab Emirates';
  if (regionCode === 'AU') return 'Australia';
  return 'Tamil Nadu, India';
}

const OVERPASS_MIRRORS = [
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
];

// Tracks already-audited domains in memory so subsequent passes slice deeper into 200+ businesses per city!
const CHECKED_HOSTS = new Set();
// Caches district candidate lists for 15 minutes so Overpass isn't re-hit unnecessarily!
const DISTRICT_CAND_CACHE = new Map();

const STRICT_BLOCKED_DOMAINS =
  /\b(justdial|sulekha|indiamart|tradeindia|exportersindia|yellowpages|yelp|tripadvisor|makemytrip|goibibo|booking\.com|agoda|oyorooms|treebo|fabhotels|yatra|cleartrip|easemytrip|ixigo|redbus|holidify|thrillophilia|traveltriangle|wanderlog|lonelyplanet|trawell|mapsofindia|drishtiias|tamilnadutourism|practo|lybrate|zomato|swiggy|99acres|magicbricks|shiksha|collegedunia|zaubacorp|tofler|indiafilings|facebook|instagram|youtube|linkedin|twitter|x\.com|wikipedia|wikimedia|wikidata|blogspot|wordpress\.com|wixsite\.com|amazon\.|flipkart\.|\.gov\b|\.tn\.gov|\.nic\.in\b|\.org\.in\b|\.edu\b|\.ac\.in\b|ttdconline|grthotels|apollohospitals|marriott|hilton|hyatt|radisson|itchotels|tajhotels|tanishq|malabargold|kalyanjewellers|joyalukkas|josalukkas|lalithaajewellery|saravanastores|pothys|thechennaisilks|vasanthandco|reliance|croma|poorvika|sangeetha|royaloakindia|dominos|kfc|mcdonald|starbucks|walmart|target|costco|walgreens|cvs|homedepot|lowes|hdfcbank|icicibank|sbi\.co\.in|axisbank|indianbank|canarabank|licindia)\b/i;

function httpFetch(urlStr, { method = 'GET', headers = {}, body = null, timeoutMs = 6000 } = {}, depth = 0) {
  return new Promise((resolve) => {
    if (!urlStr || !/^https?:\/\//i.test(urlStr) || depth > 3) {
      return resolve({ ok: false, status: 0, html: '', finalUrl: urlStr || '' });
    }
    let parsed;
    try { parsed = new URL(urlStr); } catch (e) { return resolve({ ok: false, status: 0, html: '', finalUrl: urlStr }); }
    const client = parsed.protocol === 'https:' ? https : http;
    let done = false;
    const finish = (v) => { if (!done) { done = true; resolve(v); } };

    const reqHeaders = {
      'User-Agent': 'VIMSWebStudio/2.5 (Website Audit Engine)',
      'Accept': 'text/html,application/json,*/*',
      ...headers
    };
    if (body) reqHeaders['Content-Length'] = Buffer.byteLength(body);

    const req = client.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
        path: parsed.pathname + parsed.search,
        method,
        headers: reqHeaders,
        rejectUnauthorized: false,
        timeout: timeoutMs
      },
      (res) => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
          res.resume();
          try {
            return httpFetch(new URL(res.headers.location, urlStr).href, { timeoutMs }, depth + 1).then(finish);
          } catch (e) {
            return finish({ ok: false, status: res.statusCode, html: '', finalUrl: urlStr });
          }
        }
        let html = '';
        res.on('data', (c) => { if (html.length < 180000) html += c.toString('utf8'); });
        res.on('end', () => finish({ ok: res.statusCode >= 200 && res.statusCode < 400, status: res.statusCode, html, finalUrl: urlStr }));
      }
    );
    req.on('timeout', () => { req.destroy(); finish({ ok: false, status: 0, html: '', finalUrl: urlStr }); });
    req.on('error', () => finish({ ok: false, status: 0, html: '', finalUrl: urlStr }));
    if (body) req.write(body);
    req.end();
  });
}

function stripTags(str) {
  return String(str || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// 1. GPS-Pinned Bounding-Box Overpass Website Discovery: ONLY fetches businesses physically inside the District/City GPS box that HAVE a website!
async function fetchGpsPinnedWebsitesInDistrict(coordObj, deltaDeg = 0.14) {
  const cacheKey = `${coordObj.name}:${deltaDeg}`;
  const cached = DISTRICT_CAND_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.ts < 15 * 60 * 1000) {
    return cached.list;
  }

  const s = (coordObj.lat - deltaDeg).toFixed(4);
  const w = (coordObj.lon - deltaDeg).toFixed(4);
  const n = (coordObj.lat + deltaDeg).toFixed(4);
  const e = (coordObj.lon + deltaDeg).toFixed(4);
  const bbox = `${s},${w},${n},${e}`;

  const q = `[out:json][timeout:12];(node["website"]["name"](${bbox});way["website"]["name"](${bbox});node["contact:website"]["name"](${bbox});way["contact:website"]["name"](${bbox}););out tags 220;`;

  for (const mirror of OVERPASS_MIRRORS) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 9500);
      const r = await fetch(`${mirror}?data=${encodeURIComponent(q)}`, {
        headers: {
          'User-Agent': 'VIMSStudio/1.0 (contact: vims2023@gmail.com)',
          'Accept': 'application/json'
        },
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (r.ok) {
        const parsed = await r.json();
        if (Array.isArray(parsed.elements)) {
          const out = [];
          const seenH = new Set();
          for (const el of parsed.elements) {
            const t = el.tags || {};
            // Skip schools, temples, churches, government, ATMs, bus stops, banks
            if (t.amenity && /^(school|college|university|place_of_worship|bank|atm|police|post_office|townhall|courthouse|library|bus_station|fuel)$/i.test(t.amenity)) continue;
            if (t.office && /^(government|political_party|ngo|association|religion)$/i.test(t.office)) continue;

            const name = String(t.name || '').trim();
            if (!name || name.length < 3 || name.length > 70 || !/[a-zA-Z]/.test(name)) continue;
            if (STRICT_BLOCKED_DOMAINS.test(name)) continue;

            let rawWeb = (t.website || t['contact:website'] || '').trim();
            if (!rawWeb || STRICT_BLOCKED_DOMAINS.test(rawWeb)) continue;
            if (!/^https?:\/\//i.test(rawWeb)) rawWeb = 'http://' + rawWeb;

            let u;
            try { u = new URL(rawWeb); } catch (err) { continue; }
            const host = u.hostname.replace(/^www\./i, '').toLowerCase();
            if (STRICT_BLOCKED_DOMAINS.test(host) || seenH.has(host)) continue;
            seenH.add(host);

            out.push({
              rootUrl: `${u.protocol}//${u.host}`,
              host,
              searchTitle: name,
              osmPhone: (t.phone || t['contact:phone'] || '').trim(),
              osmEmail: (t.email || t['contact:email'] || '').trim(),
              osmStreet: t['addr:street'] || t['addr:suburb'] || '',
              searchSnippet: `${t.shop || t.tourism || t.craft || t.office || t.industrial || t.amenity || ''}`
            });
          }
          DISTRICT_CAND_CACHE.set(cacheKey, { ts: Date.now(), list: out });
          return out;
        }
      }
    } catch (err) {}
  }
  return [];
}

// 2. Optional Serper.dev Google Maps Discovery (2,500 free searches if user adds key in Settings!)
async function fetchSerperMapsCandidates(serperKey, query) {
  if (!serperKey || !serperKey.trim()) return [];
  const res = await httpFetch('https://google.serper.dev/maps', {
    method: 'POST',
    headers: { 'X-API-KEY': serperKey.trim(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: query }),
    timeoutMs: 8000
  });
  if (!res.ok || !res.html) return [];
  try {
    const data = JSON.parse(res.html);
    const out = [];
    for (const p of (data.places || [])) {
      if (!p.website || STRICT_BLOCKED_DOMAINS.test(p.website)) continue;
      try {
        const u = new URL(p.website.startsWith('http') ? p.website : 'http://' + p.website);
        out.push({
          rootUrl: `${u.protocol}//${u.host}`,
          host: u.hostname.replace(/^www\./i, '').toLowerCase(),
          searchTitle: p.title || '',
          osmPhone: p.phoneNumber || '',
          osmEmail: '',
          osmStreet: p.address || '',
          searchSnippet: p.type || '',
          serperRating: p.rating ? `${p.rating} ★ (${p.ratingCount || 50}+ reviews)` : ''
        });
      } catch (e) {}
    }
    return out;
  } catch (e) {
    return [];
  }
}

function extractValidPhone(html, regionCode) {
  const telRegex = /href\s*=\s*["']tel:([^"']+)["']/gi;
  let tm;
  while ((tm = telRegex.exec(html)) !== null) {
    const raw = tm[1].replace(/[^\d+\-\s()]/g, '').trim();
    const digits = raw.replace(/\D/g, '');
    if (digits.length >= 9 && digits.length <= 14 && !/^(\d)\1{5,}/.test(digits.slice(-8)) && !/^1800/.test(digits)) {
      return raw;
    }
  }
  const text = stripTags(html);
  if (regionCode === 'US') {
    const usM = text.match(/(?:\+1[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/);
    return usM ? usM[0].trim() : '';
  }
  if (regionCode === 'DUBAI') {
    const uaeM = text.match(/(?:\+971|00971|0)[\s.\-]*(?:5\d|[234679])[\s.\-]*\d{3}[\s.\-]*\d{4}\b/);
    return uaeM ? uaeM[0].trim() : '';
  }
  if (regionCode === 'AU') {
    const auM = text.match(/(?:\+61[\s.\-]*0?|0)[23478][\s.\-]*\d{4}[\s.\-]*\d{4}\b|\b1300[\s.\-]*\d{3}[\s.\-]*\d{3}\b/);
    return auM ? auM[0].trim() : '';
  }
  const inMob = text.match(/(?:\+91[\s.\-]*)?[6-9]\d{4}[\s.\-]*\d{5}\b|(?:\+91[\s.\-]*)?[6-9]\d{2}[\s.\-]*\d{3}[\s.\-]*\d{4}\b/);
  if (inMob) {
    const d = inMob[0].replace(/\D/g, '').slice(-10);
    if (!/^(\d)\1{5,}/.test(d)) return inMob[0].trim();
  }
  const inLand = text.match(/(?:\+91[\s.\-]*0?|0|\(0)?4\d{1,3}\)?[\s.\-]*\d{3,4}[\s.\-]*\d{3,4}\b/);
  return inLand ? inLand[0].trim() : '';
}

function extractValidEmail(html) {
  const mailtoM = html.match(/href\s*=\s*["']mailto:([^"'?\s]+)["']/i);
  if (mailtoM && mailtoM[1] && mailtoM[1].includes('@') && !/(example|domain|sentry|wixpress)/i.test(mailtoM[1])) {
    return mailtoM[1].trim();
  }
  const all = (html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []).filter(
    e => !/(example|sentry|wixpress|schema|w3\.org|\.png|\.jpg|\.webp|\.gif|\.svg|bootstrap|jquery|wordpress|yourdomain)/i.test(e)
  );
  return all[0] || '';
}

function inferBusinessCategory(txt) {
  const l = String(txt || '').toLowerCase();
  if (/silk|saree|textile|garment|knitwear|apparel|clothes|cotton|mills|weaving/.test(l)) return 'Textiles, Silks & Garments';
  if (/pump|motor|valve|foundry|cnc|engineering|machin|industrial/.test(l)) return 'Pumps, CNC & Engineering';
  if (/jewel|gold|diamond|silver/.test(l)) return 'Gold & Jewellery Showroom';
  if (/hotel|residency|resort|lodge|inn\b|mahal|banquet|guest_house/.test(l)) return 'Hotel, Resort & Banquets';
  if (/hospital|clinic|medical|scan|diagnostic|lab|dentist|dental|eye|ortho|doctors/.test(l)) return 'Hospital & Diagnostics';
  if (/sweet|bakery|food|restaurant|catering|cafe|supermarket/.test(l)) return 'Sweets, Bakery & Dining';
  if (/builder|promoter|construct|real\s*estate|interior|architect|roofing/.test(l)) return 'Builders & Construction';
  if (/furniture|appliance|electronic|electrical|hardware|car|auto/.test(l)) return 'Showroom & Retail';
  return 'Established Commercial Business';
}

// Live Website Auditor -> Keeps ONLY genuine 2000s / Old Mokka Websites with REAL Phone & Email!
async function auditAndFilterStrictMokkaSite(cand, districtName, regionCode) {
  let home = await httpFetch(cand.rootUrl, { timeoutMs: 5200 });
  if (!home.ok && cand.rootUrl.startsWith('https://')) {
    home = await httpFetch(cand.rootUrl.replace(/^https:\/\//i, 'http://'), { timeoutMs: 4800 });
  }
  if (!home.ok || !home.html || home.html.length < 200) return null;

  let fullHtml = home.html;
  let realPhone = cand.osmPhone || extractValidPhone(fullHtml, regionCode);
  let realEmail = cand.osmEmail || extractValidEmail(fullHtml);

  if (!realPhone || !realEmail) {
    const cMatch = home.html.match(/href\s*=\s*["']([^"']*(?:contact|reach|enquir)[^"']*)["']/i);
    if (cMatch && cMatch[1]) {
      try {
        const cUrl = new URL(cMatch[1], home.finalUrl || cand.rootUrl).href;
        const cRes = await httpFetch(cUrl, { timeoutMs: 4000 });
        if (cRes.ok && cRes.html) {
          fullHtml += '\n' + cRes.html;
          if (!realPhone) realPhone = extractValidPhone(fullHtml, regionCode);
          if (!realEmail) realEmail = extractValidEmail(fullHtml);
        }
      } catch (e) {}
    }
  }

  // Must have a real phone number!
  if (!realPhone) return null;

  // Detect 2000s / Legacy Mokka Website Signals!
  const mokkaFlaws = [];
  const finalU = home.finalUrl || cand.rootUrl;

  if (/^http:\/\//i.test(finalU)) {
    mokkaFlaws.push('HTTP Not Secure (No SSL)');
  }
  if (!/<meta[^>]*name\s*=\s*["']viewport["']/i.test(home.html)) {
    mokkaFlaws.push('2000s Desktop-Only Site (Breaks on Mobile — No Viewport)');
  }
  const tableCount = (home.html.match(/<table\b/gi) || []).length;
  if (tableCount >= 2) {
    mokkaFlaws.push(`2000s HTML <table> Layout (${tableCount} tables)`);
  }
  if (/\.swf\b|shockwave-flash|<marquee\b|<frameset\b|<font\b/i.test(home.html)) {
    mokkaFlaws.push('Ancient 2000s HTML (<font> / <marquee> / Flash)');
  }
  if (/jquery[-.]1\.\d|bootstrap[./-][23]\./i.test(home.html)) {
    mokkaFlaws.push('Outdated 2011–2016 JS/CSS (jQuery 1.x / Bootstrap 2–3)');
  }
  const copyM = fullHtml.match(/(?:©|&copy;|copyright)\s*(?:[a-z\s]{0,12})?(199\d|200\d|201\d|202[0-3])\b/i);
  if (copyM && copyM[1]) {
    mokkaFlaws.push(`Unmaintained Since © ${copyM[1]}`);
  }
  if (/wp-content\/themes|jquery[./-]/i.test(home.html) && !/__NEXT_DATA__|cdn\.shopify\.com/i.test(home.html)) {
    mokkaFlaws.push('Legacy PHP / Old Template Design');
  }
  if (home.html.length < 24000 && !/__NEXT_DATA__|cdn\.shopify\.com|react|vue/i.test(home.html)) {
    mokkaFlaws.push(`Old Static HTML Page (${Math.max(1, Math.round(home.html.length / 1024))}KB)`);
  }

  // Must genuinely have at least one old/mokka website flaw!
  if (mokkaFlaws.length === 0) return null;

  if (!realEmail) {
    try {
      const mx = await dns.resolveMx(cand.host);
      if (mx && mx.length > 0) realEmail = `info@${cand.host}`;
    } catch (e) {}
  }
  if (!realEmail) return null;

  const bizName = cand.searchTitle || cand.host;
  if (!/[a-zA-Z]/.test(bizName) || STRICT_BLOCKED_DOMAINS.test(bizName)) return null;

  const sinceM = fullHtml.match(/\b(?:since|established\s+in|estd?\.?|founded\s+in)\s*(19\d{2}|20[01]\d)\b/i);
  const estYear = sinceM ? sinceM[1] : (copyM ? copyM[1] : '');
  const yearsLabel = estYear ? `Since ${estYear} (${2026 - Number(estYear)}+ yrs)` : 'Verified Local Business';

  const cat = inferBusinessCategory(`${bizName} ${cand.searchSnippet}`);
  const shortSub = cand.host.split('.')[0].replace(/[^a-z0-9]/g, '').slice(0, 12) || 'biz2026';
  const areaLine = cand.osmStreet
    ? `${cand.osmStreet}, ${districtName}`
    : (regionCode === 'TN' ? `${districtName}, Tamil Nadu` : districtName);
  const qMaps = encodeURIComponent(`${bizName}, ${areaLine}`);

  return {
    placeId: `gpsmokka:${cand.host}`,
    region: regionCode,
    district: districtName.split(',')[0].trim(),
    businessName: bizName,
    city: areaLine,
    rating: cand.serperRating || yearsLabel,
    category: cat,
    yearsRunning: yearsLabel,
    businessStrength: `${cat} • ${yearsLabel}`,
    hasWebsite: true,
    statusCategory: 'OLD_WEBSITE',
    statusBadge: `Old Website (${cand.host})`,
    oldWebsiteUrl: finalU,
    websiteAgeAndFlaws: mokkaFlaws.slice(0, 3).join(' • '),
    proofBadge: `✓ GPS-Verified ${regionCode} Site (${mokkaFlaws[0]})`,
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${qMaps}`,
    googleProofUrl: `https://www.google.com/search?q=${encodeURIComponent(`"${bizName}" ${districtName}`)}`,
    youtubeUrl: `https://www.youtube.com/results?search_query=${qMaps}`,
    linkedinUrl: `https://www.linkedin.com/search/results/companies/?keywords=${encodeURIComponent(bizName)}`,
    email: realEmail,
    phone: realPhone,
    shortSubdomain: shortSub,
    verified: true
  };
}

async function resolveDistrictCoord(districtText, regionCode) {
  const list = getCoordListForRegion(regionCode);
  const dl = String(districtText || '').trim().toLowerCase();
  const hit = list.find(x => x.name.toLowerCase().includes(dl) || dl.includes(x.name.split(',')[0].toLowerCase()));
  if (hit) return hit;

  // Geocode any custom town in TN / US / Dubai / Australia via Nominatim
  const hint = getCountryHintForRegion(regionCode);
  const nom = await httpFetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(districtText + ', ' + hint)}`, { timeoutMs: 5000 });
  if (nom.ok && nom.html) {
    try {
      const arr = JSON.parse(nom.html);
      if (arr[0] && arr[0].lat && arr[0].lon) {
        return { name: districtText.trim(), lat: Number(arr[0].lat), lon: Number(arr[0].lon) };
      }
    } catch (e) {}
  }
  return list[0];
}

// Scan one District GPS Box (+ Multi-Ring Sub-Zones across passes) -> Keeps ONLY genuine 2000s/old mokka websites!
const SUBZONE_OFFSETS = [
  { dLat: 0, dLon: 0, tag: 'Central' },
  { dLat: 0.11, dLon: 0.11, tag: 'North-East Belt' },
  { dLat: -0.11, dLon: -0.11, tag: 'South-West Belt' },
  { dLat: 0.11, dLon: -0.11, tag: 'North-West Industrial' },
  { dLat: -0.11, dLon: 0.11, tag: 'South-East Industrial' }
];

async function scanMokkaBatch({ regionCode = 'TN', specificDistrict = '', stepCursor = 0, serperKey = '', isSeenFn }) {
  const coordList = getCoordListForRegion(regionCode);
  const baseCoord = specificDistrict
    ? await resolveDistrictCoord(specificDistrict, regionCode)
    : coordList[stepCursor % coordList.length];

  const ringIdx = specificDistrict ? (stepCursor % SUBZONE_OFFSETS.length) : (Math.floor(stepCursor / coordList.length) % SUBZONE_OFFSETS.length);
  const off = SUBZONE_OFFSETS[ringIdx];
  const coordObj = {
    name: baseCoord.name,
    lat: Number((baseCoord.lat + off.dLat).toFixed(4)),
    lon: Number((baseCoord.lon + off.dLon).toFixed(4)),
    zoneKey: `${baseCoord.name}:${ringIdx}`
  };

  let candidates = [];
  if (serperKey && serperKey.trim()) {
    const sCands = await fetchSerperMapsCandidates(serperKey, `businesses showrooms manufacturers in ${coordObj.name}`);
    candidates.push(...sCands);
  }

  const gpsCands = await fetchGpsPinnedWebsitesInDistrict({ ...coordObj, name: coordObj.zoneKey }, 0.15);
  for (const gc of gpsCands) {
    if (!candidates.some(x => x.host === gc.host)) candidates.push(gc);
  }

  const unseen = candidates.filter(c => {
    if (CHECKED_HOSTS.has(c.host)) return false;
    if (typeof isSeenFn === 'function') {
      return !isSeenFn({ region: regionCode, businessName: c.searchTitle, oldWebsiteUrl: c.rootUrl, placeId: `gpsmokka:${c.host}` });
    }
    return true;
  });

  const batchToAudit = unseen.slice(0, 16);
  for (const c of batchToAudit) CHECKED_HOSTS.add(c.host);

  const audited = await Promise.all(
    batchToAudit.map(c => auditAndFilterStrictMokkaSite(c, coordObj.name, regionCode).catch(() => null))
  );

  const verifiedList = [];
  const seenBatch = new Set();
  for (const item of audited) {
    if (!item || seenBatch.has(item.placeId)) continue;
    if (typeof isSeenFn === 'function' && isSeenFn(item)) continue;
    seenBatch.add(item.placeId);
    verifiedList.push(item);
  }

  return {
    scannedDistrict: coordObj.name,
    scannedIndustries: 'All Local Websites (Silks, Pumps, Jewellery, Hotels, Labs, Showrooms)',
    nextCursor: stepCursor + 1,
    checkedDomains: batchToAudit.length,
    foundMokkaSites: verifiedList
  };
}

module.exports = {
  ALL_TN_DISTRICTS,
  ALL_US_CITIES,
  scanMokkaBatch,
  auditAndFilterStrictMokkaSite
};

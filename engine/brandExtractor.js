const http = require('http');
const https = require('https');
const path = require('path');
const { inspectWebsiteWithHeadlessChrome } = require('./headlessInspector');

const AUDITS_DIR = path.join(__dirname, '..', 'public', 'audits');

// In-memory cache for proxied binary images so real HTTP/hotlinked client photos load fast & never break
const IMAGE_CACHE = new Map();

function fetchBufferSafe(targetUrl, refererUrl = '', redirectDepth = 0, timeoutMs = 6500) {
  return new Promise((resolve) => {
    if (!targetUrl || !/^https?:\/\//i.test(targetUrl) || redirectDepth > 4) {
      return resolve({ ok: false, status: 0, buffer: Buffer.alloc(0), contentType: '', finalUrl: targetUrl || '' });
    }
    let parsed;
    try {
      parsed = new URL(targetUrl);
    } catch (e) {
      return resolve({ ok: false, status: 0, buffer: Buffer.alloc(0), contentType: '', finalUrl: targetUrl });
    }

    const client = parsed.protocol === 'https:' ? https : http;
    let done = false;
    const finish = (val) => {
      if (done) return;
      done = true;
      resolve(val);
    };

    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
      'Accept': '*/*'
    };
    if (refererUrl) headers['Referer'] = refererUrl;

    const req = client.get(
      {
        hostname: parsed.hostname,
        port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
        path: parsed.pathname + parsed.search,
        headers,
        rejectUnauthorized: false,
        timeout: timeoutMs
      },
      (res) => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
          res.resume();
          try {
            const nextUrl = new URL(res.headers.location, targetUrl).href;
            return fetchBufferSafe(nextUrl, refererUrl || targetUrl, redirectDepth + 1, timeoutMs).then(finish);
          } catch (e) {
            return finish({ ok: false, status: res.statusCode, buffer: Buffer.alloc(0), contentType: '', finalUrl: targetUrl });
          }
        }

        const chunks = [];
        let total = 0;
        res.on('data', (chunk) => {
          if (total < 3500000) {
            chunks.push(chunk);
            total += chunk.length;
          }
        });
        res.on('end', () => {
          finish({
            ok: res.statusCode >= 200 && res.statusCode < 400,
            status: res.statusCode || 200,
            buffer: Buffer.concat(chunks),
            contentType: res.headers['content-type'] || '',
            finalUrl: targetUrl
          });
        });
      }
    );

    req.on('timeout', () => {
      req.destroy();
      finish({ ok: false, status: 0, buffer: Buffer.alloc(0), contentType: '', finalUrl: targetUrl });
    });
    req.on('error', () => {
      finish({ ok: false, status: 0, buffer: Buffer.alloc(0), contentType: '', finalUrl: targetUrl });
    });
  });
}

async function proxyBusinessAsset(rawUrl, refererHint = '') {
  if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) return null;
  if (IMAGE_CACHE.has(rawUrl)) return IMAGE_CACHE.get(rawUrl);

  let originRef = refererHint;
  if (!originRef) {
    try {
      const u = new URL(rawUrl);
      originRef = `${u.protocol}//${u.host}/`;
    } catch (e) {}
  }

  let res = await fetchBufferSafe(rawUrl, originRef, 0, 7000);
  if ((!res.ok || res.buffer.length < 200) && rawUrl.startsWith('https://')) {
    res = await fetchBufferSafe(rawUrl.replace(/^https:\/\//i, 'http://'), originRef, 0, 7000);
  }
  if (!res.ok || res.buffer.length < 150) return null;

  let ct = res.contentType || '';
  if (!ct.startsWith('image/')) {
    if (/\.svg(\?|$)/i.test(rawUrl)) ct = 'image/svg+xml';
    else if (/\.png(\?|$)/i.test(rawUrl)) ct = 'image/png';
    else if (/\.webp(\?|$)/i.test(rawUrl)) ct = 'image/webp';
    else ct = 'image/jpeg';
  }

  const entry = { buffer: res.buffer, contentType: ct };
  if (IMAGE_CACHE.size > 400) {
    const firstKey = IMAGE_CACHE.keys().next().value;
    IMAGE_CACHE.delete(firstKey);
  }
  IMAGE_CACHE.set(rawUrl, entry);
  return entry;
}

// UI-46: Binary Image Header Inspector (PNG / JPEG / WebP) to block sliced text fragments ("hna"), tiny badges & extreme banner strips!
function getImageDimensions(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 30) return { width: 0, height: 0 };
  try {
    // 1. PNG: 89 50 4E 47 0D 0A 1A 0A + IHDR at byte 16..23
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }
    // 2. WebP: RIFF....WEBP
    if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
      const chunk = buf.toString('ascii', 12, 16);
      if (chunk === 'VP8 ' && buf.length >= 30) {
        return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
      }
      if (chunk === 'VP8L' && buf.length >= 25) {
        const b = buf.readUInt32LE(21);
        return { width: (b & 0x3fff) + 1, height: ((b >>> 14) & 0x3fff) + 1 };
      }
      if (chunk === 'VP8X' && buf.length >= 30) {
        return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
      }
    }
    // 3. JPEG: FF D8 ... SOF markers (FF C0..CF except C4, C8, CC)
    if (buf[0] === 0xff && buf[1] === 0xd8) {
      let offset = 2;
      while (offset + 9 < buf.length) {
        if (buf[offset] !== 0xff) { offset++; continue; }
        let marker = buf[offset + 1];
        while (marker === 0xff && offset + 2 < buf.length) {
          offset++;
          marker = buf[offset + 1];
        }
        if (marker === 0xd9 || marker === 0xda) break;
        if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
          return {
            height: buf.readUInt16BE(offset + 5),
            width: buf.readUInt16BE(offset + 7)
          };
        }
        if (offset + 4 >= buf.length) break;
        const segLen = buf.readUInt16BE(offset + 2);
        if (segLen < 2) break;
        offset += 2 + segLen;
      }
    }
  } catch (e) {}
  return { width: 0, height: 0 };
}

function isQualityProductOrShowcaseBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 9500) return false;
  const { width, height } = getImageDimensions(buf);
  if (width > 0 && height > 0) {
    if (width < 240 || height < 180) return false;
    const ratio = width / height;
    if (ratio > 2.65 || ratio < 0.42) return false;
    const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47;
    if (isPng && width * height >= 350000 && (buf.length / (width * height)) < 0.075) return false;
  }
  return true;
}

function extractFullAddressFromHtml(html) {
  if (!html) return '';
  // 1. Check JSON-LD PostalAddress
  const ldRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let lm;
  while ((lm = ldRegex.exec(html)) !== null) {
    try {
      const rawJson = lm[1].trim();
      const streetM = rawJson.match(/"streetAddress"\s*:\s*"([^"]{6,140})"/i);
      const locM = rawJson.match(/"addressLocality"\s*:\s*"([^"]{2,60})"/i);
      const regM = rawJson.match(/"addressRegion"\s*:\s*"([^"]{2,50})"/i);
      const pinM = rawJson.match(/"postalCode"\s*:\s*"([0-9A-Za-z\s-]{4,12})"/i);
      if (streetM) {
        const parts = [streetM[1], locM ? locM[1] : '', regM ? regM[1] : '', pinM ? pinM[1] : '']
          .map((x) => cleanText(x))
          .filter(Boolean);
        const joined = parts.join(', ').replace(/,\s*,/g, ', ').trim();
        if (joined.length >= 16 && joined.length <= 185) return joined;
      }
    } catch (e) {}
  }

  // 2. Check <address>...</address> tags
  const addrTagRegex = /<address\b[^>]*>([\s\S]{15,450}?)<\/address>/gi;
  let am;
  while ((am = addrTagRegex.exec(html)) !== null) {
    const cleaned = cleanText(am[1]).replace(/\s*(?:phone|tel|mobile|email|e-mail)\s*[:\-].*$/i, '').trim();
    if (cleaned.length >= 16 && cleaned.length <= 185 && /\d/.test(cleaned)) {
      return cleaned;
    }
  }

  // 3. Scan cleaned text lines/blocks for Indian 6-digit PIN or street + ZIP patterns
  const blocks = String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .split(/<\/(?:p|div|li|td|span|br)>/i);
  for (const blk of blocks) {
    const txt = cleanText(blk);
    if (txt.length < 18 || txt.length > 200) continue;
    if (/cookie|privacy|copyright|all rights|powered by/i.test(txt)) continue;
    const hasStreetWord = /\b(no\.?\s*\d+|door\s*no|plot\s*no|street|st\.|road|rd\.|salai|nagar|puram|colony|avenue|ave|blvd|suite|floor|cross|layout|bazar|bazaar|junction)\b/i.test(txt);
    const hasPin = /\b\d{6}\b|\b[A-Z]{2}\s+\d{5}\b/.test(txt);
    if (hasStreetWord && hasPin) {
      return txt.replace(/^(?:address|registered office|corporate office|head office|location|reach us)\s*[:\-–]\s*/i, '').trim();
    }
  }
  return '';
}

const BROWSER_ERROR_TITLE_RE = /(?:this site can['’]?t be reached|404|403\s*forbidden|access denied|page not found|attention required|just a moment|checking your browser|before accessing|verify you are human|verifying your|please wait|one more step|enable cookies|enable javascript|ddos protection|ray id|cloudflare|under construction|coming soon|domain for sale|parked|server error|privacy error|err_|connection timed out|dns_probe|bad gateway|service unavailable)/i;

function isBrowserErrorTitleOrHeading(str) {
  return BROWSER_ERROR_TITLE_RE.test(String(str || '').trim());
}

function cleanText(str) {
  return String(str || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&ndash;|&mdash;/gi, '–')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveAbsUrl(raw, baseUrl) {
  if (!raw) return '';
  const trimmed = String(raw).trim().replace(/^['"]|['"]$/g, '');
  if (!trimmed || /^data:|^javascript:|^mailto:|^tel:|^#/i.test(trimmed)) return '';
  try {
    return new URL(trimmed, baseUrl).href;
  } catch (e) {
    return '';
  }
}

function extractLogoCandidatesFromHtml(html, baseUrl) {
  const candidates = [];
  const add = (u, score) => {
    const abs = resolveAbsUrl(u, baseUrl);
    if (!abs) return;
    if (/(facebook|twitter|instagram|whatsapp|linkedin|youtube|tripadvisor|make\s*my\s*trip|justdial|spacer|blank|pixel)/i.test(abs)) return;
    if (!candidates.some(c => c.url === abs)) {
      candidates.push({ url: abs, score });
    }
  };

  // 1. <img> tags where src, alt, class, or id mentions "logo" or "brand"
  const imgTagRegex = /<img\b[^>]*>/gi;
  let m;
  while ((m = imgTagRegex.exec(html)) !== null) {
    const tag = m[0];
    const srcM = tag.match(/\b(?:src|data-src|data-lazy-src)\s*=\s*["']([^"']+)["']/i);
    if (!srcM) continue;
    const src = srcM[1];
    const hasLogoWord = /\b(logo|brand|header-logo|navbar-brand|site-logo)\b/i.test(tag) || /logo/i.test(src);
    if (hasLogoWord) {
      add(src, 100);
    }
  }

  // 2. First <img> inside <header> or <nav> or class="...logo..." container
  const headerBlockMatch = html.match(/<(?:header|nav)\b[\s\S]{0,4500}?<\/(?:header|nav)>/i);
  if (headerBlockMatch) {
    const firstImg = headerBlockMatch[0].match(/<img\b[^>]*\b(?:src|data-src)\s*=\s*["']([^"']+)["']/i);
    if (firstImg) add(firstImg[1], 85);
  }

  const logoDivMatch = html.match(/<(?:div|a|span)[^>]*(?:id|class)\s*=\s*["'][^"']*logo[^"']*["'][^>]*>[\s\S]{0,1200}?<img\b[^>]*\b(?:src|data-src)\s*=\s*["']([^"']+)["']/i);
  if (logoDivMatch) add(logoDivMatch[1], 95);

  // 3. Apple touch icon / high-res icon / og:image fallback
  const iconRegex = /<link\b[^>]*rel\s*=\s*["'](?:apple-touch-icon|icon|shortcut icon)["'][^>]*href\s*=\s*["']([^"']+)["']/gi;
  let im;
  while ((im = iconRegex.exec(html)) !== null) {
    add(im[1], 50);
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates.map(c => c.url);
}

function cleanScrapedCardTitle(raw = '') {
  const s = cleanText(raw).replace(/[:|–—]+$/g, '').trim();
  if (s.length < 4 || s.length > 52) return '';
  if (/\b(?:call\s+the|order\s+online|contact\s+us|best\s+.+\s+in|click\s+here|read\s+more|learn\s+more|view\s+all|shop\s+now|buy\s+now|book\s+now|get\s+started|sign\s+up|log\s+in|follow\s+us|subscribe)\b/i.test(s)) return '';
  if (/^(?:home|about|about\s+us|services?|menu|gallery|contact|products?|special\s*offer|live\s+rendered|slider|untitled)$/i.test(s)) return '';
  if (/@|https?:\/\/|www\.|\d{5,}/i.test(s)) return '';
  return s;
}

function extractPhotoCandidatesFromHtml(html, baseUrl, logoUrls = []) {
  const logoSet = new Set(logoUrls);
  const found = [];
  const addPhoto = (rawUrl, altText = '') => {
    const abs = resolveAbsUrl(rawUrl, baseUrl);
    if (!abs || logoSet.has(abs)) return;
    if (/(logo|favicon|icon|sprite|spacer|blank|pixel|loader|spinner|arrow|btn|button|badge|flag|star|rating|facebook|twitter|instagram|whatsapp|linkedin|youtube|map-pin|captcha|slice|wordmark|text-img|divider|ribbon|payment|upi|fssai|visa|mastercard|wikimedia|wikipedia|nasa\.gov|hubble|galaxy|nebula|anniversary|sedoparking|hugedomains|godaddy|qrcode|qr-code|barcode|ssl-seal|trustpilot|google-review|collage|screen[-_]?shot|mockup|wireframe|template[-_]?preview|webpage|landing[-_]?page|hero[-_]?collage|\.svg(\?|$)|\.ico(\?|$)|\.gif(\?|$))/i.test(abs + ' ' + altText)) {
      return;
    }
    const safeAlt = /live rendered|slider|click here|order online|call the|contact us/i.test(altText) ? '' : cleanText(altText).slice(0, 80);
    if (!found.some(p => p.url === abs)) {
      found.push({ url: abs, alt: safeAlt });
    }
  };

  // og:image
  const ogM = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
  if (ogM) addPhoto(ogM[1], '');

  // All <img> tags (src, data-src, data-lazy, data-original)
  const imgRegex = /<img\b[^>]*>/gi;
  let m;
  while ((m = imgRegex.exec(html)) !== null && found.length < 36) {
    const tag = m[0];
    // Skip tiny explicit dimensions like width="16" or height="20"
    const wM = tag.match(/\bwidth\s*=\s*["']?(\d+)/i);
    const hM = tag.match(/\bheight\s*=\s*["']?(\d+)/i);
    if ((wM && Number(wM[1]) > 0 && Number(wM[1]) < 90) || (hM && Number(hM[1]) > 0 && Number(hM[1]) < 70)) {
      continue;
    }
    const altM = tag.match(/\balt\s*=\s*["']([^"']*)["']/i);
    const srcAttrs = ['data-src', 'data-lazy-src', 'data-original', 'src'];
    for (const attr of srcAttrs) {
      const sm = tag.match(new RegExp(`\\b${attr}\\s*=\\s*["']([^"']+)["']`, 'i'));
      if (sm && sm[1] && !/^data:/i.test(sm[1])) {
        addPhoto(sm[1], altM ? altM[1] : '');
        break;
      }
    }
  }

  // Inline CSS background-image: url(...) for sliders/banners!
  const bgRegex = /background(?:-image)?\s*:\s*[^;{}]*url\(\s*['"]?([^'")]+)['"]?\s*\)/gi;
  let bm;
  while ((bm = bgRegex.exec(html)) !== null && found.length < 40) {
    addPhoto(bm[1], '');
  }

  return found;
}

function extractMediaVideosFromHtml(html = '', baseUrl = '') {
  if (!html) return [];
  const videos = [];
  const seen = new Set();
  const pushVid = (v) => {
    if (!v || !v.embedUrl) return;
    const dedupKey = v.id ? `${v.kind}:${v.id}` : v.embedUrl;
    if (seen.has(dedupKey)) {
      // Upgrade title if later occurrence has a descriptive title instead of generic
      const existing = videos.find((x) => (x.id ? `${x.kind}:${x.id}` : x.embedUrl) === dedupKey);
      if (existing && /Brand Commercial/i.test(existing.title) && v.title && !/Brand Commercial/i.test(v.title)) {
        existing.title = v.title;
      }
      return;
    }
    seen.add(dedupKey);
    videos.push(v);
  };

  // 1. Direct HTML5 MP4 / WebM hero or showcase videos
  const mp4Re = /(?:src|data-src|data-videourl)\s*=\s*["']([^"']+\.(?:mp4|webm|mov)(?:\?[^"']*)?)["']/gi;
  let m;
  while ((m = mp4Re.exec(html)) !== null && videos.length < 6) {
    const abs = resolveAbsUrl(m[1], baseUrl);
    if (abs) pushVid({ kind: 'mp4', embedUrl: abs, rawUrl: abs, title: 'Brand Showcase Film' });
  }

  // 2. YouTube iframe embeds & watch links
  const ytRe = /(?:youtube\.com\/embed\/|youtube-nocookie\.com\/embed\/|youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,16})/gi;
  let ym;
  while ((ym = ytRe.exec(html)) !== null && videos.length < 8) {
    const ytId = ym[1];
    if (!ytId) continue;
    // Extract title attribute strictly from this enclosing tag (<iframe ...> / <a ...>)
    const tagStart = html.lastIndexOf('<', ym.index);
    const tagEnd = html.indexOf('>', ym.index);
    const tagSlice = (tagStart !== -1 && tagEnd !== -1 && (ym.index - tagStart) < 350 && (tagEnd - ym.index) < 350)
      ? html.slice(tagStart, tagEnd + 1)
      : '';
    const tM = tagSlice.match(/\btitle\s*=\s*["']([^"']{3,80})["']/i);
    const rawTitle = tM ? cleanText(tM[1]) : '';
    const isGeneric = !rawTitle || /^(youtube|youtube video player|vimeo|vimeo video|video|embed|play)$/i.test(rawTitle);
    const titleClean = isGeneric ? 'Brand Commercial Film' : rawTitle;
    pushVid({
      kind: 'youtube',
      id: ytId,
      embedUrl: `https://www.youtube.com/embed/${ytId}`,
      watchUrl: `https://www.youtube.com/watch?v=${ytId}`,
      thumbUrl: `https://img.youtube.com/vi/${ytId}/sddefault.jpg`,
      title: titleClean
    });
  }

  return videos.slice(0, 6);
}

function extractInternalSubpages(html, baseUrl) {
  let baseHost = '';
  try { baseHost = new URL(baseUrl).hostname.replace(/^www\./i, '').toLowerCase(); } catch (e) { return []; }

  const links = [];
  const aRegex = /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = aRegex.exec(html)) !== null) {
    const abs = resolveAbsUrl(m[1], baseUrl);
    if (!abs) continue;
    let u;
    try { u = new URL(abs); } catch (e) { continue; }
    if (u.hostname.replace(/^www\./i, '').toLowerCase() !== baseHost) continue;
    if (/\.(pdf|jpg|jpeg|png|zip|doc|mp4)(\?|$)/i.test(u.pathname)) continue;
    if (u.href.replace(/\/$/, '') === baseUrl.replace(/\/$/, '')) continue;

    const label = cleanText(m[2]).slice(0, 36);
    const isContactPage = /(contact|reach|enquir|connect|support)/i.test(u.pathname + ' ' + label);
    const priority = isContactPage ? 9 : (/(room|suite|gallery|photo|product|collection|jewel|service|department|doctor|facilit|banquet|dining|restaurant|about)/i.test(u.pathname + ' ' + label) ? 2 : 1);
    if (!links.some(l => l.url === u.href)) {
      links.push({ url: u.href, label, priority });
    }
  }

  // Also detect JS/meta redirects like window.location="/RFH/index.html" (e.g. Rathna Fan House!)
  const jsRedir = html.match(/(?:window\.location(?:\.href)?\s*=\s*|http-equiv=["']refresh["'][^>]*url=)[\s"']*([^"'\s>;]+)/i);
  if (jsRedir && jsRedir[1]) {
    const rAbs = resolveAbsUrl(jsRedir[1], baseUrl);
    if (rAbs && !links.some(l => l.url === rAbs)) {
      links.unshift({ url: rAbs, label: 'Main Portal', priority: 10 });
    }
  }

  links.sort((a, b) => b.priority - a.priority);
  return links;
}

function extractParagraphsAndSections(html) {
  const paragraphs = [];
  const pRegex = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  let pm;
  while ((pm = pRegex.exec(html)) !== null && paragraphs.length < 10) {
    const txt = cleanText(pm[1]);
    if (
      txt.length >= 55 &&
      txt.length <= 420 &&
      !/cookie|privacy policy|all rights reserved|copyright|designed by|powered by|javascript/i.test(txt) &&
      !isBrowserErrorTitleOrHeading(txt) &&
      !paragraphs.includes(txt)
    ) {
      paragraphs.push(txt);
    }
  }

  const headings = [];
  const hRegex = /<h[1-4]\b[^>]*>([\s\S]*?)<\/h[1-4]>/gi;
  let hm;
  while ((hm = hRegex.exec(html)) !== null && headings.length < 14) {
    const txt = cleanText(hm[1]);
    if (
      txt.length >= 3 &&
      txt.length <= 75 &&
      !/^(home|menu|welcome|links|quick links|contact us)$/i.test(txt) &&
      !isBrowserErrorTitleOrHeading(txt) &&
      !headings.includes(txt)
    ) {
      headings.push(txt);
    }
  }

  return { paragraphs, headings };
}

// Deep Multi-Page + Headless Chrome Real Brand Data Collector (Logo + JS Slider Photos + Before Screenshots + PageSpeed + Offerings)
async function collectFullBrandData(lead, { hostingerIp, baseDomain, useHeadless = true } = {}) {
  const hasRealUrl = lead.hasWebsite && /^https?:\/\//i.test(lead.oldWebsiteUrl || '');
  let homeRes = { ok: false, status: 0, buffer: Buffer.alloc(0), finalUrl: lead.oldWebsiteUrl || '' };
  const startMs = Date.now();

  const slugSafe = String(lead.shortSubdomain || lead.slug || lead.id || 'site').toLowerCase().replace(/[^a-z0-9_-]/g, '');
  const headlessPromise = (hasRealUrl && useHeadless)
    ? inspectWebsiteWithHeadlessChrome(lead.oldWebsiteUrl, slugSafe, AUDITS_DIR).catch(() => null)
    : Promise.resolve(null);

  if (hasRealUrl) {
    homeRes = await fetchBufferSafe(lead.oldWebsiteUrl, '', 0, 6500);
    if ((!homeRes.ok || homeRes.buffer.length < 100) && lead.oldWebsiteUrl.startsWith('https://')) {
      homeRes = await fetchBufferSafe(lead.oldWebsiteUrl.replace(/^https:\/\//i, 'http://'), '', 0, 6500);
    }
  }

  const baseUrl = homeRes.finalUrl || lead.oldWebsiteUrl || '';
  let homeHtml = homeRes.buffer.toString('utf8');

  // Discover internal subpages (About, Gallery, Rooms/Products/Services, JS redirects)
  const subpages = homeHtml ? extractInternalSubpages(homeHtml, baseUrl) : [];
  const pagesToCrawl = subpages.slice(0, 4);

  const [subResults, headlessData] = await Promise.all([
    Promise.all(
      pagesToCrawl.map(sp => fetchBufferSafe(sp.url, baseUrl, 0, 5000).catch(() => ({ ok: false, buffer: Buffer.alloc(0), finalUrl: sp.url })))
    ),
    headlessPromise
  ]);

  // Combine HTML across homepage + top inner pages for deep extraction!
  const allPages = [{ url: baseUrl, label: 'Home', html: homeHtml }];
  subResults.forEach((sr, idx) => {
    if (sr && sr.ok && sr.buffer.length > 200) {
      allPages.push({ url: sr.finalUrl || pagesToCrawl[idx].url, label: pagesToCrawl[idx].label, html: sr.buffer.toString('utf8') });
    }
  });

  const combinedHtml = allPages.map(p => p.html).join('\n');

  // 1. Extract & Verify Real Logo (Headless Chrome top-rendered logo FIRST, then HTML logo candidates!)
  const logoCandidates = [];
  if (headlessData && headlessData.logoUrl) {
    logoCandidates.push(headlessData.logoUrl);
  }
  for (const pg of allPages) {
    for (const u of extractLogoCandidatesFromHtml(pg.html, pg.url)) {
      if (!logoCandidates.includes(u)) logoCandidates.push(u);
    }
  }

  let verifiedLogoRawUrl = '';
  const bizLowerCheck = String(lead.businessName || '').toLowerCase();
  for (const candUrl of logoCandidates.slice(0, 6)) {
    // Reject mismatched cross-brand logos or parked-domain icons
    if (/pickle|sedoparking|hugedomains|godaddy|hubble|nasa/i.test(decodeURIComponent(candUrl)) && !/pickle/i.test(bizLowerCheck)) continue;
    const asset = await proxyBusinessAsset(candUrl, baseUrl);
    if (asset && asset.buffer && asset.buffer.length >= 250) {
      const headTxt = asset.buffer.slice(0, 200).toString('utf8');
      if (/^\s*<(?:!doctype|html)\b/i.test(headTxt)) continue;
      verifiedLogoRawUrl = candUrl;
      break;
    }
  }

  // 2. Extract & Verify Real Business Photos across Headless JS Sliders/CSS Banners + Homepage + Gallery/Rooms/Products pages!
  const rawPhotoCandidates = [];
  if (headlessData && Array.isArray(headlessData.photos)) {
    for (const hp of headlessData.photos) {
      if (hp.url && hp.url !== verifiedLogoRawUrl && !/collage|screenshot|screen[-_]?shot|mockup/i.test(hp.url) && !rawPhotoCandidates.some(x => x.url === hp.url)) {
        const cleanAlt = /live rendered|slider|untitled/i.test(hp.alt || '') ? '' : cleanText(hp.alt || '');
        rawPhotoCandidates.push({ url: hp.url, alt: cleanAlt, pageLabel: '' });
      }
    }
  }
  for (const pg of allPages) {
    for (const ph of extractPhotoCandidatesFromHtml(pg.html, pg.url, logoCandidates)) {
      if (!rawPhotoCandidates.some(x => x.url === ph.url)) {
        rawPhotoCandidates.push({ ...ph, pageLabel: pg.label });
      }
    }
  }

  // Validate top 24 candidate photos in parallel using UI-46 Binary Dimension & Aspect-Ratio Gate (>= 9.5 KB, >= 240x180, non-strip!)
  const verifiedPhotos = [];
  const checkBatch = rawPhotoCandidates.slice(0, 24);
  const photoChecks = await Promise.all(
    checkBatch.map(async (item) => {
      const asset = await proxyBusinessAsset(item.url, baseUrl);
      if (asset && isQualityProductOrShowcaseBuffer(asset.buffer)) {
        const dims = getImageDimensions(asset.buffer);
        return {
          rawUrl: item.url,
          proxyUrl: `/api/asset-proxy?url=${encodeURIComponent(item.url)}`,
          alt: item.alt || item.pageLabel || '',
          bytes: asset.buffer.length,
          width: dims.width,
          height: dims.height
        };
      }
      return null;
    })
  );
  for (const vp of photoChecks) {
    if (vp && verifiedPhotos.length < 14) verifiedPhotos.push(vp);
  }

  // Sort largest / highest-quality real photos first for Hero Banner!
  verifiedPhotos.sort((a, b) => b.bytes - a.bytes);

  // 3. Extract Real Text, Headings, Videos, Structured Cards, Nav Items, Emails, Phones & Social Proof
  const mediaVideos = [];
  for (const pg of allPages) {
    for (const v of extractMediaVideosFromHtml(pg.html, pg.url || baseUrl)) {
      if (!mediaVideos.some(x => x.embedUrl === v.embedUrl) && mediaVideos.length < 4) {
        mediaVideos.push(v);
      }
    }
  }
  const heroVideoUrl = (mediaVideos.find(v => v.kind === 'mp4')?.embedUrl) || (mediaVideos[0]?.embedUrl) || '';

  const allParagraphs = [...(headlessData?.paragraphs || [])].filter(p => !isBrowserErrorTitleOrHeading(p));
  const allHeadings = [...(headlessData?.headings || [])].filter(h => !isBrowserErrorTitleOrHeading(h));
  for (const pg of allPages) {
    const { paragraphs, headings } = extractParagraphsAndSections(pg.html);
    for (const p of paragraphs) if (!allParagraphs.includes(p)) allParagraphs.push(p);
    for (const h of headings) if (!allHeadings.includes(h)) allHeadings.push(h);
  }

  const structuredCards = (headlessData?.structuredCards || [])
    .map(c => ({
      title: cleanScrapedCardTitle(c?.title || ''),
      desc: cleanText(c?.desc || ''),
      proxyImg: c?.img ? `/api/asset-proxy?url=${encodeURIComponent(c.img)}` : ''
    }))
    .filter(c => c.title && !/call the|order online|contact us/i.test(c.desc));

  const titleMatch = combinedHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const metaDescMatch =
    combinedHtml.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) ||
    combinedHtml.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']description["']/i);

  const ogSiteM = combinedHtml.match(/<meta[^>]*property=["']og:site_name["'][^>]*content=["']([^"']{3,60})["']/i);
  const ogSiteName = ogSiteM ? cleanText(ogSiteM[1]) : '';
  if (ogSiteName && lead.businessName && !/\s/.test(lead.businessName.trim()) && ogSiteName.toLowerCase().includes(lead.businessName.trim().toLowerCase())) {
    lead.businessName = ogSiteName;
  }

  const rawPageTitle = headlessData?.title || (titleMatch ? cleanText(titleMatch[1]).slice(0, 100) : lead.businessName);
  const pageTitle = (rawPageTitle && !isBrowserErrorTitleOrHeading(rawPageTitle)) ? rawPageTitle : lead.businessName;
  const rawMetaDesc = metaDescMatch ? cleanText(metaDescMatch[1]).slice(0, 260) : '';
  const metaDescription = (rawMetaDesc && !isBrowserErrorTitleOrHeading(rawMetaDesc))
    ? rawMetaDesc
    : (allParagraphs[0] || `${lead.businessName} — ${lead.category} in ${lead.city}.`);

  const navItems = subpages
    .map(s => s.label)
    .filter(l => l && l.length >= 3 && l.length <= 26 && !/^(home|click|more|read more|index)$/i.test(l))
    .slice(0, 6);

  // Extract real emails (prioritizing explicit mailto: links first, then page emails) & social links from site
  const mailtoMatches = [];
  const mailtoRe = /href\s*=\s*["']mailto:([^"'?&\s>]+)/gi;
  let mm;
  while ((mm = mailtoRe.exec(combinedHtml)) !== null) {
    const em = decodeURIComponent(mm[1] || '').trim();
    if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(em)) mailtoMatches.push(em);
  }
  const regexEmails = (combinedHtml.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []);
  const rawEmailMatches = [...mailtoMatches, ...regexEmails].filter(
    e => !/(example|sentry|wixpress|schema|w3\.org|cloudflare|wordpress|yoursite|yourdomain|\.png|\.jpg|\.webp|\.gif|\.svg|\.css|\.js)/i.test(e)
  );
  const seenEmails = new Set();
  const emailMatches = [];
  for (const em of rawEmailMatches) {
    const low = String(em || '').trim().toLowerCase();
    if (low && !seenEmails.has(low)) {
      seenEmails.add(low);
      emailMatches.push(String(em).trim());
    }
  }
  if (emailMatches.length) {
    lead.collectedEmails = emailMatches.slice(0, 4);
  }
  if (emailMatches[0]) {
    lead.ownerEmail = emailMatches[0];
    if (!lead.customEmailProvided && (!lead.email || /^(info|contact)@/.test(lead.email))) {
      lead.email = emailMatches[0];
    }
  } else if (!lead.ownerEmail && lead.email) {
    lead.ownerEmail = lead.email;
  }
  const primaryLow = String(lead.ownerEmail || lead.email || '').trim().toLowerCase();
  const secondScraped = emailMatches.find(e => e.toLowerCase() !== primaryLow)
    || (lead.email && String(lead.email).trim().toLowerCase() !== primaryLow ? String(lead.email).trim() : '');
  if (secondScraped) {
    lead.secondaryEmail = secondScraped;
  }

  // UI-46: Extract Full Official Street Address + PIN/ZIP, City Locality, Social Links & Real Phone from the client's real website!
  const extractedAddress = extractFullAddressFromHtml(combinedHtml);
  if (extractedAddress) {
    lead.fullAddress = extractedAddress;
    if (/^(united\s*states|tamil\s*nadu,\s*india|australia|dubai,\s*uae)$/i.test(String(lead.city || '').trim())) {
      lead.city = extractedAddress;
    }
  } else if (/^(united\s*states|tamil\s*nadu,\s*india|australia)$/i.test(String(lead.city || '').trim())) {
    const cityFromTitle = String(pageTitle + ' ' + metaDescription).match(/\b(Austin|Dallas|Houston|Chicago|Miami|Atlanta|Phoenix|Denver|Seattle|Boston|Chennai|Coimbatore|Madurai|Trichy|Tiruchirappalli|Salem|Kanchipuram|Tirunelveli|Erode|Tiruppur|Vellore|Thanjavur|Sydney|Melbourne|Brisbane|Perth|Dubai|Sharjah|Abu\s*Dhabi)\b/i);
    if (cityFromTitle) {
      const cName = cityFromTitle[1];
      lead.city = lead.region === 'US' && /austin|dallas|houston/i.test(cName) ? `${cName}, TX` : cName;
    }
  }

  const telMatch = combinedHtml.match(/href\s*=\s*["']tel:([+\d\s().-]{8,22})["']/i);
  let extractedPhone = telMatch ? cleanText(telMatch[1]) : '';
  if (!extractedPhone) {
    const plainTextForPhone = cleanText(combinedHtml);
    const bodyPhoneM = lead.region === 'US'
      ? plainTextForPhone.match(/(?:\+1[\s.-]?)?\([2-9]\d{2}\)[\s.-]?\d{3}[\s.-]\d{4}|\b[2-9]\d{2}-\d{3}-\d{4}\b/)
      : plainTextForPhone.match(/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}|\b0\d{2,4}[\s-]?\d{6,8}\b|\+971[\s-]?\d[\s-]?\d{3}[\s-]?\d{4}|\+61[\s-]?\d[\s-]?\d{4}[\s-]?\d{4}/);
    if (bodyPhoneM) extractedPhone = bodyPhoneM[0].trim();
  }
  const isFakeDefaultPhone = /555-0100|98400\s*00000|300\s*0000|9000\s*0000|0000/.test(String(lead.phone || ''));
  if (extractedPhone && (!lead.phone || isFakeDefaultPhone)) {
    lead.phone = extractedPhone;
  }

  const igMatch = combinedHtml.match(/https?:\/\/(?:www\.)?instagram\.com\/[A-Za-z0-9_.-]{3,40}\/?/i);
  const fbMatch = combinedHtml.match(/https?:\/\/(?:www\.)?facebook\.com\/(?!sharer|share|dialog)[A-Za-z0-9_.-]{3,50}\/?/i);
  if (igMatch && igMatch[0]) lead.instagramUrl = igMatch[0];
  if (fbMatch && fbMatch[0]) lead.facebookUrl = fbMatch[0];

  const ytMatch = combinedHtml.match(/https?:\/\/(?:www\.)?(?:youtube\.com\/(?:@|channel\/|c\/|user\/)[^\s"'<>]+|youtu\.be\/[^\s"'<>]+)/i);
  const liMatch = combinedHtml.match(/https?:\/\/(?:www\.)?linkedin\.com\/(?:company|in)\/[^\s"'<>]+/i);
  if (ytMatch && ytMatch[0]) lead.youtubeUrl = ytMatch[0];
  if (liMatch && liMatch[0]) lead.linkedinUrl = liMatch[0];

  // Technical Audit of Old Website (+ Headless Mobile Overflow & PageSpeed Score!)
  const hasViewportMeta = /<meta[^>]*name=["']viewport["']/i.test(homeHtml);
  const usesHttps = /^https:\/\//i.test(headlessData?.finalUrl || baseUrl);
  const hasLegacyTables = (homeHtml.match(/<table/gi) || []).length >= 2;
  const hasOldJquery = /jquery[-.]1\./i.test(combinedHtml) || /\.swf|<marquee|<font\b/i.test(combinedHtml);
  const mobileOverflowPx = headlessData?.mobileOverflowPx || 0;

  const detectedFlaws = [];
  if (!hasRealUrl) {
    detectedFlaws.push('No official website exists — 100% of online visitors cannot view offerings or contact online');
  } else {
    if (!usesHttps) detectedFlaws.push('Insecure HTTP site ("Not Secure" warning in Chrome)');
    if (!hasViewportMeta) detectedFlaws.push('Not mobile-responsive on smartphones (missing viewport meta)');
    if (mobileOverflowPx > 20) detectedFlaws.push(`Horizontal mobile breakage (+${mobileOverflowPx}px overflow on iPhone screen)`);
    if (hasLegacyTables) detectedFlaws.push('Outdated 2000s HTML <table> layout');
    if (hasOldJquery) detectedFlaws.push('Legacy jQuery 1.x / <font> / <marquee> code slowing load & breaking mobile UI');
    if (headlessData?.mobileSpeedScore && headlessData.mobileSpeedScore < 65) {
      detectedFlaws.push(`Low Mobile Speed Score: ${headlessData.mobileSpeedScore}/100 (Loads in ${headlessData.measuredLoadSec})`);
    }
    if (detectedFlaws.length === 0) {
      detectedFlaws.push('Outdated visual presentation — needs clean 2026 responsive layout using their real brand assets');
    }
  }

  const logoProxyUrl = verifiedLogoRawUrl ? `/api/asset-proxy?url=${encodeURIComponent(verifiedLogoRawUrl)}` : '';

  lead.auditedDone = true;
  lead.liveAuditData = {
    fetchedLive: !!(homeRes.ok || headlessData?.inspectedByHeadless),
    inspectedByHeadless: !!headlessData?.inspectedByHeadless,
    pagesCrawled: allPages.length,
    crawledUrls: allPages.map(p => p.url),
    httpStatus: homeRes.status || (hasRealUrl ? 'Checked' : 'No Website'),
    finalUrl: headlessData?.finalUrl || baseUrl,
    responseTimeMs: Date.now() - startMs,
    measuredLoadSec: headlessData?.measuredLoadSec || `${((Date.now() - startMs) / 1000).toFixed(1)}s`,
    mobileSpeedScore: headlessData?.mobileSpeedScore || (hasRealUrl ? (usesHttps && hasViewportMeta ? 54 : 31) : 0),
    seoScore: headlessData?.seoScore || (hasViewportMeta ? 62 : 38),
    scoreSource: headlessData?.scoreSource || 'Live Technical Audit',
    mobileOverflowPx,
    beforeDesktopScreenshot: headlessData?.beforeDesktopScreenshot || '',
    beforeMobileScreenshot: headlessData?.beforeMobileScreenshot || '',
    brandHex: headlessData?.brandHex || '',
    waLink: headlessData?.waLink || '',
    structuredCards,
    pageSizeKb: combinedHtml ? Math.max(1, Math.round(combinedHtml.length / 1024)) : 0,
    usesHttps,
    hasViewportMeta,
    logoRawUrl: verifiedLogoRawUrl,
    logoProxyUrl,
    heroVideoUrl,
    mediaVideos,
    realPhotos: verifiedPhotos,
    extractedImages: verifiedPhotos.map(p => p.proxyUrl),
    aboutParagraphs: allParagraphs.slice(0, 5),
    extractedHeadings: allHeadings.slice(0, 12),
    extractedNavItems: navItems,
    pageTitle,
    metaDescription,
    extractedAddress: extractedAddress || lead.fullAddress || '',
    extractedPhone,
    discoveredEmail: lead.email,
    detectedFlaws,
    proposedImprovements: [
      verifiedLogoRawUrl ? 'Uses 1 single crisp extracted Official Company Logo in header' : 'Clean typographic brand crest (no logo image found on old site)',
      verifiedPhotos.length > 0 ? `Uses ${verifiedPhotos.length} real verified HD photos (incl. JS slider banners) with GLightbox zoom` : 'Clean industry-specific presentation tailored to their location',
      `Upgrades Mobile Speed from ${headlessData?.mobileSpeedScore || 34}/100 → 96/100 (Tailwind + GSAP 2026 responsive UI)`,
      `Hosted ready for ${lead.shortSubdomain}.${baseDomain} (${hostingerIp})`
    ],
    auditedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  };

  return lead.liveAuditData;
}

module.exports = {
  fetchBufferSafe,
  proxyBusinessAsset,
  extractMediaVideosFromHtml,
  collectFullBrandData,
  getImageDimensions,
  isQualityProductOrShowcaseBuffer,
  extractFullAddressFromHtml,
  isBrowserErrorTitleOrHeading
};

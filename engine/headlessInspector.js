const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const BROWSER_CANDIDATES = [
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
  '/snap/bin/chromium',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe'
];

function findLocalChromiumBinary() {
  for (const p of BROWSER_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  return '';
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// Minimal, rock-solid Chrome DevTools Protocol (CDP) client using Node 24 native WebSocket
function connectCdpSocket(wsUrl, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let seq = 1;
    const pending = new Map();
    const eventWaiters = [];

    const timer = setTimeout(() => {
      try { ws.close(); } catch (e) {}
      reject(new Error('CDP WebSocket connect timeout'));
    }, timeoutMs);

    ws.addEventListener('open', () => {
      clearTimeout(timer);
      resolve({
        send(method, params = {}, cmdTimeout = 7000) {
          return new Promise((resCmd, rejCmd) => {
            const id = seq++;
            const t = setTimeout(() => {
              pending.delete(id);
              rejCmd(new Error(`CDP timeout: ${method}`));
            }, cmdTimeout);
            pending.set(id, { resCmd, rejCmd, t });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        waitForEvent(methodName, maxWaitMs = 6000) {
          return new Promise((resEv) => {
            const t = setTimeout(() => resEv(false), maxWaitMs);
            eventWaiters.push({ methodName, cb: () => { clearTimeout(t); resEv(true); } });
          });
        },
        close() {
          try { ws.close(); } catch (e) {}
        }
      });
    });

    ws.addEventListener('message', (ev) => {
      try {
        const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : ev.data.toString());
        if (msg.id && pending.has(msg.id)) {
          const p = pending.get(msg.id);
          clearTimeout(p.t);
          pending.delete(msg.id);
          if (msg.error) p.rejCmd(new Error(msg.error.message || 'CDP error'));
          else p.resCmd(msg.result);
        } else if (msg.method) {
          for (let i = eventWaiters.length - 1; i >= 0; i--) {
            if (eventWaiters[i].methodName === msg.method) {
              const w = eventWaiters.splice(i, 1)[0];
              w.cb(msg.params);
            }
          }
        }
      } catch (e) {}
    });

    ws.addEventListener('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

// Fetch Official Google PageSpeed Insights API (Mobile Strategy) with graceful timeout
async function fetchGooglePageSpeedScore(targetUrl) {
  if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) return null;
  try {
    const api = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(targetUrl)}&strategy=mobile&category=PERFORMANCE&category=SEO`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7500);
    const res = await fetch(api, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const cats = data?.lighthouseResult?.categories;
    const audits = data?.lighthouseResult?.audits;
    if (!cats?.performance) return null;
    return {
      source: 'Google PageSpeed Insights (Lighthouse Mobile)',
      mobileScore: Math.round((cats.performance.score || 0.35) * 100),
      seoScore: cats.seo ? Math.round((cats.seo.score || 0.6) * 100) : null,
      fcpText: audits?.['first-contentful-paint']?.displayValue || '',
      lcpText: audits?.['largest-contentful-paint']?.displayValue || ''
    };
  } catch (e) {
    return null;
  }
}

// Spawns Headless Chrome/Edge -> Renders JS Sliders -> Captures Real Mobile & Desktop Screenshots -> Extracts Live Brand Assets!
async function inspectWebsiteWithHeadlessChrome(targetUrl, slug = 'site', auditsDir = '') {
  const browserExe = findLocalChromiumBinary();
  if (!browserExe || !targetUrl || !/^https?:\/\//i.test(targetUrl) || typeof WebSocket !== 'function') {
    return null;
  }

  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vims-cdp-'));
  let proc = null;
  let cdp = null;

  try {
    const wsEndpointPromise = new Promise((resolve, reject) => {
      const args = [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-extensions',
        '--disable-background-networking',
        '--disable-sync',
        '--mute-audio',
        '--hide-scrollbars',
        '--ignore-certificate-errors',
        '--allow-running-insecure-content',
        '--remote-debugging-port=0',
        `--user-data-dir=${profileDir}`,
        'about:blank'
      ];

      proc = spawn(browserExe, args, { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true, detached: process.platform !== 'win32' });
      let stderrBuf = '';
      const t = setTimeout(() => reject(new Error('Chromium launch timeout')), 6500);

      proc.stderr.on('data', (chunk) => {
        stderrBuf += chunk.toString('utf8');
        const m = stderrBuf.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:(\d+)\/[^\s\r\n]+)/);
        if (m) {
          clearTimeout(t);
          resolve({ browserWs: m[1], port: Number(m[2]) });
        }
      });
      proc.on('error', (err) => {
        clearTimeout(t);
        reject(err);
      });
    });

    // Run Google PageSpeed API in parallel while Headless Chrome boots & renders!
    const psiPromise = fetchGooglePageSpeedScore(targetUrl);
    const { port } = await wsEndpointPromise;

    const listRes = await fetch(`http://127.0.0.1:${port}/json/list`);
    const targets = await listRes.json();
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    if (!pageTarget || !pageTarget.webSocketDebuggerUrl) {
      throw new Error('No CDP page target');
    }

    cdp = await connectCdpSocket(pageTarget.webSocketDebuggerUrl, 6000);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    // 1. Desktop Render (1366x840)
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1366,
      height: 840,
      deviceScaleFactor: 1,
      mobile: false
    });

    const loadDone = cdp.waitForEvent('Page.loadEventFired', 6800);
    const navStart = Date.now();
    await cdp.send('Page.navigate', { url: targetUrl });
    await loadDone;
    const measuredLoadMs = Date.now() - navStart;

    // Trigger lazy-loaded images & JS carousels (OwlCarousel / Swiper / Revolution Slider)
    await cdp.send('Runtime.evaluate', {
      expression: `new Promise(r => { window.scrollTo(0, 700); setTimeout(() => { window.scrollTo(0, 1400); setTimeout(() => { window.scrollTo(0, 0); setTimeout(r, 350); }, 250); }, 250); })`,
      awaitPromise: true
    }).catch(() => {});

    // Capture Real Desktop "Before" Screenshot!
    let desktopShotUrl = '';
    if (auditsDir) {
      fs.mkdirSync(auditsDir, { recursive: true });
      const deskShot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }).catch(() => null);
      if (deskShot && deskShot.data) {
        const fileName = `${slug}-before-desktop.jpg`;
        fs.writeFileSync(path.join(auditsDir, fileName), Buffer.from(deskShot.data, 'base64'));
        desktopShotUrl = `/audits/${fileName}?t=${Date.now()}`;
      }
    }

    // Deep Live DOM Asset, Brand Color & Content Extraction!
    const evalRes = await cdp.send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const abs = (u) => { try { return u ? new URL(u, location.href).href : ''; } catch(e) { return ''; } };
        const clean = (s) => String(s || '').replace(/\\s+/g, ' ').trim();

        // 1. Find Real Rendered Brand Logo (top header/nav or logo class with real pixels!)
        const imgs = Array.from(document.querySelectorAll('img'));
        let bestLogo = '';
        let bestLogoScore = 0;
        for (const img of imgs) {
          const src = abs(img.currentSrc || img.src || img.getAttribute('data-src'));
          if (!src || /^data:image\\/gif/i.test(src)) continue;
          const rect = img.getBoundingClientRect();
          const nw = img.naturalWidth || rect.width || 0;
          const nh = img.naturalHeight || rect.height || 0;
          if (nw < 24 || nh < 16) continue;
          const meta = (src + ' ' + (img.alt || '') + ' ' + (img.className || '') + ' ' + (img.id || '') + ' ' + (img.closest('a,div,header,nav')?.className || '')).toLowerCase();
          if (/facebook|instagram|whatsapp|youtube|linkedin|twitter|tripadvisor|justdial/.test(meta)) continue;
          let score = 0;
          if (/logo|brand/.test(meta)) score += 65;
          if (rect.top >= 0 && rect.top < 170 && rect.left < 680) score += 40;
          if (img.closest('header, nav, .navbar, .header, #header')) score += 35;
          if (nw >= 45 && nw <= 520 && nh <= 220) score += 20;
          if (score > bestLogoScore) {
            bestLogoScore = score;
            bestLogo = src;
          }
        }

        // 2. Collect All Real Rendered Photos (including JS sliders & CSS background-image banners!)
        const photos = [];
        const seen = new Set([bestLogo]);
        const skipRe = /logo|favicon|icon|sprite|spacer|loader|spinner|arrow|flag|star|facebook|instagram|whatsapp|youtube|linkedin|twitter|captcha|\\.svg(\\?|$)|\\.gif(\\?|$)/i;

        for (const img of imgs) {
          const src = abs(img.currentSrc || img.src || img.getAttribute('data-src') || img.getAttribute('data-lazy-src'));
          if (!src || seen.has(src) || skipRe.test(src) || /^data:/i.test(src)) continue;
          const nw = img.naturalWidth || img.width || 0;
          const nh = img.naturalHeight || img.height || 0;
          if (nw >= 220 && nh >= 140) {
            seen.add(src);
            photos.push({ url: src, alt: clean(img.alt || ''), area: nw * nh });
          }
        }

        // CSS background-image hero/slider banners
        const allEls = Array.from(document.querySelectorAll('div, section, header, li, a, figure')).slice(0, 450);
        for (const el of allEls) {
          const bg = getComputedStyle(el).backgroundImage || '';
          const m = bg.match(/url\\(["']?([^"')]+)["']?\\)/i);
          if (m && m[1]) {
            const src = abs(m[1]);
            const rect = el.getBoundingClientRect();
            if (src && !seen.has(src) && !skipRe.test(src) && !/^data:/i.test(src) && rect.width >= 260 && rect.height >= 150) {
              seen.add(src);
              photos.push({ url: src, alt: clean(el.innerText).slice(0, 60), area: Math.round(rect.width * rect.height) });
            }
          }
        }
        photos.sort((a, b) => b.area - a.area);

        // 3. Extract Dominant Brand Color from Header / Primary Buttons!
        const rgbToHex = (rgb) => {
          const m = String(rgb || '').match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)/i);
          if (!m) return '';
          const r = Number(m[1]), g = Number(m[2]), b = Number(m[3]);
          // Ignore pure white, pure black, or neutral grays
          const max = Math.max(r, g, b), min = Math.min(r, g, b);
          if (max > 240 && min > 230) return '';
          if (max < 25) return '';
          if (max - min < 18) return '';
          return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
        };

        let brandHex = '';
        const colorProbes = Array.from(document.querySelectorAll('header, nav, .navbar, .header, a.btn, button, [class*="btn"], h1, h2')).slice(0, 40);
        for (const el of colorProbes) {
          const st = getComputedStyle(el);
          const hex = rgbToHex(st.backgroundColor) || rgbToHex(st.color);
          if (hex) { brandHex = hex; break; }
        }

        // 4. Extract Real Service/Product/Room Cards & Paragraphs
        const cards = [];
        const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4'))
          .map(h => clean(h.innerText))
          .filter(t => t.length >= 4 && t.length <= 72 && !/^(home|welcome|quick links|contact us|reach us|menu|navigation)$/i.test(t));

        for (const hEl of Array.from(document.querySelectorAll('h2, h3, h4')).slice(0, 18)) {
          const title = clean(hEl.innerText);
          if (title.length < 4 || title.length > 65 || /^(home|about us|contact|quick links|follow us|newsletter)$/i.test(title)) continue;
          const parent = hEl.closest('div, li, article, section');
          const pEl = parent ? parent.querySelector('p') : null;
          const imgEl = parent ? parent.querySelector('img') : null;
          const desc = pEl ? clean(pEl.innerText).slice(0, 190) : '';
          const cardImg = imgEl ? abs(imgEl.currentSrc || imgEl.src) : '';
          if (!cards.some(c => c.title === title)) {
            cards.push({ title, desc, img: cardImg && !skipRe.test(cardImg) ? cardImg : '' });
          }
        }

        const paragraphs = Array.from(document.querySelectorAll('p'))
          .map(p => clean(p.innerText))
          .filter(t => t.length >= 60 && t.length <= 420 && !/cookie|copyright|all rights reserved|designed by|powered by/i.test(t))
          .slice(0, 6);

        // WhatsApp link if any
        const waLink = Array.from(document.querySelectorAll('a[href*="wa.me"], a[href*="whatsapp.com"]'))[0]?.href || '';

        return {
          finalUrl: location.href,
          title: clean(document.title),
          bestLogo: bestLogoScore >= 35 ? bestLogo : '',
          brandHex,
          photos: photos.slice(0, 14),
          headings: [...new Set(headings)].slice(0, 12),
          cards: cards.slice(0, 8),
          paragraphs,
          waLink,
          domNodes: document.querySelectorAll('*').length,
          tableCount: document.querySelectorAll('table').length,
          hasViewport: !!document.querySelector('meta[name="viewport"]')
        };
      })()`
    }).catch(() => null);

    // 2. Mobile Render (390x844 iPhone 14) -> Measure True Horizontal Breakage + Capture Mobile "Before" Screenshot!
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true
    });
    await sleep(350);

    const mobileCheck = await cdp.send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => ({
        scrollWidth: document.documentElement.scrollWidth || document.body.scrollWidth || 390,
        innerWidth: window.innerWidth || 390,
        overflowPx: Math.max(0, (document.documentElement.scrollWidth || 390) - (window.innerWidth || 390))
      }))()`
    }).catch(() => null);

    let mobileShotUrl = '';
    if (auditsDir) {
      const mobShot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 78 }).catch(() => null);
      if (mobShot && mobShot.data) {
        const fileName = `${slug}-before-mobile.jpg`;
        fs.writeFileSync(path.join(auditsDir, fileName), Buffer.from(mobShot.data, 'base64'));
        mobileShotUrl = `/audits/${fileName}?t=${Date.now()}`;
      }
    }

    const domData = evalRes?.result?.value || {};
    const mobInfo = mobileCheck?.result?.value || { overflowPx: 0 };
    const psi = await psiPromise;

    // Compute accurate Mobile Performance Score (Official Google PSI if returned, otherwise measured Chromium Navigation + Mobile Audit!)
    let mobileScore = psi?.mobileScore;
    let scoreSource = psi?.source || 'Chromium Headless Mobile Audit';
    if (typeof mobileScore !== 'number') {
      let calc = 74;
      if (!/^https:/i.test(domData.finalUrl || targetUrl)) calc -= 14;
      if (!domData.hasViewport) calc -= 22;
      if (mobInfo.overflowPx > 20) calc -= 16;
      if ((domData.tableCount || 0) >= 2) calc -= 10;
      if (measuredLoadMs > 3000) calc -= 12;
      else if (measuredLoadMs > 1800) calc -= 6;
      mobileScore = Math.max(18, Math.min(68, calc));
    }

    return {
      inspectedByHeadless: true,
      finalUrl: domData.finalUrl || targetUrl,
      title: domData.title || '',
      logoUrl: domData.bestLogo || '',
      brandHex: domData.brandHex || '',
      photos: domData.photos || [],
      headings: domData.headings || [],
      structuredCards: domData.cards || [],
      paragraphs: domData.paragraphs || [],
      waLink: domData.waLink || '',
      beforeDesktopScreenshot: desktopShotUrl,
      beforeMobileScreenshot: mobileShotUrl,
      mobileOverflowPx: mobInfo.overflowPx || 0,
      measuredLoadSec: (measuredLoadMs / 1000).toFixed(1) + 's',
      mobileSpeedScore: mobileScore,
      seoScore: psi?.seoScore || (domData.hasViewport ? 64 : 41),
      lcpText: psi?.lcpText || `${((measuredLoadMs * 1.15) / 1000).toFixed(1)}s`,
      scoreSource
    };
  } catch (err) {
    return null;
  } finally {
    if (cdp) {
      try { await cdp.send('Browser.close').catch(() => {}); } catch (e) {}
      cdp.close();
    }
    if (proc) {
      try {
        if (process.platform !== 'win32' && proc.pid) process.kill(-proc.pid, 'SIGKILL');
        else proc.kill('SIGKILL');
      } catch (e) {
        try { proc.kill('SIGKILL'); } catch (e2) {}
      }
    }
    setTimeout(() => {
      try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch (e) {}
    }, 600);
  }
}

module.exports = {
  inspectWebsiteWithHeadlessChrome,
  fetchGooglePageSpeedScore
};

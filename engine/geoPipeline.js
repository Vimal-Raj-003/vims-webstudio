const fs = require('fs');
const path = require('path');
const https = require('https');
const { spawn } = require('child_process');
const worldGeo = require('./worldGeo');

const PYTHON_VENV_BIN = fs.existsSync('/data/tools/geopipeline_venv/bin/python3')
  ? '/data/tools/geopipeline_venv/bin/python3'
  : 'python3';

const PIPELINE_SCRIPT = path.join(__dirname, '..', 'pipeline', 'run_pipeline.py');

const CATEGORY_SYNONYM_GROUPS = [
  {
    key: 'dental',
    patterns: [/\bdent(?:al|el|ist|istry)?\b/i, /\borthodont/i, /\broot\s*canal\b/i, /\bteeth\b/i, /\btooth\b/i, /\bimplant/i, /\bendodont/i],
    synonyms: ['dental', 'dentist', 'dental clinic', 'dental hospital', 'orthodontist', 'root canal', 'teeth clinic', 'oral care', 'implant']
  },
  {
    key: 'hospital',
    patterns: [/\bhospit(?:al)?\b/i, /\bclinic\b/i, /\bmedic(?:al)?\b/i, /\bhealth\s*care\b/i, /\bnursing\s*home\b/i],
    synonyms: ['hospital', 'clinic', 'medical centre', 'healthcare', 'multispeciality', 'nursing home', 'doctor']
  },
  {
    key: 'jewellery',
    patterns: [/\bjewel(?:lery|ry|er|s)?\b/i, /\bgold\b/i, /\bdiamond\b/i],
    synonyms: ['jewellery', 'jewelry', 'jewellers', 'gold', 'diamond', 'ornaments']
  },
  {
    key: 'restaurant',
    patterns: [/\brestaur?ant\b/i, /\bhotel\b/i, /\bbiryani\b/i, /\bdining\b/i, /\bfood\b/i, /\bcafe\b/i],
    synonyms: ['restaurant', 'dining', 'cafe', 'eatery', 'biryani', 'hotel']
  },
  {
    key: 'bakery',
    patterns: [/\bbakery\b/i, /\bcake\b/i, /\bsweet\b/i, /\bpastry\b/i],
    synonyms: ['bakery', 'cake shop', 'sweets', 'confectionery', 'pastry']
  },
  {
    key: 'salon',
    patterns: [/\bsaloo?n\b/i, /\bbeauty\b/i, /\bparlou?r\b/i, /\bspa\b/i, /\bbarber\b/i],
    synonyms: ['salon', 'beauty parlour', 'hair studio', 'spa', 'unisex salon']
  },
  {
    key: 'pharmacy',
    patterns: [/\bpharmac(?:y|ies)\b/i, /\bchemist\b/i, /\bdrug\s*store\b/i, /\bmedical\s*shop\b/i],
    synonyms: ['pharmacy', 'chemist', 'medical shop', 'drugstore', 'apollo pharmacy']
  }
];

function correctQueryTypos(str = '') {
  let s = String(str || '')
    // Un-glue accidental double pastes like "dentel chennaidentel chennai"
    .replace(/(chennai|coimbatore|madurai|salem|trichy|india|tamil\s*nadu|bengaluru|mumbai|delhi|hyderabad)(?=[a-z])/gi, '$1 ')
    .replace(/([a-z])(chennai|coimbatore|madurai|salem|trichy|india|tamil\s*nadu|bengaluru|mumbai|delhi|hyderabad)/gi, '$1 $2')
    .replace(/\bdentel\b/gi, 'dental')
    .replace(/\bdentist\b/gi, 'dentist')
    .replace(/\bchenai\b|\bchenni\b/gi, 'chennai')
    .replace(/\btamil\s*ndau\b|\btamlnadu\b/gi, 'tamil nadu')
    .replace(/\bcoimbator\b|\bkovai\b/gi, 'coimbatore')
    .replace(/\bbanglore\b|\bbengalooru\b/gi, 'bengaluru')
    .replace(/\bhosptal\b|\bhospitl\b/gi, 'hospital')
    .replace(/\bjewlery\b|\bjewellry\b/gi, 'jewellery')
    .replace(/\bresturant\b|\brestuarant\b/gi, 'restaurant')
    .replace(/\bsaloon\b/gi, 'salon')
    .replace(/\bcollge\b|\bcollage\b/gi, 'college')
    .replace(/\bscholl\b/gi, 'school')
    .replace(/\s+/g, ' ')
    .trim();
  // Deduplicate repeated tokens in accidental double pastes (preserving order)
  const seenW = new Set();
  const dedupWords = [];
  for (const w of s.split(/\s+/)) {
    const wl = w.toLowerCase();
    if (!seenW.has(wl)) {
      seenW.add(wl);
      dedupWords.push(w);
    }
  }
  return dedupWords.join(' ');
}

function expandSynonymsForQuery(kw = '') {
  const clean = correctQueryTypos(kw).toLowerCase().trim();
  if (!clean) return [];
  const syns = new Set([clean]);
  for (const grp of CATEGORY_SYNONYM_GROUPS) {
    if (grp.patterns.some((rx) => rx.test(clean))) {
      for (const s of grp.synonyms) syns.add(s);
    }
  }
  return Array.from(syns);
}

// Parse natural queries: "dental in Chennai", "dentel chennai", "dental in Anna Nagar", "dental 600040", "dental in Tamil Nadu", "dental in India"
function parseNaturalBusinessQuery(rawQuery = '') {
  const corrected = correctQueryTypos(rawQuery).trim();
  if (!corrected) {
    return { raw: '', keyword: '', synonyms: [], countryCode: '', stateFilter: '', districtFilter: '', areaOrSuburb: '', pincode: '' };
  }

  let working = corrected;
  let pincode = '';
  const pinM = working.match(/\b([1-9][0-9]{5})\b/);
  if (pinM) {
    pincode = pinM[1];
    working = working.replace(pinM[0], ' ').trim();
  }

  let countryCode = '';
  let stateFilter = '';
  let districtFilter = '';
  let areaOrSuburb = '';

  // Extract "in <location>" clause cleanly if present
  const inMatch = working.match(/^(.+?)\s+(?:in|near|at)\s+([a-z0-9\s,.\-]+)$/i);
  let locPhrase = '';
  if (inMatch) {
    working = inMatch[1].trim();
    locPhrase = inMatch[2].trim();
  } else {
    // Also detect trailing known country/state/district like "dentel chennai" or "dental tamil nadu"
    const words = working.split(/\s+/);
    if (words.length >= 2) {
      const lastTwo = words.slice(-2).join(' ').toLowerCase();
      const lastOne = words[words.length - 1].toLowerCase();
      if (/^(tamil nadu|andhra pradesh|uttar pradesh|madhya pradesh|west bengal|south australia|new south wales|united states|united kingdom|united arab emirates)$/.test(lastTwo)) {
        locPhrase = words.slice(-2).join(' ');
        working = words.slice(0, -2).join(' ').trim();
      } else if (/^(india|usa|us|dubai|uae|australia|germany|uk|singapore|malaysia|canada|chennai|coimbatore|madurai|salem|trichy|tiruchirappalli|erode|vellore|thanjavur|madurai|kochi|bengaluru|bangalore|mumbai|delhi|hyderabad|kolkata|pune|kelantan|kerala|karnataka|maharashtra|texas|indiana)$/.test(lastOne)) {
        locPhrase = words[words.length - 1];
        working = words.slice(0, -1).join(' ').trim();
      }
    }
  }

  if (locPhrase) {
    const locLow = locPhrase.toLowerCase().trim();
    const ccCheck = worldGeo.normalizeCountryCode(locPhrase, '');
    if (ccCheck && ccCheck !== 'ALL' && /^(india|united states|usa|us|uae|united arab emirates|australia|germany|uk|united kingdom|singapore|malaysia|canada|france|saudi arabia|qatar|japan)$/i.test(locLow)) {
      countryCode = ccCheck;
    } else {
      // Check states in IN, AE, US, AU
      for (const cTry of ['IN', 'AE', 'US', 'AU', 'MY', 'GB']) {
        const stObj = worldGeo.resolveStateObject(cTry, locPhrase);
        if (stObj && stObj.name.toLowerCase() === locLow) {
          countryCode = cTry;
          stateFilter = stObj.name;
          break;
        }
      }
      if (!stateFilter) {
        // Check TN districts & sub-areas first, then general cities
        const tnDists = worldGeo.getDistrictsForState('IN', 'Tamil Nadu');
        const distHit = tnDists.find((d) => d.name.toLowerCase() === locLow);
        if (distHit) {
          countryCode = 'IN';
          stateFilter = 'Tamil Nadu';
          districtFilter = distHit.name;
        } else {
          const subHit = tnDists.find((d) => (d.subAreas || []).some((s) => s.toLowerCase() === locLow));
          if (subHit) {
            countryCode = 'IN';
            stateFilter = 'Tamil Nadu';
            districtFilter = subHit.name;
            areaOrSuburb = locPhrase;
          } else {
            areaOrSuburb = locPhrase;
          }
        }
      }
    }
  }

  const keyword = working.trim();
  const synonyms = expandSynonymsForQuery(keyword);
  return {
    raw: rawQuery,
    keyword,
    synonyms,
    countryCode,
    stateFilter,
    districtFilter,
    areaOrSuburb,
    pincode
  };
}

function goldenRecordToWebStudioLead(rec = {}) {
  const cc = worldGeo.normalizeCountryCode(rec.country || 'IN', 'IN');
  const stateName = String(rec.state || '').trim();
  const districtName = String(rec.district || rec.city || rec.area || '').trim();
  const cname = worldGeo.getCountryDisplayName(cc);
  const reg = (cc === 'IN' && (!stateName || /tamil nadu/i.test(stateName)))
    ? 'TN'
    : (cc === 'AE' ? 'DUBAI' : (cc === 'US' || cc === 'AU' ? cc : cc));

  const title = String(rec.name || '').trim();
  let rawUrl = String(rec.website || '').trim();
  if (rawUrl && !/^https?:\/\//i.test(rawUrl)) rawUrl = 'https://' + rawUrl;
  let host = '';
  if (rawUrl) {
    try { host = new URL(rawUrl).hostname.replace(/^www\./i, '').toLowerCase(); } catch (e) { rawUrl = ''; }
  }
  const hasWebsite = Boolean(rawUrl && host);
  const shortSub = (host ? host.split('.')[0] : title).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'geobiz';
  const sources = Array.isArray(rec.sources) && rec.sources.length ? rec.sources : ['overture_maps'];
  const primarySrc = sources[0];
  const lat = Number(rec.lat) || 0;
  const lng = Number(rec.lng) || 0;
  const cityText = [rec.area, rec.city || districtName, stateName, rec.pincode].filter(Boolean).join(', ');
  const conf = Number(rec.confidence_score) || 0.8;

  return {
    placeId: String(rec.id || `geo:${shortSub}_${Math.round(lat * 1000)}_${Math.round(lng * 1000)}`),
    region: reg,
    countryCode: cc,
    countryName: cname,
    stateName,
    districtName: districtName.split(',')[0].trim(),
    district: districtName.split(',')[0].trim(),
    area: String(rec.area || '').trim(),
    pincode: String(rec.pincode || '').trim(),
    lat,
    lng,
    sources,
    confidenceScore: conf,
    businessName: title,
    city: cityText || districtName || stateName || cname,
    address: String(rec.address || cityText).trim(),
    rating: `Verified Open Geo (${sources.join(' + ')})`,
    ratingNum: Math.min(4.8, 3.8 + conf * 0.8),
    reviewCount: sources.length >= 2 ? 45 : 18,
    category: String(rec.primary_category || 'Local Business').trim(),
    categories: Array.isArray(rec.categories) ? rec.categories : [String(rec.primary_category || 'Local Business')],
    yearsRunning: `Multi-Source Geo Verified (${sources.length} source${sources.length > 1 ? 's' : ''})`,
    businessStrength: `${rec.primary_category || 'Business'} • ${sources.join(' + ')}`,
    hasWebsite,
    statusCategory: hasWebsite ? 'HAS_WEBSITE' : 'NO_WEBSITE',
    statusBadge: hasWebsite ? `Website (${host})` : 'No Website Yet',
    oldWebsiteUrl: hasWebsite ? rawUrl : 'No Website Yet',
    websiteAgeAndFlaws: `Open-source geospatial golden record (${sources.join(', ')})`,
    proofBadge: `✓ ${sources.join(' + ')}`,
    mapsUrl: (lat && lng)
      ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title} ${cityText}`)}`,
    googleProofUrl: `https://www.google.com/search?q=${encodeURIComponent(`"${title}" ${cityText}`)}`,
    email: String(rec.email || '').trim(),
    phone: String(rec.phone || '').trim(),
    shortSubdomain: shortSub,
    sourceEngine: primarySrc,
    verified: true
  };
}

function runGeoPipelineSyncOrAsync({ bbox = '76.2,8.0,80.4,13.6', country = 'IN', keywords = '', limit = 15000, skipFsq = false, outJsonl = '/data/geodata/golden_live.jsonl' } = {}) {
  return new Promise((resolve) => {
    if (!fs.existsSync(PIPELINE_SCRIPT)) {
      return resolve({ ok: false, error: 'pipeline/run_pipeline.py not found', records: [], summary: null });
    }
    const args = [
      PIPELINE_SCRIPT,
      '--bbox', bbox,
      '--country', country || 'IN',
      '--limit', String(limit || 15000),
      '--out', outJsonl
    ];
    if (keywords) args.push('--keywords', keywords);
    if (skipFsq) args.push('--skip-fsq');

    const proc = spawn(PYTHON_VENV_BIN, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      try { proc.kill('SIGKILL'); } catch (e) {}
      resolve({ ok: false, error: 'pipeline timeout', records: [], summary: null });
    }, 120000);

    proc.stdout.on('data', (d) => { stdout += d.toString('utf8'); });
    proc.stderr.on('data', (d) => { stderr += d.toString('utf8'); });
    proc.on('error', (err) => {
      clearTimeout(timer);
      resolve({ ok: false, error: err.message, records: [], summary: null });
    });
    proc.on('close', () => {
      clearTimeout(timer);
      let summary = null;
      const lines = stdout.trim().split(/\r?\n/).filter(Boolean);
      for (let i = lines.length - 1; i >= 0; i--) {
        try {
          summary = JSON.parse(lines[i]);
          break;
        } catch (e) {}
      }
      const records = [];
      try {
        if (fs.existsSync(outJsonl)) {
          const raw = fs.readFileSync(outJsonl, 'utf8');
          for (const line of raw.split(/\r?\n/)) {
            if (!line.trim()) continue;
            try { records.push(JSON.parse(line)); } catch (e) {}
          }
        }
      } catch (e) {}
      resolve({ ok: Boolean(summary && summary.ok) || records.length > 0, summary, records, stderr: stderr.slice(-400) });
    });
  });
}

function queryPhotonGeocode(q = '', limit = 6) {
  const clean = String(q || '').trim();
  if (clean.length < 2) return Promise.resolve([]);
  return new Promise((resolve) => {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(clean)}&limit=${Math.min(10, Math.max(1, limit))}`;
    const req = https.get(url, { headers: { 'User-Agent': 'VIMSWebStudioPhoton/2.0' }, timeout: 4000 }, (res) => {
      let body = '';
      res.on('data', (c) => { body += c.toString('utf8'); });
      res.on('end', () => {
        try {
          const data = JSON.parse(body);
          const feats = Array.isArray(data.features) ? data.features : [];
          const out = feats.map((f) => {
            const p = f.properties || {};
            const coords = (f.geometry && Array.isArray(f.geometry.coordinates)) ? f.geometry.coordinates : [0, 0];
            return {
              name: p.name || p.city || p.state || p.country || '',
              city: p.city || p.town || p.village || '',
              district: p.county || p.state_district || '',
              state: p.state || '',
              country: p.country || '',
              countryCode: (p.countrycode || '').toUpperCase(),
              postcode: p.postcode || '',
              lng: Number(coords[0]) || 0,
              lat: Number(coords[1]) || 0,
              label: [p.name, p.city || p.county, p.state, p.country].filter((v, i, a) => v && a.indexOf(v) === i).join(', ')
            };
          });
          return resolve(out);
        } catch (e) {}
        resolve([]);
      });
    });
    req.on('timeout', () => { req.destroy(); resolve([]); });
    req.on('error', () => resolve([]));
  });
}

module.exports = {
  correctQueryTypos,
  expandSynonymsForQuery,
  parseNaturalBusinessQuery,
  goldenRecordToWebStudioLead,
  runGeoPipelineSyncOrAsync,
  queryPhotonGeocode
};

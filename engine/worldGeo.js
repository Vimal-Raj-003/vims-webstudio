const https = require('https');
const { Country, State, City } = require('country-state-city');

const PINNED_COUNTRY_CODES = [
  'IN', 'AE', 'US', 'AU', 'GB', 'SG', 'MY', 'CA', 'SA', 'QA', 'OM', 'KW', 'BH', 'DE', 'FR', 'NZ', 'JP'
];

// Official 38 Districts of Tamil Nadu + Key Industrial / Commercial Hubs with precise center lat/lon
const TN_OFFICIAL_DISTRICTS = [
  { name: 'Chennai', lat: 13.0827, lon: 80.2707, subAreas: ['T. Nagar', 'Anna Nagar', 'Adyar', 'Velachery', 'Guindy', 'Ambattur', 'Porur', 'Tambaram', 'OMR', 'Mylapore', 'Chromepet', 'Sholinganallur', 'Perambur', 'Thiruvanmiyur', 'Kilpauk', 'Vadapalani', 'Kodambakkam', 'Egmore', 'Royapettah', 'Alwarpet', 'Mogappair', 'Madhavaram'] },
  { name: 'Coimbatore', lat: 11.0168, lon: 76.9558, subAreas: ['RS Puram', 'Gandhipuram', 'Peelamedu', 'Saibaba Colony', 'Race Course', 'Saravanampatti', 'Pollachi'] },
  { name: 'Madurai', lat: 9.9252, lon: 78.1198, subAreas: ['Anna Nagar', 'KK Nagar', 'Simmakkal', 'Goripalayam', 'Thiruparankundram'] },
  { name: 'Tiruchirappalli', lat: 10.7905, lon: 78.7047, subAreas: ['Thillai Nagar', 'Cantonment', 'Srirangam', 'Woraiyur', 'KK Nagar'] },
  { name: 'Salem', lat: 11.6643, lon: 78.1460, subAreas: ['Fairlands', 'Hasthampatti', 'Five Roads', 'Attur', 'Mettur'] },
  { name: 'Tiruppur', lat: 11.1085, lon: 77.3411, subAreas: ['Avinashi Road', 'Kumaran Road', 'Palladam', 'Kangeyam'] },
  { name: 'Erode', lat: 11.3410, lon: 77.7172, subAreas: ['Perundurai', 'Bhavani', 'Gobichettipalayam', 'Sathyamangalam'] },
  { name: 'Vellore', lat: 12.9165, lon: 79.1325, subAreas: ['Katpadi', 'Gandhi Nagar', 'Sathuvachari', 'Gudiyatham'] },
  { name: 'Tirunelveli', lat: 8.7139, lon: 77.7567, subAreas: ['Palayamkottai', 'Vannarpettai', 'Ambasamudram'] },
  { name: 'Thoothukudi', lat: 8.7642, lon: 78.1348, subAreas: ['Bryant Nagar', 'Millerpuram', 'Kovilpatti', 'Tiruchendur'] },
  { name: 'Thanjavur', lat: 10.7870, lon: 79.1378, subAreas: ['Kumbakonam', 'Pattukkottai', 'Orathanadu'] },
  { name: 'Dindigul', lat: 10.3673, lon: 77.9803, subAreas: ['Palani', 'Oddanchatram', 'Kodaikanal'] },
  { name: 'Chengalpattu', lat: 12.6921, lon: 79.9760, subAreas: ['Tambaram', 'Mahabalipuram', 'Guduvancheri', 'Maraimalai Nagar'] },
  { name: 'Kanchipuram', lat: 12.8342, lon: 79.7036, subAreas: ['Sriperumbudur', 'Walajabad', 'Uthiramerur'] },
  { name: 'Cuddalore', lat: 11.7480, lon: 79.7714, subAreas: ['Chidambaram', 'Neyveli', 'Panruti', 'Vridhachalam'] },
  { name: 'Krishnagiri', lat: 12.5186, lon: 78.2137, subAreas: ['Hosur', 'SIPCOT', 'Denkanikottai'] },
  { name: 'Dharmapuri', lat: 12.1211, lon: 78.1582, subAreas: ['Harur', 'Palacode', 'Pennagaram'] },
  { name: 'Karur', lat: 10.9601, lon: 78.0766, subAreas: ['Kulithalai', 'Aravakurichi', 'Vengamedu'] },
  { name: 'Namakkal', lat: 11.2189, lon: 78.1674, subAreas: ['Tiruchengode', 'Rasipuram', 'Paramathi Velur'] },
  { name: 'Virudhunagar', lat: 9.5680, lon: 77.9624, subAreas: ['Sivakasi', 'Rajapalayam', 'Aruppukkottai', 'Sattur'] },
  { name: 'Kanyakumari', lat: 8.1833, lon: 77.4119, subAreas: ['Nagercoil', 'Marthandam', 'Colachel', 'Kuzhiturai'] },
  { name: 'Pudukkottai', lat: 10.3833, lon: 78.8001, subAreas: ['Aranthangi', 'Alangudi', 'Iluppur'] },
  { name: 'Sivaganga', lat: 9.8433, lon: 78.4809, subAreas: ['Karaikudi', 'Devakottai', 'Manamadurai'] },
  { name: 'Theni', lat: 10.0104, lon: 77.4768, subAreas: ['Periyakulam', 'Bodinayakanur', 'Cumbum'] },
  { name: 'Tenkasi', lat: 8.9594, lon: 77.3152, subAreas: ['Courtallam', 'Sankarankovil', 'Kadayanallur'] },
  { name: 'Nilgiris', lat: 11.4102, lon: 76.6950, subAreas: ['Ooty', 'Coonoor', 'Kotagiri', 'Gudalur'] },
  { name: 'Ramanathapuram', lat: 9.3639, lon: 78.8395, subAreas: ['Rameswaram', 'Paramakudi', 'Kilakarai'] },
  { name: 'Tiruvannamalai', lat: 12.2253, lon: 79.0747, subAreas: ['Arni', 'Polur', 'Cheyyar', 'Vandavasi'] },
  { name: 'Villupuram', lat: 11.9401, lon: 79.4861, subAreas: ['Tindivanam', 'Gingee', 'Vikravandi'] },
  { name: 'Kallakurichi', lat: 11.7384, lon: 78.9639, subAreas: ['Sankarapuram', 'Ulundurpet', 'Chinnasalem'] },
  { name: 'Tiruvallur', lat: 13.1438, lon: 79.9089, subAreas: ['Avadi', 'Poonamallee', 'Tiruttani', 'Gummidipoondi'] },
  { name: 'Ranipet', lat: 12.9277, lon: 79.3324, subAreas: ['Arcot', 'Walajah', 'Arakkonam'] },
  { name: 'Tirupattur', lat: 12.4950, lon: 78.5678, subAreas: ['Ambur', 'Vaniyambadi', 'Natrampalli'] },
  { name: 'Nagapattinam', lat: 10.7672, lon: 79.8449, subAreas: ['Velankanni', 'Vedaranyam', 'Kilvelur'] },
  { name: 'Mayiladuthurai', lat: 11.1018, lon: 79.6520, subAreas: ['Sirkazhi', 'Kuthalam', 'Tharangambadi'] },
  { name: 'Thiruvarur', lat: 10.7661, lon: 79.6344, subAreas: ['Mannargudi', 'Nannilam', 'Thiruthuraipoondi'] },
  { name: 'Ariyalur', lat: 11.1401, lon: 79.0786, subAreas: ['Jayankondam', 'Sendurai'] },
  { name: 'Perambalur', lat: 11.2342, lon: 78.8807, subAreas: ['Veppanthattai', 'Kunnam'] }
];

const DUBAI_ZONES = [
  { name: 'Deira', lat: 25.2711, lon: 55.3175, subAreas: ['Al Rigga', 'Naif', 'Al Muraqqabat'] },
  { name: 'Bur Dubai', lat: 25.2532, lon: 55.2974, subAreas: ['Al Mankhool', 'Meena Bazaar', 'Al Raffa'] },
  { name: 'Business Bay', lat: 25.1850, lon: 55.2650, subAreas: ['Downtown Dubai', 'DIFC', 'Al Wasl'] },
  { name: 'Al Karama', lat: 25.2446, lon: 55.3025, subAreas: ['Oud Metha', 'Zabeel'] },
  { name: 'Al Quoz', lat: 25.1336, lon: 55.2272, subAreas: ['Al Quoz 1', 'Al Quoz 3', 'Al Quoz Industrial'] },
  { name: 'Dubai Marina', lat: 25.0763, lon: 55.1408, subAreas: ['JBR', 'JLT', 'Palm Jumeirah'] },
  { name: 'Al Barsha', lat: 25.1112, lon: 55.2003, subAreas: ['Al Barsha 1', 'Barsha Heights', 'Motor City'] },
  { name: 'Al Qusais', lat: 25.2842, lon: 55.3855, subAreas: ['Al Nahda', 'Al Twar', 'Muhaisnah'] },
  { name: 'Jebel Ali', lat: 24.9857, lon: 55.0913, subAreas: ['JAFZA', 'Dubai Investment Park'] },
  { name: 'Sheikh Zayed Road', lat: 25.2140, lon: 55.2770, subAreas: ['Trade Centre', 'Emirates Towers'] }
];

const ALL_COUNTRIES_RAW = Country.getAllCountries();
const COUNTRY_BY_CODE = new Map(ALL_COUNTRIES_RAW.map((c) => [c.isoCode, c]));
const COUNTRY_BY_NAME_LOW = new Map(ALL_COUNTRIES_RAW.map((c) => [c.name.toLowerCase(), c]));

function getAllCountriesList() {
  const pinned = [];
  const seen = new Set();
  for (const code of PINNED_COUNTRY_CODES) {
    const c = COUNTRY_BY_CODE.get(code);
    if (c) {
      seen.add(c.isoCode);
      pinned.push({ code: c.isoCode, name: c.name, flag: c.flag || '', lat: Number(c.latitude) || 0, lon: Number(c.longitude) || 0, pinned: true });
    }
  }
  const rest = ALL_COUNTRIES_RAW
    .filter((c) => !seen.has(c.isoCode))
    .map((c) => ({ code: c.isoCode, name: c.name, flag: c.flag || '', lat: Number(c.latitude) || 0, lon: Number(c.longitude) || 0, pinned: false }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return [...pinned, ...rest];
}

function normalizeCountryCode(raw, fallback = 'ALL') {
  const s = String(raw || '').trim();
  if (!s) return fallback;
  const up = s.toUpperCase();
  if (up === 'ALL' || up === 'WORLD' || up === 'COUNTRY') return 'ALL';
  if (up === 'TN' || up === 'TAMIL NADU' || up === 'TAMILNADU' || up === 'IND' || up === 'INDIA') return 'IN';
  if (up === 'DB' || up === 'DUBAI' || up === 'UAE' || up === 'UNITED ARAB EMIRATES') return 'AE';
  if (up === 'USA' || up === 'UNITED STATES') return 'US';
  if (up === 'AUS' || up === 'AUSTRALIA') return 'AU';
  if (up === 'UK' || up === 'UNITED KINGDOM' || up === 'ENGLAND') return 'GB';
  if (COUNTRY_BY_CODE.has(up)) return up;
  const byName = COUNTRY_BY_NAME_LOW.get(s.toLowerCase());
  if (byName) return byName.isoCode;
  return fallback;
}

function getCountryDisplayName(code) {
  const norm = normalizeCountryCode(code, 'ALL');
  if (norm === 'ALL') return 'All Countries';
  const c = COUNTRY_BY_CODE.get(norm);
  return c ? c.name : norm;
}

function getStatesForCountry(countryCode) {
  const cc = normalizeCountryCode(countryCode, 'ALL');
  if (cc === 'ALL') {
    const out = [];
    for (const code of ['IN', 'AE', 'US', 'AU', 'GB', 'SG', 'CA']) {
      const cname = getCountryDisplayName(code);
      const states = State.getStatesOfCountry(code) || [];
      for (const st of states) {
        out.push({
          code: st.isoCode,
          name: st.name,
          countryCode: code,
          countryName: cname,
          lat: Number(st.latitude) || 0,
          lon: Number(st.longitude) || 0
        });
      }
    }
    return out;
  }
  const cname = getCountryDisplayName(cc);
  const list = (State.getStatesOfCountry(cc) || []).map((st) => ({
    code: st.isoCode,
    name: st.name,
    countryCode: cc,
    countryName: cname,
    lat: Number(st.latitude) || 0,
    lon: Number(st.longitude) || 0
  }));
  // Country with no sub-states (e.g., Singapore city-state): expose country itself as selectable state
  if (list.length === 0) {
    const c = COUNTRY_BY_CODE.get(cc);
    if (c) {
      list.push({
        code: cc,
        name: c.name,
        countryCode: cc,
        countryName: c.name,
        lat: Number(c.latitude) || 0,
        lon: Number(c.longitude) || 0
      });
    }
  }
  return list;
}

function resolveStateObject(countryCode, stateInput) {
  const cc = normalizeCountryCode(countryCode, 'ALL');
  const raw = String(stateInput || '').trim();
  if (!raw || /^ALL$/i.test(raw)) return null;
  const states = getStatesForCountry(cc);
  const low = raw.toLowerCase();
  return states.find((s) =>
    s.code.toLowerCase() === low ||
    s.name.toLowerCase() === low ||
    `${s.name} (${s.countryCode})`.toLowerCase() === low
  ) || states.find((s) => s.name.toLowerCase().includes(low)) || null;
}

function getDistrictsForState(countryCode, stateInput) {
  const cc = normalizeCountryCode(countryCode, 'ALL');
  const stObj = resolveStateObject(cc, stateInput);

  // If no state selected: combine top major districts from active country
  if (!stObj) {
    if (cc === 'IN') {
      return TN_OFFICIAL_DISTRICTS.map((d) => ({
        name: d.name,
        stateCode: 'TN',
        stateName: 'Tamil Nadu',
        countryCode: 'IN',
        lat: d.lat,
        lon: d.lon,
        subAreas: d.subAreas || []
      }));
    }
    if (cc === 'AE') {
      return DUBAI_ZONES.map((d) => ({
        name: d.name,
        stateCode: 'DU',
        stateName: 'Dubai',
        countryCode: 'AE',
        lat: d.lat,
        lon: d.lon,
        subAreas: d.subAreas || []
      }));
    }
    const allStates = getStatesForCountry(cc);
    const out = [];
    const seen = new Set();
    for (const s of allStates.slice(0, 12)) {
      const cities = City.getCitiesOfState(s.countryCode, s.code) || [];
      for (const ct of cities.slice(0, 18)) {
        const key = `${ct.name}:${s.code}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({
          name: ct.name,
          stateCode: s.code,
          stateName: s.name,
          countryCode: s.countryCode,
          lat: Number(ct.latitude) || s.lat || 0,
          lon: Number(ct.longitude) || s.lon || 0,
          subAreas: []
        });
      }
      if (out.length >= 120) break;
    }
    return out;
  }

  const out = [];
  const seen = new Set();
  if (stObj.countryCode === 'IN' && (stObj.code === 'TN' || /tamil nadu/i.test(stObj.name))) {
    for (const d of TN_OFFICIAL_DISTRICTS) {
      seen.add(d.name.toLowerCase());
      out.push({
        name: d.name,
        stateCode: 'TN',
        stateName: 'Tamil Nadu',
        countryCode: 'IN',
        lat: d.lat,
        lon: d.lon,
        subAreas: d.subAreas || []
      });
    }
  } else if (stObj.countryCode === 'AE' && (stObj.code === 'DU' || /dubai/i.test(stObj.name))) {
    for (const d of DUBAI_ZONES) {
      seen.add(d.name.toLowerCase());
      out.push({
        name: d.name,
        stateCode: 'DU',
        stateName: 'Dubai',
        countryCode: 'AE',
        lat: d.lat,
        lon: d.lon,
        subAreas: d.subAreas || []
      });
    }
  }

  const rawCities = City.getCitiesOfState(stObj.countryCode, stObj.code) || [];
  for (const ct of rawCities) {
    const nm = String(ct.name || '').trim();
    if (!nm || seen.has(nm.toLowerCase())) continue;
    seen.add(nm.toLowerCase());
    out.push({
      name: nm,
      stateCode: stObj.code,
      stateName: stObj.name,
      countryCode: stObj.countryCode,
      lat: Number(ct.latitude) || stObj.lat || 0,
      lon: Number(ct.longitude) || stObj.lon || 0,
      subAreas: []
    });
  }

  if (out.length === 0) {
    out.push({
      name: stObj.name,
      stateCode: stObj.code,
      stateName: stObj.name,
      countryCode: stObj.countryCode,
      lat: stObj.lat || 0,
      lon: stObj.lon || 0,
      subAreas: []
    });
  }
  return out;
}

const US_ABBR_TO_NAME = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado',
  CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho',
  IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana',
  ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi',
  MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma',
  OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota',
  TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington',
  WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming', DC: 'District of Columbia'
};

const AU_ABBR_TO_NAME = {
  NSW: 'New South Wales', VIC: 'Victoria', QLD: 'Queensland', WA: 'Western Australia',
  SA: 'South Australia', TAS: 'Tasmania', ACT: 'Australian Capital Territory', NT: 'Northern Territory'
};

// Map existing/legacy region + address/city into standardized { countryCode, countryName, stateName, districtName }
function deriveLeadGeo(item = {}) {
  if (item.countryCode && item.stateName) {
    return {
      countryCode: normalizeCountryCode(item.countryCode, 'IN'),
      countryName: item.countryName || getCountryDisplayName(item.countryCode),
      stateName: item.stateName,
      districtName: item.districtName || item.district || String(item.city || '').split(',')[0].trim()
    };
  }
  const reg = String(item.region || '').toUpperCase();
  const city = String(item.city || '').trim();
  const dist = String(item.district || '').trim();

  if (reg === 'TN' || reg === 'IN') {
    const low = `${dist} ${city}`.toLowerCase();
    let matchedSt = 'Tamil Nadu';
    for (const st of (State.getStatesOfCountry('IN') || [])) {
      const escSt = st.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\b${escSt}\\b`, 'i').test(low)) {
        matchedSt = st.name;
        break;
      }
    }
    return {
      countryCode: 'IN',
      countryName: 'India',
      stateName: item.stateName || matchedSt,
      districtName: dist || city.split(',')[0].trim() || 'Tamil Nadu'
    };
  }
  if (reg === 'DUBAI' || reg === 'AE') {
    const low = `${dist} ${city}`.toLowerCase();
    let st = 'Dubai';
    if (low.includes('abu dhabi') || low.includes('al ain') || low.includes('mussafah')) st = 'Abu Dhabi';
    else if (low.includes('sharjah')) st = 'Sharjah';
    else if (low.includes('ajman')) st = 'Ajman';
    else if (low.includes('ras al khaimah') || low.includes('rak')) st = 'Ras Al Khaimah';
    else if (low.includes('fujairah')) st = 'Fujairah';
    return {
      countryCode: 'AE',
      countryName: 'United Arab Emirates',
      stateName: st,
      districtName: dist || city.split(',')[0].trim() || st
    };
  }
  if (reg === 'US') {
    const hay = `${dist} ${city}`;
    const low = hay.toLowerCase();
    let st = '';
    for (const fullName of Object.values(US_ABBR_TO_NAME)) {
      if (low.includes(fullName.toLowerCase())) { st = fullName; break; }
    }
    if (!st) {
      const m = hay.match(/(?:,\s*|\s+)([A-Z]{2})(?:\s+\d{5})?\b/);
      if (m && US_ABBR_TO_NAME[m[1]]) st = US_ABBR_TO_NAME[m[1]];
    }
    if (!st) {
      if (/chicago/i.test(low)) st = 'Illinois';
      else if (/dallas|houston|austin|san antonio/i.test(low)) st = 'Texas';
      else if (/miami|tampa|orlando/i.test(low)) st = 'Florida';
      else if (/atlanta/i.test(low)) st = 'Georgia';
      else if (/phoenix|scottsdale|tempe/i.test(low)) st = 'Arizona';
      else if (/charlotte/i.test(low)) st = 'North Carolina';
      else if (/denver/i.test(low)) st = 'Colorado';
      else if (/nashville/i.test(low)) st = 'Tennessee';
      else if (/columbus|cleveland/i.test(low)) st = 'Ohio';
      else if (/philadelphia|pittsburgh/i.test(low)) st = 'Pennsylvania';
      else if (/los angeles|san francisco|san diego/i.test(low)) st = 'California';
      else if (/new york|brooklyn|manhattan/i.test(low)) st = 'New York';
    }
    return {
      countryCode: 'US',
      countryName: 'United States',
      stateName: st || '',
      districtName: dist || city.split(',')[0].trim()
    };
  }
  if (reg === 'AU') {
    const hay = `${dist} ${city}`;
    const low = hay.toLowerCase();
    let st = '';
    for (const fullName of Object.values(AU_ABBR_TO_NAME)) {
      if (low.includes(fullName.toLowerCase())) { st = fullName; break; }
    }
    if (!st) {
      const m = hay.match(/(?:,\s*|\s+)(NSW|VIC|QLD|WA|SA|TAS|ACT|NT)\b/i);
      if (m && AU_ABBR_TO_NAME[m[1].toUpperCase()]) st = AU_ABBR_TO_NAME[m[1].toUpperCase()];
    }
    if (!st) {
      if (/sydney|parramatta|newcastle|wollongong/i.test(low)) st = 'New South Wales';
      else if (/melbourne|geelong|ballarat|bendigo|dandenong/i.test(low)) st = 'Victoria';
      else if (/brisbane|gold coast|sunshine coast|townsville|cairns/i.test(low)) st = 'Queensland';
      else if (/perth|fremantle|joondalup/i.test(low)) st = 'Western Australia';
      else if (/adelaide|glenelg|mount gambier/i.test(low)) st = 'South Australia';
      else if (/hobart|launceston/i.test(low)) st = 'Tasmania';
      else if (/canberra/i.test(low)) st = 'Australian Capital Territory';
      else if (/darwin/i.test(low)) st = 'Northern Territory';
    }
    return {
      countryCode: 'AU',
      countryName: 'Australia',
      stateName: st || '',
      districtName: dist || city.split(',')[0].trim()
    };
  }
  const cc = normalizeCountryCode(reg, 'IN');
  return {
    countryCode: cc,
    countryName: getCountryDisplayName(cc),
    stateName: item.stateName || '',
    districtName: dist || city.split(',')[0].trim()
  };
}

function computeGridBbox(lat, lon, halfSpanKm = 8) {
  const numLat = Number(lat);
  const numLon = Number(lon);
  if (!Number.isFinite(numLat) || !Number.isFinite(numLon) || (numLat === 0 && numLon === 0)) return '';
  const dLat = halfSpanKm / 111.0;
  const cosLat = Math.max(0.2, Math.cos((numLat * Math.PI) / 180));
  const dLon = halfSpanKm / (111.0 * cosLat);
  return `${(numLat - dLat).toFixed(4)},${(numLon - dLon).toFixed(4)},${(numLat + dLat).toFixed(4)},${(numLon + dLon).toFixed(4)}`;
}

const nominatimCache = new Map();
function geocodePlaceNominatim(placeQuery) {
  const q = String(placeQuery || '').trim();
  if (!q) return Promise.resolve(null);
  const key = q.toLowerCase();
  if (nominatimCache.has(key)) return Promise.resolve(nominatimCache.get(key));

  return new Promise((resolve) => {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`;
    const req = https.get(url, {
      headers: { 'User-Agent': 'VIMSWebStudioGeoResolver/2.0 (vims2023@gmail.com)' },
      timeout: 4500
    }, (res) => {
      let body = '';
      res.on('data', (c) => { body += c.toString('utf8'); });
      res.on('end', () => {
        try {
          const arr = JSON.parse(body);
          if (Array.isArray(arr) && arr[0]) {
            const it = arr[0];
            const bb = Array.isArray(it.boundingbox) && it.boundingbox.length === 4
              ? `${Number(it.boundingbox[0]).toFixed(4)},${Number(it.boundingbox[2]).toFixed(4)},${Number(it.boundingbox[1]).toFixed(4)},${Number(it.boundingbox[3]).toFixed(4)}`
              : computeGridBbox(it.lat, it.lon, 8);
            const val = { lat: Number(it.lat), lon: Number(it.lon), bbox: bb };
            nominatimCache.set(key, val);
            return resolve(val);
          }
        } catch (e) {}
        resolve(null);
      });
    });
    req.on('timeout', () => { req.destroy(); resolve(null); });
    req.on('error', () => resolve(null));
  });
}

const WORLD_MAJOR_HUBS = {
  DE: ['Berlin', 'Munich', 'Hamburg', 'Cologne', 'Frankfurt am Main', 'Stuttgart', 'Düsseldorf', 'Dortmund', 'Essen', 'Leipzig', 'Bremen', 'Dresden', 'Hanover', 'Nuremberg'],
  GB: ['London', 'Manchester', 'Birmingham', 'Leeds', 'Glasgow', 'Liverpool', 'Bristol', 'Edinburgh', 'Sheffield', 'Cardiff', 'Belfast'],
  FR: ['Paris', 'Marseille', 'Lyon', 'Toulouse', 'Nice', 'Nantes', 'Strasbourg', 'Montpellier', 'Bordeaux', 'Lille'],
  CA: ['Toronto', 'Montreal', 'Vancouver', 'Calgary', 'Edmonton', 'Ottawa', 'Winnipeg', 'Quebec City', 'Mississauga'],
  MY: ['Kuala Lumpur', 'George Town', 'Ipoh', 'Shah Alam', 'Petaling Jaya', 'Johor Bahru', 'Kota Bharu', 'Kuching', 'Kota Kinabalu', 'Melaka'],
  SG: ['Singapore', 'Jurong East', 'Tampines', 'Woodlands', 'Punggol'],
  SA: ['Riyadh', 'Jeddah', 'Dammam', 'Mecca', 'Medina', 'Khobar', 'Abha'],
  QA: ['Doha', 'Al Wakrah', 'Al Khor'],
  OM: ['Muscat', 'Salalah', 'Sohar', 'Nizwa'],
  IN: ['Mumbai', 'New Delhi', 'Delhi', 'Bengaluru', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur', 'Kochi', 'Thiruvananthapuram', 'Coimbatore', 'Madurai', 'Surat', 'Lucknow', 'Chandigarh', 'Indore', 'Bhopal', 'Nagpur', 'Visakhapatnam', 'Patna', 'Bhubaneswar', 'Guwahati'],
  US: ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'Austin', 'Miami', 'Atlanta', 'Seattle', 'Denver', 'Boston', 'Indianapolis'],
  AE: ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Al Ain', 'Ras Al Khaimah'],
  AU: ['Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Adelaide', 'Gold Coast', 'Canberra', 'Hobart']
};

// Exhaustive non-truncated locations covering Country (major hubs + every State round-robin!), State (every District!), or District (every Sub-Area!)
function getExhaustiveLocations({ countryCode = 'ALL', stateFilter = '', districtFilter = '' } = {}) {
  const cc = normalizeCountryCode(countryCode, 'ALL');
  const stClean = String(stateFilter || '').replace(/^ALL$/i, '').trim();
  const distClean = String(districtFilter || '').replace(/^ALL$/i, '').trim();

  if (cc !== 'ALL' && !stClean && !distClean) {
    // Whole-Country Sweep: prioritize major commercial hubs FIRST, then round-robin across EVERY state!
    const states = getStatesForCountry(cc);
    const cname = getCountryDisplayName(cc);
    const out = [];
    const seen = new Set();
    const hubsSet = new Set((WORLD_MAJOR_HUBS[cc] || []).map((x) => x.toLowerCase()));
    const byState = [];
    const maxPerState = states.length > 20 ? 3 : 5;

    for (const st of states) {
      const dists = getDistrictsForState(cc, st.name).filter((d) => d && d.lat && d.lon);
      const stateList = [];
      // 1) Pick major hubs in this state first
      for (const d of dists) {
        if (hubsSet.has(d.name.toLowerCase())) {
          const k = `${d.name.toLowerCase()}|${st.code}`;
          if (!seen.has(k)) {
            seen.add(k);
            stateList.push(d);
          }
        }
      }
      // 2) Fill remaining slots evenly distributed across this state
      const step = dists.length > maxPerState ? Math.max(1, Math.floor(dists.length / maxPerState)) : 1;
      for (let idx = 0; idx < dists.length && stateList.length < maxPerState; idx += step) {
        const d = dists[idx];
        const k = `${d.name.toLowerCase()}|${st.code}`;
        if (seen.has(k)) continue;
        seen.add(k);
        stateList.push(d);
      }
      if (stateList.length === 0 && st.lat && st.lon) {
        stateList.push({ name: st.name, lat: st.lat, lon: st.lon });
      }
      if (stateList.length) byState.push({ st, list: stateList });
    }

    // Put major-hub states at front, then round-robin 1 city per state per pass so every state is hit fast!
    const hubItems = [];
    const restByState = byState.map((grp) => {
      const rem = [];
      for (const d of grp.list) {
        const entry = {
          name: `${d.name}, ${grp.st.name}, ${cname}`,
          shortDistrict: d.name,
          stateName: grp.st.name,
          countryCode: cc,
          countryName: cname,
          lat: d.lat,
          lon: d.lon,
          bbox: computeGridBbox(d.lat, d.lon, 10.0),
          gridCell: 5.0
        };
        if (hubsSet.has(d.name.toLowerCase())) hubItems.push(entry);
        else rem.push(entry);
      }
      return rem;
    });

    out.push(...hubItems);
    for (let round = 0; round < maxPerState; round++) {
      for (const rem of restByState) {
        if (rem[round]) out.push(rem[round]);
      }
    }
    return out;
  }

  if (stClean && !distClean) {
    // Whole-State Sweep: ALL districts/cities in that state (38 districts in TN, etc.)
    const stObj = resolveStateObject(cc, stClean);
    const stDisplay = stObj ? stObj.name : stClean;
    const effCc = stObj ? stObj.countryCode : cc;
    const cname = getCountryDisplayName(effCc);
    const dists = getDistrictsForState(effCc, stDisplay);
    const out = [];
    const seen = new Set();
    for (const d of dists) {
      if (!d.lat || !d.lon) continue;
      const k = d.name.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({
        name: [d.name, stDisplay, cname !== 'All Countries' ? cname : ''].filter(Boolean).join(', '),
        shortDistrict: d.name,
        stateName: stDisplay,
        countryCode: effCc,
        countryName: cname !== 'All Countries' ? cname : '',
        lat: d.lat,
        lon: d.lon,
        bbox: computeGridBbox(d.lat, d.lon, 9.0),
        gridCell: 4.5,
        subAreas: d.subAreas || []
      });
      if (out.length >= 90) break;
    }
    return out;
  }

  return [];
}

// Normalize typos (e.g. dentel -> dental) & generate rich keyword variants + Overpass filter for zero-miss discovery
function expandBusinessKeywordVariants(rawQuery = '') {
  let q = String(rawQuery || '').trim();
  if (!q) return { normalized: '', queries: [], matchTokens: [], overpassFilter: '' };
  q = q
    .replace(/\bdentel\b/gi, 'dental')
    .replace(/\bhosptal\b/gi, 'hospital')
    .replace(/\bjewlery\b|\bjewellry\b/gi, 'jewellery')
    .replace(/\bresturant\b|\brestuarant\b/gi, 'restaurant')
    .replace(/\bsaloon\b/gi, 'salon')
    .replace(/\bcollge\b|\bcollage\b/gi, 'college')
    .replace(/\bscholl\b/gi, 'school');
  const low = q.toLowerCase();

  if (/\b(dental|dentist|orthodont)\b/i.test(low)) {
    return {
      normalized: 'dental',
      queries: ['dental clinic', 'dentist', 'dental hospital'],
      matchTokens: ['dental', 'dentist', 'orthodont', 'implant', 'endodont', 'tooth', 'oral care'],
      overpassFilter: '["amenity"="dentist"]["name"]|["healthcare"="dentist"]["name"]|["name"~"dental|dentist|orthodont|tooth",i]'
    };
  }
  if (/\b(hospital|clinic|medical|eye|fertility|nursing)\b/i.test(low) && !/dental/i.test(low)) {
    return {
      normalized: q,
      queries: [q, `${q} clinic`, `${q} hospital`].filter((v, i, a) => a.indexOf(v) === i).slice(0, 3),
      matchTokens: [low, 'hospital', 'clinic', 'medical', 'healthcare'],
      overpassFilter: `["amenity"~"hospital|clinic|doctors"]["name"]|["healthcare"]["name"]|["name"~"${low.replace(/"/g, '')}",i]`
    };
  }
  if (/\b(jewel|gold|diamond|silk|saree)\b/i.test(low)) {
    return {
      normalized: q,
      queries: [q, `${q} showroom`, `${q} shop`].slice(0, 3),
      matchTokens: [low, 'jewel', 'gold', 'diamond', 'saree', 'silks'],
      overpassFilter: `["shop"~"jewelry|clothes|fashion|boutique"]["name"]|["name"~"${low.replace(/"/g, '')}",i]`
    };
  }
  if (/\b(bakery|sweet|cake|tea|coffee|cafe|restaurant|hotel|biryani)\b/i.test(low)) {
    return {
      normalized: q,
      queries: [q, `${q} shop`].slice(0, 2),
      matchTokens: [low],
      overpassFilter: `["amenity"~"restaurant|cafe|fast_food"]["name"]|["shop"~"bakery|confectionery|tea|coffee|pastry"]["name"]|["tourism"~"hotel|resort"]["name"]|["name"~"${low.replace(/"/g, '')}",i]`
    };
  }
  const safeRe = low.replace(/[^a-z0-9\s]/gi, '').trim().replace(/\s+/g, '|') || low;
  return {
    normalized: q,
    queries: [q, `${q} services`].slice(0, 2),
    matchTokens: low.split(/\s+/).filter((t) => t.length >= 2),
    overpassFilter: `["name"~"${safeRe}",i]`
  };
}

module.exports = {
  TN_OFFICIAL_DISTRICTS,
  DUBAI_ZONES,
  getAllCountriesList,
  normalizeCountryCode,
  getCountryDisplayName,
  getStatesForCountry,
  resolveStateObject,
  getDistrictsForState,
  getExhaustiveLocations,
  expandBusinessKeywordVariants,
  deriveLeadGeo,
  computeGridBbox,
  geocodePlaceNominatim
};

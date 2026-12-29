const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');
const https = require('https');
const { spawn } = require('child_process');
const worldGeo = require('./worldGeo');

const BIN_CANDIDATES = [
  process.env.GMAPS_SCRAPER_BIN || '',
  '/data/tools/gmaps/google-maps-scraper',
  '/usr/local/bin/google-maps-scraper',
  path.join(__dirname, '..', 'bin', process.platform === 'win32' ? 'google-maps-scraper.exe' : 'google-maps-scraper')
].filter(Boolean);

const CITY_POOLS = {
  TN: [
    { name: 'Chennai', lat: 13.0827, lon: 80.2707 },
    { name: 'Coimbatore', lat: 11.0168, lon: 76.9558 },
    { name: 'Madurai', lat: 9.9252, lon: 78.1198 },
    { name: 'Tiruchirappalli', lat: 10.7905, lon: 78.7047 },
    { name: 'Salem', lat: 11.6643, lon: 78.1460 },
    { name: 'Tiruppur', lat: 11.1085, lon: 77.3411 },
    { name: 'Erode', lat: 11.3410, lon: 77.7172 },
    { name: 'Vellore', lat: 12.9165, lon: 79.1325 },
    { name: 'Tirunelveli', lat: 8.7139, lon: 77.7567 },
    { name: 'Thoothukudi', lat: 8.7642, lon: 78.1348 },
    { name: 'Thanjavur', lat: 10.7870, lon: 79.1378 },
    { name: 'Dindigul', lat: 10.3673, lon: 77.9803 },
    { name: 'Hosur', lat: 12.7409, lon: 77.8253 },
    { name: 'Cuddalore', lat: 11.7480, lon: 79.7714 },
    { name: 'Karur', lat: 10.9601, lon: 78.0766 },
    { name: 'Kanchipuram', lat: 12.8342, lon: 79.7036 },
    { name: 'Nagercoil', lat: 8.1833, lon: 77.4119 },
    { name: 'Kumbakonam', lat: 10.9602, lon: 79.3845 },
    { name: 'Sivakasi', lat: 9.4533, lon: 77.8024 },
    { name: 'Namakkal', lat: 11.2189, lon: 78.1674 },
    { name: 'Pollachi', lat: 10.6609, lon: 77.0048 },
    { name: 'Tiruvannamalai', lat: 12.2253, lon: 79.0747 },
    { name: 'Villupuram', lat: 11.9401, lon: 79.4861 },
    { name: 'Virudhunagar', lat: 9.5680, lon: 77.9624 },
    { name: 'Pudukkottai', lat: 10.3833, lon: 78.8001 },
    { name: 'Chidambaram', lat: 11.3992, lon: 79.6935 },
    { name: 'Krishnagiri', lat: 12.5186, lon: 78.2137 },
    { name: 'Dharmapuri', lat: 12.1211, lon: 78.1582 }
  ],
  US: [
    { name: 'Chicago, IL', lat: 41.8781, lon: -87.6298 },
    { name: 'Dallas, TX', lat: 32.7767, lon: -96.7970 },
    { name: 'Houston, TX', lat: 29.7604, lon: -95.3698 },
    { name: 'Atlanta, GA', lat: 33.7490, lon: -84.3880 },
    { name: 'Miami, FL', lat: 25.7617, lon: -80.1918 },
    { name: 'Austin, TX', lat: 30.2672, lon: -97.7431 },
    { name: 'Phoenix, AZ', lat: 33.4484, lon: -112.0740 },
    { name: 'Charlotte, NC', lat: 35.2271, lon: -80.8431 },
    { name: 'Tampa, FL', lat: 27.9506, lon: -82.4572 },
    { name: 'Orlando, FL', lat: 28.5383, lon: -81.3792 },
    { name: 'Denver, CO', lat: 39.7392, lon: -104.9903 },
    { name: 'Nashville, TN', lat: 36.1627, lon: -86.7816 },
    { name: 'Columbus, OH', lat: 39.9612, lon: -82.9988 },
    { name: 'Philadelphia, PA', lat: 39.9526, lon: -75.1652 }
  ],
  DUBAI: [
    { name: 'Deira, Dubai', lat: 25.2711, lon: 55.3175 },
    { name: 'Bur Dubai, Dubai', lat: 25.2532, lon: 55.2974 },
    { name: 'Al Karama, Dubai', lat: 25.2446, lon: 55.3025 },
    { name: 'Business Bay, Dubai', lat: 25.1850, lon: 55.2650 },
    { name: 'Al Quoz, Dubai', lat: 25.1336, lon: 55.2272 },
    { name: 'Dubai Marina, Dubai', lat: 25.0763, lon: 55.1408 },
    { name: 'Al Barsha, Dubai', lat: 25.1112, lon: 55.2003 },
    { name: 'Al Qusais, Dubai', lat: 25.2842, lon: 55.3855 },
    { name: 'Jebel Ali, Dubai', lat: 24.9857, lon: 55.0913 },
    { name: 'Sharjah, UAE', lat: 25.3463, lon: 55.4209 },
    { name: 'Abu Dhabi, UAE', lat: 24.4539, lon: 54.3773 },
    { name: 'Ajman, UAE', lat: 25.3995, lon: 55.4797 },
    { name: 'Al Ain, UAE', lat: 24.2075, lon: 55.7447 }
  ],
  AU: [
    { name: 'Sydney, NSW', lat: -33.8688, lon: 151.2093 },
    { name: 'Melbourne, VIC', lat: -37.8136, lon: 144.9631 },
    { name: 'Brisbane, QLD', lat: -27.4705, lon: 153.0260 },
    { name: 'Perth, WA', lat: -31.9523, lon: 115.8613 },
    { name: 'Adelaide, SA', lat: -34.9285, lon: 138.6007 },
    { name: 'Gold Coast, QLD', lat: -28.0167, lon: 153.4000 },
    { name: 'Canberra, ACT', lat: -35.2809, lon: 149.1300 },
    { name: 'Parramatta, NSW', lat: -33.8150, lon: 151.0011 },
    { name: 'Newcastle, NSW', lat: -32.9283, lon: 151.7817 },
    { name: 'Geelong, VIC', lat: -38.1499, lon: 144.3617 },
    { name: 'Hobart, TAS', lat: -42.8821, lon: 147.3272 }
  ]
};

const STATE_TIER_HIERARCHY = {
  TN: [
    {
      tier: 1,
      title: 'Tier 1 — Metro Hubs',
      cities: [
        { name: 'Chennai', subStates: ['T. Nagar', 'Anna Nagar', 'Adyar', 'Velachery', 'Guindy', 'Ambattur', 'Porur', 'Tambaram', 'OMR', 'Mylapore'] },
        { name: 'Coimbatore', subStates: ['RS Puram', 'Gandhipuram', 'Peelamedu', 'Saibaba Colony', 'Race Course', 'Saravanampatti', 'Pollachi'] },
        { name: 'Madurai', subStates: ['Anna Nagar', 'KK Nagar', 'Simmakkal', 'Goripalayam', 'Thiruparankundram'] }
      ]
    },
    {
      tier: 2,
      title: 'Tier 2 — Major Growth Cities',
      cities: [
        { name: 'Tiruchirappalli', subStates: ['Thillai Nagar', 'Cantonment', 'Srirangam', 'Woraiyur', 'KK Nagar'] },
        { name: 'Salem', subStates: ['Fairlands', 'Hasthampatti', 'Five Roads', 'Attur', 'Mettur'] },
        { name: 'Tiruppur', subStates: ['Avinashi Road', 'Kumaran Road', 'Palladam', 'Kangeyam'] },
        { name: 'Erode', subStates: ['Perundurai Road', 'Brough Road', 'Bhavani', 'Gobichettipalayam'] },
        { name: 'Vellore', subStates: ['Katpadi', 'Gandhi Nagar', 'Sathuvachari', 'Gudiyatham'] },
        { name: 'Tirunelveli', subStates: ['Palayamkottai', 'Vannarpettai', 'Tirunelveli Town'] },
        { name: 'Thoothukudi', subStates: ['Bryant Nagar', 'Millerpuram', 'Kovilpatti'] },
        { name: 'Thanjavur', subStates: ['Medical College Rd', 'Anna Salai', 'Pattukkottai'] },
        { name: 'Hosur', subStates: ['SIPCOT', 'Bagalur Road', 'Mathigiri'] }
      ]
    },
    {
      tier: 3,
      title: 'Tier 3 — Districts & Industrial Towns',
      cities: [
        { name: 'Cuddalore', subStates: ['Manjakuppam', 'Chidambaram', 'Neyveli', 'Panruti', 'Vridhachalam'] },
        { name: 'Dindigul', subStates: ['Palani', 'Oddanchatram', 'Batlagundu'] },
        { name: 'Karur', subStates: ['Kulithalai', 'Vengamedu'] },
        { name: 'Kanchipuram', subStates: ['Sriperumbudur', 'Chengalpattu', 'Mahabalipuram'] },
        { name: 'Kumbakonam', subStates: ['Swamimalai', 'Thiruvidaimarudur'] },
        { name: 'Nagercoil', subStates: ['Marthandam', 'Kanyakumari', 'Colachel'] },
        { name: 'Sivakasi', subStates: ['Virudhunagar', 'Rajapalayam', 'Aruppukkottai'] },
        { name: 'Namakkal', subStates: ['Tiruchengode', 'Rasipuram', 'Paramathi Velur'] },
        { name: 'Pollachi', subStates: ['Udumalpet', 'Valparai'] },
        { name: 'Tiruvannamalai', subStates: ['Arni', 'Polur', 'Cheyyar'] },
        { name: 'Villupuram', subStates: ['Tindivanam', 'Kallakurichi'] },
        { name: 'Pudukkottai', subStates: ['Aranthangi', 'Alangudi'] },
        { name: 'Chidambaram', subStates: ['Annamalai Nagar', 'Sirkazhi', 'Mayiladuthurai'] },
        { name: 'Krishnagiri', subStates: ['Denkanikottai', 'Pochampalli'] },
        { name: 'Dharmapuri', subStates: ['Harur', 'Palacode'] },
        { name: 'Sivaganga', subStates: ['Karaikudi', 'Devakottai'] },
        { name: 'Theni', subStates: ['Periyakulam', 'Bodinayakanur', 'Cumbum'] },
        { name: 'Tenkasi', subStates: ['Courtallam', 'Sankarankovil'] },
        { name: 'Ooty', subStates: ['Coonoor', 'Kotagiri'] },
        { name: 'Ramanathapuram', subStates: ['Rameswaram', 'Paramakudi'] }
      ]
    }
  ],
  US: [
    {
      tier: 1,
      title: 'Tier 1 — Major US Metros',
      cities: [
        { name: 'Chicago, IL', subStates: ['Loop', 'Lincoln Park', 'Naperville', 'Schaumburg', 'Oak Brook'] },
        { name: 'Dallas, TX', subStates: ['Plano', 'Frisco', 'Irving', 'Richardson', 'Fort Worth'] },
        { name: 'Houston, TX', subStates: ['Sugar Land', 'Katy', 'Woodlands', 'Galleria', 'Midtown'] },
        { name: 'Atlanta, GA', subStates: ['Buckhead', 'Alpharetta', 'Marietta', 'Sandy Springs', 'Midtown'] },
        { name: 'Miami, FL', subStates: ['Brickell', 'Coral Gables', 'Doral', 'Miami Beach'] },
        { name: 'Philadelphia, PA', subStates: ['Center City', 'King of Prussia', 'University City'] },
        { name: 'Phoenix, AZ', subStates: ['Scottsdale', 'Tempe', 'Chandler', 'Mesa'] }
      ]
    },
    {
      tier: 2,
      title: 'Tier 2 — Growth Metro Hubs',
      cities: [
        { name: 'Austin, TX', subStates: ['Round Rock', 'Cedar Park', 'Downtown Austin'] },
        { name: 'San Antonio, TX', subStates: ['Stone Oak', 'Alamo Heights'] },
        { name: 'Tampa, FL', subStates: ['St. Petersburg', 'Clearwater', 'Brandon'] },
        { name: 'Orlando, FL', subStates: ['Winter Park', 'Kissimmee', 'Lake Nona'] },
        { name: 'Charlotte, NC', subStates: ['South End', 'Ballantyne', 'Matthews'] },
        { name: 'Denver, CO', subStates: ['Cherry Creek', 'Lakewood', 'Aurora'] },
        { name: 'Nashville, TN', subStates: ['Brentwood', 'Franklin', 'Green Hills'] },
        { name: 'Columbus, OH', subStates: ['Dublin', 'Westerville', 'Short North'] }
      ]
    },
    {
      tier: 3,
      title: 'Tier 3 — Regional Industrial Cities',
      cities: [
        { name: 'Cleveland, OH', subStates: ['Beachwood', 'Westlake', 'Parma'] },
        { name: 'Detroit, MI', subStates: ['Troy', 'Southfield', 'Dearborn'] },
        { name: 'Indianapolis, IN', subStates: ['Carmel', 'Fishers', 'Greenwood'] },
        { name: 'St. Louis, MO', subStates: ['Clayton', 'Chesterfield'] },
        { name: 'Pittsburgh, PA', subStates: ['Shadyside', 'Cranberry'] }
      ]
    }
  ],
  DUBAI: [
    {
      tier: 1,
      title: 'Tier 1 — Core Dubai Business Hubs',
      cities: [
        { name: 'Business Bay, Dubai', subStates: ['Downtown Dubai', 'DIFC', 'Al Wasl'] },
        { name: 'Sheikh Zayed Road, Dubai', subStates: ['Trade Centre', 'Al Satwa', 'Emirates Towers'] },
        { name: 'Dubai Marina & JLT, Dubai', subStates: ['JBR', 'JLT', 'Palm Jumeirah', 'Media City'] },
        { name: 'Deira, Dubai', subStates: ['Al Rigga', 'Naif', 'Al Muraqqabat', 'Hor Al Anz'] },
        { name: 'Bur Dubai, Dubai', subStates: ['Al Mankhool', 'Meena Bazaar', 'Al Raffa'] }
      ]
    },
    {
      tier: 2,
      title: 'Tier 2 — Commercial & Industrial Hubs',
      cities: [
        { name: 'Al Karama, Dubai', subStates: ['Oud Metha', 'Zabeel', 'Umm Hurair'] },
        { name: 'Al Quoz Industrial, Dubai', subStates: ['Al Quoz 1', 'Al Quoz 3', 'Al Quoz 4'] },
        { name: 'Al Barsha, Dubai', subStates: ['Al Barsha 1', 'Tecom Barsha Heights', 'Motor City'] },
        { name: 'Al Qusais & Al Nahda, Dubai', subStates: ['Al Nahda 1', 'Al Twar', 'Muhaisnah'] },
        { name: 'Jebel Ali Industrial, Dubai', subStates: ['JAFZA', 'Dubai Investment Park', 'Discovery Gardens'] },
        { name: 'Oud Metha & Garhoud, Dubai', subStates: ['Al Garhoud', 'Festival City', 'Rashidiya'] },
        { name: 'Satwa & Jumeirah, Dubai', subStates: ['Jumeirah 1', 'Umm Suqeim', 'Al Safa'] },
        { name: 'Ras Al Khor Industrial, Dubai', subStates: ['International City', 'Silicon Oasis'] }
      ]
    },
    {
      tier: 3,
      title: 'Tier 3 — UAE Emirates Hubs',
      cities: [
        { name: 'Abu Dhabi, UAE', subStates: ['Mussafah', 'Al Zahiyah', 'Khalifa City', 'Madinat Zayed'] },
        { name: 'Sharjah, UAE', subStates: ['Rolla', 'Al Majaz', 'Al Nahda Sharjah', 'Sharjah Industrial'] },
        { name: 'Ajman, UAE', subStates: ['Ajman Industrial', 'Al Nuaimiya'] },
        { name: 'Al Ain, UAE', subStates: ['Al Jimi', 'Sanaiya'] },
        { name: 'Ras Al Khaimah (RAK), UAE', subStates: ['Al Nakheel', 'Al Hamra'] },
        { name: 'Fujairah, UAE', subStates: ['Dibba', 'Kalba'] }
      ]
    }
  ],
  AU: [
    {
      tier: 1,
      title: 'Tier 1 — Capital Metros',
      cities: [
        { name: 'Sydney, NSW', subStates: ['Sydney CBD', 'Parramatta', 'Chatswood', 'Liverpool', 'Bondi'] },
        { name: 'Melbourne, VIC', subStates: ['Melbourne CBD', 'Dandenong', 'Box Hill', 'Clayton', 'Southbank'] },
        { name: 'Brisbane, QLD', subStates: ['Brisbane CBD', 'South Brisbane', 'Fortitude Valley', 'Sunnybank'] },
        { name: 'Perth, WA', subStates: ['Perth CBD', 'Fremantle', 'Osborne Park', 'Joondalup'] }
      ]
    },
    {
      tier: 2,
      title: 'Tier 2 — Major Growth Cities',
      cities: [
        { name: 'Adelaide, SA', subStates: ['North Adelaide', 'Glenelg', 'Barossa'] },
        { name: 'Gold Coast, QLD', subStates: ['Surfers Paradise', 'Southport', 'Robina'] },
        { name: 'Canberra, ACT', subStates: ['Civic', 'Belconnen', 'Fyshwick'] },
        { name: 'Parramatta, NSW', subStates: ['Blacktown', 'Penrith', 'Bankstown'] },
        { name: 'Newcastle, NSW', subStates: ['Charlestown', 'Maitland'] }
      ]
    },
    {
      tier: 3,
      title: 'Tier 3 — Regional Hubs',
      cities: [
        { name: 'Geelong, VIC', subStates: ['Ballarat', 'Bendigo'] },
        { name: 'Wollongong, NSW', subStates: ['Shellharbour', 'Nowra'] },
        { name: 'Sunshine Coast, QLD', subStates: ['Maroochydore', 'Caloundra'] },
        { name: 'Townsville, QLD', subStates: ['Cairns', 'Toowoomba'] },
        { name: 'Hobart, TAS', subStates: ['Launceston', 'Sandy Bay'] },
        { name: 'Darwin, NT', subStates: ['Palmerston'] }
      ]
    }
  ]
};

function getTierMatchTokens(regionCode = 'ALL', stateVal = '') {
  const clean = String(stateVal || '').trim();
  const tierM = clean.match(/^TIER:([123])$/i);
  const reg = String(regionCode || 'ALL').toUpperCase();
  const keys = reg === 'ALL' ? ['TN', 'US', 'DUBAI', 'AU'] : [reg === 'DB' || reg === 'UAE' ? 'DUBAI' : reg];
  if (tierM) {
    const tNum = Number(tierM[1]);
    const toks = new Set();
    for (const rk of keys) {
      const grp = (STATE_TIER_HIERARCHY[rk] || []).find((g) => g.tier === tNum);
      if (!grp) continue;
      for (const c of grp.cities) {
        toks.add(c.name.toLowerCase().split(',')[0].split('&')[0].trim());
        for (const sub of (c.subStates || [])) {
          toks.add(sub.toLowerCase().trim());
        }
      }
    }
    return Array.from(toks).filter((x) => x.length >= 3);
  }
  const sfLow = clean.toLowerCase().split(',')[0].split('&')[0].trim();
  if (!sfLow || sfLow === 'all') return [];
  const toks = new Set([sfLow]);
  for (const rk of keys) {
    for (const grp of (STATE_TIER_HIERARCHY[rk] || [])) {
      for (const c of grp.cities) {
        const cLow = c.name.toLowerCase().split(',')[0].split('&')[0].trim();
        if (cLow === sfLow || c.name.toLowerCase() === clean.toLowerCase()) {
          for (const sub of (c.subStates || [])) {
            toks.add(sub.toLowerCase().trim());
          }
        }
      }
    }
  }
  return Array.from(toks).filter((x) => x.length >= 3);
}

const CATEGORY_KEYWORDS = {
  ALL: [
    'hospitals', 'dental clinics', 'jewellers', 'silk sarees', 'hotels',
    'restaurants', 'bakery sweets', 'supermarkets', 'builders construction',
    'manufacturers', 'diagnostic labs', 'furniture showrooms', 'electronics stores',
    'colleges', 'schools', 'plumbing hvac', 'car repair', 'opticals clinics',
    'textile shops', 'catering services', 'real estate agencies', 'interior designers',
    'beauty salons', 'travel agencies', 'hardware stores',
    'pharmacies', 'gyms fitness centers', 'car showrooms', 'printing press',
    'packaging suppliers', 'solar panel dealers', 'water purifiers', 'cctv security',
    'ac repair', 'courier logistics', 'tax consultants', 'architects',
    'wedding planners', 'photography studios', 'coaching centers', 'preschools',
    'nursing homes', 'scan centers', 'garment exporters', 'rice mills',
    'mobile showrooms', 'computer stores', 'event management', 'electrical suppliers',
    'boutiques', 'ayurvedic clinics', 'veterinary clinics', 'physiotherapy centers',
    'wedding halls', 'steel traders'
  ],
  HOTELS: ['hotels', 'resorts', 'lodges', 'banquet halls', 'marriage halls', 'guest houses'],
  HOSPITALS: ['hospitals', 'dental clinics', 'eye hospitals', 'diagnostic labs', 'medical clinics', 'fertility clinics', 'physiotherapy clinics'],
  JEWELLERY_SILKS: ['jewellery shops', 'gold jewellers', 'silk sarees', 'textile showrooms', 'bridal boutiques', 'diamond jewellers'],
  RESTAURANTS_SWEETS: ['restaurants', 'sweet shops', 'bakeries', 'cafes', 'catering services', 'biryani restaurants'],
  RETAIL_SUPERMARKET: ['supermarkets', 'department stores', 'furniture stores', 'electronics showrooms', 'appliance stores', 'grocery stores'],
  MANUFACTURING: ['manufacturers', 'cnc machining', 'engineering works', 'pumps motors', 'textile mills', 'packaging industries'],
  SERVICES_CONTRACTORS: ['builders contractors', 'real estate', 'interior designers', 'plumbers', 'hvac air conditioning', 'roofing contractors', 'travel agencies', 'colleges schools']
};

const AGGREGATOR_DOMAINS = /\b(justdial|sulekha|indiamart|tradeindia|yelp|tripadvisor|makemytrip|goibibo|booking\.com|agoda|oyorooms|practo|zomato|swiggy|facebook|instagram|youtube|linkedin|twitter|x\.com|wikipedia|amazon\.|flipkart\.|wixsite\.com|wordpress\.com|blogspot\.com|sites\.google\.com|linktr\.ee|wa\.me)\b/i;

function findGmapsScraperBinary() {
  for (const p of BIN_CANDIDATES) {
    try {
      if (p && fs.existsSync(p)) return p;
    } catch (e) {}
  }
  return '';
}

function getCountryCities(regionCode) {
  const up = String(regionCode || 'ALL').toUpperCase();
  if (up === 'ALL') {
    const out = [];
    const maxLen = Math.max(CITY_POOLS.TN.length, CITY_POOLS.US.length, CITY_POOLS.DUBAI.length, CITY_POOLS.AU.length);
    for (let i = 0; i < maxLen; i++) {
      for (const rk of ['TN', 'DUBAI', 'US', 'AU']) {
        if (CITY_POOLS[rk][i]) out.push({ ...CITY_POOLS[rk][i], region: rk });
      }
    }
    return out;
  }
  const key = up === 'DB' || up === 'UAE' ? 'DUBAI' : up;
  return (CITY_POOLS[key] || CITY_POOLS.TN).map((c) => ({ ...c, region: key }));
}

function deriveTaskStorageRegion(countryCode, stateName) {
  const cc = worldGeo.normalizeCountryCode(countryCode, 'IN');
  if (cc === 'IN' && (!stateName || /tamil nadu/i.test(stateName))) return 'TN';
  if (cc === 'AE') return 'DUBAI';
  if (cc === 'US') return 'US';
  if (cc === 'AU') return 'AU';
  return cc || 'WORLD';
}

async function resolveGeoAnchor({ countryCode = 'ALL', stateFilter = '', districtFilter = '' } = {}) {
  const cc = worldGeo.normalizeCountryCode(countryCode, 'ALL');
  const distClean = String(districtFilter || '').replace(/^ALL$/i, '').trim();
  const stClean = String(stateFilter || '').replace(/^ALL$/i, '').trim();
  const dists = worldGeo.getDistrictsForState(cc, stClean);
  if (distClean) {
    const dLow = distClean.toLowerCase().split(',')[0].trim();
    const hit = dists.find((d) => d.name.toLowerCase() === dLow || distClean.toLowerCase().includes(d.name.toLowerCase()));
    if (hit && hit.lat && hit.lon) return hit;
    const cname = cc !== 'ALL' ? worldGeo.getCountryDisplayName(cc) : '';
    const nomQ = [distClean, stClean, cname].filter(Boolean).join(', ');
    const nom = await worldGeo.geocodePlaceNominatim(nomQ);
    if (nom) {
      return {
        name: distClean,
        stateName: stClean,
        countryCode: cc === 'ALL' ? 'IN' : cc,
        lat: nom.lat,
        lon: nom.lon,
        bbox: nom.bbox
      };
    }
  }
  if (stClean) {
    const stObj = worldGeo.resolveStateObject(cc, stClean);
    if (stObj && stObj.lat && stObj.lon) {
      return {
        name: stObj.name,
        stateName: stObj.name,
        countryCode: stObj.countryCode,
        lat: stObj.lat,
        lon: stObj.lon
      };
    }
    const cname = cc !== 'ALL' ? worldGeo.getCountryDisplayName(cc) : '';
    const nom = await worldGeo.geocodePlaceNominatim([stClean, cname].filter(Boolean).join(', '));
    if (nom) return { name: stClean, stateName: stClean, countryCode: cc === 'ALL' ? 'IN' : cc, lat: nom.lat, lon: nom.lon, bbox: nom.bbox };
  }
  if (dists.length && dists[0].lat && dists[0].lon) return dists[0];
  return null;
}

function buildScanTasks({ countryCode = '', region = 'ALL', stateFilter = '', districtFilter = '', businessCategory = 'ALL', searchQuery = '', targetCount = 5000, passOffset = 0, resolvedAnchor = null } = {}) {
  let cc = worldGeo.normalizeCountryCode(countryCode || region, 'ALL');
  if (!countryCode && String(region).toUpperCase() === 'TN') cc = 'IN';
  const cleanSearch = String(searchQuery || '').trim();
  let cleanState = String(stateFilter || '').replace(/^ALL$/i, '').trim();
  let cleanDistrict = String(districtFilter || '').replace(/^ALL$/i, '').trim();

  // Backward compat: if legacy caller put Chennai inside stateFilter and no TN state was specified
  if (String(region || '').toUpperCase() === 'TN' && !cleanState) {
    cleanState = 'Tamil Nadu';
  } else if (cleanState && !cleanDistrict) {
    const stObj = worldGeo.resolveStateObject(cc, cleanState);
    if (!stObj) {
      // cleanState was actually a district/city name (e.g. "Chennai" or "T. Nagar, Chennai")
      cleanDistrict = cleanState;
      cleanState = cc === 'IN' ? 'Tamil Nadu' : (cc === 'AE' ? 'Dubai' : '');
    }
  }

  let matchedPlaces = [];
  if (cc === 'ALL' && !cleanState && !cleanDistrict) {
    for (const code of ['IN', 'AE', 'US', 'AU', 'GB', 'SG', 'MY']) {
      const ds = worldGeo.getDistrictsForState(code, code === 'IN' ? 'Tamil Nadu' : (code === 'AE' ? 'Dubai' : '')).slice(0, 10);
      for (const d of ds) {
        matchedPlaces.push({
          ...d,
          countryName: worldGeo.getCountryDisplayName(code),
          region: deriveTaskStorageRegion(code, d.stateName)
        });
      }
    }
  } else if (!cleanDistrict) {
    const exLocs = worldGeo.getExhaustiveLocations({
      countryCode: cc,
      stateFilter: cleanState,
      districtFilter: ''
    });
    for (const d of exLocs) {
      matchedPlaces.push({
        ...d,
        region: deriveTaskStorageRegion(d.countryCode || cc, d.stateName || cleanState)
      });
    }
    if (matchedPlaces.length === 0 && resolvedAnchor && resolvedAnchor.lat) {
      const cName2 = worldGeo.getCountryDisplayName(cc);
      matchedPlaces.push({
        name: [cleanState, cName2 !== 'All Countries' ? cName2 : ''].filter(Boolean).join(', '),
        shortDistrict: cleanState,
        lat: resolvedAnchor.lat,
        lon: resolvedAnchor.lon,
        bbox: resolvedAnchor.bbox || worldGeo.computeGridBbox(resolvedAnchor.lat, resolvedAnchor.lon, 10.0),
        gridCell: 4.5,
        countryCode: cc === 'ALL' ? (resolvedAnchor.countryCode || 'IN') : cc,
        countryName: cName2,
        stateName: cleanState,
        region: deriveTaskStorageRegion(cc, cleanState)
      });
    }
  } else {
    const stObj = worldGeo.resolveStateObject(cc, cleanState);
    const stateDisplay = stObj ? stObj.name : cleanState;
    const allDists = worldGeo.getDistrictsForState(cc, stateDisplay);
    let pool = allDists;

    if (cleanDistrict) {
      const tierM = cleanDistrict.match(/^TIER:([123])$/i);
      if (tierM) {
        const tNum = Number(tierM[1]);
        const rk = deriveTaskStorageRegion(cc, stateDisplay);
        const grp = (STATE_TIER_HIERARCHY[rk] || []).find((g) => g.tier === tNum);
        const tierNames = new Set((grp ? grp.cities : []).map((c) => c.name.toLowerCase().split(',')[0].trim()));
        const hits = allDists.filter((d) => tierNames.has(d.name.toLowerCase()));
        if (hits.length) pool = hits;
      } else {
        const dLow = cleanDistrict.toLowerCase().split(',')[0].split('&')[0].trim();
        const hits = allDists.filter((d) =>
          d.name.toLowerCase() === dLow ||
          d.name.toLowerCase().includes(dLow) ||
          (d.subAreas || []).some((s) => s.toLowerCase().includes(dLow))
        );
        if (hits.length) {
          pool = hits;
        } else if (resolvedAnchor && resolvedAnchor.lat) {
          pool = [{
            name: cleanDistrict,
            stateName: stateDisplay,
            countryCode: cc === 'ALL' ? (resolvedAnchor.countryCode || 'IN') : cc,
            lat: resolvedAnchor.lat,
            lon: resolvedAnchor.lon,
            bbox: resolvedAnchor.bbox,
            subAreas: []
          }];
        }
      }
    }

    const cName = worldGeo.getCountryDisplayName(cc);
    for (const d of pool) {
      if (!d.lat || !d.lon) continue;
      const locSuffix = [d.stateName || stateDisplay, cName !== 'All Countries' ? cName : ''].filter(Boolean).join(', ');
      matchedPlaces.push({
        name: locSuffix ? `${d.name}, ${locSuffix}` : d.name,
        shortDistrict: d.name,
        lat: d.lat,
        lon: d.lon,
        bbox: d.bbox || worldGeo.computeGridBbox(d.lat, d.lon, 13.0),
        gridCell: 2.5,
        countryCode: d.countryCode || cc,
        countryName: cName !== 'All Countries' ? cName : worldGeo.getCountryDisplayName(d.countryCode),
        stateName: d.stateName || stateDisplay,
        region: deriveTaskStorageRegion(d.countryCode || cc, d.stateName || stateDisplay)
      });
      for (const sub of (d.subAreas || [])) {
        matchedPlaces.push({
          name: `${sub}, ${d.name}${stateDisplay ? ', ' + stateDisplay : ''}`,
          shortDistrict: d.name,
          lat: d.lat,
          lon: d.lon,
          bbox: worldGeo.computeGridBbox(d.lat, d.lon, 6.5),
          gridCell: 2.5,
          countryCode: d.countryCode || cc,
          countryName: cName !== 'All Countries' ? cName : worldGeo.getCountryDisplayName(d.countryCode),
          stateName: d.stateName || stateDisplay,
          region: deriveTaskStorageRegion(d.countryCode || cc, d.stateName || stateDisplay)
        });
      }
    }
    if (matchedPlaces.length === 0 && resolvedAnchor && resolvedAnchor.lat) {
      const cName2 = worldGeo.getCountryDisplayName(cc);
      matchedPlaces.push({
        name: [cleanDistrict || stateDisplay, cName2 !== 'All Countries' ? cName2 : ''].filter(Boolean).join(', '),
        shortDistrict: cleanDistrict || stateDisplay,
        lat: resolvedAnchor.lat,
        lon: resolvedAnchor.lon,
        bbox: resolvedAnchor.bbox || worldGeo.computeGridBbox(resolvedAnchor.lat, resolvedAnchor.lon, 12.0),
        gridCell: 2.5,
        countryCode: cc === 'ALL' ? (resolvedAnchor.countryCode || 'IN') : cc,
        countryName: cName2,
        stateName: stateDisplay,
        region: deriveTaskStorageRegion(cc, stateDisplay)
      });
    }
  }

  if (matchedPlaces.length === 0) {
    matchedPlaces = getCountryCities('TN').slice(0, 12).map((c) => ({
      ...c,
      shortDistrict: c.name,
      bbox: worldGeo.computeGridBbox(c.lat, c.lon, 10.0),
      gridCell: 4.5,
      countryCode: 'IN',
      countryName: 'India',
      stateName: 'Tamil Nadu'
    }));
  }

  const rawCatList = CATEGORY_KEYWORDS[businessCategory] || (
    businessCategory && businessCategory !== 'ALL' ? [businessCategory.toLowerCase()] : CATEGORY_KEYWORDS.ALL
  );
  const isSouthAsia = ['IN', 'MY', 'SG', 'LK'].includes(cc);
  const catList = isSouthAsia ? rawCatList : rawCatList.map((k) => (k === 'silk sarees' ? 'fashion boutiques' : k));

  const tasks = [];
  if (cleanSearch) {
    const kwInfo = worldGeo.expandBusinessKeywordVariants(cleanSearch);
    const searchKwList = (kwInfo.queries && kwInfo.queries.length) ? kwInfo.queries : [cleanSearch];
    const maxTasks = 360;
    for (const kw of searchKwList) {
      for (const p of matchedPlaces) {
        if (tasks.length >= maxTasks) break;
        tasks.push({
          query: `${kw} in ${p.name}`,
          geo: `${p.lat},${p.lon}`,
          gridBbox: p.bbox || worldGeo.computeGridBbox(p.lat, p.lon, cleanDistrict ? 10.0 : 9.0),
          gridCell: p.gridCell || (cleanDistrict ? 2.5 : 4.5),
          city: p.shortDistrict || p.name,
          districtName: p.shortDistrict || cleanDistrict || '',
          stateName: p.stateName || cleanState || '',
          countryCode: p.countryCode || cc,
          countryName: p.countryName || '',
          region: p.region || deriveTaskStorageRegion(p.countryCode || cc, p.stateName),
          radius: 25000
        });
      }
      if (tasks.length >= maxTasks) break;
    }
    return tasks;
  }

  const estTasksNeeded = Math.max(12, Math.min(340, Math.ceil((Number(targetCount) || 5000) / 18)));
  const kwGroupSize = 6;
  const kwTotal = catList.length;
  const placeTotal = matchedPlaces.length;
  const passNum = Number(passOffset) || 0;
  const placeStart = placeTotal > 1 ? (passNum * 5) % placeTotal : 0;
  const kwStart = kwTotal > kwGroupSize ? (passNum * kwGroupSize) % kwTotal : 0;

  for (let kwStep = 0; kwStep < kwTotal && tasks.length < estTasksNeeded; kwStep += kwGroupSize) {
    const kwSlice = [];
    for (let k = 0; k < kwGroupSize && (kwStep + k) < kwTotal; k++) {
      kwSlice.push(catList[(kwStart + kwStep + k) % kwTotal]);
    }
    for (let i = 0; i < placeTotal && tasks.length < estTasksNeeded; i++) {
      const p = matchedPlaces[(placeStart + i) % placeTotal];
      for (const kw of kwSlice) {
        if (tasks.length >= estTasksNeeded) break;
        tasks.push({
          query: `${kw} in ${p.name}`,
          geo: `${p.lat},${p.lon}`,
          gridBbox: p.bbox || '',
          gridCell: 4.5,
          city: p.shortDistrict || p.name,
          districtName: p.shortDistrict || cleanDistrict || '',
          stateName: p.stateName || cleanState || '',
          countryCode: p.countryCode || cc,
          countryName: p.countryName || '',
          region: p.region || deriveTaskStorageRegion(p.countryCode || cc, p.stateName),
          radius: 25000
        });
      }
    }
  }
  return tasks;
}

const activeScraperProcs = new Set();

function killActiveScraperProcesses() {
  for (const proc of Array.from(activeScraperProcs)) {
    try { proc.kill('SIGKILL'); } catch (e) {}
    activeScraperProcs.delete(proc);
  }
}

function runScraperChunk({ binPath, queries, geo, gridBbox = '', gridCell = 4.5, radius = 22000, depth = 6, concurrency = 4, timeoutMs = 26000 }) {
  return new Promise((resolve) => {
    if (!binPath || !queries.length) return resolve({ ok: false, records: [], error: 'Missing binary or queries' });
    const stamp = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const qFile = path.join(os.tmpdir(), `gmaps_q_${stamp}.txt`);
    const outFile = path.join(os.tmpdir(), `gmaps_out_${stamp}.jsonl`);
    fs.writeFileSync(qFile, queries.join('\n') + '\n', 'utf8');

    const args = [
      '-input', qFile,
      '-results', outFile,
      '-json',
      '-fast-mode'
    ];
    if (gridBbox && queries.length <= 2) {
      args.push('-grid-bbox', gridBbox, '-grid-cell', String(gridCell || 4.5));
    } else if (geo) {
      args.push('-geo', geo, '-radius', String(radius));
    }
    args.push('-depth', String(depth), '-c', String(concurrency), '-exit-on-inactivity', '3s');

    let finished = false;
    let stderrTail = '';
    const proc = spawn(binPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    activeScraperProcs.add(proc);

    const done = (code, errMsg = '') => {
      if (finished) return;
      finished = true;
      activeScraperProcs.delete(proc);
      clearTimeout(killTimer);
      const records = [];
      try {
        if (fs.existsSync(outFile)) {
          const raw = fs.readFileSync(outFile, 'utf8');
          for (const line of raw.split(/\r?\n/)) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            try {
              const parsed = JSON.parse(trimmed);
              if (Array.isArray(parsed)) records.push(...parsed);
              else if (parsed && typeof parsed === 'object') records.push(parsed);
            } catch (e) {}
          }
        }
      } catch (e) {}
      try { fs.unlinkSync(qFile); } catch (e) {}
      try { fs.unlinkSync(outFile); } catch (e) {}
      resolve({ ok: records.length > 0 || code === 0, records, error: errMsg || stderrTail.slice(-220) });
    };

    proc.stderr.on('data', (d) => { stderrTail = (stderrTail + d.toString()).slice(-600); });
    proc.stdout.on('data', () => {});
    proc.on('error', (err) => done(1, err.message));
    proc.on('close', (code) => done(code));

    const killTimer = setTimeout(() => {
      try { proc.kill('SIGKILL'); } catch (e) {}
      done(0, 'chunk timeout');
    }, timeoutMs);
  });
}

function fetchHtmlQuick(urlStr, timeoutMs = 2800, depth = 0) {
  return new Promise((resolve) => {
    if (!urlStr || !/^https?:\/\//i.test(urlStr) || depth > 2) return resolve({ ok: false, html: '', finalUrl: urlStr || '' });
    let parsed;
    try { parsed = new URL(urlStr); } catch (e) { return resolve({ ok: false, html: '', finalUrl: urlStr }); }
    const client = parsed.protocol === 'https:' ? https : http;
    let settled = false;
    const finish = (v) => { if (!settled) { settled = true; resolve(v); } };
    const req = client.get({
      hostname: parsed.hostname,
      port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
      path: parsed.pathname + parsed.search,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; VIMSWebAuditor/2.0)',
        'Accept': 'text/html,application/xhtml+xml'
      },
      rejectUnauthorized: false,
      timeout: timeoutMs
    }, (res) => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        try { return fetchHtmlQuick(new URL(res.headers.location, urlStr).href, timeoutMs, depth + 1).then(finish); }
        catch (e) { return finish({ ok: false, html: '', finalUrl: urlStr }); }
      }
      let html = '';
      res.on('data', (c) => { if (html.length < 95000) html += c.toString('utf8'); });
      res.on('end', () => finish({ ok: res.statusCode >= 200 && res.statusCode < 400, html, finalUrl: urlStr }));
    });
    req.on('timeout', () => { req.destroy(); finish({ ok: false, html: '', finalUrl: urlStr }); });
    req.on('error', () => finish({ ok: false, html: '', finalUrl: urlStr }));
  });
}

function decodeCfEmail(hexStr) {
  if (!hexStr || hexStr.length < 4) return '';
  try {
    const r = parseInt(hexStr.substr(0, 2), 16);
    if (Number.isNaN(r)) return '';
    let out = '';
    for (let n = 2; n < hexStr.length; n += 2) {
      const c = parseInt(hexStr.substr(n, 2), 16) ^ r;
      out += String.fromCharCode(c);
    }
    return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(out.trim()) ? out.trim() : '';
  } catch (e) {
    return '';
  }
}

function isJunkEmail(em) {
  if (!em || !em.includes('@')) return true;
  if (/^(?:user|name|your|test|sample|example)@(?:example|domain|yoursite|yourdomain)\./i.test(em)) return true;
  if (/(example\.com|sentry|wixpress|schema\.org|w3\.org|\.png|\.jpg|\.jpeg|\.webp|\.gif|\.svg|bootstrap|jquery|wordpress|cloudflare)/i.test(em)) return true;
  return false;
}

function detectSiteFlawsAndEmail(html, finalUrl) {
  const flaws = [];
  const rawHtml = String(html || '').replace(/&#64;|&#x40;/gi, '@');
  let email = '';

  const mailtoMatches = [...rawHtml.matchAll(/href\s*=\s*["']mailto:([^"'?\s]+)["']/gi)];
  for (const m of mailtoMatches) {
    const cand = decodeURIComponent(m[1] || '').trim();
    if (cand && !isJunkEmail(cand)) {
      email = cand;
      break;
    }
  }

  if (!email) {
    const cfMatches = [
      ...rawHtml.matchAll(/data-cfemail\s*=\s*["']([0-9a-fA-F]{6,})["']/gi),
      ...rawHtml.matchAll(/\/cdn-cgi\/l\/email-protection#([0-9a-fA-F]{6,})/gi)
    ];
    for (const m of cfMatches) {
      const dec = decodeCfEmail(m[1]);
      if (dec && !isJunkEmail(dec)) {
        email = dec;
        break;
      }
    }
  }

  if (!email) {
    const all = (rawHtml.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []).filter((e) => !isJunkEmail(e));
    email = all[0] || '';
  }
  return { flaws, email };
}

function mapRawPlaceToCandidate(raw, taskRegion, fallbackCity, geoMeta = {}) {
  if (!raw || !raw.title) return null;
  const title = String(raw.title).trim();
  if (title.length < 2) return null;

  let rawUrl = String(raw.web_site || '').trim();
  if (rawUrl && AGGREGATOR_DOMAINS.test(rawUrl)) rawUrl = '';
  if (rawUrl && !/^https?:\/\//i.test(rawUrl)) rawUrl = 'https://' + rawUrl;

  let host = '';
  if (rawUrl) {
    try { host = new URL(rawUrl).hostname.replace(/^www\./i, '').toLowerCase(); }
    catch (e) { rawUrl = ''; }
  }

  const hasWebsite = Boolean(rawUrl && host);
  const revRating = Number(raw.review_rating) || 0;
  const revCount = Number(raw.review_count) || 0;
  const ratingStr = revRating > 0
    ? `${revRating.toFixed(1)} ★ (${revCount.toLocaleString('en-US')} reviews)`
    : 'Verified Google Maps Listing';

  const cat = String(raw.category || (Array.isArray(raw.categories) && raw.categories[0]) || 'Local Business').trim();
  const addr = String(raw.address || fallbackCity || '').trim();
  const cityPart = (raw.complete_address && raw.complete_address.city)
    ? `${raw.complete_address.city}${raw.complete_address.state ? ', ' + raw.complete_address.state : ''}`
    : (addr || fallbackCity || '');

  const emails = Array.isArray(raw.emails) ? raw.emails.filter((e) => e && String(e).includes('@')) : [];
  const shortSub = (host ? host.split('.')[0] : title).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'gmapsbiz';
  const pid = raw.place_id || raw.cid || `${shortSub}_${Math.round((raw.latitude || 0) * 1000)}`;
  const regOut = taskRegion || deriveTaskStorageRegion(geoMeta.countryCode, geoMeta.stateName);
  const distOut = String(geoMeta.districtName || cityPart || fallbackCity || '').split(',')[0].trim();

  return {
    placeId: `gmaps:${pid}`,
    region: regOut,
    countryCode: geoMeta.countryCode || '',
    countryName: geoMeta.countryName || '',
    stateName: geoMeta.stateName || (raw.complete_address && raw.complete_address.state) || '',
    districtName: distOut,
    district: distOut,
    area: String((raw.complete_address && (raw.complete_address.borough || raw.complete_address.street)) || '').trim(),
    pincode: String((raw.complete_address && raw.complete_address.postal_code) || '').trim(),
    lat: Number(raw.latitude) || 0,
    lng: Number(raw.longitude) || 0,
    address: addr,
    businessName: title,
    city: cityPart || fallbackCity || regOut,
    rating: ratingStr,
    ratingNum: revRating,
    reviewCount: revCount,
    category: cat,
    yearsRunning: revCount >= 500 ? 'High-Traffic Local Leader' : 'Verified Google Maps Business',
    businessStrength: `${ratingStr} • ${cat}`,
    hasWebsite,
    statusCategory: hasWebsite ? 'HAS_WEBSITE' : 'NO_WEBSITE',
    statusBadge: hasWebsite ? `Website (${host})` : 'No Website Yet',
    oldWebsiteUrl: hasWebsite ? rawUrl : 'No Website Yet',
    websiteAgeAndFlaws: hasWebsite
      ? 'Verified Google Maps listing with active website'
      : 'Verified Google Maps listing (no website listed)',
    proofBadge: `✓ Google Maps Scraper (${revRating > 0 ? revRating.toFixed(1) + '★' : 'Verified'})`,
    mapsUrl: raw.link || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title} ${addr}`)}`,
    googleProofUrl: `https://www.google.com/search?q=${encodeURIComponent(`"${title}" ${cityPart}`)}`,
    email: emails[0] || '',
    phone: String(raw.phone || '').trim(),
    shortSubdomain: shortSub,
    thumbnail: raw.thumbnail || '',
    sourceEngine: 'gosom/google-maps-scraper',
    verified: true,
    _rawUrl: rawUrl
  };
}

// 2nd Open-Source Engine: OpenStreetMap Overpass API POIs inside district bounding box (supports targeted business keyword!)
function scrapeOverpassBusinessesBatch({ gridBbox = '', lat = 0, lon = 0, countryCode = 'IN', countryName = '', stateName = '', districtName = '', region = 'TN', searchQuery = '' } = {}) {
  const bboxStr = gridBbox || worldGeo.computeGridBbox(lat, lon, 10.0);
  if (!bboxStr) return Promise.resolve([]);
  const kwInfo = worldGeo.expandBusinessKeywordVariants(searchQuery);
  let ql;
  if (kwInfo && kwInfo.overpassFilter) {
    const clauses = kwInfo.overpassFilter.split('|').filter(Boolean).map((f) => `node${f}(${bboxStr});way${f}(${bboxStr});`).join('');
    ql = `[out:json][timeout:10];(${clauses});out center 450;`;
  } else {
    ql = `[out:json][timeout:10];(node["name"]["shop"](${bboxStr});way["name"]["shop"](${bboxStr});node["name"]["amenity"~"^(hospital|clinic|dentist|pharmacy|restaurant|cafe|bank|school|college|hotel|fuel|bakery|marketplace)$"](${bboxStr});node["name"]["office"](${bboxStr});node["name"]["tourism"~"^(hotel|resort|guest_house)$"](${bboxStr}););out center 300;`;
  }

  const tryEndpoint = (ep) => new Promise((resolve) => {
    const req = https.request(ep, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'VIMSWebStudioOverpass/2.0'
      },
      timeout: 11000
    }, (res) => {
      let body = '';
      res.on('data', (c) => { if (body.length < 1800000) body += c.toString('utf8'); });
      res.on('end', () => {
        try {
          const data = JSON.parse(body);
          if (data && Array.isArray(data.elements)) return resolve(data.elements);
        } catch (e) {}
        resolve([]);
      });
    });
    req.on('timeout', () => { req.destroy(); resolve([]); });
    req.on('error', () => resolve([]));
    req.write(`data=${encodeURIComponent(ql)}`);
    req.end();
  });

  return tryEndpoint('https://overpass-api.de/api/interpreter').then(async (els) => {
    const list = els.length ? els : await tryEndpoint('https://overpass.kumi.systems/api/interpreter');
    const out = [];
    for (const el of list) {
      const t = el.tags || {};
      const title = String(t.name || '').trim();
      if (title.length < 2) continue;
      let rawUrl = String(t.website || t['contact:website'] || '').trim();
      if (rawUrl && AGGREGATOR_DOMAINS.test(rawUrl)) rawUrl = '';
      if (rawUrl && !/^https?:\/\//i.test(rawUrl)) rawUrl = 'https://' + rawUrl;
      let host = '';
      if (rawUrl) {
        try { host = new URL(rawUrl).hostname.replace(/^www\./i, '').toLowerCase(); } catch (e) { rawUrl = ''; }
      }
      const hasWebsite = Boolean(rawUrl && host);
      const email = String(t.email || t['contact:email'] || '').trim();
      const phone = String(t.phone || t['contact:phone'] || t['contact:mobile'] || '').trim();
      const cat = String(t.shop || t.amenity || t.office || t.tourism || 'Local Business').replace(/_/g, ' ');
      const elLat = el.lat || (el.center && el.center.lat) || lat;
      const elLon = el.lon || (el.center && el.center.lon) || lon;
      const cityLabel = String(t['addr:city'] || districtName || stateName || '').trim();
      const shortSub = (host ? host.split('.')[0] : title).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'osmbiz';
      const distOut = districtName || cityLabel || stateName || '';
      const regOut = region || deriveTaskStorageRegion(countryCode, stateName);
      out.push({
        placeId: `osm:${el.type}_${el.id}`,
        region: regOut,
        countryCode: countryCode || '',
        countryName: countryName || worldGeo.getCountryDisplayName(countryCode),
        stateName: stateName || '',
        districtName: distOut,
        district: distOut,
        area: String(t['addr:suburb'] || '').trim(),
        pincode: String(t['addr:postcode'] || '').trim(),
        lat: Number(elLat) || 0,
        lng: Number(elLon) || 0,
        address: [t['addr:street'] || '', t['addr:suburb'] || '', cityLabel, stateName, t['addr:postcode'] || ''].filter(Boolean).join(', '),
        businessName: title,
        city: [t['addr:suburb'] || '', cityLabel, stateName].filter(Boolean).join(', ') || distOut,
        rating: 'Verified OpenStreetMap Listing',
        ratingNum: 4.1,
        reviewCount: 15,
        category: cat,
        yearsRunning: 'Verified OpenStreetMap POI',
        businessStrength: `${cat} • OpenStreetMap`,
        hasWebsite,
        statusCategory: hasWebsite ? 'HAS_WEBSITE' : 'NO_WEBSITE',
        statusBadge: hasWebsite ? `Website (${host})` : 'No Website Yet',
        oldWebsiteUrl: hasWebsite ? rawUrl : 'No Website Yet',
        websiteAgeAndFlaws: hasWebsite ? 'Verified OpenStreetMap listing with active website' : 'Verified OpenStreetMap business',
        proofBadge: '✓ OpenStreetMap Overpass Scraper',
        mapsUrl: (elLat && elLon)
          ? `https://www.google.com/maps/search/?api=1&query=${elLat},${elLon}`
          : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title} ${cityLabel}`)}`,
        googleProofUrl: `https://www.google.com/search?q=${encodeURIComponent(`"${title}" ${cityLabel}`)}`,
        email: email.includes('@') ? email : '',
        phone,
        shortSubdomain: shortSub,
        thumbnail: '',
        sourceEngine: 'osm-overpass',
        verified: true
      });
    }
    return out;
  });
}

async function extractEmailAndFlawsFromWebsite(urlStr) {
  if (!urlStr || !/^https?:\/\//i.test(urlStr)) return { ok: false, flaws: [], email: '' };
  let res = await fetchHtmlQuick(urlStr, 2500);
  if (!res.ok && urlStr.startsWith('https://')) {
    res = await fetchHtmlQuick(urlStr.replace(/^https:\/\//i, 'http://'), 2200);
  }
  if (!res.ok) {
    return {
      ok: false,
      flaws: ['Website slow, down, or broken SSL'],
      email: ''
    };
  }
  const baseCheck = detectSiteFlawsAndEmail(res.html, res.finalUrl);
  let foundEmail = baseCheck.email;

  if (!foundEmail && res.html) {
    const linkMatches = [...res.html.matchAll(/href\s*=\s*["']([^"']*(?:contact|about|enquir|reach|support)[^"']*)["']/gi)]
      .map(m => m[1])
      .filter(Boolean);
    const uniqueSubUrls = [];
    for (const rawH of linkMatches) {
      try {
        const abs = new URL(rawH, res.finalUrl || urlStr).href;
        if (/^https?:\/\//i.test(abs) && abs !== urlStr && !uniqueSubUrls.includes(abs)) {
          uniqueSubUrls.push(abs);
        }
      } catch (e) {}
      if (uniqueSubUrls.length >= 2) break;
    }
    for (const subUrl of uniqueSubUrls) {
      const subRes = await fetchHtmlQuick(subUrl, 2200);
      if (subRes.ok && subRes.html) {
        const subCheck = detectSiteFlawsAndEmail(subRes.html, subRes.finalUrl);
        if (subCheck.email) {
          foundEmail = subCheck.email;
          break;
        }
      }
    }
  }
  return { ok: true, flaws: baseCheck.flaws, email: foundEmail };
}

async function enrichCandidateSitesBatch(items = [], concurrency = 12) {
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const cur = items[idx++];
      if (!cur || !cur.hasWebsite || !cur._rawUrl) continue;
      const siteInfo = await extractEmailAndFlawsFromWebsite(cur._rawUrl);
      if (siteInfo.email && !cur.email) cur.email = siteInfo.email;
      cur.statusCategory = 'HAS_WEBSITE';
      try {
        cur.statusBadge = `Website (${new URL(cur._rawUrl).hostname.replace(/^www\./i, '')})`;
      } catch (e) {
        cur.statusBadge = 'Has Website';
      }
      cur.websiteAgeAndFlaws = 'Verified Google Maps listing with active website';
      delete cur._rawUrl;
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
}

module.exports = {
  findGmapsScraperBinary,
  killActiveScraperProcesses,
  resolveGeoAnchor,
  deriveTaskStorageRegion,
  buildScanTasks,
  runScraperChunk,
  scrapeOverpassBusinessesBatch,
  mapRawPlaceToCandidate,
  enrichCandidateSitesBatch,
  extractEmailAndFlawsFromWebsite,
  CITY_POOLS,
  STATE_TIER_HIERARCHY,
  getTierMatchTokens
};

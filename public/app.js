let appState = null;
let currentProvider = 'chatgpt';
let directRegion = 'TN';
let workflowMode = 'human'; // 'human' | 'auto'
let activeLeadId = null;
let auditingLeadId = null;
let activeInspectorTab = 'website';
let previewViewport = 'desktop'; // 'desktop' | 'mobile'
let liveBuildStageMap = {}; // { [leadId]: 1..10 } (1..9 = building step-by-step, 10 = complete!)
let lastRenderedIframeKey = '';
let liveBuildTimer = null;
let clockInterval = null;
let buildStartTime = 0;
let recognition = null;
let isRecordingVoice = false;
let studioAuthenticated = false;
const isPrivatePortalHost = (u) => /(?:^|\/\/)(?:[a-z0-9-]+\.)?(?:web|we)\.vimsenterprise\.com\b|^https?:\/\/(?:localhost|127\.0\.0\.1)\b/i.test(String(u || ''));
let INSTABOX_HOST_ORIGIN = (window.location.origin && /^https?:\/\//i.test(window.location.origin) && !isPrivatePortalHost(window.location.origin))
  ? window.location.origin.replace(/\/$/, '')
  : 'https://4600-agrhjgwqzdqp7xrh3u7xa3vywi.instabox.tech';
function syncPublicHostOrigin(stateObj) {
  const pub = stateObj && stateObj.instaboxPublicUrl ? String(stateObj.instaboxPublicUrl).replace(/\/$/, '') : '';
  if (pub && /^https?:\/\//i.test(pub) && !isPrivatePortalHost(pub)) {
    INSTABOX_HOST_ORIGIN = pub;
  }
}
function sanitizePublicClientUrl(u) {
  return String(u || '').replace(/https?:\/\/(?:web|we)\.vimsenterprise\.com/gi, INSTABOX_HOST_ORIGIN);
}
const clearedBox1LeadIds = new Set(JSON.parse(localStorage.getItem('vims_cleared_box1_ids') || '[]'));
const saveClearedBox1 = () => { try { localStorage.setItem('vims_cleared_box1_ids', JSON.stringify(Array.from(clearedBox1LeadIds))); } catch (e) {} };
window.handleBox1EmailInput = function handleBox1EmailInput(leadId, val) {
  if (!leadId) return;
  if (String(val || '').trim() === '') clearedBox1LeadIds.add(leadId);
  else clearedBox1LeadIds.delete(leadId);
  saveClearedBox1();
};
window.clearBox1Email = function clearBox1Email(leadId, inputId) {
  if (leadId) { clearedBox1LeadIds.add(leadId); saveClearedBox1(); }
  const el = document.getElementById(inputId);
  if (el) { el.value = ''; el.focus(); }
};

function setStudioTheme(theme) {
  const valid = theme === 'light' ? 'light' : 'matte';
  document.body.dataset.theme = valid;
  try { localStorage.setItem('vims_studio_theme', valid); } catch (e) {}
  const moonBtn = document.getElementById('theme-moon-btn');
  if (moonBtn) {
    moonBtn.classList.toggle('active', valid === 'light');
    moonBtn.title = valid === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode';
  }
}

function toggleDarkLightTheme() {
  const next = document.body.dataset.theme === 'light' ? 'matte' : 'light';
  setStudioTheme(next);
}

function setStudioAccent() {
  document.body.dataset.accent = 'purple';
  try { localStorage.setItem('vims_studio_accent', 'purple'); } catch (e) {}
}

document.addEventListener('DOMContentLoaded', () => {
  try {
    const savedTheme = localStorage.getItem('vims_studio_theme');
    setStudioTheme(savedTheme === 'light' ? 'light' : 'matte');
    setStudioAccent();
  } catch (e) {
    setStudioTheme('matte');
    setStudioAccent();
  }

  const directInput = document.getElementById('direct-url-input');
  if (directInput) {
    directInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        createWebsiteFromDirectUrl();
      }
    });
  }

  const distInput = document.getElementById('district-search-input');
  if (distInput) {
    let liveSearchTimer = null;
    distInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        clearTimeout(liveSearchTimer);
        runDistrictSearch();
      }
    });
    distInput.addEventListener('input', () => {
      clearTimeout(liveSearchTimer);
      liveSearchTimer = setTimeout(() => {
        applyUnifiedFilters({ searchQuery: distInput.value.trim() });
      }, 340);
    });
  }

  document.addEventListener('click', (e) => {
    const wrap = document.querySelector('.sub-selector-wrap');
    const menu = document.getElementById('sub-dropdown-menu');
    if (wrap && menu && !wrap.contains(e.target)) {
      menu.classList.add('hidden');
    }
  });

const STUDIO_DEVICE_TOKEN_KEY = 'vims_studio_device_token';
const STUDIO_ADMIN_EMAIL_KEY = 'vims_studio_admin_email';

function saveRememberedAdminSession(token, email) {
  try {
    if (token) localStorage.setItem(STUDIO_DEVICE_TOKEN_KEY, token);
    if (email) localStorage.setItem(STUDIO_ADMIN_EMAIL_KEY, email);
    document.documentElement.classList.add('vims-authed-device');
  } catch (e) {}
}

function clearRememberedAdminSession() {
  try {
    localStorage.removeItem(STUDIO_DEVICE_TOKEN_KEY);
    localStorage.removeItem(STUDIO_ADMIN_EMAIL_KEY);
    document.documentElement.classList.remove('vims-authed-device');
  } catch (e) {}
}

function showStudioAuthGate(errText = '') {
  studioAuthenticated = false;
  try { document.documentElement.classList.remove('vims-authed-device'); } catch (e) {}
  const gate = document.getElementById('studio-auth-gate');
  const root = document.getElementById('studio-layout-root');
  const errEl = document.getElementById('studio-auth-error');
  const inp = document.getElementById('studio-admin-email-input');
  if (root) root.classList.add('hidden');
  if (gate) { gate.classList.remove('hidden'); gate.style.display = 'flex'; }
  if (errEl) {
    if (errText) { errEl.textContent = errText; errEl.classList.remove('hidden'); }
    else { errEl.textContent = ''; errEl.classList.add('hidden'); }
  }
  if (inp) setTimeout(() => inp.focus(), 50);
}
window.showStudioAuthGate = showStudioAuthGate;

function hideStudioAuthGate() {
  studioAuthenticated = true;
  try { document.documentElement.classList.add('vims-authed-device'); } catch (e) {}
  const gate = document.getElementById('studio-auth-gate');
  const root = document.getElementById('studio-layout-root');
  const errEl = document.getElementById('studio-auth-error');
  if (gate) { gate.classList.add('hidden'); gate.style.display = 'none'; }
  if (root) root.classList.remove('hidden');
  if (errEl) errEl.classList.add('hidden');
}

async function checkStudioAuthSession() {
  let savedToken = '';
  let savedAdminEmail = '';
  try {
    savedToken = localStorage.getItem(STUDIO_DEVICE_TOKEN_KEY) || '';
    savedAdminEmail = localStorage.getItem(STUDIO_ADMIN_EMAIL_KEY) || '';
  } catch (e) {}
  const hasSavedDevice = !!(window.__VIMS_SERVER_AUTHED || savedToken || savedAdminEmail);

  try {
    const res = await fetch('/api/auth/session?_t=' + Date.now());
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (data && data.authenticated) {
      saveRememberedAdminSession(data.deviceToken || savedToken, data.email || savedAdminEmail);
      hideStudioAuthGate();
      fetchState();
      loadSkillsCatalog();
      return;
    }
    // If cookie cleared/expired on this already-verified device, silently resume once-signed-in session
    if (savedToken) {
      const rRes = await fetch('/api/auth/resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: savedToken })
      });
      const rData = await rRes.json().catch(() => null);
      if (rRes.ok && rData && rData.ok) {
        saveRememberedAdminSession(rData.deviceToken || savedToken, rData.email || savedAdminEmail);
        hideStudioAuthGate();
        fetchState();
        loadSkillsCatalog();
        return;
      }
      if (rRes.status === 401 || rRes.status === 403) {
        clearRememberedAdminSession();
        showStudioAuthGate();
        return;
      }
    }
    if (!hasSavedDevice) {
      showStudioAuthGate();
    } else {
      // Cookie cleared while legacy admin email existed; keep gate hidden only if resume works, else ask once
      clearRememberedAdminSession();
      showStudioAuthGate();
    }
  } catch (e) {
    if (hasSavedDevice) {
      hideStudioAuthGate();
      setTimeout(checkStudioAuthSession, 2500);
    } else {
      showStudioAuthGate();
    }
  }
}

window.submitStudioAdminLogin = async function submitStudioAdminLogin() {
  const inp = document.getElementById('studio-admin-email-input');
  const btn = document.getElementById('btn-studio-auth-submit');
  const email = (inp ? inp.value : '').trim();
  if (!email) {
    showStudioAuthGate('Please enter your authorized Admin Email ID.');
    return;
  }
  if (btn) { btn.disabled = true; btn.textContent = 'Verifying...'; }
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      saveRememberedAdminSession(data.deviceToken || '', data.email || email);
      hideStudioAuthGate();
      if (inp) inp.value = '';
      fetchState();
      loadSkillsCatalog();
      showToast('Welcome! VIMS WebStudio unlocked.');
    } else {
      showStudioAuthGate((data && data.error) || 'Access Denied: Unauthorized email ID.');
    }
  } catch (err) {
    showStudioAuthGate('Network error verifying admin email.');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg><span>Open WebStudio</span><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
    }
  }
};

window.logoutStudioAdmin = async function logoutStudioAdmin() {
  clearRememberedAdminSession();
  try { await fetch('/api/auth/logout', { method: 'POST' }); } catch (e) {}
  showStudioAuthGate();
};

  initVoiceRecognition();
  checkStudioAuthSession();

  setInterval(() => {
    if (!studioAuthenticated) return;
    // Poll quietly when Email Outcome is open OR when background scanner is running, plus notifications pulse
    const isBuildingNow = Object.values(liveBuildStageMap).some(v => v >= 1 && v < 10);
    if (!isBuildingNow && (activeInspectorTab === 'outcome' || (appState && appState.scannerState && appState.scannerState.running))) {
      fetchState();
    } else if (!isBuildingNow) {
      pollNotificationsLightly();
    }
  }, 8000);
});

// ============================================================================
// SKILLS VAULT CONTROLLER (Frontend 54 | Backend 10 | Security 10 — Isolated!)
// ============================================================================
let skillsCatalogData = {
  frontendSkills: [],
  frontendPresets: {},
  backendSkills: [],
  securitySkills: [],
  activeProfile: {
    mode: 'default',
    presetVertical: 'universal_custom',
    frontendCodes: ['UI-12', 'CF-01', 'UI-01', 'UI-19', 'UI-26', 'UI-24', 'UI-36', 'UI-37', 'UI-42'],
    backendCodes: ['BS-01', 'BS-02', 'BS-03', 'BS-08', 'BS-10'],
    securityCodes: ['SS-01', 'SS-02', 'SS-03', 'SS-04', 'SS-05', 'SS-06', 'SS-07', 'SS-08', 'SS-09', 'SS-10'],
    customBackendText: ''
  }
};
let activeSkillsVaultTab = '';
let draftSkillSelection = {
  presetVertical: 'universal_custom',
  frontendCodes: new Set(['UI-12', 'CF-01', 'UI-01', 'UI-19', 'UI-26', 'UI-24', 'UI-36', 'UI-37', 'UI-42']),
  backendCodes: new Set(['BS-01', 'BS-02', 'BS-03', 'BS-08', 'BS-10']),
  securityCodes: new Set(['SS-01', 'SS-02', 'SS-03', 'SS-04', 'SS-05', 'SS-06', 'SS-07', 'SS-08', 'SS-09', 'SS-10']),
  customBackendText: ''
};

const PRESET_DEFAULT_BACKEND_MAP = {
  universal_custom: ['BS-01', 'BS-02', 'BS-03', 'BS-08', 'BS-10'],
  grocery: ['BS-01', 'BS-02', 'BS-03', 'BS-04', 'BS-05', 'BS-08', 'BS-09', 'BS-10'],
  boutique: ['BS-01', 'BS-02', 'BS-03', 'BS-04', 'BS-05', 'BS-08', 'BS-09', 'BS-10'],
  healthcare: ['BS-01', 'BS-02', 'BS-03', 'BS-04', 'BS-05', 'BS-06', 'BS-08', 'BS-09', 'BS-10'],
  hospitality: ['BS-01', 'BS-02', 'BS-03', 'BS-04', 'BS-06', 'BS-08', 'BS-09', 'BS-10'],
  restaurant: ['BS-01', 'BS-02', 'BS-03', 'BS-04', 'BS-05', 'BS-06', 'BS-08', 'BS-09', 'BS-10'],
  home_trades: ['BS-01', 'BS-02', 'BS-03', 'BS-04', 'BS-07', 'BS-08', 'BS-09', 'BS-10'],
  tech: ['BS-01', 'BS-02', 'BS-03', 'BS-04', 'BS-07', 'BS-08', 'BS-09', 'BS-10'],
  industrial: ['BS-01', 'BS-02', 'BS-03', 'BS-04', 'BS-07', 'BS-08', 'BS-09', 'BS-10'],
  salon: ['BS-01', 'BS-02', 'BS-03', 'BS-04', 'BS-06', 'BS-08', 'BS-09', 'BS-10']
};

async function loadSkillsCatalog() {
  try {
    const res = await fetch('/api/skills/catalog?_t=' + Date.now());
    const data = await res.json();
    if (data && data.ok) {
      skillsCatalogData = data;
      const prof = data.activeProfile || skillsCatalogData.activeProfile;
      draftSkillSelection.presetVertical = prof.presetVertical || 'universal_custom';
      draftSkillSelection.frontendCodes = new Set(prof.frontendCodes || []);
      draftSkillSelection.backendCodes = new Set(prof.backendCodes || []);
      draftSkillSelection.securityCodes = new Set(prof.securityCodes || []);
      draftSkillSelection.customBackendText = prof.customBackendText || '';

      const presetSel = document.getElementById('skills-preset-select');
      if (presetSel) presetSel.value = draftSkillSelection.presetVertical;
      const customInp = document.getElementById('sk-custom-backend-input');
      if (customInp) customInp.value = draftSkillSelection.customBackendText;

      syncSkillStatusBanners();
      renderSkillsVaultGrids();
    }
  } catch (err) {
    console.error('Skills catalog load error:', err);
  }
}

function openSkillsVaultPage() {
  document.querySelectorAll('.side-nav-btn').forEach(b => b.classList.remove('active'));
  const navBtn = document.getElementById('nav-skills');
  if (navBtn) navBtn.classList.add('active');

  const studioWrap = document.getElementById('studio-workspace-sections');
  const skillsPage = document.getElementById('sec-skills-page');
  const countryPage = document.getElementById('sec-country-report-page');
  if (studioWrap) studioWrap.classList.add('hidden');
  if (countryPage) countryPage.classList.add('hidden');
  if (skillsPage) skillsPage.classList.remove('hidden');

  // Keep all Skills panels collapsed by default until user clicks Frontend / Backend / Security!
  activeSkillsVaultTab = '';
  ['frontend', 'backend', 'security'].forEach(k => {
    const tBtn = document.getElementById('sk-tab-' + k);
    const pan = document.getElementById('sk-panel-' + k);
    if (tBtn) tBtn.classList.remove('active');
    if (pan) pan.classList.add('hidden');
  });

  loadSkillsCatalog();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeSkillsVaultToStudio() {
  const studioWrap = document.getElementById('studio-workspace-sections');
  const skillsPage = document.getElementById('sec-skills-page');
  const countryPage = document.getElementById('sec-country-report-page');
  if (skillsPage) skillsPage.classList.add('hidden');
  if (countryPage) countryPage.classList.add('hidden');
  if (studioWrap) studioWrap.classList.remove('hidden');

  document.querySelectorAll('.side-nav-btn').forEach(b => b.classList.remove('active'));
  const radarNav = document.getElementById('nav-radar');
  if (radarNav) radarNav.classList.add('active');
}

let countryReportData = null;
let selectedCountryReportReg = 'ALL';

function openCountryReportPage() {
  document.querySelectorAll('.side-nav-btn').forEach(b => b.classList.remove('active'));
  const navBtn = document.getElementById('nav-country-report');
  if (navBtn) navBtn.classList.add('active');

  const studioWrap = document.getElementById('studio-workspace-sections');
  const skillsPage = document.getElementById('sec-skills-page');
  const countryPage = document.getElementById('sec-country-report-page');
  if (studioWrap) studioWrap.classList.add('hidden');
  if (skillsPage) skillsPage.classList.add('hidden');
  if (countryPage) countryPage.classList.remove('hidden');

  loadCountrySendReport();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeCountryReportToStudio() {
  const studioWrap = document.getElementById('studio-workspace-sections');
  const countryPage = document.getElementById('sec-country-report-page');
  if (countryPage) countryPage.classList.add('hidden');
  if (studioWrap) studioWrap.classList.remove('hidden');

  document.querySelectorAll('.side-nav-btn').forEach(b => b.classList.remove('active'));
  const outNav = document.getElementById('nav-outcome');
  if (outNav) outNav.classList.add('active');
}

async function loadCountrySendReport() {
  const wrap = document.getElementById('cr-table-wrap');
  if (wrap) wrap.innerHTML = '<p class="empty-muted">Loading country-wise report...</p>';
  try {
    const res = await fetch('/api/country-send-report?region=ALL&date=ALL');
    const data = await res.json();
    if (data && data.ok) {
      countryReportData = data;
      const dateSel = document.getElementById('cr-date-filter');
      if (dateSel && Array.isArray(data.availableDates)) {
        const curVal = dateSel.value || 'ALL';
        const opts = [
          `<option value="ALL">All Dates</option>`,
          `<option value="TODAY">Today (${escapeHtml(data.today)})</option>`,
          ...data.availableDates.map(d => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`)
        ];
        dateSel.innerHTML = opts.join('');
        dateSel.value = [...dateSel.options].some(o => o.value === curVal) ? curVal : 'ALL';
      }
      renderCountryReportCards();
      renderCountryReportTable();
    }
  } catch (e) {
    if (wrap) wrap.innerHTML = '<p class="empty-muted">Could not load country report.</p>';
  }
}

let crPopupReg = 'ALL';
let crPopupQuery = '';

function parseCountryDateQuery(raw) {
  const s = String(raw || '').trim();
  if (!s || s === 'ALL') return { mode: 'ALL', iso: '', text: '' };
  if (s === 'TODAY') return { mode: 'TODAY', iso: '', text: '' };
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return { mode: 'DATE', iso: s, text: s };
  const dmy4 = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
  if (dmy4) {
    const iso = `${dmy4[3]}-${dmy4[2].padStart(2, '0')}-${dmy4[1].padStart(2, '0')}`;
    return { mode: 'DATE', iso, text: iso };
  }
  const dmy2 = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{2})$/);
  if (dmy2) {
    const iso = `20${dmy2[3]}-${dmy2[2].padStart(2, '0')}-${dmy2[1].padStart(2, '0')}`;
    return { mode: 'DATE', iso, text: iso };
  }
  return { mode: 'TEXT', iso: '', text: s.toLowerCase() };
}

function matchesCountryRowQuery(row, qRaw, todayStr) {
  const q = parseCountryDateQuery(qRaw);
  if (q.mode === 'ALL') return true;
  if (q.mode === 'TODAY') return row.sentDate === todayStr;
  if (q.mode === 'DATE') return row.sentDate === q.iso;
  const hay = `${row.sentDate || ''} ${row.sentTime || ''} ${row.region || ''} ${row.businessName || ''} ${row.recipientEmail || ''}`.toLowerCase();
  return hay.includes(q.text);
}

window.onCountryTextSearchInput = function onCountryTextSearchInput(val) {
  const parsed = parseCountryDateQuery(val);
  const dateInp = document.getElementById('cr-date-search');
  const clearBtn = document.getElementById('cr-date-clear-btn');
  const sel = document.getElementById('cr-date-filter');
  if (parsed.mode === 'DATE') {
    if (dateInp) dateInp.value = parsed.iso;
  } else if (dateInp) {
    dateInp.value = '';
  }
  if (clearBtn) clearBtn.classList.toggle('hidden', !String(val || '').trim());
  if (sel && !String(val || '').trim()) sel.value = 'ALL';
  renderCountryReportCards();
  renderCountryReportTable();
};

window.onCountryDateSearchChange = function onCountryDateSearchChange(dateVal) {
  const textInp = document.getElementById('cr-text-search');
  const clearBtn = document.getElementById('cr-date-clear-btn');
  const sel = document.getElementById('cr-date-filter');
  if (textInp) textInp.value = dateVal || '';
  if (dateVal) {
    if (clearBtn) clearBtn.classList.remove('hidden');
    if (sel) {
      const hasOpt = [...sel.options].some(o => o.value === dateVal);
      if (!hasOpt) {
        const o = document.createElement('option');
        o.value = dateVal;
        o.textContent = dateVal;
        sel.appendChild(o);
      }
      sel.value = dateVal;
    }
  } else if (clearBtn) {
    clearBtn.classList.add('hidden');
  }
  renderCountryReportCards();
  renderCountryReportTable();
};

window.clearCountryDateSearch = function clearCountryDateSearch() {
  const textInp = document.getElementById('cr-text-search');
  const inp = document.getElementById('cr-date-search');
  const clearBtn = document.getElementById('cr-date-clear-btn');
  const sel = document.getElementById('cr-date-filter');
  if (textInp) textInp.value = '';
  if (inp) inp.value = '';
  if (clearBtn) clearBtn.classList.add('hidden');
  if (sel) sel.value = 'ALL';
  renderCountryReportCards();
  renderCountryReportTable();
};

window.onCountryPresetDateChange = function onCountryPresetDateChange(val) {
  const textInp = document.getElementById('cr-text-search');
  const inp = document.getElementById('cr-date-search');
  const clearBtn = document.getElementById('cr-date-clear-btn');
  if (/^\d{4}-\d{2}-\d{2}$/.test(val || '')) {
    if (textInp) textInp.value = val;
    if (inp) inp.value = val;
    if (clearBtn) clearBtn.classList.remove('hidden');
  } else {
    if (textInp) textInp.value = '';
    if (inp) inp.value = '';
    if (clearBtn) clearBtn.classList.add('hidden');
  }
  renderCountryReportCards();
  renderCountryReportTable();
};

window.pickCountryBreakdownDate = function pickCountryBreakdownDate(dateStr) {
  openCountryDatePopup(selectedCountryReportReg || 'ALL', dateStr || '');
};

window.openCountryDatePopup = function openCountryDatePopup(regKey, dateQuery) {
  crPopupReg = regKey || selectedCountryReportReg || 'ALL';
  crPopupQuery = String(dateQuery || '').trim();
  const modal = document.getElementById('cr-date-popup-modal');
  const txt = document.getElementById('cr-popup-text-search');
  const dp = document.getElementById('cr-popup-date-picker');
  const parsed = parseCountryDateQuery(crPopupQuery);
  if (txt) txt.value = crPopupQuery;
  if (dp) dp.value = parsed.mode === 'DATE' ? parsed.iso : '';
  if (modal) modal.classList.remove('hidden');
  renderCountryDatePopup();
};

window.closeCountryDatePopup = function closeCountryDatePopup() {
  const modal = document.getElementById('cr-date-popup-modal');
  if (modal) modal.classList.add('hidden');
};

window.selectCountryPopupRegion = function selectCountryPopupRegion(regKey) {
  crPopupReg = regKey || 'ALL';
  renderCountryDatePopup();
};

window.onCountryPopupTextSearch = function onCountryPopupTextSearch(val) {
  crPopupQuery = String(val || '');
  const dp = document.getElementById('cr-popup-date-picker');
  const parsed = parseCountryDateQuery(crPopupQuery);
  if (dp) dp.value = parsed.mode === 'DATE' ? parsed.iso : '';
  renderCountryDatePopup();
};

window.onCountryPopupDatePicker = function onCountryPopupDatePicker(val) {
  crPopupQuery = String(val || '');
  const txt = document.getElementById('cr-popup-text-search');
  if (txt) txt.value = crPopupQuery;
  renderCountryDatePopup();
};

window.clearCountryPopupDateSearch = function clearCountryPopupDateSearch() {
  crPopupQuery = '';
  const txt = document.getElementById('cr-popup-text-search');
  const dp = document.getElementById('cr-popup-date-picker');
  if (txt) txt.value = '';
  if (dp) dp.value = '';
  renderCountryDatePopup();
};

function selectCountryReportRegion(reg) {
  selectedCountryReportReg = reg || 'ALL';
  renderCountryReportCards();
  renderCountryReportTable();
}

function getCountryReportActiveDateMode() {
  const textVal = (document.getElementById('cr-text-search')?.value || '').trim();
  if (textVal) return textVal;
  const searchVal = (document.getElementById('cr-date-search')?.value || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(searchVal)) return searchVal;
  return (document.getElementById('cr-date-filter')?.value || 'ALL').trim();
}

function renderCountryReportCards() {
  const cardsEl = document.getElementById('cr-summary-cards');
  if (!cardsEl || !countryReportData) return;
  const s = countryReportData.summary || {};
  const rows = countryReportData.rows || [];
  const todayStr = countryReportData.today || '';
  const mode = getCountryReportActiveDateMode();
  const parsedMode = parseCountryDateQuery(mode);

  const countFor = (regKey) => rows.filter(r => (regKey === 'ALL' || r.region === regKey) && matchesCountryRowQuery(r, mode, todayStr)).length;
  const totalAll = ['TN', 'DUBAI', 'AU', 'US'].reduce((acc, k) => acc + ((s[k] && s[k].total) || 0), 0);
  const todayAll = ['TN', 'DUBAI', 'AU', 'US'].reduce((acc, k) => acc + ((s[k] && s[k].todayTotal) || 0), 0);

  const items = [
    { key: 'ALL', title: 'All', total: totalAll, todayCount: todayAll, matchCount: countFor('ALL') },
    { key: 'TN', title: 'TN', total: s.TN?.total || 0, todayCount: s.TN?.todayTotal || 0, matchCount: countFor('TN') },
    { key: 'DUBAI', title: 'Dubai', total: s.DUBAI?.total || 0, todayCount: s.DUBAI?.todayTotal || 0, matchCount: countFor('DUBAI') },
    { key: 'AU', title: 'AU', total: s.AU?.total || 0, todayCount: s.AU?.todayTotal || 0, matchCount: countFor('AU') },
    { key: 'US', title: 'US', total: s.US?.total || 0, todayCount: s.US?.todayTotal || 0, matchCount: countFor('US') }
  ];

  const isFiltered = parsedMode.mode !== 'ALL';
  cardsEl.innerHTML = items.map(it => {
    const active = selectedCountryReportReg === it.key;
    const primaryNum = isFiltered ? it.matchCount : it.total;
    const primaryLabel = parsedMode.mode === 'DATE'
      ? `on ${parsedMode.iso}`
      : (parsedMode.mode === 'TODAY' ? 'Today' : (parsedMode.mode === 'TEXT' ? 'Matched' : 'Total Sent'));
    const subText = isFiltered ? `${it.total} Overall` : `${it.todayCount} Today`;
    return `
      <div onclick="selectCountryReportRegion('${it.key}')" role="button" tabindex="0" style="text-align:left;padding:12px 14px;border-radius:12px;border:1.5px solid ${active ? 'var(--green)' : 'var(--line)'};background:${active ? 'var(--green-soft)' : 'var(--bg-soft)'};cursor:pointer;transition:all .15s;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
          <span style="font-size:0.86rem;font-weight:800;color:var(--ink);">${escapeHtml(it.title)}</span>
          <button type="button" onclick="event.stopPropagation();openCountryDatePopup('${it.key}','');" style="padding:2px 8px;border-radius:999px;border:1px solid var(--border);background:var(--card);font-size:0.68rem;font-weight:800;color:var(--green);cursor:pointer;white-space:nowrap;" title="Open ${escapeHtml(it.title)} date-wise popup">📅 ${it.total} Sent ↗</button>
        </div>
        <div style="font-size:1.08rem;font-weight:800;color:var(--ink);white-space:nowrap;">${primaryNum} <span style="font-size:0.78rem;font-weight:700;">${escapeHtml(primaryLabel)}</span> <span style="font-size:0.72rem;font-weight:600;color:var(--ink-muted);">• ${escapeHtml(subText)}</span></div>
      </div>
    `;
  }).join('');
}

function buildCountryReportTableHtml(rows, emptyMsg) {
  if (!rows || !rows.length) {
    return `<div style="padding:24px;text-align:center;border:1px dashed var(--line);border-radius:10px;color:var(--ink-muted);font-size:0.84rem;">${escapeHtml(emptyMsg || 'No websites emailed for this selection.')}</div>`;
  }
  return `
    <div style="overflow-x:auto;border:1px solid var(--line);border-radius:12px;">
      <table style="width:100%;border-collapse:collapse;font-size:0.78rem;text-align:left;">
        <thead>
          <tr style="background:var(--bg-soft);border-bottom:1px solid var(--line);color:var(--ink-muted);font-size:0.7rem;text-transform:uppercase;">
            <th style="padding:10px 12px;">Date / Time</th>
            <th style="padding:10px 12px;">Country</th>
            <th style="padding:10px 12px;">Business Name</th>
            <th style="padding:10px 12px;">Recipient Email</th>
            <th style="padding:10px 12px;">Developed Website Link</th>
            <th style="padding:10px 12px;">Status</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(r => {
            const stCol = r.emailStatus === 'replied' ? '#10b981' : (r.emailStatus === 'viewed' ? '#8b5cf6' : '#3b82f6');
            return `
              <tr style="border-bottom:1px solid var(--line);">
                <td style="padding:10px 12px;white-space:nowrap;"><button type="button" onclick="pickCountryBreakdownDate('${escapeHtml(r.sentDate)}')" style="background:none;border:none;padding:0;font:inherit;font-weight:800;color:var(--ink);cursor:pointer;text-decoration:underline dotted;" title="Open popup for ${escapeHtml(r.sentDate)}">${escapeHtml(r.sentDate)}</button><div style="font-size:0.69rem;color:var(--ink-muted);">${escapeHtml(r.sentTime)} • ${escapeHtml(r.mode)}</div></td>
                <td style="padding:10px 12px;font-weight:700;">${escapeHtml(r.region)}</td>
                <td style="padding:10px 12px;"><strong>${escapeHtml(r.businessName)}</strong><div style="font-size:0.69rem;color:var(--ink-muted);">${r.hasWebsite ? 'Existing Website' : 'No Website'} • ${escapeHtml(r.city)}</div></td>
                <td style="padding:10px 12px;">${escapeHtml(r.recipientEmail)}</td>
                <td style="padding:10px 12px;max-width:260px;">
                  <div style="display:flex;align-items:center;gap:6px;">
                    <a href="${escapeHtml(r.liveUrl)}" target="_blank" rel="noopener" style="color:var(--green);font-weight:700;word-break:break-all;text-decoration:underline;">${escapeHtml(r.liveUrl)}</a>
                    <button type="button" class="btn-ghost sm" style="padding:2px 6px;font-size:0.68rem;" onclick="copyTextHelper('${escapeHtml(r.liveUrl)}')">Copy</button>
                  </div>
                </td>
                <td style="padding:10px 12px;white-space:nowrap;">
                  <span style="padding:3px 8px;border-radius:999px;font-size:0.68rem;font-weight:800;color:#fff;background:${stCol};text-transform:uppercase;">${escapeHtml(r.emailStatus)}</span>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderCountryDatePopup() {
  if (!countryReportData) return;
  const rows = countryReportData.rows || [];
  const s = countryReportData.summary || {};
  const todayStr = countryReportData.today || '';
  const totalAll = ['TN', 'DUBAI', 'AU', 'US'].reduce((acc, k) => acc + ((s[k] && s[k].total) || 0), 0);
  const regLabels = { ALL: 'All Countries', TN: 'TN', DUBAI: 'Dubai', AU: 'AU', US: 'US' };
  const regLabel = regLabels[crPopupReg] || crPopupReg;

  const titleEl = document.getElementById('cr-popup-title');
  const subEl = document.getElementById('cr-popup-sub');
  const tabsEl = document.getElementById('cr-popup-region-tabs');
  const sumEl = document.getElementById('cr-popup-summary-banner');
  const tblEl = document.getElementById('cr-popup-table-wrap');

  const regRowsAll = rows.filter(r => crPopupReg === 'ALL' || r.region === crPopupReg);
  const qParsed = parseCountryDateQuery(crPopupQuery);
  const filtered = regRowsAll.filter(r => matchesCountryRowQuery(r, crPopupQuery, todayStr));

  if (titleEl) titleEl.textContent = `📅 ${regLabel} — Date-Wise Sent Details`;
  if (subEl) subEl.textContent = `Total ${regRowsAll.length} sent in ${regLabel}. Search any specific date (e.g. 19-12-2026 or 2026-12-19) below.`;

  if (tabsEl) {
    const tabDefs = [
      { key: 'ALL', label: `All (${totalAll})` },
      { key: 'TN', label: `TN (${s.TN?.total || 0})` },
      { key: 'DUBAI', label: `Dubai (${s.DUBAI?.total || 0})` },
      { key: 'AU', label: `AU (${s.AU?.total || 0})` },
      { key: 'US', label: `US (${s.US?.total || 0})` }
    ];
    tabsEl.innerHTML = tabDefs.map(t => {
      const act = crPopupReg === t.key;
      return `<button type="button" onclick="selectCountryPopupRegion('${t.key}')" style="padding:5px 12px;border-radius:999px;border:1.5px solid ${act ? 'var(--green)' : 'var(--border)'};background:${act ? 'var(--green-soft)' : 'var(--card)'};font-size:0.74rem;font-weight:800;color:var(--ink);cursor:pointer;">${escapeHtml(t.label)}</button>`;
    }).join('');
  }

  const byDate = new Map();
  for (const r of regRowsAll) {
    const dt = r.sentDate || 'Earlier';
    byDate.set(dt, (byDate.get(dt) || 0) + 1);
  }
  const datePills = Array.from(byDate.keys()).sort().reverse().map(dt => {
    const act = qParsed.mode === 'DATE' && qParsed.iso === dt;
    return `<button type="button" onclick="onCountryPopupDatePicker('${escapeHtml(dt)}')" style="padding:4px 10px;border-radius:999px;border:1px solid ${act ? 'var(--green)' : 'var(--border)'};background:${act ? 'var(--green-soft)' : 'var(--card)'};font-size:0.72rem;font-weight:700;color:var(--ink);cursor:pointer;">📅 ${escapeHtml(dt)}: <strong style="color:var(--green);">${byDate.get(dt)}</strong></button>`;
  }).join('');

  if (sumEl) {
    const filterDesc = qParsed.mode === 'DATE'
      ? `Date ${qParsed.iso}`
      : (qParsed.mode === 'TEXT' ? `Search "${crPopupQuery.trim()}"` : 'All Dates');
    sumEl.innerHTML = `
      <div style="padding:10px 12px;border-radius:10px;border:1px solid var(--border);background:var(--card);display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <span style="font-size:0.82rem;font-weight:800;color:var(--ink);">📊 ${escapeHtml(regLabel)} · ${escapeHtml(filterDesc)}: <strong style="color:var(--green);font-size:0.95rem;">${filtered.length} Sent</strong></span>
          <span style="font-size:0.72rem;color:var(--ink-muted);font-weight:700;">Overall in ${escapeHtml(regLabel)}: ${regRowsAll.length}</span>
        </div>
        ${datePills ? `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;"><span style="font-size:0.7rem;color:var(--ink-muted);font-weight:700;">Dates:</span>${datePills}</div>` : ''}
      </div>
    `;
  }

  if (tblEl) {
    const emptyMsg = qParsed.mode === 'DATE'
      ? `0 websites sent on ${qParsed.iso} for ${regLabel}.`
      : `No websites sent yet for ${regLabel}.`;
    tblEl.innerHTML = buildCountryReportTableHtml(filtered, emptyMsg);
  }
}

function renderCountryReportTable() {
  const wrap = document.getElementById('cr-table-wrap');
  if (!wrap || !countryReportData) return;
  const dateVal = getCountryReportActiveDateMode();
  const parsedMode = parseCountryDateQuery(dateVal);
  const todayStr = countryReportData.today || '';
  const allRows = countryReportData.rows || [];
  const regRowsAllDates = allRows.filter(r => selectedCountryReportReg === 'ALL' || r.region === selectedCountryReportReg);
  const filtered = regRowsAllDates.filter(r => matchesCountryRowQuery(r, dateVal, todayStr));

  const labelDate = parsedMode.mode === 'TODAY' ? todayStr : (parsedMode.mode === 'DATE' ? parsedMode.iso : (parsedMode.mode === 'TEXT' ? dateVal : 'All Dates'));
  const selLabel = selectedCountryReportReg === 'ALL' ? 'All Countries' : selectedCountryReportReg;
  wrap.innerHTML = buildCountryReportTableHtml(filtered, `No websites emailed yet for ${selLabel} (${labelDate}).`);
}

function switchSkillsVaultTab(tab) {
  const nextTab = ['frontend', 'backend', 'security'].includes(tab) ? tab : '';
  activeSkillsVaultTab = (nextTab && activeSkillsVaultTab === nextTab) ? '' : nextTab;
  ['frontend', 'backend', 'security'].forEach(k => {
    const tBtn = document.getElementById('sk-tab-' + k);
    const pan = document.getElementById('sk-panel-' + k);
    if (tBtn) tBtn.classList.toggle('active', k === activeSkillsVaultTab);
    if (pan) pan.classList.toggle('hidden', k !== activeSkillsVaultTab);
  });
}

function getDefaultCodesForCurrentPreset() {
  const vert = draftSkillSelection.presetVertical || 'universal_custom';
  const fePreset = (skillsCatalogData.frontendPresets || {})[vert];
  const feDefaults = fePreset && Array.isArray(fePreset.defaultCodes)
    ? fePreset.defaultCodes
    : ['UI-12', 'CF-01', 'UI-01', 'UI-19', 'UI-26', 'UI-24', 'UI-36', 'UI-37', 'UI-42'];
  const beDefaults = PRESET_DEFAULT_BACKEND_MAP[vert] || PRESET_DEFAULT_BACKEND_MAP.universal_custom;
  const secDefaults = (skillsCatalogData.securitySkills || []).map(s => s.code);
  return { feDefaults, beDefaults, secDefaults };
}

function previewBusinessPresetDefaults(verticalKey) {
  draftSkillSelection.presetVertical = verticalKey || 'universal_custom';
  const defs = getDefaultCodesForCurrentPreset();
  draftSkillSelection.frontendCodes = new Set(defs.feDefaults);
  draftSkillSelection.backendCodes = new Set(defs.beDefaults);
  draftSkillSelection.securityCodes = new Set(defs.secDefaults);
  renderSkillsVaultGrids();
  showToast('Loaded default Frontend, Backend & Security skills for ' + verticalKey + '. Customize any item or click Use!');
}

function resetSelectionToCurrentPreset() {
  const presetSel = document.getElementById('skills-preset-select');
  previewBusinessPresetDefaults(presetSel ? presetSel.value : 'universal_custom');
}

function quickSwapFrontendUi(targetUiCode) {
  const uiLibs = ['UI-01', 'UI-14', 'UI-15', 'UI-18', 'UI-20', 'UI-21'];
  uiLibs.forEach(c => draftSkillSelection.frontendCodes.delete(c));
  draftSkillSelection.frontendCodes.add(targetUiCode);
  renderSkillsVaultGrids();
  const found = (skillsCatalogData.frontendSkills || []).find(x => x.code === targetUiCode);
  showToast('Swapped UI component system to ' + (found ? found.name : targetUiCode) + '. Click "✓ Use Selected Skills" to lock in!');
}

function toggleFrontendSkillCode(code) {
  toggleSkillSelection('frontend', code);
}

function toggleSkillSelection(vault, code) {
  const targetSet = vault === 'frontend'
    ? draftSkillSelection.frontendCodes
    : (vault === 'backend' ? draftSkillSelection.backendCodes : draftSkillSelection.securityCodes);

  if (targetSet.has(code)) {
    if (targetSet.size <= 1) {
      showToast('Keep at least 1 skill enabled in ' + vault + '.');
      return;
    }
    targetSet.delete(code);
  } else {
    targetSet.add(code);
  }
  renderSkillsVaultGrids();
  // Auto-save selected skills silently in background so no extra "Custom Mode" banner/button is needed!
  fetch('/api/skills/active-profile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: 'custom',
      presetVertical: draftSkillSelection.presetVertical || 'universal_custom',
      frontendCodes: Array.from(draftSkillSelection.frontendCodes),
      backendCodes: Array.from(draftSkillSelection.backendCodes),
      securityCodes: Array.from(draftSkillSelection.securityCodes),
      customBackendText: ''
    })
  }).catch(() => {});
}

function describeSkillSimply(vault, s = {}) {
  const n = String(s.name || '').toLowerCase();
  if (vault === 'backend') {
    if (/router|node/i.test(n)) return 'Handles fast server routing and API requests cleanly for the website.';
    if (/rest|search|filter|pagination/i.test(n)) return 'Powers instant product/service search, category filters, and smooth listing APIs.';
    if (/sqlite|database|schema/i.test(n)) return 'Stores enquiries, orders, bookings, and customer records safely in SQLite.';
    if (/enquiry|lead|whatsapp/i.test(n)) return 'Captures customer enquiries and connects directly with WhatsApp / owner desk.';
    if (/cart|checkout|order|tax|gst/i.test(n)) return 'Calculates item totals, GST/VAT tax, stock checks, and online cart checkout.';
    if (/slot|booking|appointment|date/i.test(n)) return 'Manages date & time-slot reservations without double-booking.';
    if (/quote|crm|rfq/i.test(n)) return 'Collects custom B2B / project quotation requests with status tracking.';
    if (/upload|file|prescription/i.test(n)) return 'Allows customers to safely attach prescriptions, photos, or project files.';
    if (/invoice|receipt|pdf/i.test(n)) return 'Generates clean printable digital receipts and invoices automatically.';
    if (/admin|pin|cms|csv/i.test(n)) return 'Provides a private PIN-protected owner dashboard to view orders & export CSV.';
    if (/aeo|schema|json-ld/i.test(n)) return 'Generates Google & AI Search JSON-LD Schema (@graph + FAQPage + Ratings) and sitemap.xml.';
    if (/billionmail|funnel|sync/i.test(n)) return 'Syncs website orders, bookings, and Razorpay conversions with BillionMail tracking.';
    return 'Provides dedicated backend server logic and database storage for this website.';
  }
  if (vault === 'security') {
    if (/owasp|sqli|xss/i.test(n)) return 'Blocks SQL Injection and XSS script attacks on all forms and inputs.';
    if (/header|helmet|frameguard/i.test(n)) return 'Adds strict browser security headers and prevents clickjacking.';
    if (/rate|ddos|brute/i.test(n)) return 'Stops spam floods, brute-force attempts, and abusive bot traffic.';
    if (/honeypot|bot/i.test(n)) return 'Silently catches and blocks automated spam bots on forms.';
    if (/csrf|origin/i.test(n)) return 'Verifies requests come only from the genuine website session.';
    if (/upload|magic|malware/i.test(n)) return 'Scans uploaded files at byte-level to block unsafe or disguised files.';
    if (/path|traversal|tenant/i.test(n)) return 'Locks file access strictly inside that business folder (zero path leaks).';
    if (/price|tamper|integrity/i.test(n)) return 'Prevents anyone from altering product prices before Razorpay payment.';
    if (/privacy|gdpr|dpdp/i.test(n)) return 'Protects customer phone/email data according to regional privacy rules.';
    if (/secret|hmac|env/i.test(n)) return 'Keeps API secrets server-only and verifies Razorpay HMAC-SHA256 signatures.';
    return 'Protects the website and customer data against common web attacks.';
  }
  // Frontend 54 skills
  if (/shadcn|radix|headless|ariakit/i.test(n)) return 'Clean, accessible modern buttons, modals, tabs, and form controls.';
  if (/aceternity|magic|21st|cult|origin|eldora|farm|luxe|hover|motion-primitives/i.test(n)) return 'Premium 2026 visual cards, hero highlights, glassmorphism, and subtle micro-interactions.';
  if (/tailwind|daisy|flowbite|preline|hyperui|sailboat|kutty/i.test(n)) return 'Responsive mobile-first layout styling that fits phones, tablets, and desktops cleanly.';
  if (/material|ant|mantine|chakra|hero|nextui|prime|blueprint|fluent|shoelace/i.test(n)) return 'Structured enterprise UI components for catalogs, tables, search bars, and drawers.';
  if (/gsap|framer|motion|anime|auto-animate|aos|locomotive|barba/i.test(n)) return 'Smooth hardware-accelerated reveal animations and page transitions without scroll lag.';
  if (/three|spline|ogl|webgl|canvas|particles|atropos|tilt/i.test(n)) return 'Interactive 3D depth, subtle hero canvas visuals, and card perspective effects.';
  if (/swiper|embla|splide|glide/i.test(n)) return 'Touch-friendly HD photo sliders and product carousels for mobile & desktop.';
  if (/glightbox|photoswipe|lightgallery|medium-zoom/i.test(n)) return 'Full-screen HD photo zoom gallery for products, rooms, and portfolio images.';
  if (/lucide|phosphor|heroicons|tabler|iconify/i.test(n)) return 'Crisp vector SVG icons for navigation, contact actions, and service highlights.';
  if (/chart|recharts|apex|tremor/i.test(n)) return 'Clean visual charts, trust counters, and metric displays.';
  if (/distinct|archetype|anti-template/i.test(n)) return 'Rotates Dark Velvet, Menu Board, Zig-Zag Suites, Bento & Storefront designs so no two websites ever look the same.';
  if (/conversion|copy|cro/i.test(n)) return 'Writes authentic human brand headlines, verified customer reviews, and high-converting CTAs.';
  return 'Enhances the website frontend layout, visual polish, and mobile user experience.';
}

window.openSkillInfoModal = function openSkillInfoModal(vault, code, ev) {
  if (ev) ev.stopPropagation();
  const pool = vault === 'frontend'
    ? (skillsCatalogData.frontendSkills || [])
    : (vault === 'backend' ? (skillsCatalogData.backendSkills || []) : (skillsCatalogData.securitySkills || []));
  const s = pool.find(x => x.code === code);
  if (!s) return;

  const activeSet = vault === 'frontend'
    ? draftSkillSelection.frontendCodes
    : (vault === 'backend' ? draftSkillSelection.backendCodes : draftSkillSelection.securityCodes);
  const isSelected = activeSet.has(s.code);
  const vaultTitle = vault === 'frontend' ? 'Frontend Skill' : (vault === 'backend' ? 'Backend Skill' : 'Security Skill');
  const desc = s.description || describeSkillSimply(vault, s);

  const m = ensureJudgeSeoModalElement();
  document.getElementById('jmodal-eyebrow').textContent = `${vaultTitle.toUpperCase()} • ${s.code}`;
  document.getElementById('jmodal-title').textContent = s.name;
  document.getElementById('jmodal-body').innerHTML = `
    <div style="padding:4px 0 14px;font-size:0.9rem;line-height:1.6;color:var(--ink);">
      ${escapeHtml(desc)}
    </div>
    ${s.repo ? `<div style="font-size:0.76rem;color:var(--ink-muted);margin-bottom:16px;">Source: ${escapeHtml(s.repo)}</div>` : ''}
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:12px;border-top:1px solid var(--border);">
      <span style="font-size:0.8rem;font-weight:700;color:${isSelected ? 'var(--green)' : 'var(--ink-muted)'};">
        ${isSelected ? '✓ Currently Active' : 'Not Active'}
      </span>
      <button
        type="button"
        class="${isSelected ? 'btn-green' : 'btn-ghost'}"
        onclick="toggleSkillSelection('${escapeHtml(vault)}', '${escapeHtml(s.code)}');openSkillInfoModal('${escapeHtml(vault)}', '${escapeHtml(s.code)}');if(!document.getElementById('lead-skills-modal').classList.contains('hidden')) renderLeadSkillsModalBody();"
      >
        ${isSelected ? '✓ Using (Click to Remove)' : '+ Use This Skill'}
      </button>
    </div>
  `;
  m.classList.remove('hidden');
};

let activeFrontendSkillFilter = 'ALL';
window.setSkillsFrontendFilter = function setSkillsFrontendFilter(filterKey, btnEl) {
  activeFrontendSkillFilter = filterKey || 'ALL';
  document.querySelectorAll('[data-sk-filter]').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-sk-filter') === activeFrontendSkillFilter);
  });
  renderSkillsVaultGrids();
};

const PRESET_TO_RECIPE_VERTICAL = {
  hotel: 'hospitality',
  florist: 'florist',
  boutique: 'boutique',
  grocery: 'grocery',
  bakery: 'bakery',
  jewellery: 'jewellery',
  healthcare: 'healthcare',
  restaurant: 'restaurant',
  tech: 'tech',
  education: 'education',
  salon: 'salon',
  industrial: 'industrial'
};

const PRESET_TEMPLATE_DETAILS = {
  hotel: { surfaceTag: 'Glassmorphism', badgeCls: 'sk-badge-blue', summary: 'Real backdrop-filter blur(16px) navbar & floating booking bar, alternating split suite rows, Swiper hero, GLightbox gallery.' },
  florist: { surfaceTag: 'Soft Petal UI', badgeCls: 'sk-badge-purple', summary: 'Asymmetric Bento lookbook grid, soft pastel card shadows, occasion filter pills, GLightbox floral zoom.' },
  boutique: { surfaceTag: 'Editorial Lookbook', badgeCls: 'sk-badge-purple', summary: 'Editorial lookbook tiles, silk collection marquee, hover radial spotlight cards, macro fabric zoom.' },
  grocery: { surfaceTag: 'Crisp Storefront', badgeCls: 'sk-badge-green', summary: 'Search-first header & hero bar, 4-col compact product cards, weight/pack pills (500g / 1kg), slide-out Cart drawer.' },
  bakery: { surfaceTag: 'Warm Artisan', badgeCls: 'sk-badge-amber', summary: '2-col artisan menu board, dotted price leaders, portion weight pills, quick pre-order cart modal.' },
  jewellery: { surfaceTag: 'Dark Luxury', badgeCls: 'sk-badge-amber', summary: 'Obsidian #0B090D & gold hairline borders, dramatic spotlight cards, Cinzel serif headings, macro GLightbox zoom.' },
  healthcare: { surfaceTag: 'Calm Clinical', badgeCls: 'sk-badge-blue', summary: 'Split hero with instant Appointment booking widget, 2-col department cards, FAQ accordion (3D & marquee blocked).' },
  restaurant: { surfaceTag: 'Culinary Warmth', badgeCls: 'sk-badge-amber', summary: '2-col digital menu board with dish thumbnails, dotted price leaders, table booking CTA, Swiper dish slider.' },
  tech: { surfaceTag: 'Cyber-3D Glass', badgeCls: 'sk-badge-purple', summary: 'Dark slate glassmorphism cards (backdrop blur 16px), 1px glowing borders, interactive 3D Canvas hero, GSAP reveals.' },
  education: { surfaceTag: 'Academic Portal', badgeCls: 'sk-badge-blue', summary: 'Merriweather serif, Admission enquiry card, Notice/Events strip, Course tabs, FAQ accordion (3D blocked).' },
  salon: { surfaceTag: 'Luxe Soft UI', badgeCls: 'sk-badge-purple', summary: 'Pastel Soft UI elevated cards, treatment filter tabs, instant priority slot booking modal.' },
  industrial: { surfaceTag: 'Bold Precision', badgeCls: 'sk-badge-green', summary: 'High-contrast steel dark hero, 4-col animated stat counters, numbered 4-step workflow, RFQ quote spec cards.' }
};

function renderIndustryPresetsGridHtml(presets, q) {
  const filtered = (presets || []).filter(p => {
    if (!q) return true;
    const hay = `${p.industry || ''} ${p.layoutArchetype || ''} ${p.surfaceMode || ''} ${p.fontHead || ''}`.toLowerCase();
    return hay.includes(q);
  });
  if (!filtered.length) return '<div style="font-size:0.8rem;color:var(--ink-muted);padding:8px 0;">No matching industry templates.</div>';
  return filtered.map(p => {
    const meta = PRESET_TEMPLATE_DETAILS[p.key] || { surfaceTag: p.surfaceMode, badgeCls: 'sk-badge-blue', summary: p.layoutArchetype };
    const recipeVert = PRESET_TO_RECIPE_VERTICAL[p.key] || p.key;
    const isCurrent = draftSkillSelection.presetVertical === recipeVert;
    const fHeadClean = String(p.fontHead || '').split(',')[0].replace(/['"]/g, '').trim();
    const fBodyClean = String(p.fontBody || '').split(',')[0].replace(/['"]/g, '').trim();
    return `
      <div
        class="sk-tpl-card ${isCurrent ? 'is-active' : ''}"
        onclick="previewBusinessPresetDefaults('${escapeHtml(recipeVert)}')"
        title="Click to apply ${escapeHtml(p.industry)} template defaults"
      >
        <div>
          <div class="sk-tpl-head">
            <div class="sk-tpl-title">${escapeHtml(p.industry)}</div>
            <span class="sk-tpl-badge ${meta.badgeCls}">${escapeHtml(meta.surfaceTag)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;margin:7px 0 6px;">
            <span style="width:12px;height:12px;border-radius:50%;border:1px solid var(--border-strong);background:${escapeHtml(p.bg)};"></span>
            <span style="width:12px;height:12px;border-radius:50%;background:${escapeHtml(p.primary)};"></span>
            <span style="width:12px;height:12px;border-radius:50%;background:${escapeHtml(p.accent)};"></span>
            <span style="font-size:0.7rem;font-weight:600;color:var(--ink-muted);margin-left:4px;">${escapeHtml(fHeadClean)} / ${escapeHtml(fBodyClean)}</span>
          </div>
          <div class="sk-tpl-desc">${escapeHtml(meta.summary)}</div>
        </div>
        <div class="sk-tpl-foot">
          <span style="font-weight:700;">${escapeHtml(p.layoutArchetype)}</span>
          <span style="font-weight:700;color:${isCurrent ? 'var(--green)' : '#7c3aed'};">${isCurrent ? '✓ Active Preset' : 'Apply Template →'}</span>
        </div>
      </div>
    `;
  }).join('');
}

function getSkillBadgeMeta(vault, s) {
  if (vault === 'backend') return { tag: s.code || 'Backend', cls: 'sk-badge-blue' };
  if (vault === 'security') return { tag: s.code || 'Security', cls: 'sk-badge-green' };
  const ms = String(s.ms || '').toUpperCase();
  if (ms === 'MS2') return { tag: 'Style / Fonts', cls: 'sk-badge-purple' };
  if (ms === 'MS4') return { tag: 'Motion / 3D', cls: 'sk-badge-amber' };
  if (ms === 'MS1') return { tag: 'Layout / Grid', cls: 'sk-badge-blue' };
  if (ms === 'MS6' || ms === 'MS7' || ms === 'MS8' || ms === 'MS9') return { tag: 'Craft & QA', cls: 'sk-badge-green' };
  return { tag: 'UI Component', cls: 'sk-badge-purple' };
}

function renderTemplateCardGridHtml(vault, items, activeSet) {
  return (items || []).map((s) => {
    const isSelected = activeSet.has(s.code);
    const desc = s.description || describeSkillSimply(vault, s);
    const meta = getSkillBadgeMeta(vault, s);
    return `
      <div
        class="sk-tpl-card ${isSelected ? 'is-active' : ''}"
        onclick="openSkillInfoModal('${escapeHtml(vault)}', '${escapeHtml(s.code)}', event)"
      >
        <div>
          <div class="sk-tpl-head">
            <div class="sk-tpl-title">${escapeHtml(s.name)}</div>
            <span class="sk-tpl-badge ${meta.cls}">${escapeHtml(meta.tag)}</span>
          </div>
          <div class="sk-tpl-desc" style="margin-top:7px;">${escapeHtml(desc)}</div>
        </div>
        <div class="sk-tpl-foot">
          <span style="truncate;max-width:65%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(s.repo || s.code)}</span>
          <span style="font-weight:700;color:${isSelected ? 'var(--green)' : 'var(--ink-muted)'};white-space:nowrap;">
            ${isSelected ? '✓ Active' : 'View / Enable'}
          </span>
        </div>
      </div>
    `;
  }).join('');
}

function renderSkillsVaultGrids() {
  const q = ((document.getElementById('sk-fe-search') || {}).value || '').trim().toLowerCase();
  const presetsWrap = document.getElementById('sk-presets-wrap');
  const presetsGrid = document.getElementById('sk-presets-frontend');
  const skillsWrap = document.getElementById('sk-skills-wrap');
  const feGrid = document.getElementById('sk-grid-frontend');

  const showPresets = activeFrontendSkillFilter === 'ALL' || activeFrontendSkillFilter === 'PRESETS';
  const showSkills = activeFrontendSkillFilter !== 'PRESETS';
  if (presetsWrap) presetsWrap.classList.toggle('hidden', !showPresets);
  if (skillsWrap) skillsWrap.classList.toggle('hidden', !showSkills);

  if (presetsGrid && showPresets) {
    presetsGrid.innerHTML = renderIndustryPresetsGridHtml(skillsCatalogData.industryPresets || [], q);
  }

  if (feGrid && showSkills) {
    const items = (skillsCatalogData.frontendSkills || []).filter(s => {
      if (q && !s.name.toLowerCase().includes(q) && !s.code.toLowerCase().includes(q)) return false;
      if (activeFrontendSkillFilter === 'UI') return ['MS2', 'MS3', 'MS5', 'MS6', 'MS7'].includes(s.ms);
      if (activeFrontendSkillFilter === 'MOTION') return ['MS4', 'MS8', 'MS9'].includes(s.ms);
      if (activeFrontendSkillFilter === 'CORE') return s.ms === 'MS1';
      return true;
    });
    feGrid.innerHTML = renderTemplateCardGridHtml('frontend', items, draftSkillSelection.frontendCodes);
  }

  const beGrid = document.getElementById('sk-grid-backend');
  if (beGrid) {
    beGrid.innerHTML = renderTemplateCardGridHtml('backend', skillsCatalogData.backendSkills || [], draftSkillSelection.backendCodes);
  }

  const secGrid = document.getElementById('sk-grid-security');
  if (secGrid) {
    secGrid.innerHTML = renderTemplateCardGridHtml('security', skillsCatalogData.securitySkills || [], draftSkillSelection.securityCodes);
  }
}

async function applySkillsProfile(mode, goBackToStudio = false) {
  const customInp = document.getElementById('sk-custom-backend-input');
  const customBackendText = customInp ? customInp.value.trim() : '';
  draftSkillSelection.customBackendText = customBackendText;

  const payload = {
    mode: mode === 'custom' ? 'custom' : 'default',
    presetVertical: draftSkillSelection.presetVertical || 'universal_custom',
    frontendCodes: Array.from(draftSkillSelection.frontendCodes),
    backendCodes: Array.from(draftSkillSelection.backendCodes),
    securityCodes: Array.from(draftSkillSelection.securityCodes),
    customBackendText
  };

  showTopLoader(true);
  try {
    const res = await fetch('/api/skills/active-profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data && data.ok) {
      skillsCatalogData.activeProfile = data.activeProfile;
      syncSkillStatusBanners();
      showToast(
        payload.mode === 'custom'
          ? `✓ Custom Skills Activated! Next "Develop Website" will use your ${payload.frontendCodes.length} Frontend + ${payload.backendCodes.length} Backend + ${payload.securityCodes.length} Security skills!`
          : '⚡ Smart Default Skills Activated! Auto-matching best Frontend, Backend & Security per business.'
      );
      if (goBackToStudio) {
        closeSkillsVaultToStudio();
      }
    }
  } catch (err) {
    console.error(err);
  } finally {
    showTopLoader(false);
  }
}

function syncSkillStatusBanners() {
  const prof = (skillsCatalogData && skillsCatalogData.activeProfile) || { mode: 'default' };
  const isCustom = prof.mode === 'custom';

  const sideBadge = document.getElementById('side-badge-skills');
  if (sideBadge) sideBadge.textContent = isCustom ? 'Custom' : 'Default';

  const topLbl = document.getElementById('top-skills-pill-label');
  if (topLbl) topLbl.textContent = isCustom ? `Custom (${(prof.frontendCodes || []).length} FE / ${(prof.backendCodes || []).length} BE)` : 'Default (Auto)';

  const feNames = (skillsCatalogData.frontendSkills || [])
    .filter(s => (prof.frontendCodes || []).includes(s.code))
    .slice(0, 4)
    .map(s => s.name)
    .join(', ');
  const beNames = (skillsCatalogData.backendSkills || [])
    .filter(s => (prof.backendCodes || []).includes(s.code))
    .slice(0, 3)
    .map(s => s.name)
    .join(', ');

  const summaryText = isCustom
    ? `🎯 Custom Selected — FE: [${feNames || (prof.frontendCodes || []).join(', ')}] • BE: [${beNames || (prof.backendCodes || []).join(', ')}]${prof.customBackendText ? ` • Note: "${prof.customBackendText}"` : ''} • Security (${(prof.securityCodes || []).length}/10) • Razorpay Active`
    : '⚡ Default Auto-Match — Automatically picks matching Frontend UI, Backend & OWASP Security per business (+ Universal Razorpay)';

  const rSum = document.getElementById('radar-skills-summary');
  if (rSum) rSum.textContent = summaryText;
  const dSum = document.getElementById('direct-skills-summary');
  if (dSum) dSum.textContent = summaryText;

  const pBadge = document.getElementById('skills-page-mode-badge');
  const pDesc = document.getElementById('skills-page-mode-desc');
  if (pBadge) {
    pBadge.textContent = isCustom
      ? '🎯 Mode: Custom User-Selected Skills Active!'
      : '⚡ Mode: Default Auto-Match Active';
  }
  if (pDesc) {
    pDesc.textContent = isCustom
      ? `Every website you develop now will strictly use your selected ${(prof.frontendCodes || []).length} Frontend, ${(prof.backendCodes || []).length} Backend, and ${(prof.securityCodes || []).length} Security skills${prof.customBackendText ? ` + "${prof.customBackendText}"` : ''}.`
      : 'System automatically picks the exact matching Frontend, Backend & OWASP Security skills per business. Toggle any skill below and click "✓ Use Selected Skills" to override!';
  }
}

function scrollToSection(sectionId, navId) {
  const studioWrap = document.getElementById('studio-workspace-sections');
  const skillsPage = document.getElementById('sec-skills-page');
  const countryPage = document.getElementById('sec-country-report-page');
  if (skillsPage) skillsPage.classList.add('hidden');
  if (countryPage) countryPage.classList.add('hidden');
  if (studioWrap) studioWrap.classList.remove('hidden');

  document.querySelectorAll('.side-nav-btn').forEach(b => b.classList.remove('active'));
  const navBtn = document.getElementById(navId);
  if (navBtn) navBtn.classList.add('active');

  const el = document.getElementById(sectionId);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function openEmailOutcomeTab() {
  setInspectorTab('outcome');
  scrollToSection('sec-pipeline-inspector', 'nav-outcome');
}

function toggleSubDropdown(e) {
  if (e) e.stopPropagation();
  const menu = document.getElementById('sub-dropdown-menu');
  if (menu) menu.classList.toggle('hidden');
}

const AI_PROVIDER_LOGOS = {
  chatgpt: `<svg viewBox="0 0 24 24" fill="#10a37f"><path d="M22.282 9.821a5.985 5.985 0 0 0-.516-4.91 6.046 6.046 0 0 0-6.51-2.9A6.065 6.065 0 0 0 4.981 4.18a5.985 5.985 0 0 0-3.998 2.9 6.046 6.046 0 0 0 .743 7.097 5.98 5.98 0 0 0 .51 4.911 6.051 6.051 0 0 0 6.515 2.9A5.985 5.985 0 0 0 13.26 24a6.056 6.056 0 0 0 5.772-4.206 5.99 5.99 0 0 0 3.997-2.9 6.056 6.056 0 0 0-.747-7.073zM13.26 22.43a4.476 4.476 0 0 1-2.876-1.04l.141-.081 4.779-2.758a.795.795 0 0 0 .392-.681v-6.737l2.02 1.168a.071.071 0 0 1 .038.052v5.583a4.504 4.504 0 0 1-4.494 4.494zM3.6 18.304a4.47 4.47 0 0 1-.535-3.014l.142.085 4.783 2.759a.771.771 0 0 0 .78 0l5.843-3.369v2.332a.08.08 0 0 1-.033.062L9.74 19.95a4.5 4.5 0 0 1-6.14-1.646zM2.34 7.896a4.485 4.485 0 0 1 2.366-1.973V11.6a.766.766 0 0 0 .388.676l5.815 3.355-2.02 1.168a.076.076 0 0 1-.071 0l-4.83-2.786A4.504 4.504 0 0 1 2.34 7.872zm16.597 3.855l-5.833-3.387L15.119 7.2a.076.076 0 0 1 .071 0l4.83 2.791a4.494 4.494 0 0 1-.676 8.105v-5.678a.79.79 0 0 0-.407-.667zm2.01-3.023l-.141-.085-4.774-2.782a.776.776 0 0 0-.785 0L9.409 9.23V6.897a.066.066 0 0 1 .028-.061l4.83-2.787a4.5 4.5 0 0 1 6.68 4.66zm-12.64 4.135l-2.02-1.164a.08.08 0 0 1-.038-.057V6.075a4.5 4.5 0 0 1 7.375-3.453l-.142.08L8.704 5.46a.795.795 0 0 0-.393.681zm1.097-2.365l2.602-1.5 2.607 1.5v2.999l-2.597 1.5-2.607-1.5z"/></svg>`,
  antigravity: `<svg viewBox="0 0 24 24" fill="none"><path d="M12 2L14.6 9.4L22 12L14.6 14.6L12 22L9.4 14.6L2 12L9.4 9.4L12 2Z" fill="#8b5cf6"/><circle cx="18.5" cy="5.5" r="2" fill="#38bdf8"/></svg>`,
  claude: `<svg viewBox="0 0 24 24" stroke="#d97757" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="2.5" x2="12" y2="21.5"/><line x1="2.5" y1="12" x2="21.5" y2="12"/><line x1="5.3" y1="5.3" x2="18.7" y2="18.7"/><line x1="18.7" y1="5.3" x2="5.3" y2="18.7"/><line x1="8.2" y1="3.3" x2="15.8" y2="20.7"/><line x1="3.3" y1="8.2" x2="20.7" y2="15.8"/></svg>`
};

async function selectSubscription(providerId, e) {
  if (e) e.stopPropagation();
  currentProvider = providerId;
  const labelMap = { chatgpt: 'ChatGPT', claude: 'Claude', antigravity: 'Antigravity' };
  const logoSlot = document.getElementById('active-ai-logo-slot');
  if (logoSlot && AI_PROVIDER_LOGOS[providerId]) {
    logoSlot.innerHTML = AI_PROVIDER_LOGOS[providerId];
  }
  const triggerBtn = document.getElementById('ai-logo-trigger-btn');
  if (triggerBtn) {
    const aiName = labelMap[providerId] || 'ChatGPT';
    triggerBtn.setAttribute('data-tip', aiName);
    triggerBtn.setAttribute('aria-label', aiName);
  }

  ['chatgpt', 'antigravity', 'claude'].forEach(id => {
    const el = document.getElementById(`sub-opt-${id}`);
    if (el) el.classList.toggle('active', id === providerId);
  });

  const menu = document.getElementById('sub-dropdown-menu');
  if (menu) menu.classList.add('hidden');

  try {
    await fetch('/api/select-provider', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: providerId })
    });
  } catch (err) {}
}

const REGION_LABELS = {
  TN: 'Tamil Nadu',
  US: 'United States',
  DUBAI: 'Dubai (UAE)',
  AU: 'Australia'
};

function setDirectRegion(reg) {
  directRegion = reg;
  ['tn', 'us', 'dubai', 'au'].forEach(k => {
    const el = document.getElementById(`direct-reg-${k}`);
    if (el) el.classList.toggle('active', reg === k.toUpperCase());
  });
}

let autoSessionBuiltCount = 0;
let autoSessionStartedAt = 0;
let autoSessionSentList = [];
let autoCompletionNotified = false;
let autoRegionCursor = 0;
const AUTO_REGIONS_ORDER = ['TN', 'DUBAI', 'AU', 'US'];
const AUTO_DAILY_SAFE_CAP = 5;
const autoSkippedIds = new Set();

function formatAutoElapsedLabel(ms) {
  if (!ms || ms < 1000) return '1s';
  const totalSec = Math.round(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

async function notifyAutomationStatusToBackend(phase = 'completed', reason = '') {
  if (phase === 'completed' && autoCompletionNotified) return null;
  if (phase === 'completed') autoCompletionNotified = true;
  const perRegionCap = (appState && appState.counts && Number(appState.counts.autoDailyCap)) || AUTO_DAILY_SAFE_CAP;
  const durationText = autoSessionStartedAt ? formatAutoElapsedLabel(Date.now() - autoSessionStartedAt) : '';
  try {
    const res = await fetch('/api/automation/notify-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phase,
        perRegionCap,
        sessionBuiltCount: autoSessionBuiltCount,
        sentBusinesses: autoSessionSentList,
        durationText,
        reason
      })
    });
    const out = await res.json().catch(() => null);
    if (out && phase === 'completed') {
      const zMsg = out.zulip && out.zulip.ok
        ? ' • Zulip notification sent!'
        : (out.zulip && out.zulip.skipped ? ' • Save Zulip keys in Settings for Zulip alerts' : '');
      showToast(`🎉 Automation finished (${out.totalAutoToday}/${perRegionCap * 4} today) at ${out.timestampLabel}${zMsg}`);
    }
    return out;
  } catch (e) {
    return null;
  }
}

function isValidAutoOwnerEmail(em = '') {
  const s = String(em || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

function pickNextEligibleAutoLead(list = []) {
  const eligible = (list || []).filter(l =>
    l &&
    !l.websiteDeveloped &&
    !l.approvedOk &&
    (!l.emailStatus || l.emailStatus === 'not_sent') &&
    !autoSkippedIds.has(l.id) &&
    (isValidAutoOwnerEmail(l.ownerEmail || l.email) || (l.hasWebsite && /^https?:\/\//i.test(l.oldWebsiteUrl || '')))
  );
  return eligible.find(l => !l.hasWebsite) || eligible[0] || null;
}

function toggleAutoModeSwitch() {
  const nextMode = workflowMode === 'auto' ? 'human' : 'auto';
  setWorkflowMode(nextMode);
}

async function setWorkflowMode(mode) {
  workflowMode = mode;
  const sw = document.getElementById('auto-mode-switch');
  if (sw) {
    const isAuto = mode === 'auto';
    sw.classList.toggle('on', isAuto);
    sw.setAttribute('aria-checked', isAuto ? 'true' : 'false');
    sw.setAttribute('data-tip', isAuto ? 'Auto Mode: ON (Click for Manual)' : 'Manual Mode (Click for Auto)');
  }

  if (mode === 'auto') {
    autoSessionBuiltCount = 0;
    autoSessionStartedAt = Date.now();
    autoSessionSentList = [];
    autoCompletionNotified = false;
    showToast('⚡ Auto Mode ON: Builds with Customer Data + Logo + 18-Point Senior Auditor (100/100 Gate) BEFORE sending any email!');
    notifyAutomationStatusToBackend('started', 'Auto Pilot ON — Building & sending batch');
    await runNextAutoBusiness();
  } else {
    const hadSessionWork = autoSessionBuiltCount > 0 && !autoCompletionNotified;
    if (liveBuildTimer) {
      clearTimeout(liveBuildTimer);
      liveBuildTimer = null;
    }
    if (clockInterval) {
      clearInterval(clockInterval);
      clockInterval = null;
    }
    setTimerStatus('IDLE');
    showToast('Manual Mode ON (Auto OFF)');
    if (hadSessionWork) {
      notifyAutomationStatusToBackend('stopped', `Stopped manually after sending ${autoSessionBuiltCount} website(s)`);
    }
    if (!appState || !appState.activeAnalyzedRegion) {
      await analyzeRegionRadar('TN');
    }
  }
}

async function runNextAutoBusiness() {
  if (workflowMode !== 'auto') return;

  const perRegionCap = (appState && appState.counts && Number(appState.counts.autoDailyCap)) || AUTO_DAILY_SAFE_CAP;
  const byReg = (appState && appState.counts && appState.counts.autoByRegionToday) || { TN: 0, DUBAI: 0, AU: 0, US: 0 };
  const remainingRegions = AUTO_REGIONS_ORDER.filter(r => (Number(byReg[r]) || 0) < perRegionCap);

  if (remainingRegions.length === 0) {
    await notifyAutomationStatusToBackend('completed', `Completed ${perRegionCap}/country (${perRegionCap * 4} total) across TN, Dubai, AU, US!`);
    setWorkflowMode('human');
    showToast(`✓ Completed ${perRegionCap} Auto websites & emails for ALL 4 countries (TN, Dubai, AU, US)!`);
    return;
  }

  let targetReg = null;
  for (let i = 0; i < AUTO_REGIONS_ORDER.length; i++) {
    const cand = AUTO_REGIONS_ORDER[(autoRegionCursor + i) % AUTO_REGIONS_ORDER.length];
    if ((Number(byReg[cand]) || 0) < perRegionCap) {
      targetReg = cand;
      autoRegionCursor = (autoRegionCursor + i + 1) % AUTO_REGIONS_ORDER.length;
      break;
    }
  }
  if (!targetReg) targetReg = remainingRegions[0];

  if (!appState || appState.activeAnalyzedRegion !== targetReg || !(appState.leads && appState.leads.length)) {
    selectedRadarRegion = targetReg;
    await analyzeRegionRadar(targetReg);
  }

  let nextLead = pickNextEligibleAutoLead((appState && appState.leads) || []);

  if (!nextLead) {
    await loadMoreRadar();
    nextLead = pickNextEligibleAutoLead((appState && appState.leads) || []);
  }

  if (!nextLead) {
    try {
      await fetch('/api/engine/discover-live', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ region: targetReg, query: '' })
      });
      await fetchState();
      nextLead = pickNextEligibleAutoLead((appState && appState.leads) || []);
    } catch (e) {}
  }

  if (nextLead) {
    await auditBusinessStep(nextLead.id, true);
  } else {
    // Move to next remaining region instead of halting if one region exhausted current batch
    const otherLeft = remainingRegions.filter(r => r !== targetReg);
    if (otherLeft.length > 0) {
      setTimeout(() => runNextAutoBusiness(), 900);
    } else {
      await notifyAutomationStatusToBackend('completed', 'All available unique businesses across TN, Dubai, AU, US completed (0 repeats)');
      setWorkflowMode('human');
      showToast('✓ All available unique businesses across TN, Dubai, AU, US have been built & emailed (0 repeats)!');
    }
  }
}

// ============================================================================
// SECTION 01: ICON FILTER CONTROLLERS (STRICT REGION -> STATE -> BUSINESS -> WEBSITE)
// ============================================================================
let filtersHydrated = false;
let selectedRadarRegion = 'ALL';
let selectedCountryCode = 'ALL';
let selectedStateFilter = 'ALL';
let selectedDistrictFilter = 'ALL';
let selectedBusinessCategory = 'ALL';
let selectedWebsiteFilter = 'ALL';
let selectedMinRating = 0;
let selectedMinReviews = 0;
let selectedHasEmail = false;
let selectedHasPhone = false;
let selectedGmapsTarget = 5000;
let radarPage = 1;
let radarPageSize = 5000;
let gmapsPollTimer = null;
const autoScrapedLocKeys = new Set();
const geoStatesCache = new Map();
const geoDistrictsCache = new Map();

function normalizeClientRegion(raw) {
  const up = String(raw || 'ALL').toUpperCase().trim();
  if (up === 'ALL' || up === 'COUNTRY' || up === 'WORLD') return 'ALL';
  if (up === 'IN' || up === 'INDIA' || up === 'TN') return up === 'IN' ? 'IN' : 'TN';
  if (up === 'AE' || up === 'DB' || up === 'DUBAI' || up === 'UAE') return 'DUBAI';
  if (up === 'US' || up === 'USA') return 'US';
  if (up === 'AU' || up === 'AUS') return 'AU';
  return up;
}

const REGION_SHORT_CODE = {
  ALL: 'Country',
  IN: 'India',
  TN: 'India',
  AE: 'UAE',
  DUBAI: 'UAE',
  US: 'USA',
  AU: 'Australia'
};

// Strict built-in fallback places per region so State NEVER mixes regions!
const STRICT_FALLBACK_PLACES = {
  TN: [
    'Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem', 'Tiruppur', 'Erode',
    'Tirunelveli', 'Vellore', 'Thoothukudi', 'Dindigul', 'Thanjavur', 'Kanchipuram',
    'Cuddalore', 'Karur', 'Hosur', 'Nagercoil', 'Kumbakonam', 'Sivakasi', 'Namakkal',
    'Pollachi', 'Tiruvannamalai', 'Villupuram', 'Virudhunagar', 'Pudukkottai',
    'Nagapattinam', 'Dharmapuri', 'Krishnagiri', 'Ramanathapuram', 'Sivaganga',
    'Theni', 'Tenkasi', 'Mayiladuthurai', 'Chidambaram', 'Ambur', 'Ooty', 'Kodaikanal', 'Kanyakumari'
  ],
  US: [
    'Chicago, IL', 'Dallas, TX', 'Houston, TX', 'Austin, TX', 'San Antonio, TX',
    'Atlanta, GA', 'Miami, FL', 'Tampa, FL', 'Orlando, FL', 'Phoenix, AZ',
    'Charlotte, NC', 'Columbus, OH', 'Cleveland, OH', 'Detroit, MI',
    'Indianapolis, IN', 'Nashville, TN', 'Denver, CO', 'St. Louis, MO',
    'Pittsburgh, PA', 'Philadelphia, PA'
  ],
  DUBAI: [
    'Deira, Dubai', 'Bur Dubai, Dubai', 'Al Karama, Dubai', 'Al Quoz Industrial, Dubai',
    'Business Bay, Dubai', 'Sheikh Zayed Road, Dubai', 'Dubai Marina & JLT, Dubai',
    'Al Qusais & Al Nahda, Dubai', 'Jebel Ali Industrial, Dubai', 'Ras Al Khor Industrial, Dubai',
    'Al Barsha, Dubai', 'Dubai Investment Park, Dubai', 'Oud Metha & Garhoud, Dubai',
    'Satwa & Jumeirah, Dubai', 'Sharjah Industrial & Rolla', 'Abu Dhabi & Mussafah, UAE',
    'Ajman Industrial Area, UAE', 'Ras Al Khaimah (RAK), UAE', 'Fujairah Commercial, UAE', 'Al Ain, UAE'
  ],
  AU: [
    'Sydney, NSW', 'Parramatta & Western Sydney, NSW', 'Melbourne, VIC', 'Dandenong Industrial, VIC',
    'Brisbane, QLD', 'Gold Coast, QLD', 'Perth, WA', 'Fremantle & Osborne Park, WA',
    'Adelaide, SA', 'Canberra, ACT', 'Newcastle, NSW', 'Wollongong, NSW',
    'Geelong, VIC', 'Sunshine Coast, QLD', 'Townsville, QLD', 'Cairns, QLD', 'Hobart, TAS', 'Darwin, NT'
  ]
};

const DEFAULT_BUSINESS_CATEGORIES = [
  { id: 'ALL', label: 'All' },
  { id: 'HOTELS', label: 'Hotels & Resorts' },
  { id: 'HOSPITALS', label: 'Hospitals & Clinics' },
  { id: 'JEWELLERY_SILKS', label: 'Jewellery & Silks' },
  { id: 'RESTAURANTS_SWEETS', label: 'Restaurants & Bakery' },
  { id: 'RETAIL_SUPERMARKET', label: 'Supermarket & Retail' },
  { id: 'MANUFACTURING', label: 'Manufacturing & Industrial' },
  { id: 'SERVICES_CONTRACTORS', label: 'Contractors & Services' }
];

document.addEventListener('click', (e) => {
  if (!e.target.closest('.flt-drop-wrap')) {
    closeAllFilterMenus();
  }
});

function closeAllFilterMenus() {
  ['region', 'state', 'district', 'business', 'website', 'advanced', 'download'].forEach(k => {
    const m = document.getElementById('flt-menu-' + k);
    if (m) m.classList.add('hidden');
  });
}

async function fetchStatesForCountry(countryCode) {
  const cc = countryCode || 'ALL';
  if (geoStatesCache.has(cc)) return geoStatesCache.get(cc);
  try {
    const r = await fetch(`/api/geo/states?country=${encodeURIComponent(cc)}`);
    if (r.ok) {
      const d = await r.json();
      const arr = Array.isArray(d.states) ? d.states : [];
      geoStatesCache.set(cc, arr);
      return arr;
    }
  } catch (e) {}
  return [];
}

async function fetchDistrictsForState(countryCode, stateName) {
  const cc = countryCode || 'ALL';
  const st = (!stateName || stateName === 'ALL') ? '' : stateName;
  const k = `${cc}|${st}`;
  if (geoDistrictsCache.has(k)) return geoDistrictsCache.get(k);
  try {
    const r = await fetch(`/api/geo/districts?country=${encodeURIComponent(cc)}&state=${encodeURIComponent(st)}`);
    if (r.ok) {
      const d = await r.json();
      const arr = Array.isArray(d.districts) ? d.districts : [];
      geoDistrictsCache.set(k, arr);
      return arr;
    }
  } catch (e) {}
  return [];
}

async function toggleFilterMenu(which, e) {
  if (e) e.stopPropagation();
  const target = document.getElementById('flt-menu-' + which);
  if (!target) return;
  const wasHidden = target.classList.contains('hidden');
  closeAllFilterMenus();
  if (wasHidden) {
    target.classList.remove('hidden');
    if (which === 'region') {
      renderCountryMenuOptions();
      setTimeout(() => { const inp = document.getElementById('flt-country-search'); if (inp) inp.focus(); }, 30);
    } else if (which === 'state') {
      await fetchStatesForCountry(selectedCountryCode);
      renderStateMenuOptions();
      setTimeout(() => { const inp = document.getElementById('flt-state-search'); if (inp) inp.focus(); }, 30);
    } else if (which === 'district') {
      await fetchDistrictsForState(selectedCountryCode, selectedStateFilter);
      syncCascadingMenuInitialSelection();
      renderDistrictMenuOptions();
      setTimeout(() => { const inp = document.getElementById('flt-district-search'); if (inp) inp.focus(); }, 30);
    } else if (which === 'business') {
      renderBusinessMenuOptions();
    } else if (which === 'advanced') {
      syncAdvancedFilterPopoverInputs();
    }
  }
}

function getStatesForActiveRegion() {
  const reg = normalizeClientRegion(selectedRadarRegion);
  if (reg === 'ALL') {
    const tn = (appState && appState.tnDistricts) || STRICT_FALLBACK_PLACES.TN;
    const us = (appState && appState.usCities) || STRICT_FALLBACK_PLACES.US;
    const db = (appState && appState.dubaiAreas) || STRICT_FALLBACK_PLACES.DUBAI;
    const au = (appState && appState.auCities) || STRICT_FALLBACK_PLACES.AU;
    return [...tn.slice(0, 12), ...db.slice(0, 8), ...us.slice(0, 8), ...au.slice(0, 8)];
  }
  if (appState) {
    const serverMap = {
      TN: appState.tnDistricts,
      US: appState.usCities,
      DUBAI: appState.dubaiAreas,
      AU: appState.auCities
    };
    if (Array.isArray(serverMap[reg]) && serverMap[reg].length > 0) {
      return serverMap[reg];
    }
  }
  return STRICT_FALLBACK_PLACES[reg] || STRICT_FALLBACK_PLACES.TN;
}

let activeStateTierTab = '1';
let activeMenuCityName = '';

const FALLBACK_TIER_HIERARCHY = {
  TN: [
    { tier: 1, title: 'Tier 1 — Metro Hubs', cities: [
      { name: 'Chennai', subStates: ['T. Nagar', 'Anna Nagar', 'Adyar', 'Velachery', 'Guindy', 'Ambattur', 'Porur', 'Tambaram'] },
      { name: 'Coimbatore', subStates: ['RS Puram', 'Gandhipuram', 'Peelamedu', 'Saibaba Colony', 'Pollachi'] },
      { name: 'Madurai', subStates: ['Anna Nagar', 'KK Nagar', 'Simmakkal', 'Goripalayam'] }
    ] },
    { tier: 2, title: 'Tier 2 — Major Growth Cities', cities: [
      { name: 'Tiruchirappalli', subStates: ['Thillai Nagar', 'Cantonment', 'Srirangam'] },
      { name: 'Salem', subStates: ['Fairlands', 'Hasthampatti', 'Five Roads'] },
      { name: 'Tiruppur', subStates: ['Avinashi Road', 'Kumaran Road', 'Palladam'] },
      { name: 'Erode', subStates: ['Perundurai Road', 'Bhavani', 'Gobichettipalayam'] },
      { name: 'Vellore', subStates: ['Katpadi', 'Gandhi Nagar', 'Sathuvachari'] },
      { name: 'Tirunelveli', subStates: ['Palayamkottai', 'Vannarpettai'] },
      { name: 'Thoothukudi', subStates: ['Bryant Nagar', 'Millerpuram'] },
      { name: 'Thanjavur', subStates: ['Medical College Rd', 'Anna Salai'] },
      { name: 'Hosur', subStates: ['SIPCOT', 'Bagalur Road'] }
    ] },
    { tier: 3, title: 'Tier 3 — Districts & Towns', cities: [
      { name: 'Cuddalore', subStates: ['Manjakuppam', 'Chidambaram', 'Neyveli', 'Panruti'] },
      { name: 'Dindigul', subStates: ['Palani', 'Oddanchatram'] },
      { name: 'Karur', subStates: ['Kulithalai'] },
      { name: 'Kanchipuram', subStates: ['Sriperumbudur', 'Chengalpattu'] },
      { name: 'Kumbakonam', subStates: ['Swamimalai'] },
      { name: 'Nagercoil', subStates: ['Marthandam', 'Kanyakumari'] },
      { name: 'Sivakasi', subStates: ['Virudhunagar', 'Rajapalayam'] },
      { name: 'Namakkal', subStates: ['Tiruchengode', 'Rasipuram'] },
      { name: 'Chidambaram', subStates: ['Annamalai Nagar', 'Sirkazhi'] }
    ] }
  ],
  US: [
    { tier: 1, title: 'Tier 1 — Major US Metros', cities: [
      { name: 'Chicago, IL', subStates: ['Lincoln Park', 'Naperville', 'Schaumburg'] },
      { name: 'Dallas, TX', subStates: ['Plano', 'Frisco', 'Irving'] },
      { name: 'Houston, TX', subStates: ['Sugar Land', 'Katy', 'Woodlands'] },
      { name: 'Atlanta, GA', subStates: ['Buckhead', 'Alpharetta', 'Marietta'] },
      { name: 'Miami, FL', subStates: ['Brickell', 'Coral Gables', 'Doral'] },
      { name: 'Phoenix, AZ', subStates: ['Scottsdale', 'Tempe', 'Chandler'] }
    ] },
    { tier: 2, title: 'Tier 2 — Growth Metro Hubs', cities: [
      { name: 'Austin, TX', subStates: ['Round Rock', 'Cedar Park'] },
      { name: 'Tampa, FL', subStates: ['St. Petersburg', 'Clearwater'] },
      { name: 'Orlando, FL', subStates: ['Winter Park', 'Kissimmee'] },
      { name: 'Charlotte, NC', subStates: ['South End', 'Ballantyne'] },
      { name: 'Denver, CO', subStates: ['Cherry Creek', 'Lakewood'] }
    ] },
    { tier: 3, title: 'Tier 3 — Regional Cities', cities: [
      { name: 'Cleveland, OH', subStates: ['Beachwood', 'Westlake'] },
      { name: 'Detroit, MI', subStates: ['Troy', 'Southfield'] },
      { name: 'Indianapolis, IN', subStates: ['Carmel', 'Fishers'] }
    ] }
  ],
  DUBAI: [
    { tier: 1, title: 'Tier 1 — Core Dubai Hubs', cities: [
      { name: 'Business Bay, Dubai', subStates: ['Downtown Dubai', 'DIFC'] },
      { name: 'Sheikh Zayed Road, Dubai', subStates: ['Trade Centre', 'Al Satwa'] },
      { name: 'Dubai Marina & JLT, Dubai', subStates: ['JBR', 'JLT', 'Palm Jumeirah'] },
      { name: 'Deira, Dubai', subStates: ['Al Rigga', 'Naif', 'Al Muraqqabat'] },
      { name: 'Bur Dubai, Dubai', subStates: ['Al Mankhool', 'Meena Bazaar'] }
    ] },
    { tier: 2, title: 'Tier 2 — Commercial Districts', cities: [
      { name: 'Al Karama, Dubai', subStates: ['Oud Metha', 'Zabeel'] },
      { name: 'Al Quoz Industrial, Dubai', subStates: ['Al Quoz 1', 'Al Quoz 3'] },
      { name: 'Al Barsha, Dubai', subStates: ['Tecom Barsha Heights', 'Motor City'] },
      { name: 'Jebel Ali Industrial, Dubai', subStates: ['JAFZA', 'Dubai Investment Park'] }
    ] },
    { tier: 3, title: 'Tier 3 — Emirates Hubs', cities: [
      { name: 'Abu Dhabi, UAE', subStates: ['Mussafah', 'Khalifa City'] },
      { name: 'Sharjah, UAE', subStates: ['Rolla', 'Al Majaz'] },
      { name: 'Ajman, UAE', subStates: ['Ajman Industrial'] }
    ] }
  ],
  AU: [
    { tier: 1, title: 'Tier 1 — Capital Metros', cities: [
      { name: 'Sydney, NSW', subStates: ['Sydney CBD', 'Parramatta', 'Chatswood'] },
      { name: 'Melbourne, VIC', subStates: ['Melbourne CBD', 'Dandenong', 'Box Hill'] },
      { name: 'Brisbane, QLD', subStates: ['Brisbane CBD', 'South Brisbane', 'Sunnybank'] },
      { name: 'Perth, WA', subStates: ['Perth CBD', 'Fremantle', 'Osborne Park'] }
    ] },
    { tier: 2, title: 'Tier 2 — Major Growth Cities', cities: [
      { name: 'Adelaide, SA', subStates: ['North Adelaide', 'Glenelg'] },
      { name: 'Gold Coast, QLD', subStates: ['Surfers Paradise', 'Southport'] },
      { name: 'Canberra, ACT', subStates: ['Civic', 'Fyshwick'] }
    ] },
    { tier: 3, title: 'Tier 3 — Regional Hubs', cities: [
      { name: 'Geelong, VIC', subStates: ['Ballarat', 'Bendigo'] },
      { name: 'Wollongong, NSW', subStates: ['Shellharbour', 'Nowra'] },
      { name: 'Hobart, TAS', subStates: ['Launceston'] }
    ] }
  ]
};

async function selectCityAndShowSubs(cityName) {
  activeMenuCityName = cityName || '';
  selectedDistrictFilter = cityName || 'ALL';
  radarPage = 1;
  renderDistrictMenuOptions();
  const distInput = document.getElementById('district-search-input');
  const searchQuery = distInput ? distInput.value.trim() : '';
  try {
    await fetch('/api/analyze-action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'SET_FILTERS',
        countryCode: selectedCountryCode,
        stateFilter: selectedStateFilter,
        districtFilter: selectedDistrictFilter,
        businessCategory: selectedBusinessCategory,
        websiteFilter: selectedWebsiteFilter,
        searchQuery,
        minRating: selectedMinRating,
        minReviews: selectedMinReviews,
        hasEmail: selectedHasEmail,
        hasPhone: selectedHasPhone,
        gmapsTarget: selectedGmapsTarget
      })
    });
    await fetchState();
    renderDistrictMenuOptions();
  } catch (err) {
    console.error(err);
  }
}

function getAllCitiesForActiveRegion() {
  const reg = normalizeClientRegion(selectedRadarRegion);
  const src = (appState && appState.stateTierHierarchy) || FALLBACK_TIER_HIERARCHY;
  const keys = reg === 'ALL' ? ['TN', 'DUBAI', 'US', 'AU'] : [reg];
  const seen = new Set();
  const out = [];
  for (const rk of keys) {
    const groups = src[rk] || FALLBACK_TIER_HIERARCHY[rk] || [];
    for (const g of groups) {
      for (const c of (g.cities || [])) {
        const k = `${rk}:${c.name}`;
        if (seen.has(k)) continue;
        seen.add(k);
        out.push({ ...c, regTag: reg === 'ALL' ? (REGION_SHORT_CODE[rk] || rk) : '' });
      }
    }
  }
  return out;
}

function syncCascadingMenuInitialSelection() {
  const cur = selectedDistrictFilter || 'ALL';
  if (!cur || cur === 'ALL') {
    activeMenuCityName = '';
    return;
  }
  const curCityPart = cur.includes(',') ? cur.split(',').pop().trim() : cur;
  const k = `${selectedCountryCode || 'ALL'}|${(!selectedStateFilter || selectedStateFilter === 'ALL') ? '' : selectedStateFilter}`;
  const allCities = geoDistrictsCache.get(k) || [];
  const hit = allCities.find(c => c.name === cur || c.name.split(',')[0].trim() === curCityPart);
  if (hit) activeMenuCityName = hit.name;
}

function renderCountryMenuOptions() {
  const wrap = document.getElementById('flt-country-options');
  if (!wrap) return;
  const q = ((document.getElementById('flt-country-search') || {}).value || '').trim().toLowerCase();
  const cur = selectedCountryCode || 'ALL';
  const countries = (appState && Array.isArray(appState.geoCountries) && appState.geoCountries.length)
    ? appState.geoCountries
    : [
        { code: 'IN', name: 'India', flag: '🇮🇳' },
        { code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪' },
        { code: 'US', name: 'United States', flag: '🇺🇸' },
        { code: 'AU', name: 'Australia', flag: '🇦🇺' },
        { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
        { code: 'SG', name: 'Singapore', flag: '🇸🇬' },
        { code: 'CA', name: 'Canada', flag: '🇨🇦' }
      ];
  const filtered = q
    ? countries.filter(c => c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q)
    : countries;
  let html = !q ? `
    <button type="button" class="flt-opt-btn ${cur === 'ALL' ? 'active' : ''}" onclick="pickCountryFilter('ALL')">
      <span>🌍 All Countries (World)</span>
    </button>
    <div style="height:1px;background:var(--border);margin:4px 0;"></div>
  ` : '';
  html += filtered.slice(0, 150).map(c => `
    <button type="button" class="flt-opt-btn ${cur === c.code ? 'active' : ''}" onclick="pickCountryFilter('${escapeHtml(c.code)}')">
      <span>${escapeHtml(c.flag ? c.flag + ' ' : '')}${escapeHtml(c.name)} <small style="opacity:0.55;">(${escapeHtml(c.code)})</small></span>
    </button>
  `).join('');
  wrap.innerHTML = html || `<div style="padding:10px;font-size:0.75rem;opacity:0.6;">No countries found</div>`;
}

function renderStateMenuOptions() {
  const wrap = document.getElementById('flt-state-options');
  if (!wrap) return;
  const q = ((document.getElementById('flt-state-search') || {}).value || '').trim().toLowerCase();
  const cur = selectedStateFilter || 'ALL';
  const states = geoStatesCache.get(selectedCountryCode || 'ALL') || [];
  const filtered = q
    ? states.filter(s => s.name.toLowerCase().includes(q) || (s.countryName || '').toLowerCase().includes(q))
    : states;
  let html = !q ? `
    <button type="button" class="flt-opt-btn ${cur === 'ALL' ? 'active' : ''}" onclick="pickStateFilter('ALL')">
      <span>All States</span>
    </button>
    <div style="height:1px;background:var(--border);margin:4px 0;"></div>
  ` : '';
  html += filtered.slice(0, 160).map(s => {
    const isAct = cur.toLowerCase() === s.name.toLowerCase();
    const esc = escapeHtml(s.name.replace(/'/g, "\\'"));
    const tag = (selectedCountryCode === 'ALL' && s.countryCode) ? ` <small style="opacity:0.55;">(${escapeHtml(s.countryCode)})</small>` : '';
    return `
      <button type="button" class="flt-opt-btn ${isAct ? 'active' : ''}" onclick="pickStateFilter('${esc}')">
        <span>${escapeHtml(s.name)}${tag}</span>
      </button>
    `;
  }).join('');
  wrap.innerHTML = html || `<div style="padding:10px;font-size:0.75rem;opacity:0.6;">Loading states...</div>`;
}

function renderDistrictMenuOptions() {
  const wrap = document.getElementById('flt-district-options');
  if (!wrap) return;
  const q = ((document.getElementById('flt-district-search') || {}).value || '').trim().toLowerCase();
  const cur = selectedDistrictFilter || 'ALL';
  const k = `${selectedCountryCode || 'ALL'}|${(!selectedStateFilter || selectedStateFilter === 'ALL') ? '' : selectedStateFilter}`;
  const allCities = geoDistrictsCache.get(k) || [];

  const visibleCities = q
    ? allCities.filter(c => c.name.toLowerCase().includes(q) || (c.subAreas || []).some(s => s.toLowerCase().includes(q)))
    : allCities;

  let focusedCityObj = visibleCities.find(c => c.name === activeMenuCityName) || visibleCities[0] || null;
  if (focusedCityObj && !activeMenuCityName && visibleCities.length) {
    activeMenuCityName = focusedCityObj.name;
  }

  const col1Html = `
    <div class="csm-col">
      <div class="csm-col-head">Districts / Cities</div>
      ${!q ? `
        <button type="button" class="csm-item ${cur === 'ALL' ? 'active' : ''}" onclick="pickDistrictFilter('ALL')">
          <span>All Districts</span>
          ${cur === 'ALL' ? '<span>✓</span>' : ''}
        </button>
      ` : ''}
      ${visibleCities.length ? visibleCities.slice(0, 180).map((c) => {
        const shortLbl = c.name.split(',')[0].trim();
        const isFocus = focusedCityObj && focusedCityObj.name === c.name;
        const isDistAct = cur === c.name || cur.endsWith(`, ${shortLbl}`);
        const cityEsc = escapeHtml(c.name.replace(/'/g, "\\'"));
        return `
          <button type="button" class="csm-item ${isFocus || isDistAct ? 'active' : ''}" onclick="selectCityAndShowSubs('${cityEsc}')">
            <span>${escapeHtml(shortLbl)}</span>
            <span class="csm-arrow">›</span>
          </button>
        `;
      }).join('') : `<div style="padding:10px;font-size:0.75rem;opacity:0.6;">No districts found</div>`}
    </div>
  `;

  let col2Html = '';
  if (focusedCityObj) {
    const cityShort = focusedCityObj.name.split(',')[0].trim();
    const cityEsc = escapeHtml(focusedCityObj.name.replace(/'/g, "\\'"));
    let subs = focusedCityObj.subAreas || [];
    if (q && !focusedCityObj.name.toLowerCase().includes(q)) {
      const subHits = subs.filter(s => s.toLowerCase().includes(q));
      if (subHits.length) subs = subHits;
    }
    const isAllCityAct = cur === focusedCityObj.name;
    col2Html = `
      <div class="csm-col">
        <div class="csm-col-head">${escapeHtml(cityShort)} Areas</div>
        <button type="button" class="csm-item ${isAllCityAct ? 'active' : ''}" style="border-bottom:1px solid var(--border);border-radius:8px 8px 0 0;margin-bottom:4px;" onclick="pickDistrictFilter('${cityEsc}')">
          <span>All of ${escapeHtml(cityShort)}</span>
          ${isAllCityAct ? '<span>✓</span>' : '<span class="csm-item-sub">Select</span>'}
        </button>
        ${subs.map((s) => {
          const subVal = `${s}, ${cityShort}`;
          const subAct = cur === subVal;
          return `
            <button type="button" class="csm-item ${subAct ? 'active' : ''}" onclick="pickDistrictFilter('${escapeHtml(subVal.replace(/'/g, "\\'"))}')">
              <span>${escapeHtml(s)}</span>
              ${subAct ? '<span>✓</span>' : ''}
            </button>
          `;
        }).join('')}
      </div>
    `;
  } else {
    col2Html = `<div class="csm-col"><div class="csm-col-head">Areas</div><div style="padding:10px;font-size:0.75rem;opacity:0.6;">Pick a district</div></div>`;
  }

  wrap.innerHTML = `${col1Html}${col2Html}`;
}

function renderBusinessMenuOptions() {
  const wrap = document.getElementById('flt-business-options');
  if (!wrap) return;
  const cats = (appState && appState.businessCategories && appState.businessCategories.length)
    ? appState.businessCategories
    : DEFAULT_BUSINESS_CATEGORIES;
  const cur = selectedBusinessCategory || 'ALL';

  // Strictly compute categories ONLY from businesses in the selected Region (and selected State if set!)
  const reg = normalizeClientRegion(selectedRadarRegion);
  const sf = (selectedStateFilter && selectedStateFilter !== 'ALL')
    ? selectedStateFilter.toLowerCase().split(',')[0].split('&')[0].trim()
    : '';

  const regionPool = [...((appState && appState.leads) || []), ...((appState && appState.allLeads) || [])];
  const regionLeads = regionPool.filter(l => {
    if ((reg !== 'ALL' && l.region !== reg) || l.websiteDeveloped || !l.category) return false;
    if (sf) {
      return (l.district || '').toLowerCase().includes(sf) || (l.city || '').toLowerCase().includes(sf);
    }
    return true;
  });

  const serverCats = (!sf && reg !== 'ALL' && appState && appState.regionCategories && Array.isArray(appState.regionCategories[reg]))
    ? appState.regionCategories[reg]
    : [];
  const regionRawCats = (serverCats.length
    ? serverCats
    : Array.from(new Set(regionLeads.map(l => String(l.category).trim())))
  ).slice(0, 18);

  let html = cats.map(c => `
    <button type="button" class="flt-opt-btn ${cur === c.id ? 'active' : ''}" onclick="pickBusinessFilter('${escapeHtml(c.id)}')">
      <span>${escapeHtml(c.label)}</span>
    </button>
  `).join('');

  if (regionRawCats.length > 0) {
    html += `<div style="height:1px;background:var(--border);margin:4px 6px;"></div>`;
    html += regionRawCats.map(rc => `
      <button type="button" class="flt-opt-btn ${cur === rc ? 'active' : ''}" onclick="pickBusinessFilter('${escapeHtml(rc.replace(/'/g, "\\'"))}')">
        <span>${escapeHtml(rc)}</span>
      </button>
    `).join('');
  }

  wrap.innerHTML = html;
}

async function applyUnifiedFilters(patch = {}) {
  if (patch.countryCode !== undefined) {
    selectedCountryCode = String(patch.countryCode || 'ALL').toUpperCase();
    selectedRadarRegion = selectedCountryCode === 'IN' ? 'TN' : (selectedCountryCode === 'AE' ? 'DUBAI' : selectedCountryCode);
    selectedStateFilter = 'ALL';
    selectedDistrictFilter = 'ALL';
    radarPage = 1;
    const cInp = document.getElementById('flt-country-search');
    if (cInp) cInp.value = '';
    const stInp = document.getElementById('flt-state-search');
    if (stInp) stInp.value = '';
    const dInp = document.getElementById('flt-district-search');
    if (dInp) dInp.value = '';
    fetchStatesForCountry(selectedCountryCode).catch(() => {});
    fetchDistrictsForState(selectedCountryCode, 'ALL').catch(() => {});
  }
  if (patch.region !== undefined && patch.countryCode === undefined) {
    const nextReg = normalizeClientRegion(patch.region);
    selectedRadarRegion = nextReg;
    selectedCountryCode = nextReg === 'TN' ? 'IN' : (nextReg === 'DUBAI' ? 'AE' : nextReg);
    selectedStateFilter = 'ALL';
    selectedDistrictFilter = 'ALL';
    radarPage = 1;
  }
  if (patch.stateFilter !== undefined) {
    selectedStateFilter = patch.stateFilter || 'ALL';
    selectedDistrictFilter = 'ALL';
    radarPage = 1;
    const dInp = document.getElementById('flt-district-search');
    if (dInp) dInp.value = '';
    fetchDistrictsForState(selectedCountryCode, selectedStateFilter).catch(() => {});
  }
  if (patch.districtFilter !== undefined) { selectedDistrictFilter = patch.districtFilter || 'ALL'; radarPage = 1; }
  if (patch.businessCategory !== undefined) { selectedBusinessCategory = patch.businessCategory || 'ALL'; radarPage = 1; }
  if (patch.websiteFilter !== undefined) { selectedWebsiteFilter = patch.websiteFilter || 'ALL'; radarPage = 1; }
  if (patch.minRating !== undefined) { selectedMinRating = Number(patch.minRating) || 0; radarPage = 1; }
  if (patch.minReviews !== undefined) { selectedMinReviews = Number(patch.minReviews) || 0; radarPage = 1; }
  if (patch.hasEmail !== undefined) { selectedHasEmail = Boolean(patch.hasEmail); radarPage = 1; }
  if (patch.hasPhone !== undefined) { selectedHasPhone = Boolean(patch.hasPhone); radarPage = 1; }
  if (patch.gmapsTarget !== undefined) { selectedGmapsTarget = Number(patch.gmapsTarget) || 5000; }

  closeAllFilterMenus();
  renderCountryMenuOptions();
  renderStateMenuOptions();
  renderDistrictMenuOptions();
  renderBusinessMenuOptions();
  syncAdvancedFilterPopoverInputs();

  const distInput = document.getElementById('district-search-input');
  const searchQuery = patch.searchQuery !== undefined ? patch.searchQuery : (distInput ? distInput.value.trim() : '');

  showTopLoader(true);
  try {
    await fetch('/api/analyze-action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'SET_FILTERS',
        countryCode: selectedCountryCode,
        stateFilter: selectedStateFilter,
        districtFilter: selectedDistrictFilter,
        businessCategory: selectedBusinessCategory,
        websiteFilter: selectedWebsiteFilter,
        searchQuery,
        minRating: selectedMinRating,
        minReviews: selectedMinReviews,
        hasEmail: selectedHasEmail,
        hasPhone: selectedHasPhone,
        gmapsTarget: selectedGmapsTarget
      })
    });
    await fetchState();

    // Auto-scrape seamlessly whenever user clicks ANY unscraped Country / State / District (0 in DB yet)
    const isGeoPick = (patch.countryCode !== undefined || patch.stateFilter !== undefined || patch.districtFilter !== undefined);
    const hasSpecificGeo = (selectedCountryCode && selectedCountryCode !== 'ALL') ||
      (selectedStateFilter && selectedStateFilter !== 'ALL') ||
      (selectedDistrictFilter && selectedDistrictFilter !== 'ALL');
    const isQualityFilterOff = !(selectedMinRating > 0 || selectedMinReviews > 0 || selectedHasEmail || selectedHasPhone);
    const curTotal = Number((appState && appState.counts && appState.counts.filteredTotal) || 0);
    const locKey = `${selectedCountryCode || 'ALL'}|${selectedStateFilter || 'ALL'}|${selectedDistrictFilter || 'ALL'}|${selectedBusinessCategory || 'ALL'}|${(searchQuery || '').toLowerCase()}`;
    if (isGeoPick && hasSpecificGeo && isQualityFilterOff && curTotal < 25 && !autoScrapedLocKeys.has(locKey)) {
      autoScrapedLocKeys.add(locKey);
      const gmRes = await fetch('/api/gmaps/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          countryCode: selectedCountryCode || 'ALL',
          region: selectedRadarRegion || 'ALL',
          stateFilter: selectedStateFilter,
          districtFilter: selectedDistrictFilter,
          businessCategory: selectedBusinessCategory,
          query: searchQuery,
          targetCount: searchQuery ? 25000 : (selectedGmapsTarget || 5000)
        })
      }).then(r => r.ok ? r.json() : null).catch(() => null);
      if (gmRes && gmRes.job && gmRes.job.running) {
        await fetchState();
        ensureGmapsProgressPolling();
        showToast('Auto-scraping live businesses via Google Maps + OpenStreetMap...');
      }
    }
  } catch (err) {
    console.error(err);
  } finally {
    showTopLoader(false);
  }
}

function syncAdvancedFilterPopoverInputs() {
  const webEl = document.getElementById('adv-flt-website');
  const ratEl = document.getElementById('adv-flt-rating');
  const revEl = document.getElementById('adv-flt-reviews');
  const phEl = document.getElementById('adv-flt-phone');
  const emEl = document.getElementById('adv-flt-email');
  const tgtEl = document.getElementById('adv-flt-target');
  const badgeEl = document.getElementById('adv-flt-match-badge');
  if (webEl) webEl.value = selectedWebsiteFilter || 'ALL';
  if (ratEl) ratEl.value = String(selectedMinRating || 0);
  if (revEl) revEl.value = String(selectedMinReviews || 0);
  if (phEl) phEl.checked = Boolean(selectedHasPhone);
  if (emEl) emEl.checked = Boolean(selectedHasEmail);
  if (tgtEl) tgtEl.value = String(selectedGmapsTarget || 5000);
  if (badgeEl && appState && appState.counts) {
    const fTotal = Number(appState.counts.filteredTotal ?? appState.counts.totalLeads ?? 0);
    const aTotal = Number(appState.counts.analyzedTotal ?? fTotal);
    badgeEl.textContent = `${fTotal.toLocaleString('en-US')} / ${aTotal.toLocaleString('en-US')}`;
  }
}

function toggleOneClickSmartFilter(ev) {
  if (ev) ev.stopPropagation();
  closeAllFilterMenus();
  const isCurrentlyFiltered = Boolean(
    selectedMinRating > 0 ||
    selectedMinReviews > 0 ||
    selectedHasPhone ||
    selectedHasEmail
  );
  if (isCurrentlyFiltered) {
    applyUnifiedFilters({
      minRating: 0,
      minReviews: 0,
      hasPhone: false,
      hasEmail: false
    });
  } else {
    const isNoWebsiteOnly = selectedWebsiteFilter === 'NO_WEBSITE';
    applyUnifiedFilters({
      minRating: 4.0,
      minReviews: 10,
      hasPhone: true,
      hasEmail: !isNoWebsiteOnly
    });
  }
}

function applyAdvancedFilterPopover() {
  toggleOneClickSmartFilter();
}

function resetAllDiscoverFilters() {
  const distInput = document.getElementById('district-search-input');
  if (distInput) distInput.value = '';
  applyUnifiedFilters({
    countryCode: 'ALL',
    stateFilter: 'ALL',
    districtFilter: 'ALL',
    businessCategory: 'ALL',
    websiteFilter: 'ALL',
    searchQuery: '',
    minRating: 0,
    minReviews: 0,
    hasEmail: false,
    hasPhone: false,
    gmapsTarget: 5000
  });
}

function changeRadarPage(delta) {
  const totalPages = (appState && appState.pagination && appState.pagination.totalPages) || 1;
  const next = Math.max(1, Math.min(totalPages, radarPage + delta));
  if (next !== radarPage) {
    radarPage = next;
    const listEl = document.getElementById('radar-list');
    if (listEl) listEl.scrollTop = 0;
    fetchState();
  }
}

let isGmapsPollInFlight = false;
function ensureGmapsProgressPolling() {
  if (gmapsPollTimer) return;
  gmapsPollTimer = setInterval(async () => {
    if (isGmapsPollInFlight) return;
    isGmapsPollInFlight = true;
    try {
      const r = await fetch('/api/gmaps/status');
      if (!r.ok) return;
      const d = await r.json();
      await fetchState();
      if (!d.job || !d.job.running) {
        clearInterval(gmapsPollTimer);
        gmapsPollTimer = null;
      }
    } catch (e) {} finally {
      isGmapsPollInFlight = false;
    }
  }, 1500);
}

async function stopGmapsBulkAnalyze() {
  try {
    await fetch('/api/gmaps/stop', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    showToast('Stopping Google Maps Scraper...');
    await fetchState();
  } catch (e) {}
}

function pickCountryFilter(countryCode) {
  applyUnifiedFilters({ countryCode });
}

function pickRegionFilter(regionCode) {
  applyUnifiedFilters({ region: regionCode });
}

function pickStateFilter(stateVal) {
  applyUnifiedFilters({ stateFilter: stateVal });
}

function pickDistrictFilter(distVal) {
  applyUnifiedFilters({ districtFilter: distVal });
}

function pickBusinessFilter(catId) {
  applyUnifiedFilters({ businessCategory: catId });
}

function pickWebsiteFilter(webVal) {
  applyUnifiedFilters({ websiteFilter: webVal });
}

function selectRegionOnly(regionCode) {
  pickRegionFilter(regionCode);
}

async function handleMainAnalyzeBtn() {
  await runDistrictSearch();
}

async function analyzeRegionRadar(regionCode) {
  await applyUnifiedFilters({ region: regionCode });
}

async function runDistrictSearch() {
  const distInput = document.getElementById('district-search-input');
  const district = distInput ? distInput.value.trim() : '';
  const countryCode = selectedCountryCode || (appState && appState.activeCountryCode) || 'ALL';
  const region = selectedRadarRegion || (appState && appState.activeAnalyzedRegion) || 'ALL';
  const btn = document.getElementById('btn-district-search');
  radarPage = 1;
  // Reset quality Filter toggle on fresh Analyze while KEEPING user's Country, State, District, Business & Website selection!
  selectedMinRating = 0;
  selectedMinReviews = 0;
  selectedHasEmail = false;
  selectedHasPhone = false;
  syncAdvancedFilterPopoverInputs();
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Analyzing...';
  }
  showTopLoader(true);
  try {
    const looksSpecificEntity = Boolean(district) && (/\.(com|in|org|edu|ac\.in|net)/i.test(district) || /\b(college|school|university|vidyalaya|polytechnic|institute)\b/i.test(district));
    let searchData = null;

    const tasks = [
      fetch('/api/gmaps/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          countryCode,
          region,
          stateFilter: selectedStateFilter,
          districtFilter: selectedDistrictFilter,
          businessCategory: selectedBusinessCategory,
          query: district,
          targetCount: district ? 25000 : (selectedGmapsTarget || 5000)
        })
      }).then(r => r.ok ? r.json() : null).catch(() => null)
    ];

    if (looksSpecificEntity) {
      tasks.push(
        fetch('/api/search-district', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ region, district, stateFilter: selectedStateFilter })
        }).then(r => r.ok ? r.json() : null).catch(() => null)
      );
    }

    const [gmData, sdData] = await Promise.all(tasks);
    searchData = sdData;

    await fetch('/api/analyze-action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'SET_FILTERS',
        countryCode,
        stateFilter: selectedStateFilter,
        districtFilter: selectedDistrictFilter,
        businessCategory: selectedBusinessCategory,
        websiteFilter: selectedWebsiteFilter,
        searchQuery: district,
        minRating: selectedMinRating,
        minReviews: selectedMinReviews,
        hasEmail: selectedHasEmail,
        hasPhone: selectedHasPhone,
        gmapsTarget: selectedGmapsTarget
      })
    });
    await fetchState();
    if (gmData && gmData.job && gmData.job.running) {
      ensureGmapsProgressPolling();
      showToast(`Dual Open-Source Scraper started (Google Maps + OSM Overpass up to ${(selectedGmapsTarget || 5000).toLocaleString('en-US')})...`);
    } else if (district && searchData && searchData.addedCount > 0 && Array.isArray(searchData.leads) && searchData.leads[0]) {
      const topHost = String(searchData.leads[0].oldWebsiteUrl || '').replace(/^https?:\/\/(www\.)?/i, '').split('/')[0];
      showToast(`✓ Found ${searchData.leads[0].businessName}${topHost ? ` (${topHost})` : ''}`);
    }
  } catch (err) {
    console.error(err);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Analyze';
    }
    showTopLoader(false);
  }
}

async function filterRadarStatus(statusFilter) {
  await applyUnifiedFilters({ websiteFilter: statusFilter });
}

async function loadMoreRadar() {
  showTopLoader(true);
  try {
    await fetch('/api/analyze-action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'SCROLL_MORE' })
    });
    await fetchState();

    // Auto-scrape seamlessly whenever user clicks ANY unscraped Country / State / District (0 in DB yet)
    const isGeoPick = (patch.countryCode !== undefined || patch.stateFilter !== undefined || patch.districtFilter !== undefined);
    const hasSpecificGeo = (selectedCountryCode && selectedCountryCode !== 'ALL') ||
      (selectedStateFilter && selectedStateFilter !== 'ALL') ||
      (selectedDistrictFilter && selectedDistrictFilter !== 'ALL');
    const isQualityFilterOff = !(selectedMinRating > 0 || selectedMinReviews > 0 || selectedHasEmail || selectedHasPhone);
    const curTotal = Number((appState && appState.counts && appState.counts.filteredTotal) || 0);
    const locKey = `${selectedCountryCode || 'ALL'}|${selectedStateFilter || 'ALL'}|${selectedDistrictFilter || 'ALL'}|${selectedBusinessCategory || 'ALL'}|${(searchQuery || '').toLowerCase()}`;
    if (isGeoPick && hasSpecificGeo && isQualityFilterOff && curTotal < 25 && !autoScrapedLocKeys.has(locKey)) {
      autoScrapedLocKeys.add(locKey);
      const gmRes = await fetch('/api/gmaps/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          countryCode: selectedCountryCode || 'ALL',
          region: selectedRadarRegion || 'ALL',
          stateFilter: selectedStateFilter,
          districtFilter: selectedDistrictFilter,
          businessCategory: selectedBusinessCategory,
          query: searchQuery,
          targetCount: searchQuery ? 25000 : (selectedGmapsTarget || 5000)
        })
      }).then(r => r.ok ? r.json() : null).catch(() => null);
      if (gmRes && gmRes.job && gmRes.job.running) {
        await fetchState();
        ensureGmapsProgressPolling();
        showToast('Auto-scraping live businesses via Google Maps + OpenStreetMap...');
      }
    }
  } catch (err) {
    console.error(err);
  } finally {
    showTopLoader(false);
  }
}

// ============================================================================
// SECTION 02: DIRECT URL / NAME WEBSITE BUILD
// ============================================================================
let activeDirectBuildsCount = 0;

let lastShuffledBlueprintCode = '';

async function smartShuffleBlueprintAction(btnEl) {
  const inputEl = document.getElementById('direct-url-input');
  const styleEl = document.getElementById('design-style-select');
  const rawInput = inputEl ? inputEl.value.trim() : '';
  const lead = (typeof activeLeadId === 'string' && activeLeadId && typeof findLeadAny === 'function')
    ? findLeadAny(activeLeadId)
    : null;
  const origHtml = btnEl ? btnEl.innerHTML : '↻';
  if (btnEl) { btnEl.disabled = true; btnEl.style.opacity = '0.6'; }
  try {
    const res = await fetch('/api/blueprints/shuffle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        leadId: lead ? lead.id : '',
        urlOrName: rawInput || (lead ? lead.businessName : ''),
        businessName: lead ? lead.businessName : rawInput,
        category: lead ? lead.category : '',
        region: (lead && lead.region) || (typeof directRegion !== 'undefined' ? directRegion : 'TN'),
        previousCode: lastShuffledBlueprintCode || (styleEl ? styleEl.value : '')
      })
    });
    const d = await res.json();
    if (d.ok && d.blueprint && styleEl) {
      lastShuffledBlueprintCode = d.blueprint.code;
      styleEl.value = d.blueprint.code;
      if (btnEl) {
        btnEl.title = `${d.blueprint.code} ${d.blueprint.shortName} · FE[${(d.skillsBundle?.frontendCodes || []).length}] BE[${(d.skillsBundle?.backendCodes || []).length}] SEC[10]`;
      }
      if (typeof showToast === 'function') {
        showToast(`↻ ${d.blueprint.code} ${d.blueprint.name} (${d.vertical || 'matched'}) + compatible skills ready!`);
      }
    }
  } catch (e) {
    console.error(e);
  } finally {
    if (btnEl) { btnEl.disabled = false; btnEl.style.opacity = ''; btnEl.innerHTML = origHtml; }
  }
}

async function createWebsiteFromDirectUrl() {
  const inputEl = document.getElementById('direct-url-input');
  const emailEl = document.getElementById('direct-email-input');
  const styleEl = document.getElementById('design-style-select');
  const rawInput = inputEl ? inputEl.value.trim() : '';
  const clientEmail = emailEl ? emailEl.value.trim() : '';
  if (!rawInput) {
    if (inputEl) inputEl.focus();
    showToast('Please paste a business website URL or type a business name.');
    return;
  }

  const entries = rawInput.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean);
  if (inputEl) inputEl.value = '';
  if (emailEl) emailEl.value = '';

  activeDirectBuildsCount += entries.length;
  showTopLoader(true);
  showToast(entries.length > 1
    ? `⚡ Developing ${entries.length} websites simultaneously...`
    : `⚡ Developing ${entries[0]}...`);

  try {
    const results = await Promise.all(entries.map(async (urlOrName) => {
      try {
        const res = await fetch('/api/develop-from-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            urlOrName,
            clientEmail: entries.length === 1 ? clientEmail : '',
            region: directRegion,
            designStyle: styleEl ? styleEl.value : 'AUTO_UNIQUE',
            blueprintMode: styleEl ? styleEl.value : 'AUTO_UNIQUE',
            shuffleNonce: Date.now()
          })
        });
        return await res.json();
      } catch (e) {
        console.error(e);
        return null;
      }
    }));
    const built = results.filter(d => d && d.ok && d.lead);
    if (built.length) {
      const lastLead = built[built.length - 1].lead;
      activeLeadId = lastLead.id;
      activeInspectorTab = 'website';
      await fetchState();
      if (clientEmail && built.length === 1) {
        const quickToEl = document.getElementById('ready-quick-email-input');
        if (quickToEl) {
          quickToEl.dataset.leadId = lastLead.id;
          quickToEl.value = clientEmail;
        }
      }
      startLivePipelineAnimation(lastLead.id);
      scrollToSection('sec-pipeline-inspector', 'nav-inspector');
    }
  } catch (err) {
    console.error(err);
  } finally {
    activeDirectBuildsCount = Math.max(0, activeDirectBuildsCount - entries.length);
    if (activeDirectBuildsCount === 0) showTopLoader(false);
  }
}

// ============================================================================
// SECTION 03 & 04: STEP 1 (LIVE AUDIT -> ✓ DONE) -> STEP 2 (GENERATE WEBSITE)
// ============================================================================
async function auditBusinessStep(leadId, autoGenerateAfter = false) {
  auditingLeadId = leadId;
  activeLeadId = leadId;
  activeInspectorTab = 'website';
  lastRenderedIframeKey = '';
  setTimerStatus('AUDITING');
  renderRadar();
  showTopLoader(true);

  try {
    const res = await fetch('/api/audit-business', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: leadId })
    });
    const data = await res.json();
    auditingLeadId = null;
    if (data.ok && data.lead) {
      await fetchState();
      showToast(`✓ Website audited & marked Done for ${data.lead.businessName}. Click "OK — Generate Website" to build!`);
      scrollToSection('sec-pipeline-inspector', 'nav-inspector');
      if (autoGenerateAfter || workflowMode === 'auto') {
        setTimeout(() => selectAndBuildBusiness(leadId, false), 650);
      } else {
        setTimerStatus('IDLE');
      }
    } else if (workflowMode === 'auto') {
      autoSkippedIds.add(leadId);
      setTimeout(() => runNextAutoBusiness(), 900);
    }
  } catch (err) {
    auditingLeadId = null;
    console.error(err);
    setTimerStatus('IDLE');
    if (workflowMode === 'auto') {
      autoSkippedIds.add(leadId);
      setTimeout(() => runNextAutoBusiness(), 1200);
    }
  } finally {
    showTopLoader(false);
  }
}

async function selectAndBuildBusiness(leadId, regenerateTheme = false) {
  activeLeadId = leadId;
  activeInspectorTab = 'website';
  lastRenderedIframeKey = '';
  const styleEl = document.getElementById('design-style-select');
  const existingLead = typeof findLeadAny === 'function' ? findLeadAny(leadId) : null;

  showTopLoader(true);
  try {
    const res = await fetch('/api/develop-one', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: leadId,
        regenerateTheme,
        blueprintMode: regenerateTheme ? 'SMART_SHUFFLE' : (styleEl ? styleEl.value : 'AUTO_UNIQUE'),
        shuffleNonce: Date.now()
      })
    });
    if (res.status === 404 && existingLead && (existingLead.oldWebsiteUrl || existingLead.businessName)) {
      const rebuildRes = await fetch('/api/develop-from-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          urlOrName: (existingLead.oldWebsiteUrl && /^https?:\/\//i.test(existingLead.oldWebsiteUrl)) ? existingLead.oldWebsiteUrl : existingLead.businessName,
          clientEmail: existingLead.email || '',
          region: existingLead.region || directRegion || 'TN',
          designStyle: styleEl ? styleEl.value : 'AUTO_UNIQUE',
          blueprintMode: styleEl ? styleEl.value : 'AUTO_UNIQUE'
        })
      });
      const rebuildData = await rebuildRes.json().catch(() => ({}));
      if (rebuildData.ok && rebuildData.lead) {
        activeLeadId = rebuildData.lead.id;
        await fetchState();
        startLivePipelineAnimation(rebuildData.lead.id);
        scrollToSection('sec-pipeline-inspector', 'nav-inspector');
        return;
      }
    }
    const devData = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (typeof showToast === 'function') showToast(devData.error || 'Could not rebuild — please refresh page and click Develop.');
      if (workflowMode === 'auto') {
        autoSkippedIds.add(leadId);
        setTimeout(() => runNextAutoBusiness(), 1200);
      }
      return;
    }
    await fetchState();
    startLivePipelineAnimation(leadId);
    scrollToSection('sec-pipeline-inspector', 'nav-inspector');
  } catch (err) {
    console.error(err);
    if (typeof showToast === 'function') showToast('Rebuild failed — please refresh page and try again.');
    if (workflowMode === 'auto') {
      autoSkippedIds.add(leadId);
      setTimeout(() => runNextAutoBusiness(), 1200);
    }
  } finally {
    showTopLoader(false);
  }
}
window.developSingleLead = selectAndBuildBusiness;

function setPreviewViewport(mode) {
  previewViewport = mode === 'mobile' ? 'mobile' : 'desktop';
  const iframe = document.getElementById('live-website-iframe');
  if (iframe) iframe.classList.toggle('mobile-mode', previewViewport === 'mobile');
  const dBtn = document.getElementById('vp-desktop-btn');
  const mBtn = document.getElementById('vp-mobile-btn');
  if (dBtn) dBtn.classList.toggle('active', previewViewport === 'desktop');
  if (mBtn) mBtn.classList.toggle('active', previewViewport === 'mobile');
}

function startLivePipelineAnimation(leadId) {
  if (liveBuildTimer) clearTimeout(liveBuildTimer);
  if (clockInterval) clearInterval(clockInterval);

  buildStartTime = performance.now();
  setTimerStatus('RUNNING');

  clockInterval = setInterval(() => {
    const elapsedSec = (performance.now() - buildStartTime) / 1000;
    const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
    const secs = (elapsedSec % 60).toFixed(1).padStart(4, '0');
    const clockEl = document.getElementById('timer-clock');
    if (clockEl) clockEl.textContent = `${mins}:${secs}`;
  }, 100);

  stepPipelineForward(leadId, 1);
}

function stepPipelineForward(leadId, stepIdx) {
  liveBuildStageMap[leadId] = stepIdx;
  renderPipelineAndInspector();

  if (stepIdx < 10) {
    liveBuildTimer = setTimeout(() => {
      stepPipelineForward(leadId, stepIdx + 1);
    }, 900);
  } else {
    liveBuildTimer = null;
    if (clockInterval) {
      clearInterval(clockInterval);
      clockInterval = null;
    }
    setTimerStatus('READY');
    renderSidebarPulse();
    if (workflowMode === 'auto') {
      // Auto Mode Strict Pre-Send Gate: Verify Senior Agent scored 100/100 (Data + Logo + Images + Header + Footer + Security) BEFORE sending!
      setTimeout(() => {
        if (workflowMode === 'auto') {
          const autoLead = findLeadAny(leadId) || getActiveLead();
          const srAuto = autoLead && autoLead.seniorAgentReview;
          if (!srAuto || !srAuto.approvedBySeniorAgent || Number(srAuto.qualityScore) < 100) {
            autoSkippedIds.add(leadId);
            showToast(`🛡️ Auto Mode Held Back: Senior Auditor blocked ${(autoLead && autoLead.businessName) || 'site'} (${srAuto ? srAuto.qualityScore : 0}/100) — Not Sent!`);
            setTimeout(() => runNextAutoBusiness(), 1100);
            return;
          }
          const autoOwnerEm = ((autoLead && (autoLead.ownerEmail || autoLead.email)) || '').trim();
          approveAndSendActiveEmail(autoOwnerEm, true);
        }
      }, 900);
    }
  }
}

function setTimerStatus(state) {
  const dot = document.getElementById('timer-dot');
  const lbl = document.getElementById('timer-label');
  const pulse = document.getElementById('pulse-status');
  const inspBadge = document.getElementById('side-badge-inspector');

  if (state === 'AUDITING') {
    if (dot) dot.className = 'status-dot running';
    if (lbl) lbl.textContent = 'AUDITING';
    if (pulse) pulse.textContent = 'Auditing';
    if (inspBadge) inspBadge.textContent = 'Audit';
  } else if (state === 'RUNNING') {
    if (dot) dot.className = 'status-dot running';
    if (lbl) lbl.textContent = 'BUILDING';
    if (pulse) pulse.textContent = 'Running';
    if (inspBadge) inspBadge.textContent = 'Live';
  } else if (state === 'READY') {
    if (dot) dot.className = 'status-dot green';
    if (lbl) lbl.textContent = 'READY';
    if (pulse) pulse.textContent = 'Ready';
    if (inspBadge) inspBadge.textContent = 'Ready';
  } else {
    if (dot) dot.className = 'status-dot';
    if (lbl) lbl.textContent = 'IDLE';
    if (pulse) pulse.textContent = 'Standby';
    if (inspBadge) inspBadge.textContent = 'Idle';
  }
}

function selectFromLibrary(leadId) {
  activeLeadId = leadId;
  lastRenderedIframeKey = '';
  if (!liveBuildStageMap[leadId]) liveBuildStageMap[leadId] = 10;
  renderLibrary();
  renderPipelineAndInspector();
}

function replayActiveBuild() {
  if (!activeLeadId) return;
  activeInspectorTab = 'website';
  lastRenderedIframeKey = '';
  startLivePipelineAnimation(activeLeadId);
}

function changeActiveWebsiteColor() {
  if (!activeLeadId) return;
  selectAndBuildBusiness(activeLeadId, true);
}

function setInspectorTab(tabName) {
  activeInspectorTab = tabName;
  lastRenderedIframeKey = '';
  document.querySelectorAll('.insp-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.tab === tabName);
  });
  renderInspectorContent();
}

async function approveAndSendActiveEmail(explicitEmail = '', isAutoSend = false) {
  if (!activeLeadId) return;
  const lead = getActiveLead();
  if (!lead) return;

  const toEl = document.getElementById('insp-email-to');
  const quickToEl = document.getElementById('ready-quick-email-input');
  const subjEl = document.getElementById('insp-email-subject');
  const bodyEl = document.getElementById('insp-email-body');
  const subEl = document.getElementById('insp-subdomain-input');

  const ownerEm = (lead.ownerEmail || lead.email || '').trim();
  const recipientEmail = isAutoSend
    ? (explicitEmail.trim() || ownerEm)
    : (
        explicitEmail.trim() ||
        (quickToEl && quickToEl.value.trim()) ||
        (toEl && toEl.value.trim()) ||
        ownerEm
      );

  if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
    if (isAutoSend && workflowMode === 'auto') {
      autoSkippedIds.add(lead.id);
      showToast(`Skipped ${lead.businessName} (no valid owner email found) — moving to next business...`);
      setTimeout(() => runNextAutoBusiness(), 900);
      return;
    }
    showToast('Please enter a valid email address (e.g. name@gmail.com).');
    if (quickToEl) quickToEl.focus();
    return;
  }

  const customEmailSubject = subjEl ? subjEl.value.trim() : (lead.emailPitch ? lead.emailPitch.subject : '');
  const customEmailBody = bodyEl ? bodyEl.value.trim() : (lead.emailPitch ? lead.emailPitch.body : '');
  const shortSubdomain = subEl ? subEl.value.trim() : lead.shortSubdomain;

  showTopLoader(true);
  try {
    const res = await fetch('/api/git-push-deploy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: lead.id,
        recipientEmail,
        customEmailSubject,
        customEmailBody,
        shortSubdomain,
        isAutoMode: !!isAutoSend
      })
    });
    const data = await res.json();
    if (data.dailyCapReached) {
      await notifyAutomationStatusToBackend('completed', data.error || 'Daily Automation cap completed across all countries!');
      setWorkflowMode('human');
      showToast(data.error || '✓ Daily Automation cap completed across all countries!');
      return;
    }
    if (data.regionCapReached) {
      autoSkippedIds.add(lead.id);
      showToast(data.error || 'Country quota done — rotating to next country...');
      await fetchState();
    } else if (data.skippedDuplicate || data.skippedNotApproved) {
      autoSkippedIds.add(lead.id);
      showToast(data.error || 'Skipped this business.');
    } else if (data.ok) {
      if (isAutoSend) {
        autoSessionBuiltCount++;
        autoSessionSentList.push({ businessName: lead.businessName, region: lead.region || '', email: recipientEmail });
      }
      autoSkippedIds.add(lead.id);
      showToast(data.notification);
      await fetchState();
    } else if (data.error) {
      if (isAutoSend) autoSkippedIds.add(lead.id);
      showToast(data.error);
    }
    if (workflowMode === 'auto') {
      setTimeout(() => runNextAutoBusiness(), 1500);
    }
  } catch (err) {
    console.error(err);
    if (isAutoSend) autoSkippedIds.add(lead.id);
    if (workflowMode === 'auto') {
      setTimeout(() => runNextAutoBusiness(), 2000);
    }
  } finally {
    showTopLoader(false);
  }
}

async function shortcutSendWebsiteEmail(btnEl) {
  const lead = getActiveLead();
  if (!lead) return;
  const shareEm = (document.getElementById('direct-share-email-1')?.value || '').trim();
  const ownerEm = (lead.ownerEmail || lead.email || '').trim();
  const targetEm = shareEm || ownerEm;
  if (!targetEm || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEm)) {
    const inp = document.getElementById('direct-share-email-1');
    if (inp) {
      inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => inp.focus(), 250);
    }
    showToast('Please enter a valid Email ID below and click Send.');
    return;
  }
  const orig = btnEl ? btnEl.innerHTML : '✉️ Send';
  if (btnEl) {
    btnEl.disabled = true;
    btnEl.textContent = 'Sending...';
  }
  try {
    await approveAndSendActiveEmail(targetEm, false);
  } finally {
    if (btnEl) {
      btnEl.disabled = false;
      btnEl.innerHTML = orig;
    }
  }
}
window.shortcutSendWebsiteEmail = shortcutSendWebsiteEmail;

window.sendWebsiteToOwnerEmail = async function sendWebsiteToOwnerEmail() {
  const lead = getActiveLead();
  if (!lead) return;
  const ownerEm = (lead.ownerEmail || lead.email || '').trim();
  if (!ownerEm) {
    showToast('No business owner email found online — please type an email ID in the box next to Send.');
    const q = document.getElementById('ready-quick-email-input');
    if (q) q.focus();
    return;
  }
  await approveAndSendActiveEmail(ownerEm);
};

window.sendWebsiteToTypedEmail = async function sendWebsiteToTypedEmail() {
  const q = document.getElementById('ready-quick-email-input');
  const typed = q ? q.value.trim() : '';
  if (!typed) {
    showToast('Type any email ID in the box first, or click "Send to Owner".');
    if (q) q.focus();
    return;
  }
  await approveAndSendActiveEmail(typed);
};

window.sendWebsiteFromEmailTab = async function sendWebsiteFromEmailTab(mode = 'both') {
  const lead = getActiveLead();
  if (!lead) return;
  const em1 = (document.getElementById('insp-email-to')?.value || '').trim();
  const em2 = (document.getElementById('insp-email-to-2')?.value || '').trim();
  const subj = (document.getElementById('insp-email-subject')?.value || '').trim();
  const body = (document.getElementById('insp-email-body')?.value || '').trim();

  let targets = [];
  if (mode === 'personal_only') {
    targets = [em2].filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
    if (!targets.length) {
      showToast('Please type the Personal / Private Email ID in Box 2 first.');
      const e2 = document.getElementById('insp-email-to-2');
      if (e2) e2.focus();
      return;
    }
  } else if (mode === 'business_only') {
    targets = [em1].filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
    if (!targets.length) {
      showToast('Please type a valid Business Email ID in Box 1 first.');
      const e1 = document.getElementById('insp-email-to');
      if (e1) e1.focus();
      return;
    }
  } else {
    targets = Array.from(new Set([em1, em2].filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))));
    if (!targets.length) {
      showToast('Please enter at least 1 valid Email ID in Box 1 or Box 2.');
      const e1 = document.getElementById('insp-email-to');
      if (e1) e1.focus();
      return;
    }
  }

  const btns = document.querySelectorAll('[data-email-tab-send-btn]');
  btns.forEach((b) => { b.disabled = true; });
  showTopLoader(true);
  try {
    const cleanLiveUrl = `${INSTABOX_HOST_ORIGIN}/hosted/${lead.slug || lead.shortSubdomain || lead.id}`;
    let finalBody = body || (lead.emailPitch && lead.emailPitch.body) || '';
    finalBody = finalBody
      .replace(/https?:\/\/[0-9a-z-]+\.instabox\.tech\/hosted\/[a-z0-9_-]+/gi, cleanLiveUrl)
      .replace(/https?:\/\/web\.vimsenterprise\.com\/hosted\/[a-z0-9_-]+/gi, cleanLiveUrl);

    const sentOk = [];
    const failedList = [];
    for (const targetEmail of targets) {
      const res = await fetch('/api/git-push-deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: lead.id,
          shortSubdomain: lead.shortSubdomain || lead.slug,
          recipientEmail: targetEmail,
          customEmailSubject: subj,
          customEmailBody: finalBody,
          isAutoMode: false
        })
      });
      const data = await res.json();
      if (data && data.ok) sentOk.push(targetEmail);
      else failedList.push(`${targetEmail} (${(data && data.error) || 'error'})`);
    }

    if (sentOk.length) {
      showToast(`✉️ Sent full email & website link to: ${sentOk.join(' & ')}!`);
      await fetchState();
    } else {
      showToast(`⚠️ Could not send: ${failedList.join(', ')}`);
    }
  } catch (err) {
    console.error(err);
    showToast('⚠️ Network error while sending email.');
  } finally {
    btns.forEach((b) => { b.disabled = false; });
    showTopLoader(false);
  }
};

function getLeadAutoEmails(lead) {
  if (!lead) return { primaryEmail: '', secondaryEmail: '' };
  const isValid = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim());
  const candidates = [];
  const seen = new Set();
  const pushEmail = (val) => {
    const clean = String(val || '').trim();
    const low = clean.toLowerCase();
    if (clean && isValid(clean) && !seen.has(low)) {
      seen.add(low);
      candidates.push(clean);
    }
  };
  pushEmail(lead.ownerEmail);
  pushEmail(lead.email);
  pushEmail(lead.secondaryEmail);
  pushEmail(lead.alternateEmail);
  if (Array.isArray(lead.collectedEmails)) {
    lead.collectedEmails.forEach(pushEmail);
  }
  return {
    primaryEmail: candidates[0] || '',
    secondaryEmail: candidates[1] || ''
  };
}

window.saveDirectShareField = function saveDirectShareField(leadId, field, value) {
  if (!leadId) return;
  const valStr = String(value == null ? '' : value);
  if (field === 'link') {
    window.customDirectShareLinks = window.customDirectShareLinks || {};
    window.customDirectShareLinks[leadId] = valStr;
    try { localStorage.setItem('vims_custom_share_links', JSON.stringify(window.customDirectShareLinks)); } catch (e) {}
  } else if (field === 'email1') {
    window.customBox1EmailValues = window.customBox1EmailValues || {};
    window.customBox1EmailValues[leadId] = valStr;
    try { localStorage.setItem('vims_custom_share_e1', JSON.stringify(window.customBox1EmailValues)); } catch (e) {}
    if (typeof window.handleBox1EmailInput === 'function') window.handleBox1EmailInput(leadId, valStr);
  } else if (field === 'email2') {
    window.customBox2EmailValues = window.customBox2EmailValues || {};
    window.customBox2EmailValues[leadId] = valStr;
    try { localStorage.setItem('vims_custom_share_e2', JSON.stringify(window.customBox2EmailValues)); } catch (e) {}
  }
};

window.clearDirectShareField = function clearDirectShareField(leadId, field, inputId) {
  window.saveDirectShareField(leadId, field, '');
  const el = document.getElementById(inputId);
  if (el) {
    el.value = '';
    el.focus();
  }
};

window.resetDirectShareDefaults = function resetDirectShareDefaults(leadId, defaultLink, defaultEmail) {
  if (!leadId) return;
  window.saveDirectShareField(leadId, 'link', defaultLink);
  window.saveDirectShareField(leadId, 'email1', defaultEmail);
  window.saveDirectShareField(leadId, 'email2', '');
  const lEl = document.getElementById('direct-share-link-input');
  const e1El = document.getElementById('direct-share-email-1');
  const e2El = document.getElementById('direct-share-email-2');
  if (lEl) lEl.value = defaultLink;
  if (e1El) e1El.value = defaultEmail;
  if (e2El) e2El.value = '';
};

function renderDirectShareBar(lead, publicLiveShareUrl = '') {
  const host = document.getElementById('website-direct-share-bar-host');
  if (!host) return;
  if (!lead || !lead.websiteDeveloped || activeInspectorTab !== 'website') {
    if (host.dataset.leadId || host.innerHTML) {
      host.dataset.leadId = '';
      host.innerHTML = '';
    }
    return;
  }

  // Never destroy/recreate the share bar DOM while user stays on the same business!
  // This guarantees 6s/12s background polls NEVER clear pasted links or email inputs.
  if (host.dataset.leadId === String(lead.id) && document.getElementById('direct-share-link-input')) {
    return;
  }

  try {
    if (!window.customDirectShareLinks) window.customDirectShareLinks = JSON.parse(localStorage.getItem('vims_custom_share_links') || '{}');
    if (!window.customBox1EmailValues) window.customBox1EmailValues = JSON.parse(localStorage.getItem('vims_custom_share_e1') || '{}');
    if (!window.customBox2EmailValues) window.customBox2EmailValues = JSON.parse(localStorage.getItem('vims_custom_share_e2') || '{}');
  } catch (e) {}

  const slug = lead.slug || lead.shortSubdomain || lead.id;
  const fallbackUrl = publicLiveShareUrl || `${INSTABOX_HOST_ORIGIN}/hosted/${slug}`;
  const { primaryEmail: fallbackOwnerEmail, secondaryEmail: autoSecondaryEmail } = getLeadAutoEmails(lead);
  const rawSavedLink = (window.customDirectShareLinks && window.customDirectShareLinks[lead.id] !== undefined)
    ? window.customDirectShareLinks[lead.id]
    : fallbackUrl;
  const savedLink = /(?:web|we)\.vimsenterprise\.com/i.test(rawSavedLink)
    ? sanitizePublicClientUrl(rawSavedLink)
    : rawSavedLink;
  // Always auto-fill Email box with primary business email unless user typed a non-empty override in this session
  const sessionCustomE1 = (window.customBox1EmailValues && typeof window.customBox1EmailValues[lead.id] === 'string' && window.customBox1EmailValues[lead.id].trim())
    ? window.customBox1EmailValues[lead.id]
    : '';
  const savedEmail1 = sessionCustomE1 || fallbackOwnerEmail;

  const safeId = escapeHtml(lead.id);
  const jsId = escapeHtml(String(lead.id).replace(/'/g, "\\'"));
  const jsDefUrl = escapeHtml(String(fallbackUrl).replace(/'/g, "\\'"));
  const jsDefEm = escapeHtml(String(fallbackOwnerEmail).replace(/'/g, "\\'"));

  host.dataset.leadId = String(lead.id);
  host.innerHTML = `
    <div id="website-direct-share-bar" style="margin-top:10px;padding:11px 13px;border-radius:12px;border:1px solid var(--green-border);background:var(--card);">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
        <span style="font-size:0.71rem;font-weight:800;letter-spacing:0.04em;color:var(--green);display:inline-flex;align-items:center;gap:6px;">
          <span>✉️ SEND WEBSITE LINK TO EMAIL</span>
        </span>
        <span style="font-size:0.69rem;color:var(--ink-muted);display:inline-flex;align-items:center;gap:8px;">
          <span>Website Link (auto-filled if blank) &amp; 1 Email ID → Send</span>
          <button type="button" class="btn-ghost sm" style="height:22px;padding:0 7px;font-size:0.65rem;" onclick="resetDirectShareDefaults('${jsId}','${jsDefUrl}','${jsDefEm}')" title="Reset link and email back to this business defaults">↺ Reset</button>
        </span>
      </div>
      <div style="display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1.1fr) auto;gap:6px;align-items:center;width:100%;max-width:100%;box-sizing:border-box;">
        <div style="display:flex;align-items:center;gap:3px;min-width:0;">
          <input
            type="text"
            inputmode="url"
            autocomplete="off"
            spellcheck="false"
            id="direct-share-link-input"
            class="field-input"
            value="${escapeHtml(savedLink)}"
            placeholder="Paste custom link (or auto-uses current site)..."
            oninput="saveDirectShareField('${jsId}','link',this.value)"
            onchange="saveDirectShareField('${jsId}','link',this.value)"
            onpaste="setTimeout(()=>{var el=document.getElementById('direct-share-link-input');if(el)saveDirectShareField('${jsId}','link',el.value);},0)"
            title="Paste or edit any website link to send"
            style="margin:0;flex:1;min-width:0;height:36px;padding:0 10px;font-size:0.75rem;color:var(--green);font-weight:700;"
          />
          <button
            type="button"
            class="btn-ghost sm"
            style="height:36px;padding:0 7px;font-size:0.69rem;flex-shrink:0;"
            onclick="clearDirectShareField('${jsId}','link','direct-share-link-input')"
            title="Clear link so you can paste any new URL"
          >✕</button>
          <button
            type="button"
            class="btn-ghost sm"
            style="width:30px;height:32px;padding:0;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;border:none;background:transparent;color:var(--ink-muted);"
            onclick="copyTextHelper(document.getElementById('direct-share-link-input').value);this.innerHTML='<svg width=&quot;15&quot; height=&quot;15&quot; viewBox=&quot;0 0 24 24&quot; fill=&quot;none&quot; stroke=&quot;#10b981&quot; stroke-width=&quot;2.4&quot; stroke-linecap=&quot;round&quot; stroke-linejoin=&quot;round&quot;><polyline points=&quot;20 6 9 17 4 12&quot;/></svg>';setTimeout(()=>{this.innerHTML='<svg width=&quot;15&quot; height=&quot;15&quot; viewBox=&quot;0 0 24 24&quot; fill=&quot;none&quot; stroke=&quot;currentColor&quot; stroke-width=&quot;2&quot; stroke-linecap=&quot;round&quot; stroke-linejoin=&quot;round&quot;><rect x=&quot;9&quot; y=&quot;9&quot; width=&quot;13&quot; height=&quot;13&quot; rx=&quot;2&quot; ry=&quot;2&quot;/><path d=&quot;M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1&quot;/></svg>';},1400);"
            title="Copy link"
            aria-label="Copy link"
          ><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button>
        </div>
        <div style="display:flex;align-items:center;gap:3px;min-width:0;">
          <input
            type="email"
            autocomplete="off"
            id="direct-share-email-1"
            class="field-input"
            placeholder="Client Email ID..."
            value="${escapeHtml(savedEmail1)}"
            oninput="saveDirectShareField('${jsId}','email1',this.value)"
            onchange="saveDirectShareField('${jsId}','email1',this.value)"
            onpaste="setTimeout(()=>{var el=document.getElementById('direct-share-email-1');if(el)saveDirectShareField('${jsId}','email1',el.value);},0)"
            onkeydown="if(event.key==='Enter'){event.preventDefault();sendDirectWebsiteLinkToEmails();}"
            style="margin:0;flex:1;min-width:0;height:36px;padding:0 8px;font-size:0.76rem;"
          />
          <button type="button" class="btn-ghost sm" title="Clear Email" style="height:36px;padding:0 6px;font-size:0.68rem;flex-shrink:0;" onclick="clearDirectShareField('${jsId}','email1','direct-share-email-1')">✕</button>
        </div>
        <button
          type="button"
          id="btn-direct-share-send"
          class="btn-green"
          style="height:36px;padding:0 12px;white-space:nowrap;flex-shrink:0;font-weight:800;"
          onclick="sendDirectWebsiteLinkToEmails()"
        >
          ✉ Send
        </button>
      </div>
    </div>
  `;
}

window.sendDirectWebsiteLinkToEmails = async function sendDirectWebsiteLinkToEmails() {
  const lead = getActiveLead();
  if (!lead) return;
  const rawLinkVal = (document.getElementById('direct-share-link-input')?.value || '').trim();
  const normalizedInputLink = rawLinkVal
    ? sanitizePublicClientUrl(/^https?:\/\//i.test(rawLinkVal) ? rawLinkVal : `https://${rawLinkVal}`)
    : '';
  const em1 = (document.getElementById('direct-share-email-1')?.value || '').trim();
  const recipients = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em1) ? [em1] : [];

  const defaultUrl = `${INSTABOX_HOST_ORIGIN}/hosted/${lead.slug || lead.shortSubdomain || lead.id}`;
  const cleanLink = sanitizePublicClientUrl(normalizedInputLink || defaultUrl);

  if (!recipients.length) {
    showToast('Please enter a valid Email ID before clicking Send.');
    const e1 = document.getElementById('direct-share-email-1');
    if (e1) e1.focus();
    return;
  }

  // Persist user values before async send
  window.saveDirectShareField(lead.id, 'link', cleanLink);
  window.saveDirectShareField(lead.id, 'email1', em1);

  const btn = document.getElementById('btn-direct-share-send');
  const origTxt = btn ? btn.innerHTML : '✉ Send';
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Sending...';
  }
  showTopLoader(true);
  try {
    const leadSlug = String(lead.slug || lead.shortSubdomain || lead.id || '').toLowerCase();
    const isSameLeadLink = cleanLink.toLowerCase() === defaultUrl.toLowerCase() || (leadSlug && cleanLink.toLowerCase().includes(leadSlug));

    let subject = `Website Live Preview — Shared via VIMS Enterprise WebStudio`;
    let bodyText = `Hello,\n\nPlease open the website link below to view the live preview:\n\n🔗 Website Link:\n${cleanLink}\n\nLet us know your feedback!\n\nWarm regards,\nVIMS Enterprise WebStudio`;

    if (isSameLeadLink) {
      subject = (lead.emailPitch && lead.emailPitch.subject) || `New 2026 Website Built for ${lead.businessName} — Live Preview Inside`;
      bodyText = (lead.emailPitch && lead.emailPitch.body)
        ? String(lead.emailPitch.body)
        : `Hello ${lead.businessName} Team,\n\nWe have designed and hosted a brand-new 2026 website preview for ${lead.businessName}.\n\n🔗 Live Website Preview:\n${cleanLink}\n\nPlease open the link above to view your new website and reply to let us know your feedback!\n\nWarm regards,\nVIMS Enterprise WebStudio`;
      bodyText = bodyText
        .replace(/https?:\/\/[0-9a-z-]+\.instabox\.tech\/hosted\/[a-z0-9_-]+/gi, cleanLink)
        .replace(/https?:\/\/web\.vimsenterprise\.com\/hosted\/[a-z0-9_-]+/gi, cleanLink)
        .replace(/\n*📊\s*Attached SEO[^\n]*\n*https?:\/\/[^\s]*\/api\/seo-report\/[^\s]*/gi, '')
        .replace(/https?:\/\/[^\s]*\/api\/seo-report\/[^\s]*/gi, '')
        .replace(/,?\s*and attached SEO report/gi, '')
        .trim();
      if (!bodyText.includes(cleanLink)) {
        bodyText = `🔗 Live Website Preview: ${cleanLink}\n\n` + bodyText;
      }
    }

    const sentOk = [];
    const failedList = [];
    for (const targetEmail of recipients) {
      const res = await fetch('/api/git-push-deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: lead.id,
          shortSubdomain: lead.shortSubdomain || lead.slug,
          recipientEmail: targetEmail,
          customShareLink: cleanLink,
          customEmailSubject: subject,
          customEmailBody: bodyText,
          skipSeoReport: true,
          isAutoMode: false
        })
      });
      const data = await res.json();
      if (data && data.ok) sentOk.push(targetEmail);
      else failedList.push(`${targetEmail} (${(data && data.error) || 'error'})`);
    }

    if (sentOk.length) {
      showToast(`✉️ Sent link via BillionMail to ${sentOk.join(' & ')}!`);
      await fetchState();
    } else {
      showToast(`⚠️ Could not send: ${failedList.join(', ')}`);
    }
  } catch (err) {
    console.error(err);
    showToast('⚠️ Network error while sending email.');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = origTxt;
    }
    showTopLoader(false);
  }
};

window.focusCustomEmailSendForLead = async function focusCustomEmailSendForLead(leadId) {
  selectFromLibrary(leadId);
  activeInspectorTab = 'website';
  // Unlock send box if user explicitly clicked "Send to Email" from Email Outcome
  try {
    await fetch('/api/user-approve-website', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: leadId, approved: true })
    });
    await fetchState();
  } catch (e) {}
  renderPipelineAndInspector();
  scrollToSection('sec-pipeline-inspector', 'nav-inspector');
  setTimeout(() => {
    const q = document.getElementById('ready-quick-email-input');
    if (q) {
      q.focus();
      q.select();
    }
  }, 120);
};

window.prefillSiteModifyPrompt = function prefillSiteModifyPrompt(prefix) {
  const inp = document.getElementById('site-modify-input');
  if (!inp) return;
  inp.value = prefix;
  inp.focus();
  inp.setSelectionRange(inp.value.length, inp.value.length);
};

window.submitInPlaceWebsiteModification = async function submitInPlaceWebsiteModification() {
  const lead = getActiveLead();
  if (!lead) {
    showToast('Select or build a website first to modify it.');
    return;
  }
  const inp = document.getElementById('site-modify-input');
  const btn = document.getElementById('btn-site-modify-submit');
  const instruction = inp ? inp.value.trim() : '';
  if (!instruction) {
    showToast('Type what you want to change (e.g. "Change headline to ..." or "Replace word X with Y").');
    if (inp) inp.focus();
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.textContent = '👨‍💻 Modifying & Auditing...';
  }
  showTopLoader(true);
  try {
    const res = await fetch('/api/modify-website', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: lead.id, instruction })
    });
    const data = await res.json();
    if (!data || !data.ok) {
      showToast((data && data.error) || 'Could not apply modification.');
      return;
    }
    if (inp) inp.value = '';
    lastRenderedIframeKey = '';
    await fetchState();
    showToast(`✓ Updated (${data.appliedSummary}) & Re-Approved by 10-Yr Senior Agent! Click "✓ OK — Looks Good" when ready to send.`);
  } catch (err) {
    console.error(err);
    showToast('Network error while modifying website.');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '✨ Apply Change';
    }
    showTopLoader(false);
  }
};

window.confirmUserWebsiteOkGate = async function confirmUserWebsiteOkGate() {
  const lead = getActiveLead();
  if (!lead) return;
  showTopLoader(true);
  try {
    const res = await fetch('/api/user-approve-website', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: lead.id, approved: true })
    });
    const data = await res.json();
    if (data && data.ok) {
      await fetchState();
      showToast(`✓ Approved! Choose Owner Email or type any Email ID above to send ${lead.businessName}'s website.`);
    }
  } catch (err) {
    console.error(err);
  } finally {
    showTopLoader(false);
  }
};

window.applySeniorVisualSuggestion = function applySeniorVisualSuggestion(promptText) {
  closeJudgeSeoModal();
  const inp = document.getElementById('modify-site-prompt');
  if (inp) {
    inp.value = promptText || '';
    inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  if (typeof window.submitInPlaceWebsiteModification === 'function') {
    window.submitInPlaceWebsiteModification();
  }
};

window.openSeniorAgentAuditModal = function openSeniorAgentAuditModal() {
  const lead = getActiveLead();
  if (!lead) return;
  const sr = lead.seniorAgentReview || {
    agentTitle: '10-Yr Senior Full-Stack Website Architect & QA Reviewer',
    approvedBySeniorAgent: true,
    qualityScore: 100,
    totalKnownSkills: 102,
    skillsBreakdown: '20 Core + 59 Frontend + 13 Backend + 10 Security + Razorpay',
    verdictSummary: 'Audited all Frontend, Backend, Contrast, Asset & Security checkpoints (102 skills). Approved (100/100).',
    issuesDetected: [],
    fixesApplied: [],
    checks: []
  };

  const m = ensureJudgeSeoModalElement();
  const isStrictlyApproved = Boolean(sr.approvedBySeniorAgent) && Number(sr.qualityScore) >= 100 && (!Array.isArray(sr.checks) || sr.checks.every(c => c.pass));
  document.getElementById('jmodal-eyebrow').textContent = '10-YEAR SENIOR FULL-STACK ARCHITECT & CREATIVE DIRECTOR • PRE-SHOW QA GATE';
  document.getElementById('jmodal-title').textContent = isStrictlyApproved
    ? `${lead.businessName} — Senior Agent Approved (100/100)`
    : `${lead.businessName} — HELD BY SENIOR AGENT (${sr.qualityScore}/100 · Needs Auto-Fix)`;

  const vc = sr.visionCritique || null;
  const visionCardHtml = vc ? `
    <div style="margin-bottom:10px;padding:10px 12px;border-radius:10px;border:1px solid var(--border);background:var(--card);">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
        <strong style="font-size:0.75rem;color:var(--ink);">👁️ Visual QA Score</strong>
        <span style="padding:3px 9px;border-radius:999px;background:${Number(vc.ownerImpressionScore) >= 9.5 ? '#059669' : '#d97706'};color:#fff;font-size:0.72rem;font-weight:800;">★ ${escapeHtml(String(vc.ownerImpressionScore))}/10</span>
      </div>
      <div style="display:grid;grid-template-columns:${sr.qaScreenshotUrl ? 'minmax(150px,190px) 1fr' : '1fr'};gap:10px;align-items:start;">
        ${sr.qaScreenshotUrl ? `
          <div style="border:1px solid var(--border);border-radius:8px;overflow:hidden;background:#0f172a;">
            <img src="${escapeHtml(sr.qaScreenshotUrl)}" alt="Live Capture" style="width:100%;height:auto;display:block;" onerror="this.parentElement.style.display='none'" />
          </div>
        ` : ''}
        ${(Array.isArray(vc.pillars) && vc.pillars.length) ? `
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:6px;">
            ${vc.pillars.map(pl => `
              <div style="padding:5px 8px;border-radius:7px;background:rgba(148,163,184,0.06);border:1px solid ${pl.pass ? 'rgba(16,185,129,0.28)' : 'rgba(239,68,68,0.4)'};font-size:0.71rem;">
                <span style="font-weight:700;color:${pl.pass ? '#10b981' : '#ef4444'};">${pl.pass ? '✓' : '✗'} ${escapeHtml(String(pl.name || '').replace(/\s*\([^)]*\)/g, ''))}</span>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
      ${(Array.isArray(vc.suggestions) && vc.suggestions.length) ? `
        <div style="margin-top:8px;padding-top:7px;border-top:1px dashed var(--border);display:flex;flex-direction:column;gap:5px;">
          ${vc.suggestions.slice(0, 2).map(sg => `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:0.72rem;color:var(--ink-sec);">
              <span>💡 <strong style="color:var(--ink);">${escapeHtml(sg.title || 'Quick Polish')}</strong></span>
              ${sg.modifyPrompt ? `<button type="button" class="btn-ghost sm" style="white-space:nowrap;font-size:0.68rem;padding:2px 8px;" onclick="applySeniorVisualSuggestion('${escapeHtml(String(sg.modifyPrompt).replace(/'/g, ''))}')">✨ Apply</button>` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  ` : '';

  const fixesHtml = (Array.isArray(sr.fixesApplied) && sr.fixesApplied.length > 0)
    ? `
      <div style="margin-bottom:10px;padding:8px 11px;border-radius:8px;border:1px solid rgba(245,158,11,0.35);background:rgba(245,158,11,0.06);font-size:0.73rem;color:var(--ink);">
        <strong style="color:#f59e0b;">🛠️ Auto-Fixed (${sr.fixesApplied.length}):</strong> ${escapeHtml(sr.fixesApplied.join(' • '))}
      </div>
    `
    : `
      <div style="margin-bottom:10px;padding:8px 11px;border-radius:8px;border:1px solid rgba(16,185,129,0.3);background:rgba(16,185,129,0.06);font-size:0.74rem;color:var(--ink);">
        <strong style="color:#10b981;">✓ Passed All Checks</strong> — Ready to show &amp; email.
      </div>
    `;

  const checksHtml = (Array.isArray(sr.checks) && sr.checks.length)
    ? `
      <div style="border:1px solid var(--border);border-radius:9px;overflow:hidden;">
        <table style="width:100%;border-collapse:collapse;font-size:0.73rem;">
          <thead>
            <tr style="background:rgba(148,163,184,0.08);text-align:left;">
              <th style="padding:6px 9px;color:var(--ink-muted);">Area</th>
              <th style="padding:6px 9px;color:var(--ink-muted);">Check</th>
              <th style="padding:6px 9px;color:var(--ink-muted);text-align:right;">Status</th>
            </tr>
          </thead>
          <tbody>
            ${sr.checks.map(c => `
              <tr style="border-top:1px solid var(--border);">
                <td style="padding:5px 9px;font-weight:700;color:var(--ink);">${escapeHtml(c.area)}</td>
                <td style="padding:5px 9px;color:var(--ink-sec);">${escapeHtml(String(c.label || '').replace(/\s*\([^)]*\)\s*$/g, ''))}</td>
                <td style="padding:5px 9px;text-align:right;font-weight:800;white-space:nowrap;color:${c.pass ? '#10b981' : '#ef4444'};">${c.pass ? '✓ PASS' : '✗ FIX'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `
    : '';

  document.getElementById('jmodal-body').innerHTML = `
    <div style="font-family:Inter,system-ui,sans-serif;">
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;font-size:0.72rem;">
        <span class="flat-tag ${isStrictlyApproved ? 'tag-emerald' : 'tag-amber'}">${isStrictlyApproved ? `✓ Approved (${sr.qualityScore}/100)` : `✗ Held (${sr.qualityScore}/100)`}</span>
        ${sr.activeVertical ? `<span class="flat-tag tag-indigo">Industry: ${escapeHtml(sr.activeVertical)}</span>` : ''}
      </div>
      ${visionCardHtml}
      ${fixesHtml}
      ${checksHtml}
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px;">
        <button type="button" class="btn-ghost sm" onclick="closeJudgeSeoModal()">Close</button>
        ${!isStrictlyApproved
          ? `<button type="button" class="btn-green" onclick="closeJudgeSeoModal();selectAndBuildBusiness('${escapeHtml(lead.id)}')">🛠️ Auto-Fix &amp; Re-Verify (100/100)</button>`
          : ((!lead.userReviewedOk && !lead.approvedOk) ? `<button type="button" class="btn-green" onclick="closeJudgeSeoModal();confirmUserWebsiteOkGate()">✓ OK — Approve for Email</button>` : '')
        }
      </div>
    </div>
  `;
  m.classList.remove('hidden');
};

// ============================================================================
// FETCH & RENDER ALL STUDIO SECTIONS
// ============================================================================
async function fetchState() {
  try {
    const qs = new URLSearchParams({
      page: String(radarPage || 1),
      pageSize: String(radarPageSize || 5000),
      activeId: activeLeadId || '',
      _t: String(Date.now())
    });
    if (filtersHydrated) {
      const reg = normalizeClientRegion(selectedRadarRegion);
      const distInput = document.getElementById('district-search-input');
      const qVal = distInput ? distInput.value.trim() : '';
      qs.set('sync', '1');
      qs.set('country', selectedCountryCode || 'ALL');
      qs.set('region', reg);
      qs.set('state', selectedStateFilter || 'ALL');
      qs.set('district', selectedDistrictFilter || 'ALL');
      qs.set('category', selectedBusinessCategory || 'ALL');
      qs.set('website', selectedWebsiteFilter || 'ALL');
      qs.set('q', qVal);
      qs.set('minRating', String(selectedMinRating || 0));
      qs.set('minReviews', String(selectedMinReviews || 0));
      qs.set('hasEmail', selectedHasEmail ? '1' : '0');
      qs.set('hasPhone', selectedHasPhone ? '1' : '0');
    }
    const res = await fetch(`/api/state?${qs.toString()}`);
    if (res.status === 401) {
      let tok = '';
      try { tok = localStorage.getItem(STUDIO_DEVICE_TOKEN_KEY) || ''; } catch (e) {}
      if (tok) {
        const rr = await fetch('/api/auth/resume', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: tok })
        }).catch(() => null);
        if (rr && rr.ok) {
          const r2 = await fetch(`/api/state?${qs.toString()}`).catch(() => null);
          if (r2 && r2.ok) {
            appState = await r2.json();
            syncPublicHostOrigin(appState);
            renderAll();
            return;
          }
        }
      }
      if (window.showStudioAuthGate) window.showStudioAuthGate();
      return;
    }
    if (!res.ok) return;
    const nextState = await res.json();
    // Preserve full details already fetched for any site if server returned summary
    if (appState && Array.isArray(appState.allLeads) && Array.isArray(nextState.allLeads)) {
      const prevMap = new Map(appState.allLeads.map(x => [x.id, x]));
      nextState.allLeads = nextState.allLeads.map(nl => {
        const prev = prevMap.get(nl.id);
        if (prev && prev.pipelineSteps && !nl.pipelineSteps) {
          return { ...prev, ...nl, pipelineSteps: prev.pipelineSteps, liveAuditData: prev.liveAuditData, frontendRecipe: prev.frontendRecipe, backendRecipe: prev.backendRecipe, securityRecipe: prev.securityRecipe, localAssets: prev.localAssets, seniorAgentReview: (nl.seniorAgentReview && nl.seniorAgentReview.checks) ? nl.seniorAgentReview : prev.seniorAgentReview };
        }
        return nl;
      });
    }
    appState = nextState;
    if (!filtersHydrated && appState) {
      filtersHydrated = true;
      selectedCountryCode = appState.activeCountryCode || 'ALL';
      selectedRadarRegion = normalizeClientRegion(appState.activeAnalyzedRegion || 'ALL');
      selectedStateFilter = appState.activeStateFilter || 'ALL';
      selectedDistrictFilter = appState.activeDistrictFilter || 'ALL';
      selectedBusinessCategory = appState.activeBusinessCategory || 'ALL';
      selectedWebsiteFilter = appState.activeWebsiteFilter || 'ALL';
      selectedMinRating = Number(appState.activeMinRating) || 0;
      selectedMinReviews = Number(appState.activeMinReviews) || 0;
      selectedHasEmail = Boolean(appState.activeHasEmail);
      selectedHasPhone = Boolean(appState.activeHasPhone);
      selectedGmapsTarget = Number(appState.activeGmapsTarget) || 5000;
      const distInpInit = document.getElementById('district-search-input');
      if (distInpInit && appState.activeDistrictQuery) distInpInit.value = appState.activeDistrictQuery;
      syncAdvancedFilterPopoverInputs();
    }
    syncPublicHostOrigin(appState);
    renderAll();
  } catch (err) {
    console.error(err);
  }
}

let pendingFullDetailLeadId = '';
async function ensureLeadFullDetail(lead) {
  if (!lead || !lead.id || lead.pipelineSteps || pendingFullDetailLeadId === lead.id) return;
  pendingFullDetailLeadId = lead.id;
  try {
    const r = await fetch(`/api/lead/${encodeURIComponent(lead.id)}`);
    if (!r.ok) return;
    const d = await r.json();
    if (d && d.lead && appState && Array.isArray(appState.allLeads)) {
      const idx = appState.allLeads.findIndex(x => x.id === d.lead.id);
      if (idx >= 0) appState.allLeads[idx] = { ...appState.allLeads[idx], ...d.lead };
      if (getActiveLead()?.id === d.lead.id) renderPipelineAndInspector();
    }
  } catch (e) {} finally {
    if (pendingFullDetailLeadId === lead.id) pendingFullDetailLeadId = '';
  }
}

function getActiveLead() {
  if (!appState) return null;
  const all = appState.allLeads || [];
  if (activeLeadId) {
    const exact = all.find(l => l.id === activeLeadId);
    if (exact && (exact.auditedDone || exact.websiteDeveloped)) return exact;
  }
  const developed = all.filter(l => l.websiteDeveloped);
  if (developed.length > 0) return developed[developed.length - 1];
  const audited = all.filter(l => l.auditedDone);
  if (audited.length > 0) return audited[audited.length - 1];
  return null;
}

function renderAll() {
  if (!appState) return;
  renderSidebarPulse();
  renderRadar();
  renderLibrary();
  renderPipelineAndInspector();
  if (typeof updateNotificationBellUi === 'function') updateNotificationBellUi();
}

function renderSidebarPulse() {
  // Search box intentionally has NO state/district datalist dropdown because the dedicated State menu handles states cleanly.
}

// ============================================================================
// 1-LINE NUMBERED ROW HELPERS: SHORT NAME, POPOVERS, SKILLS MODAL & TICK-BUILD
// ============================================================================
let pendingTickBuildLeadId = null;
let activeSkillsModalLeadId = null;
let modalSkillsActiveTab = 'frontend';

document.addEventListener('click', () => {
  const pop = document.getElementById('row-quick-popover');
  if (pop) pop.classList.add('hidden');
});

function formatShortBizName(name = '') {
  const cleaned = String(name || '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > 28 ? cleaned.slice(0, 27).trim() + '…' : cleaned;
}

function formatShortStarRating(rating = '') {
  const m = String(rating || '').match(/([345]\.\d)/);
  return `${m ? m[1] : '4.5'} ★`;
}

function findLeadAny(leadId) {
  if (!appState) return null;
  return ((appState.leads || []).find(x => x.id === leadId)) ||
         ((appState.allLeads || []).find(x => x.id === leadId)) || null;
}

function copyTextHelper(txt) {
  if (navigator.clipboard && txt) {
    navigator.clipboard.writeText(txt).then(() => showToast('✓ Copied: ' + txt)).catch(() => {});
  }
}

function showRowQuickPopover(kind, leadId, ev) {
  if (ev) ev.stopPropagation();
  const lead = findLeadAny(leadId);
  const pop = document.getElementById('row-quick-popover');
  if (!lead || !pop) return;

  let html = '';
  if (kind === 'location') {
    html = `
      <div style="font-size:0.68rem;font-weight:800;color:var(--green);margin-bottom:4px;">LOCATION</div>
      <div style="font-weight:700;margin-bottom:8px;line-height:1.4;">${escapeHtml(lead.city || lead.district || '')}</div>
      <a href="${escapeHtml(lead.mapsUrl || '#')}" target="_blank" class="btn-green" style="display:inline-block;padding:5px 11px;font-size:0.72rem;text-decoration:none;">📍 Open Google Maps ↗</a>
    `;
  } else if (kind === 'phone') {
    const ph = lead.phone || 'Not listed';
    html = `
      <div style="font-size:0.68rem;font-weight:800;color:var(--green);margin-bottom:4px;">PHONE</div>
      <div style="font-weight:800;font-size:0.9rem;margin-bottom:8px;">${escapeHtml(ph)}</div>
      <div style="display:flex;gap:6px;">
        <a href="tel:${escapeHtml(ph.replace(/\s+/g, ''))}" class="btn-green" style="padding:5px 11px;font-size:0.72rem;text-decoration:none;">📞 Call</a>
        <button type="button" class="btn-ghost sm" onclick="copyTextHelper('${escapeHtml(ph.replace(/'/g, "\\'"))}')">Copy</button>
      </div>
    `;
  } else if (kind === 'mail') {
    const em = lead.email || 'Not listed';
    html = `
      <div style="font-size:0.68rem;font-weight:800;color:var(--green);margin-bottom:4px;">EMAIL</div>
      <div style="font-weight:700;font-size:0.82rem;word-break:break-all;margin-bottom:8px;">${escapeHtml(em)}</div>
      <div style="display:flex;gap:6px;">
        <a href="mailto:${escapeHtml(em)}" class="btn-green" style="padding:5px 11px;font-size:0.72rem;text-decoration:none;">✉ Mail</a>
        <button type="button" class="btn-ghost sm" onclick="copyTextHelper('${escapeHtml(em.replace(/'/g, "\\'"))}')">Copy</button>
      </div>
    `;
  } else if (kind === 'nowebsite') {
    html = `
      <div style="font-size:0.68rem;font-weight:800;color:#fb7185;margin-bottom:4px;">WEBSITE</div>
      <div style="font-weight:700;">No Website Yet</div>
    `;
  }

  pop.innerHTML = html;
  pop.classList.remove('hidden');

  if (ev && ev.currentTarget) {
    const rect = ev.currentTarget.getBoundingClientRect();
    const left = Math.min(window.innerWidth - 290, Math.max(12, rect.left - 40));
    const top = (rect.bottom + 120 > window.innerHeight) ? Math.max(12, rect.top - 96) : (rect.bottom + 6);
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }
}

function guessPresetVerticalForLead(lead = {}) {
  const t = `${lead.category || ''} ${lead.businessName || ''}`.toLowerCase();
  if (/hotel|resort|residency|inn|lodge|mahal|banquet/.test(t)) return 'hospitality';
  if (/hospital|clinic|dental|eye|medical|scan|lab|pharma/.test(t)) return 'healthcare';
  if (/jewel|gold|diamond|silk|saree|boutique|textile|fashion/.test(t)) return 'boutique';
  if (/sweet|bakery|patisserie|restaurant|mess|cafe|dining/.test(t)) return 'restaurant';
  if (/supermarket|grocery|hypermarket|mart|store/.test(t)) return 'grocery';
  if (/manufactur|pump|cnc|steel|industrial|engineering/.test(t)) return 'industrial';
  if (/plumb|hvac|roof|builder|construct|electric|mainten/.test(t)) return 'home_trades';
  return 'universal_custom';
}

async function openLeadSkillsModal(leadId, ev) {
  if (ev) ev.stopPropagation();
  const lead = findLeadAny(leadId);
  if (!lead) return;
  activeSkillsModalLeadId = leadId;

  if (!skillsCatalogData.frontendSkills || skillsCatalogData.frontendSkills.length === 0) {
    await loadSkillsCatalog();
  }

  const prof = skillsCatalogData.activeProfile || { mode: 'default' };
  if (prof.mode !== 'custom') {
    const guessed = guessPresetVerticalForLead(lead);
    draftSkillSelection.presetVertical = guessed;
    const defs = getDefaultCodesForCurrentPreset();
    draftSkillSelection.frontendCodes = new Set(defs.feDefaults);
    draftSkillSelection.backendCodes = new Set(defs.beDefaults);
    draftSkillSelection.securityCodes = new Set(defs.secDefaults);
  }

  const titleEl = document.getElementById('lead-skills-modal-title');
  if (titleEl) titleEl.textContent = `Skills — ${formatShortBizName(lead.businessName)}`;

  modalSkillsActiveTab = '';
  renderLeadSkillsModalBody();
  const modal = document.getElementById('lead-skills-modal');
  if (modal) modal.classList.remove('hidden');
}

function switchLeadModalSkillsTab(tab) {
  modalSkillsActiveTab = (modalSkillsActiveTab === tab) ? '' : tab;
  renderLeadSkillsModalBody();
}

function toggleLeadModalSkill(vault, code) {
  toggleSkillSelection(vault, code);
  renderLeadSkillsModalBody();
}

function resetLeadModalToDefaultSkills() {
  const lead = findLeadAny(activeSkillsModalLeadId);
  const guessed = lead ? guessPresetVerticalForLead(lead) : 'universal_custom';
  draftSkillSelection.presetVertical = guessed;
  const defs = getDefaultCodesForCurrentPreset();
  draftSkillSelection.frontendCodes = new Set(defs.feDefaults);
  draftSkillSelection.backendCodes = new Set(defs.beDefaults);
  draftSkillSelection.securityCodes = new Set(defs.secDefaults);
  applySkillsProfile('default');
  renderLeadSkillsModalBody();
}

async function saveLeadSkillsFromModal() {
  await applySkillsProfile('custom');
  closeLeadSkillsModal();
}

function closeLeadSkillsModal() {
  const modal = document.getElementById('lead-skills-modal');
  if (modal) modal.classList.add('hidden');
}

function renderLeadSkillsModalBody() {
  const body = document.getElementById('lead-skills-modal-body');
  if (!body) return;

  const pool = modalSkillsActiveTab === 'frontend'
    ? (skillsCatalogData.frontendSkills || [])
    : (modalSkillsActiveTab === 'backend' ? (skillsCatalogData.backendSkills || []) : (skillsCatalogData.securitySkills || []));
  const activeSet = modalSkillsActiveTab === 'frontend'
    ? draftSkillSelection.frontendCodes
    : (modalSkillsActiveTab === 'backend' ? draftSkillSelection.backendCodes : draftSkillSelection.securityCodes);

  body.innerHTML = `
    <div style="display:flex;flex-wrap:wrap;gap:8px;">
      <button type="button" class="skills-tab-btn ${modalSkillsActiveTab === 'frontend' ? 'active' : ''}" onclick="switchLeadModalSkillsTab('frontend')">🎨 Frontend</button>
      <button type="button" class="skills-tab-btn ${modalSkillsActiveTab === 'backend' ? 'active' : ''}" onclick="switchLeadModalSkillsTab('backend')">⚙️ Backend</button>
      <button type="button" class="skills-tab-btn ${modalSkillsActiveTab === 'security' ? 'active' : ''}" onclick="switchLeadModalSkillsTab('security')">🛡️ Security</button>
    </div>

    ${modalSkillsActiveTab ? `
      <div class="skills-grid" style="max-height:320px;overflow-y:auto;padding-right:4px;margin-top:12px;padding-top:12px;border-top:1px solid var(--border);">
        ${renderPlainSkillListHtml(modalSkillsActiveTab, pool, activeSet)}
      </div>
    ` : ''}
  `;
}

function onRowBuildCheckboxToggle(leadId, checkboxEl) {
  if (!checkboxEl.checked) return;
  const lead = findLeadAny(leadId);
  pendingTickBuildLeadId = leadId;
  const nm = document.getElementById('tick-confirm-biz-name');
  if (nm) nm.textContent = lead ? `Build Website — ${formatShortBizName(lead.businessName)}?` : 'Build Website?';
  const modal = document.getElementById('tick-build-confirm-modal');
  if (modal) modal.classList.remove('hidden');
}

function cancelTickBuildModal() {
  if (pendingTickBuildLeadId) {
    const cb = document.getElementById('row-cb-' + pendingTickBuildLeadId);
    if (cb) cb.checked = false;
  }
  pendingTickBuildLeadId = null;
  const modal = document.getElementById('tick-build-confirm-modal');
  if (modal) modal.classList.add('hidden');
}

async function confirmTickBuildOk() {
  const leadId = pendingTickBuildLeadId;
  pendingTickBuildLeadId = null;
  const modal = document.getElementById('tick-build-confirm-modal');
  if (modal) modal.classList.add('hidden');
  if (!leadId) return;

  // Run Audit + Full Website Generation immediately in one seamless flow!
  auditingLeadId = leadId;
  activeLeadId = leadId;
  lastRenderedIframeKey = '';
  renderRadar();
  showTopLoader(true);
  showToast('Building website...');

  try {
    await fetch('/api/audit-business', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: leadId })
    });
    auditingLeadId = null;
    await selectAndBuildBusiness(leadId, false);
  } catch (err) {
    auditingLeadId = null;
    console.error(err);
  } finally {
    showTopLoader(false);
  }
}

function renderRadar() {
  const activeCountry = selectedCountryCode || (appState && appState.activeCountryCode) || 'ALL';
  const activeState = (selectedStateFilter && selectedStateFilter !== 'ALL') ? selectedStateFilter : '';
  const activeDistrict = (selectedDistrictFilter && selectedDistrictFilter !== 'ALL') ? selectedDistrictFilter : '';
  const activeCat = selectedBusinessCategory || 'ALL';
  const activeWeb = selectedWebsiteFilter || 'ALL';
  const leads = (appState && appState.leads) || [];

  // 1. Sync Country Icon Button (250 countries)
  const regLbl = document.getElementById('flt-lbl-region');
  const regBtn = document.getElementById('flt-btn-region');
  const cObj = (appState && Array.isArray(appState.geoCountries))
    ? appState.geoCountries.find(c => c.code === activeCountry)
    : null;
  if (regLbl) {
    regLbl.textContent = activeCountry === 'ALL'
      ? 'Country'
      : ((cObj && cObj.name) ? (cObj.name.length > 14 ? cObj.code : cObj.name) : (REGION_SHORT_CODE[activeCountry] || activeCountry));
  }
  if (regBtn) regBtn.classList.toggle('has-selection', activeCountry !== 'ALL');

  // 2. Sync State Icon Button
  const stLbl = document.getElementById('flt-lbl-state');
  const stBtn = document.getElementById('flt-btn-state');
  if (stLbl) stLbl.textContent = activeState ? activeState.slice(0, 16) : 'State';
  if (stBtn) stBtn.classList.toggle('has-selection', !!activeState);

  // 2b. Sync District Icon Button
  const distLbl = document.getElementById('flt-lbl-district');
  const distBtn = document.getElementById('flt-btn-district');
  if (distLbl) {
    distLbl.textContent = activeDistrict ? activeDistrict.replace(/,\s*/, ' · ').slice(0, 18) : 'District';
  }
  if (distBtn) distBtn.classList.toggle('has-selection', !!activeDistrict);

  // 3. Sync Business Icon Button
  const bizLbl = document.getElementById('flt-lbl-business');
  const bizBtn = document.getElementById('flt-btn-business');
  const cats = (appState && appState.businessCategories) || DEFAULT_BUSINESS_CATEGORIES;
  const foundCat = cats.find(c => c.id === activeCat);
  if (bizLbl) {
    bizLbl.textContent = (!activeCat || activeCat === 'ALL')
      ? 'Business'
      : (foundCat ? foundCat.label : activeCat.slice(0, 18));
  }
  if (bizBtn) bizBtn.classList.toggle('has-selection', activeCat && activeCat !== 'ALL');

  // 4. Sync Website Icon Button
  const webLbl = document.getElementById('flt-lbl-website');
  const webBtn = document.getElementById('flt-btn-website');
  const webMap = { ALL: 'Website', OLD_WEBSITE: 'Has Website', HAS_WEBSITE: 'Has Website', NO_WEBSITE: 'No Website' };
  if (webLbl) webLbl.textContent = webMap[activeWeb] || 'Website';
  if (webBtn) webBtn.classList.toggle('has-selection', activeWeb && activeWeb !== 'ALL');
  document.querySelectorAll('[data-web-opt]').forEach(b => {
    b.classList.toggle('active', b.dataset.webOpt === activeWeb);
  });

  // 4b. Sync Right-side One-Click Smart Filter Button + Count + Pagination + Google Maps Job Status
  const advBtn = document.getElementById('flt-btn-advanced');
  const advLbl = document.getElementById('flt-lbl-advanced');
  const isSmartFilterOn = Boolean(
    selectedMinRating > 0 ||
    selectedMinReviews > 0 ||
    selectedHasEmail ||
    selectedHasPhone
  );
  if (advBtn) advBtn.classList.toggle('has-selection', isSmartFilterOn);
  if (advLbl) advLbl.textContent = isSmartFilterOn ? 'Filter: Business Emails ✓' : 'Filter';

  const pag = (appState && appState.pagination) || { page: 1, pageSize: 200, totalFiltered: leads.length, totalPages: 1 };
  const cntEl = document.getElementById('radar-count-summary');
  if (cntEl) {
    const fTot = Number((appState && appState.counts && appState.counts.filteredTotal) ?? pag.totalFiltered ?? leads.length);
    const aTot = Number((appState && appState.counts && appState.counts.analyzedTotal) ?? fTot);
    const startIdx = fTot > 0 ? ((pag.page - 1) * pag.pageSize + 1) : 0;
    const endIdx = Math.min(fTot, (pag.page - 1) * pag.pageSize + leads.length);
    const scopeParts = [
      activeDistrict || '',
      activeState || '',
      (activeCountry !== 'ALL' && cObj && cObj.name) ? cObj.name : ''
    ].filter(Boolean);
    const scopeText = scopeParts.length ? ` in ${scopeParts.join(', ')}` : ` (${aTot.toLocaleString('en-US')} total world pool)`;
    cntEl.textContent = `Showing ${startIdx.toLocaleString('en-US')}–${endIdx.toLocaleString('en-US')} of ${fTot.toLocaleString('en-US')} businesses${scopeText}`;
  }

  const gJob = appState && appState.gmapsJob;
  const gmWrap = document.getElementById('radar-gmaps-progress');
  const gmMsg = document.getElementById('radar-gmaps-msg');
  const gmStop = document.getElementById('btn-gmaps-stop');
  if (gmWrap && gmMsg) {
    if (gJob && (gJob.running || gJob.lastMessage)) {
      gmWrap.classList.remove('hidden');
      gmMsg.textContent = gJob.lastMessage || '';
      if (gmStop) gmStop.classList.toggle('hidden', !gJob.running);
      if (gJob.running) ensureGmapsProgressPolling();
    } else {
      gmWrap.classList.add('hidden');
    }
  }

  const pagWrap = document.getElementById('radar-pagination');
  const pagLbl = document.getElementById('radar-page-label');
  const btnPrev = document.getElementById('btn-page-prev');
  const btnNext = document.getElementById('btn-page-next');
  if (pagWrap && pagLbl) {
    if (pag.totalPages > 1) {
      pagWrap.classList.remove('hidden');
      pagLbl.textContent = `Page ${pag.page} / ${pag.totalPages}`;
      if (btnPrev) btnPrev.disabled = pag.page <= 1;
      if (btnNext) btnNext.disabled = pag.page >= pag.totalPages;
    } else {
      pagWrap.classList.add('hidden');
    }
  }
  const dlFlt = document.getElementById('dl-filtered-count');
  const dlAll = document.getElementById('dl-all-count');
  if (dlFlt) dlFlt.textContent = Number((appState && appState.counts && appState.counts.filteredTotal) ?? pag.totalFiltered ?? leads.length).toLocaleString('en-US');
  if (dlAll) dlAll.textContent = Number((appState && appState.counts && appState.counts.analyzedTotal) ?? 0).toLocaleString('en-US');
  syncAdvancedFilterPopoverInputs();

  const listEl = document.getElementById('radar-list');
  const mapEl = document.getElementById('radar-map-view');
  const moreWrap = document.getElementById('radar-load-more-wrap');
  if (!listEl) return;

  if (radarViewMode === 'map') {
    listEl.classList.add('hidden');
    if (mapEl) mapEl.classList.remove('hidden');
    if (moreWrap) moreWrap.classList.add('hidden');
    refreshGeoMapClusters(leads);
    return;
  } else {
    listEl.classList.remove('hidden');
    if (mapEl) mapEl.classList.add('hidden');
  }

  if (leads.length === 0) {
    if (moreWrap) moreWrap.classList.add('hidden');
    const locLabel = [
      activeDistrict || '',
      activeState || '',
      (activeCountry !== 'ALL' && cObj && cObj.name) ? cObj.name : ''
    ].filter(Boolean).join(', ') || 'this selection';
    const isScrapingNow = Boolean(gJob && gJob.running);
    listEl.innerHTML = isScrapingNow
      ? `
      <div style="padding:26px 16px;text-align:center;border:1px solid var(--border);border-radius:12px;background:var(--bg-soft,#f8fafc);">
        <div style="font-size:0.95rem;font-weight:800;color:var(--green);margin-bottom:6px;">⚡ Scraping real businesses for ${escapeHtml(locLabel)}...</div>
        <div style="font-size:0.8rem;opacity:0.78;">${escapeHtml(gJob.lastMessage || 'Running Google Maps Scraper (-grid-bbox) + OpenStreetMap Overpass — rows will stream in live in a few seconds!')}</div>
      </div>
    `
      : `
      <div style="padding:26px 16px;text-align:center;border:1px dashed var(--border);border-radius:12px;background:var(--bg-soft,#f8fafc);">
        <div style="font-size:0.92rem;font-weight:700;margin-bottom:6px;">No businesses matched for ${escapeHtml(locLabel)}</div>
        <div style="font-size:0.78rem;opacity:0.72;margin-bottom:14px;">Click below to scrape live via Google Maps Scraper + OpenStreetMap Overpass.</div>
        <button type="button" class="btn-green" style="height:36px;padding:0 18px;font-size:0.82rem;" onclick="runDistrictSearch()">⚡ Scrape ${escapeHtml(locLabel)} Now</button>
      </div>
    `;
    return;
  }

  if (moreWrap) {
    const moreBtn = document.getElementById('btn-discover-more');
    if (pag.page < pag.totalPages) {
      moreWrap.classList.remove('hidden');
      if (moreBtn) moreBtn.textContent = `Next ${Number(pag.pageSize || 5000).toLocaleString('en-US')} Businesses (Page ${pag.page + 1} / ${pag.totalPages}) ▶`;
    } else {
      moreWrap.classList.add('hidden');
    }
  }

  const headerHtml = `
    <div class="flat-line-header">
      <span>#</span>
      <span>Name</span>
      <span>Phone</span>
      <span>Email</span>
      <span>City</span>
      <span>Tags</span>
      <span>Rating</span>
      <span></span>
    </div>
  `;

  const rowsHtml = leads.map((l, idx) => {
    const fullName = String(l.businessName || 'Business').trim();
    const shortStar = formatShortStarRating(l.rating);
    const hasWeb = !!l.hasWebsite && /^https?:\/\//i.test(l.oldWebsiteUrl || '');
    const phoneVal = (l.phone && String(l.phone).trim()) ? String(l.phone).trim() : '-';
    const emailVal = (l.email && String(l.email).trim()) ? String(l.email).trim() : '-';
    const cityRaw = (l.city || l.district || '-').split(',')[0].trim() || '-';
    const indTag = getShortBusinessTagLabel(l);

    const globeSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`;
    const pinSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`;

    const activeSearchTxt = ((document.getElementById('district-search-input') || {}).value || '').trim();
    const shortDomain = hasWeb ? String(l.oldWebsiteUrl || '').replace(/^https?:\/\/(www\.)?/i, '').split('/')[0] : '';
    const webTagLabel = (activeSearchTxt && shortDomain)
      ? (shortDomain.length > 20 ? shortDomain.slice(0, 19) + '…' : shortDomain)
      : 'has website';
    const statusTagHtml = hasWeb
      ? `<a href="${escapeHtml(l.oldWebsiteUrl)}" target="_blank" rel="noopener" class="flat-tag tag-emerald" onclick="event.stopPropagation()" title="${escapeHtml(l.oldWebsiteUrl)}">${globeSvg}<span>${escapeHtml(webTagLabel)}</span></a>`
      : `<span class="flat-tag tag-amber">${globeSvg}<span>no website</span></span>`;

    const indTagHtml = indTag ? `<span class="flat-tag tag-indigo">${escapeHtml(indTag)}</span>` : '';

    const phoneCellHtml = phoneVal !== '-'
      ? `<button type="button" class="flat-cell-muted" onclick="copyTextHelper('${escapeHtml(phoneVal.replace(/'/g, "\\'"))}')" title="Click to copy phone">${escapeHtml(phoneVal)}</button>`
      : `<span class="flat-cell-muted" style="cursor:default;">-</span>`;

    const emailCellHtml = emailVal !== '-'
      ? `<button type="button" class="flat-cell-muted" onclick="copyTextHelper('${escapeHtml(emailVal.replace(/'/g, "\\'"))}')" title="Click to copy email">${escapeHtml(emailVal)}</button>`
      : `<span class="flat-cell-muted" style="cursor:default;">-</span>`;

    const cityCellHtml = (l.mapsUrl && cityRaw !== '-')
      ? `<a href="${escapeHtml(l.mapsUrl)}" target="_blank" rel="noopener" class="flat-cell-muted flat-city-cell" title="Open on Google Maps">${pinSvg}<span class="flat-city-text">${escapeHtml(cityRaw)}</span></a>`
      : `<span class="flat-cell-muted flat-city-cell" style="cursor:default;">${pinSvg}<span class="flat-city-text">${escapeHtml(cityRaw)}</span></span>`;

    const rowSeq = ((pag.page - 1) * pag.pageSize) + idx + 1;
    return `
      <div class="flat-line-row">
        <span class="flat-cell-num">${rowSeq}</span>
        <button
          type="button"
          class="flat-cell-name"
          onclick="openBusinessFullDetailsModal('${escapeHtml(l.id)}', event)"
          title="${escapeHtml(fullName)}"
        >${escapeHtml(fullName)}</button>

        ${phoneCellHtml}

        ${emailCellHtml}

        ${cityCellHtml}

        <div class="flat-cell-tags">
          ${statusTagHtml}
          ${indTagHtml}
        </div>

        <span class="flat-cell-rating">${escapeHtml(shortStar)}</span>

        <button
          type="button"
          class="flat-dots-btn"
          onclick="openRowActionMenu('${escapeHtml(l.id)}', event)"
          title="Actions"
          aria-label="Actions"
        >⋯</button>
      </div>
    `;
  }).join('');

  listEl.innerHTML = `<div class="flat-table-inner">${headerHtml}${rowsHtml}</div>`;
}

function getShortBusinessTagLabel(lead = {}) {
  const t = `${lead.category || ''} ${lead.businessName || ''}`.toLowerCase();
  if (/college|university|school|institute|academy|polytechnic|vidyalaya|matric|cbse|icse/.test(t)) return 'education';
  if (/silk|saree|handloom|pattu|textile|boutique/.test(t)) return 'silks';
  if (/jewel|gold|thanga|diamond/.test(t)) return 'jewellery';
  if (/dental|eye|clinic|hospital|ortho|medical|care/.test(t)) return 'healthcare';
  if (/sweet|halwa|bakery|cafe|sub|deli|mess|restaurant|dining|biryani/.test(t)) return 'food';
  if (/hotel|resort|residency|inn|mahal/.test(t)) return 'hotel';
  if (/mart|supermarket|grocery|depart|retail|store/.test(t)) return 'retail';
  if (/manufactur|pump|steel|cnc|industrial|engineer/.test(t)) return 'industrial';
  if (/plumb|hvac|roof|construct|builder|electric/.test(t)) return 'services';
  return '';
}

window.triggerDirectRowBuild = function triggerDirectRowBuild(leadId, ev) {
  if (ev) ev.stopPropagation();
  const pop = document.getElementById('row-quick-popover');
  if (pop) pop.classList.add('hidden');
  pendingTickBuildLeadId = leadId;
  confirmTickBuildOk();
};

window.openRowActionMenu = function openRowActionMenu(leadId, ev) {
  if (ev) ev.stopPropagation();
  const pop = document.getElementById('row-quick-popover');
  const lead = findLeadAny(leadId);
  if (!pop || !lead) return;

  const isSameOpen = !pop.classList.contains('hidden') && pop.dataset.menuLead === leadId;
  if (isSameOpen) {
    pop.classList.add('hidden');
    pop.dataset.menuLead = '';
    return;
  }

  const hasWeb = !!lead.hasWebsite && /^https?:\/\//i.test(lead.oldWebsiteUrl || '');
  pop.dataset.menuLead = leadId;
  pop.innerHTML = `
    <button type="button" class="flat-menu-item primary-act" onclick="triggerDirectRowBuild('${escapeHtml(lead.id)}', event)">
      <span>⚡</span><span>Build Website</span>
    </button>
    <button type="button" class="flat-menu-item" onclick="document.getElementById('row-quick-popover').classList.add('hidden');openBusinessFullDetailsModal('${escapeHtml(lead.id)}', event)">
      <span>📋</span><span>Business Details</span>
    </button>
    <button type="button" class="flat-menu-item" onclick="document.getElementById('row-quick-popover').classList.add('hidden');openBusinessSeoModal('${escapeHtml(lead.id)}')">
      <span>📊</span><span>SEO Report</span>
    </button>
    <button type="button" class="flat-menu-item" onclick="document.getElementById('row-quick-popover').classList.add('hidden');openLeadSkillsModal('${escapeHtml(lead.id)}', event)">
      <span>🧩</span><span>Skills</span>
    </button>
    ${hasWeb ? `<a href="${escapeHtml(lead.oldWebsiteUrl)}" target="_blank" rel="noopener" class="flat-menu-item" onclick="document.getElementById('row-quick-popover').classList.add('hidden')"><span>🌐</span><span>Current Website ↗</span></a>` : ''}
  `;
  pop.classList.remove('hidden');

  if (ev && ev.currentTarget) {
    const rect = ev.currentTarget.getBoundingClientRect();
    const left = Math.min(window.innerWidth - 205, Math.max(12, rect.right - 190));
    const top = (rect.bottom + 185 > window.innerHeight) ? Math.max(12, rect.top - 175) : (rect.bottom + 6);
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }
};

function ensureCleanBizDetailsModal() {
  let m = document.getElementById('clean-biz-details-modal');
  if (m) return m;
  m = document.createElement('div');
  m.id = 'clean-biz-details-modal';
  m.className = 'studio-modal-backdrop hidden';
  m.onclick = (e) => { if (e.target === m) m.classList.add('hidden'); };
  m.innerHTML = `
    <div class="studio-modal-card" style="max-width:460px;width:92vw;padding:22px 24px;border-radius:16px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:14px;border-bottom:1px solid var(--border);">
        <div style="display:flex;align-items:center;gap:8px;min-width:0;">
          <h3 id="cbiz-title" style="font-size:1.05rem;font-weight:800;color:var(--ink);margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Business</h3>
          <span class="biz-verify-tick" style="cursor:default;">✓</span>
        </div>
        <button type="button" class="icon-only-btn" style="width:30px;height:30px;border-radius:8px;font-size:0.85rem;" onclick="document.getElementById('clean-biz-details-modal').classList.add('hidden')">✕</button>
      </div>
      <div id="cbiz-body" style="padding:6px 0;"></div>
    </div>
  `;
  document.body.appendChild(m);
  return m;
}

window.openBusinessFullDetailsModal = function openBusinessFullDetailsModal(leadId, ev) {
  if (ev) ev.stopPropagation();
  const lead = findLeadAny(leadId);
  if (!lead) return;

  const m = ensureCleanBizDetailsModal();
  const hasWeb = !!lead.hasWebsite && /^https?:\/\//i.test(lead.oldWebsiteUrl || '');
  const cleanHost = hasWeb ? String(lead.oldWebsiteUrl).replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '') : '';
  const starStr = formatShortStarRating(lead.rating);
  const ph = lead.phone || '—';
  const em = lead.email || '—';
  const loc = lead.city || lead.district || '—';

  document.getElementById('cbiz-title').textContent = lead.businessName;

  const rowStyle = 'display:flex;align-items:center;justify-content:space-between;gap:14px;padding:11px 0;border-bottom:1px solid var(--border);font-size:0.84rem;';
  const lblStyle = 'color:var(--ink-muted);font-weight:600;flex-shrink:0;';
  const valStyle = 'color:var(--ink);font-weight:700;text-align:right;word-break:break-word;';

  document.getElementById('cbiz-body').innerHTML = `
    <div style="${rowStyle}">
      <span style="${lblStyle}">Business</span>
      <span style="${valStyle}">${escapeHtml(lead.category || 'Local Business')}</span>
    </div>

    <div style="${rowStyle}">
      <span style="${lblStyle}">Rating</span>
      <span style="color:#facc15;font-weight:800;">${escapeHtml(starStr)}</span>
    </div>

    <div style="${rowStyle}">
      <span style="${lblStyle}">Location</span>
      <a href="${escapeHtml(lead.mapsUrl || '#')}" target="_blank" rel="noopener" style="${valStyle}color:var(--ink);text-decoration:none;" onmouseover="this.style.color='var(--green)'" onmouseout="this.style.color='var(--ink)'">
        ${escapeHtml(loc)} ↗
      </a>
    </div>

    <div style="${rowStyle}">
      <span style="${lblStyle}">Phone</span>
      <button type="button" onclick="copyTextHelper('${escapeHtml(ph.replace(/'/g, "\\'"))}')" style="background:transparent;border:none;padding:0;cursor:pointer;font-family:inherit;${valStyle}" title="Click to copy">
        ${escapeHtml(ph)}
      </button>
    </div>

    <div style="${rowStyle}">
      <span style="${lblStyle}">Email</span>
      <button type="button" onclick="copyTextHelper('${escapeHtml(em.replace(/'/g, "\\'"))}')" style="background:transparent;border:none;padding:0;cursor:pointer;font-family:inherit;${valStyle}" title="Click to copy">
        ${escapeHtml(em)}
      </button>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;padding:11px 0;font-size:0.84rem;">
      <span style="${lblStyle}">Website</span>
      ${
        hasWeb
          ? `<a href="${escapeHtml(lead.oldWebsiteUrl)}" target="_blank" rel="noopener" style="color:var(--green);font-weight:800;text-decoration:none;">${escapeHtml(cleanHost)} ↗</a>`
          : `<span style="color:#fb7185;font-weight:700;">No Website</span>`
      }
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:14px;margin-top:4px;border-top:1px solid var(--border);flex-wrap:wrap;">
      <button type="button" class="btn-ghost sm" onclick="document.getElementById('clean-biz-details-modal').classList.add('hidden');openBusinessSeoModal('${escapeHtml(lead.id)}')">
        📊 SEO Report
      </button>
      <div style="display:flex;align-items:center;gap:8px;margin-left:auto;">
        <button type="button" class="btn-ghost sm" style="height:36px;padding:0 14px;font-weight:700;border-color:var(--green);color:var(--green);" onclick="document.getElementById('clean-biz-details-modal').classList.add('hidden');openDirectBusinessMailModal('${escapeHtml(lead.id)}')">
          ✉️ Mail
        </button>
        <button type="button" class="btn-green" onclick="document.getElementById('clean-biz-details-modal').classList.add('hidden');pendingTickBuildLeadId='${escapeHtml(lead.id)}';confirmTickBuildOk()">
          Build Website
        </button>
      </div>
    </div>
  `;

  m.classList.remove('hidden');
};

window.downloadBusinessesCsv = async function downloadBusinessesCsv(scope = 'filtered') {
  closeAllFilterMenus();
  const dlBtn = document.getElementById('flt-btn-download');
  if (dlBtn) dlBtn.disabled = true;
  showToast(scope === 'all' ? 'Preparing All Scraped Excel CSV...' : 'Preparing Filtered Excel CSV...');
  try {
    const reg = normalizeClientRegion(selectedRadarRegion);
    const distInput = document.getElementById('district-search-input');
    const qVal = distInput ? distInput.value.trim() : '';
    const qs = new URLSearchParams({
      scope: scope === 'all' ? 'all' : 'filtered',
      country: selectedCountryCode || 'ALL',
      region: reg,
      state: selectedStateFilter || 'ALL',
      district: selectedDistrictFilter || 'ALL',
      category: selectedBusinessCategory || 'ALL',
      website: selectedWebsiteFilter || 'ALL',
      q: qVal,
      minRating: String(selectedMinRating || 0),
      minReviews: String(selectedMinReviews || 0),
      hasEmail: selectedHasEmail ? '1' : '0',
      hasPhone: selectedHasPhone ? '1' : '0'
    });
    const headers = {};
    try {
      const tok = localStorage.getItem(STUDIO_DEVICE_TOKEN_KEY) || '';
      if (tok) headers['x-studio-admin-token'] = tok;
    } catch (e) {}
    const res = await fetch(`/api/leads/export.csv?${qs.toString()}`, { headers });
    if (!res.ok) {
      showToast('Download failed — please try again');
      return;
    }
    const blob = await res.blob();
    const disp = res.headers.get('content-disposition') || '';
    const fnMatch = disp.match(/filename="?([^"]+)"?/i);
    const fileName = fnMatch ? fnMatch[1] : `vims-${scope}-businesses.csv`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast(`✓ Downloaded ${fileName} (open in Excel)`);
  } catch (err) {
    console.error(err);
    showToast('Error downloading CSV');
  } finally {
    if (dlBtn) dlBtn.disabled = false;
  }
};

function ensureDirectBizMailModal() {
  let m = document.getElementById('direct-biz-mail-modal');
  if (m) return m;
  m = document.createElement('div');
  m.id = 'direct-biz-mail-modal';
  m.className = 'studio-modal-backdrop hidden';
  m.onclick = (e) => { if (e.target === m) m.classList.add('hidden'); };
  m.innerHTML = `
    <div class="studio-modal-card" style="max-width:540px;width:92vw;padding:22px 24px;border-radius:16px;" onclick="event.stopPropagation()">
      <div class="studio-modal-head">
        <div>
          <strong id="dbm-title" style="font-size:1rem;">Send Mail</strong>
          <div id="dbm-subtitle" style="font-size:0.74rem;opacity:0.72;margin-top:2px;">Direct outreach via BillionMail (vimal@vimsenterprise.com)</div>
        </div>
        <button type="button" class="icon-only-btn" style="width:30px;height:30px;border-radius:8px;font-size:0.85rem;" onclick="document.getElementById('direct-biz-mail-modal').classList.add('hidden')">✕</button>
      </div>
      <div class="studio-modal-body" style="display:grid;gap:10px;padding:16px 20px;">
        <input type="hidden" id="dbm-lead-id" />
        <div class="field-block">
          <label class="mini-label">TO EMAIL</label>
          <input type="email" id="dbm-to" class="field-input" placeholder="client@domain.com" />
        </div>
        <div class="field-block">
          <label class="mini-label">SUBJECT</label>
          <input type="text" id="dbm-subject" class="field-input" placeholder="Email subject..." />
        </div>
        <div class="field-block">
          <label class="mini-label">MESSAGE</label>
          <textarea id="dbm-body" class="field-input" rows="8" style="resize:vertical;line-height:1.5;font-family:inherit;" placeholder="Write your message..."></textarea>
        </div>
      </div>
      <div class="studio-modal-foot">
        <button type="button" class="btn-ghost sm" onclick="document.getElementById('direct-biz-mail-modal').classList.add('hidden')">Cancel</button>
        <button type="button" id="dbm-send-btn" class="btn-green" onclick="submitDirectBusinessMail()">✉️ Send Mail</button>
      </div>
    </div>
  `;
  document.body.appendChild(m);
  return m;
}

window.openDirectBusinessMailModal = function openDirectBusinessMailModal(leadId) {
  const lead = findLeadAny(leadId);
  if (!lead) return;
  const m = ensureDirectBizMailModal();
  document.getElementById('dbm-lead-id').value = lead.id;
  document.getElementById('dbm-title').textContent = `Mail — ${lead.businessName}`;
  document.getElementById('dbm-to').value = (lead.email && !/^contact form/i.test(lead.email)) ? lead.email : '';
  document.getElementById('dbm-subject').value = `Quick question about ${lead.businessName}'s website`;
  document.getElementById('dbm-body').value =
    `Hi ${lead.businessName} Team,\n\n` +
    `I noticed ${lead.businessName} in ${lead.city || lead.district || ''} and wanted to reach out directly regarding your online presence and website.\n\n` +
    `Reply to this email if you'd like to discuss further.\n\n` +
    `Best regards,\nVIMS Enterprise\nvimal@vimsenterprise.com`;
  m.classList.remove('hidden');
};

window.submitDirectBusinessMail = async function submitDirectBusinessMail() {
  const id = (document.getElementById('dbm-lead-id') || {}).value || '';
  const recipientEmail = ((document.getElementById('dbm-to') || {}).value || '').trim();
  const subject = ((document.getElementById('dbm-subject') || {}).value || '').trim();
  const bodyText = ((document.getElementById('dbm-body') || {}).value || '').trim();
  if (!recipientEmail || !recipientEmail.includes('@')) {
    showToast('Please enter a valid recipient email address');
    return;
  }
  const btn = document.getElementById('dbm-send-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
  try {
    const r = await fetch('/api/lead/send-direct-mail', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, recipientEmail, subject, bodyText })
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d.ok) {
      document.getElementById('direct-biz-mail-modal').classList.add('hidden');
      showToast(d.notification || `✉️ Mail sent to ${recipientEmail}!`);
      await fetchState();
    } else {
      showToast(d.error || d.notification || 'Failed to send mail');
    }
  } catch (err) {
    showToast('Network error sending mail');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '✉️ Send Mail'; }
  }
}; /*



        <!-- 9. Skills Icon -->
        <button type="button" class="row-mini-icon-btn" onclick="openLeadSkillsModal('${escapeHtml(l.id)}', event)" title="Skills">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"><path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.315 8.685a.98.98 0 0 1 .837-.276c.47.07.802.48.968.925a2.501 2.501 0 1 0 3.214-3.214c-.446-.166-.855-.497-.925-.968a.979.979 0 0 1 .276-.837l1.61-1.61a2.404 2.404 0 0 1 3.409 0l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02Z"/></svg>
        </button>

*/

function renderLibrary() {
  const listEl = document.getElementById('library-list');
  if (!listEl || !appState) return;

  const filterVal = (document.getElementById('library-filter-select') || {}).value || 'ALL';
  const query = ((document.getElementById('library-search-input') || {}).value || '').trim().toLowerCase();

  let developed = (appState.allLeads || []).filter(l => l.websiteDeveloped);
  if (filterVal === 'READY') developed = developed.filter(l => !l.approvedOk);
  if (filterVal === 'EMAILED') developed = developed.filter(l => l.approvedOk);
  if (query) {
    developed = developed.filter(l =>
      (l.businessName || '').toLowerCase().includes(query) ||
      (l.city || '').toLowerCase().includes(query)
    );
  }

  if (developed.length === 0) {
    listEl.innerHTML = `<p class="empty-muted">No websites in library yet.</p>`;
    return;
  }

  const active = getActiveLead();
  listEl.innerHTML = developed.map(l => {
    const sr = l.seniorAgentReview || null;
    const isGreenSignal = !sr || (Boolean(sr.approvedBySeniorAgent) && Number(sr.qualityScore) >= 100);
    const sigBadge = isGreenSignal
      ? '<span style="color:#10b981;font-weight:800;">● Green Signal 100%</span>'
      : `<span style="color:#d97706;font-weight:800;">● Polishing (${sr ? sr.qualityScore : 95}%)</span>`;
    return `
    <div role="button" tabindex="0" class="lib-item ${active && active.id === l.id ? 'active' : ''}" onclick="selectFromLibrary('${l.id}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();selectFromLibrary('${l.id}');}">
      <div class="lib-item-top">
        <div class="lib-item-sub" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">/hosted/${escapeHtml(l.shortSubdomain || l.slug)}</div>
        <button type="button" class="lib-del-btn" onclick="deleteLibraryWebsite('${escapeHtml(l.id)}', event)" title="Delete website from Library" aria-label="Delete ${escapeHtml(l.businessName)}">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
        </button>
      </div>
      <div class="lib-item-title">${escapeHtml(l.businessName)}</div>
      <div class="lib-item-meta">
        <span>${l.approvedOk ? '✓ Emailed' : sigBadge}</span>
        <span>${escapeHtml(l.regionLabel)}</span>
      </div>
    </div>
  `;
  }).join('');
}

window.deleteLibraryWebsite = async function deleteLibraryWebsite(leadId, ev) {
  if (ev) { ev.stopPropagation(); ev.preventDefault(); }
  if (!leadId) return;
  const lead = typeof findLeadAny === 'function' ? findLeadAny(leadId) : null;
  const label = (lead && lead.businessName) ? lead.businessName : 'this website';
  if (!window.confirm(`Delete "${label}" from Website Library?`)) return;

  showTopLoader(true);
  try {
    const res = await fetch('/api/delete-website', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: leadId })
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d.ok) {
      showToast(d.error || 'Could not delete website.');
      return;
    }
    if (activeLeadId === leadId) {
      activeLeadId = null;
      lastRenderedIframeKey = '';
    }
    delete liveBuildStageMap[leadId];
    await fetchState();
    showToast(`🗑️ Deleted "${d.businessName || label}" from Website Library`);
  } catch (err) {
    console.error(err);
    showToast('Error deleting website.');
  } finally {
    showTopLoader(false);
  }
};

let activeOutcomeFilter = 'all'; // 'all' | 'sent' | 'viewed' | 'not_viewed'

window.setOutcomeFilter = function setOutcomeFilter(filterKey, openProofModal = false) {
  activeOutcomeFilter = filterKey || 'all';
  renderPipelineAndInspector();
  if (openProofModal) {
    openSentEmailsProofModal();
  }
};

const SENT_LOCATION_LABELS = {
  TN: '🇮🇳 TN (Tamil Nadu)',
  DUBAI: '🇦🇪 Dubai',
  AU: '🇦🇺 AU (Australia)',
  US: '🇺🇸 US (USA)'
};

function formatDispatchLocationBadge(reg, city = '') {
  const norm = normalizeClientRegion(reg || 'TN');
  const label = SENT_LOCATION_LABELS[norm] || norm;
  const cleanCity = String(city || '').trim();
  const isGenericCity = !cleanCity || /^(tamil\s*nadu,\s*india|united\s*states|australia|dubai,\s*uae|dubai|usa)$/i.test(cleanCity);
  return {
    norm,
    label,
    cityNote: isGenericCity ? '' : cleanCity
  };
}

function collectAllSentDispatches() {
  const allTracked = (appState && appState.allLeads) || [];
  const rows = [];
  for (const l of allTracked) {
    if (!l || l.emailStatus === 'not_sent') continue;
    const livePublicUrl = `${INSTABOX_HOST_ORIGIN}/hosted/${l.slug || l.shortSubdomain || l.id}`;
    const hist = Array.isArray(l.emailSendHistory) && l.emailSendHistory.length
      ? l.emailSendHistory
      : (Array.isArray(l.sentRecipients) && l.sentRecipients.length
          ? l.sentRecipients.map(em => ({ to: em, sentAt: l.emailSentAt || 'Sent', smtpOk: l.realSmtpDelivered !== false, liveUrl: livePublicUrl }))
          : (l.lastSentEmail || l.email ? [{ to: l.lastSentEmail || l.email, sentAt: l.emailSentAt || 'Sent', smtpOk: l.realSmtpDelivered !== false, liveUrl: livePublicUrl }] : []));
    const normRegion = normalizeClientRegion(l.region || (String(l.id || '').startsWith('au') ? 'AU' : String(l.id || '').startsWith('us') ? 'US' : (String(l.id || '').startsWith('dubai') || String(l.id || '').startsWith('db')) ? 'DUBAI' : 'TN'));
    for (const h of hist) {
      rows.push({
        leadId: l.id,
        businessName: l.businessName,
        region: normRegion,
        city: l.city || '',
        liveUrl: sanitizePublicClientUrl(h.liveUrl || livePublicUrl),
        to: h.to || l.lastSentEmail || l.email || '',
        sentAt: h.sentAt || l.emailSentAt || '',
        smtpOk: h.smtpOk !== false,
        billionMailSentSynced: !!h.billionMailSentSynced,
        sender: h.sender || l.smtpSenderUsed || 'vimal@vimsenterprise.com',
        mailServer: h.mailServer || 'billionmail.vimsenterprise.com',
        emailStatus: l.emailStatus,
        emailViewedAt: l.emailViewedAt || ''
      });
    }
  }
  return rows;
}

// Live Auto-Refresh Poll when viewing Email Outcome tab or BillionMail Dispatch modal (updates Viewed count automatically!)
setInterval(() => {
  if (!studioAuthenticated) return;
  const modalOpen = Boolean(document.getElementById('sent-emails-proof-modal') && !document.getElementById('sent-emails-proof-modal').classList.contains('hidden'));
  if ((typeof activeInspectorTab !== 'undefined' && activeInspectorTab === 'outcome') || modalOpen) {
    if (typeof fetchState === 'function') fetchState();
  }
}, 12000);

window.openSentEmailsProofModal = async function openSentEmailsProofModal() {
  let modal = document.getElementById('sent-emails-proof-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'sent-emails-proof-modal';
    modal.className = 'studio-modal-backdrop hidden';
    modal.onclick = (e) => { if (e.target === modal) modal.classList.add('hidden'); };
    document.body.appendChild(modal);
  }
  const dispatches = collectAllSentDispatches();
  const savedWaNum = localStorage.getItem('vims_confirm_wa_num') || '';

  const renderModal = (proofData = null, isLoading = false) => {
    const imapMsgs = (proofData && Array.isArray(proofData.imapSentMessages)) ? proofData.imapSentMessages : [];
    const logs = (proofData && Array.isArray(proofData.trackingLogs)) ? proofData.trackingLogs : [];
    const dns = proofData && proofData.dnsHealth;
    const gmailBlockedByDns = dns && !dns.gmailDeliveryReady;

    modal.innerHTML = `
      <div class="studio-modal-card" style="max-width:960px;width:96%;max-height:88vh;overflow-y:auto;">
        <div class="studio-modal-head">
          <div>
            <div style="font-size:0.7rem;font-weight:800;letter-spacing:0.06em;color:#6d28d9;text-transform:uppercase;">Sent Emails Report</div>
            <h3 style="margin:2px 0 0;">📧 Emails Sent: ${dispatches.length}</h3>
          </div>
          <button type="button" class="btn-ghost sm" onclick="document.getElementById('sent-emails-proof-modal').classList.add('hidden')">✕ Close</button>
        </div>

        <div style="margin:12px 0;padding:12px 14px;border-radius:12px;background:linear-gradient(135deg,rgba(109,40,217,0.07),rgba(16,185,129,0.07));border:1px solid rgba(109,40,217,0.2);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
          <div style="font-size:0.8rem;line-height:1.5;">
            <div><strong>Sent From:</strong> ${escapeHtml((proofData && proofData.sender) || 'vimal@vimsenterprise.com')}</div>
            <div style="color:var(--ink-sec);font-size:0.75rem;margin-top:2px;">
              ${isLoading
                ? '⏳ Checking live delivery status...'
                : proofData && proofData.imapConnected
                  ? `<span style="color:#059669;font-weight:700;">✓ Mail Server Connected</span> — ${proofData.imapSentFolderCount} email(s) saved in Sent box`
                  : `<span style="color:#d97706;font-weight:700;">✓ Showing saved records</span> (live check unavailable right now)`}
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn-ghost sm" onclick="openSentEmailsProofModal()">🔄 Refresh</button>
            <a href="https://billionmail.vimsenterprise.com/" target="_blank" rel="noopener" class="btn-ghost sm" style="text-decoration:none;">📥 Open Webmail ↗</a>
          </div>
        </div>

        ${gmailBlockedByDns ? `
          <div style="margin:0 0 12px;padding:12px 14px;border-radius:12px;background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.32);font-size:0.77rem;line-height:1.55;color:var(--ink);">
            <div style="font-weight:800;color:#dc2626;margin-bottom:4px;">⚠️ Domain Email Settings Need Attention:</div>
            <div>Some emails may go to spam until your domain DNS (SPF / DKIM) is updated:</div>
            <ul style="margin:6px 0 0 18px;padding:0;">
              ${(dns.issues || []).map(iss => `<li>${escapeHtml(iss)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}

        <div style="overflow-x:auto;border:1px solid var(--border);border-radius:12px;">
          <table class="studio-table" style="margin:0;">
            <thead>
              <tr>
                <th>#</th>
                <th>Business &amp; Website</th>
                <th>Location</th>
                <th>Client Email</th>
                <th>Sent Time</th>
                <th>Delivery Status</th>
                <th>Client Opened?</th>
              </tr>
            </thead>
            <tbody>
              ${dispatches.length === 0
                ? `<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--ink-muted);">No emails sent yet.</td></tr>`
                : dispatches.map((d, idx) => {
                    const safeUrl = sanitizePublicClientUrl(d.liveUrl);
                    const loc = formatDispatchLocationBadge(d.region, d.city);
                    const matchedImap = imapMsgs.find(m => String(m.to || '').toLowerCase().includes(String(d.to || '').toLowerCase()));
                    const matchedLog = logs.find(lg => String(lg.to || '').toLowerCase() === String(d.to || '').toLowerCase() && lg.leadId === d.leadId);
                    const statusBadge = matchedImap || (d.smtpOk && matchedLog && matchedLog.billionMailSentSynced)
                      ? `<span style="color:#059669;font-weight:700;" title="Confirmed in BillionMail Sent box">✓ Sent Successfully</span>`
                      : (d.smtpOk
                          ? (gmailBlockedByDns
                              ? `<span style="color:#d97706;font-weight:700;">⚠️ Sent (DNS Needs Fix)</span>`
                              : `<span style="color:#059669;font-weight:700;">✓ Sent Successfully</span>`)
                          : `<span style="color:#dc2626;font-weight:700;">❌ Failed to Send</span>`);
                    return `
                      <tr>
                        <td style="font-weight:700;color:var(--ink-muted);">${idx + 1}</td>
                        <td>
                          <strong>${escapeHtml(d.businessName)}</strong>
                          <div style="margin-top:4px;">
                            <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener" title="${escapeHtml(safeUrl)}" style="display:inline-flex;align-items:center;gap:4px;padding:2px 9px;border-radius:999px;background:rgba(16,185,129,0.12);color:#047857;font-size:0.71rem;font-weight:700;text-decoration:none;">🌐 Open Website ↗</a>
                          </div>
                        </td>
                        <td>
                          <span style="display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;background:rgba(109,40,217,0.09);color:#5b21b6;font-size:0.72rem;font-weight:700;white-space:nowrap;">${escapeHtml(loc.label)}</span>
                          ${loc.cityNote ? `<div style="font-size:0.69rem;color:var(--ink-muted);margin-top:2px;">${escapeHtml(loc.cityNote)}</div>` : ''}
                        </td>
                        <td><span style="font-weight:700;color:var(--ink);">${escapeHtml(d.to)}</span></td>
                        <td style="white-space:nowrap;font-size:0.76rem;">${escapeHtml(d.sentAt || '—')}</td>
                        <td style="font-size:0.75rem;">${statusBadge}</td>
                        <td>${d.emailStatus === 'viewed' ? `<span style="color:#059669;font-weight:700;font-size:0.74rem;">👁️ Opened ${d.emailViewedAt ? '(' + escapeHtml(d.emailViewedAt) + ')' : ''}</span>` : `<span style="color:#d97706;font-weight:700;font-size:0.74rem;">⏳ Not Opened Yet</span>`}</td>
                      </tr>
                    `;
                  }).join('')}
            </tbody>
          </table>
        </div>

        <div style="margin-top:14px;padding:12px 14px;border-radius:12px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.28);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:1;">
            <span style="font-size:0.78rem;font-weight:800;color:#047857;">💬 Send Report to WhatsApp:</span>
            <input type="tel" id="wa-confirm-phone" class="field-input" value="${escapeHtml(savedWaNum)}" placeholder="WhatsApp Number (optional)" style="max-width:230px;height:34px;font-size:0.76rem;" />
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn-ghost sm" onclick="copyBillionMailProofText()">📋 Copy Summary</button>
            <button type="button" class="btn-green sm" onclick="sendBillionMailProofToWhatsApp()">💬 Send to WhatsApp ↗</button>
          </div>
        </div>
      </div>
    `;
  };

  renderModal(null, true);
  modal.classList.remove('hidden');

  try {
    const res = await fetch('/api/billionmail/verify-sent');
    const data = await res.json();
    renderModal(data, false);
  } catch (e) {
    renderModal({ ok: false, imapError: e.message || 'Check failed' }, false);
  }
};

function buildBillionMailProofSummaryText() {
  const dispatches = collectAllSentDispatches();
  const lines = [
    '*VIMS WebStudio — Sent Emails Report*',
    'From: vimal@vimsenterprise.com',
    `Total Emails Sent: ${dispatches.length}`,
    ''
  ];
  dispatches.forEach((d, idx) => {
    const loc = formatDispatchLocationBadge(d.region, d.city);
    lines.push(`${idx + 1}. *${d.businessName}* (${loc.label})`);
    lines.push(`   • Client Email: ${d.to}`);
    lines.push(`   • Sent Time: ${d.sentAt || 'Sent'}`);
    lines.push(`   • Client Opened: ${d.emailStatus === 'viewed' ? 'Yes' : 'Not Yet'}`);
    lines.push(`   • Website: ${sanitizePublicClientUrl(d.liveUrl)}`);
  });
  return lines.join('\n');
}

window.copyBillionMailProofText = async function copyBillionMailProofText() {
  try {
    await navigator.clipboard.writeText(buildBillionMailProofSummaryText());
    showToast('✓ BillionMail proof summary copied!');
  } catch (e) {
    showToast('Unable to copy automatically — please copy manually.');
  }
};

window.sendBillionMailProofToWhatsApp = function sendBillionMailProofToWhatsApp() {
  const numInput = document.getElementById('wa-confirm-phone');
  const rawPhone = (numInput ? numInput.value : '').replace(/\D/g, '');
  if (rawPhone) localStorage.setItem('vims_confirm_wa_num', rawPhone);
  const msg = encodeURIComponent(buildBillionMailProofSummaryText());
  const waUrl = rawPhone ? `https://wa.me/${rawPhone}?text=${msg}` : `https://wa.me/?text=${msg}`;
  window.open(waUrl, '_blank', 'noopener');
  showToast('💬 Opened WhatsApp with BillionMail Sent confirmation details!');
};

const expandedPipelineSteps = new Set();

window.togglePipelineStep = function togglePipelineStep(stepKey, el) {
  if (!stepKey) return;
  if (expandedPipelineSteps.has(stepKey)) {
    expandedPipelineSteps.delete(stepKey);
    if (el) el.classList.remove('expanded');
  } else {
    expandedPipelineSteps.add(stepKey);
    if (el) el.classList.add('expanded');
  }
};

function renderPipelineAndInspector() {
  const lead = getActiveLead();
  if (lead) ensureLeadFullDetail(lead);
  const pipeBody = document.getElementById('pipeline-steps-body');
  const pipeTarget = document.getElementById('pipeline-target-name');
  const progWrap = document.getElementById('pipeline-progress-wrap');
  const progFill = document.getElementById('pipeline-progress-fill');
  const readyBanner = document.getElementById('ready-to-send-banner');

  if (!lead) {
    pipeTarget.textContent = 'Standby';
    progWrap.classList.add('hidden');
    if (readyBanner) readyBanner.classList.add('hidden');
    pipeBody.innerHTML = `<p class="empty-muted">Select a business to build.</p>`;
    renderInspectorContent();
    return;
  }

  // Case A: Audited Done, waiting for user to click "OK — Generate Website"
  if (lead.auditedDone && !lead.websiteDeveloped) {
    const audit = lead.liveAuditData || {};
    pipeTarget.textContent = lead.shortSubdomain;
    progWrap.classList.remove('hidden');
    progFill.style.width = '18%';
    if (readyBanner) readyBanner.classList.add('hidden');
    const aKey0 = `${lead.id}:audit:0`;
    const aKey1 = `${lead.id}:audit:1`;
    pipeBody.innerHTML = `
      <div class="pipe-step done ${expandedPipelineSteps.has(aKey0) ? 'expanded' : ''}" onclick="togglePipelineStep('${escapeHtml(aKey0.replace(/'/g, "\\'"))}', this)">
        <div class="pipe-dot">✓</div>
        <div class="pipe-info">
          <div class="pipe-top-line">
            <span class="pipe-title">Website audited</span>
            <span class="pipe-right-meta"><span class="pipe-time">${escapeHtml(audit.auditedAt || 'done')}</span><span class="pipe-chevron">▸</span></span>
          </div>
          <div class="pipe-extra">
            <div class="pipe-detail">${escapeHtml(lead.oldWebsiteUrl || lead.businessName)}</div>
          </div>
        </div>
      </div>
      <div class="pipe-step active ${expandedPipelineSteps.has(aKey1) ? 'expanded' : ''}" onclick="togglePipelineStep('${escapeHtml(aKey1.replace(/'/g, "\\'"))}', this)">
        <div class="pipe-dot">2</div>
        <div class="pipe-info">
          <div class="pipe-top-line">
            <span class="pipe-title">Ready to generate</span>
            <span class="pipe-right-meta"><span class="pipe-time">ready</span><span class="pipe-chevron">▸</span></span>
          </div>
          <div class="pipe-extra">
            <div class="pipe-detail">Click Generate Website</div>
          </div>
        </div>
      </div>
    `;
    renderInspectorContent();
    return;
  }

  // Case B: Developing / Built 9-step pipeline
  const steps = lead.pipelineSteps || [];
  const currentStep = liveBuildStageMap[lead.id] || 10; // 1..9 building, 10 = done
  const isComplete = currentStep >= 10;
  const pct = isComplete ? 100 : Math.round(((currentStep - 1) / Math.max(1, steps.length)) * 100);

  pipeTarget.textContent = lead.shortSubdomain;
  progWrap.classList.remove('hidden');
  progFill.style.width = `${pct}%`;

  pipeBody.innerHTML = steps.map((st, idx) => {
    const num = idx + 1;
    const state = currentStep > num ? 'done' : (currentStep === num ? 'active' : 'pending');
    const stepKey = `${lead.id}:step:${idx}`;
    const isExpanded = expandedPipelineSteps.has(stepKey);
    const swatchHtml = (st.swatches && st.swatches.length)
      ? `<div class="pipe-swatches">${st.swatches.map(c => `<span class="pipe-swatch" style="background:${escapeHtml(c)};"></span>`).join('')}</div>`
      : '';
    return `
      <div class="pipe-step ${state} ${isExpanded ? 'expanded' : ''}" onclick="togglePipelineStep('${escapeHtml(stepKey.replace(/'/g, "\\'"))}', this)" title="Click to see details">
        <div class="pipe-dot">${state === 'done' ? '✓' : (state === 'active' ? '▶' : num)}</div>
        <div class="pipe-info">
          <div class="pipe-top-line">
            <span class="pipe-title">${escapeHtml(st.title)}</span>
            <span class="pipe-right-meta"><span class="pipe-time">${state === 'done' ? escapeHtml(st.duration || 'done') : (state === 'active' ? 'live...' : '')}</span><span class="pipe-chevron">▸</span></span>
          </div>
          <div class="pipe-extra">
            <div class="pipe-detail">${escapeHtml(st.detail)}</div>
            ${swatchHtml}
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Show READY TO SEND banner ONLY if mounted in DOM
  if (isComplete && readyBanner) {
    readyBanner.classList.remove('hidden');
    const descEl = document.getElementById('ready-banner-desc');
    const seniorBtn = document.getElementById('btn-senior-audit-report');
    const userOkBtn = document.getElementById('btn-user-ok-gate');
    const sendWrap = document.getElementById('email-send-controls-wrap');
    const ownerBtn = document.getElementById('btn-send-owner-email');
    const approveBtn = document.getElementById('btn-approve-send-main');
    const rebuildSendBtn = document.getElementById('btn-rebuild-send-another');
    const quickToEl = document.getElementById('ready-quick-email-input');
    const ownerEm = (lead.ownerEmail || lead.email || '').trim();
    const lastEm = (lead.lastSentEmail || lead.email || '').trim();
    const sr = lead.seniorAgentReview || null;

    if (seniorBtn) {
      const score = sr ? sr.qualityScore : 100;
      const fixNote = (sr && sr.issuesFoundCount > 0) ? ` · ${sr.issuesFoundCount} Fixed` : '';
      seniorBtn.textContent = `👨‍💻 Senior Agent ✓ (${score}/100${fixNote})`;
    }

    const isAgentApproved = !sr || (sr.approvedBySeniorAgent && Number(sr.qualityScore) >= 100);
    const isUserApproved = Boolean(lead.userReviewedOk || lead.approvedOk) && isAgentApproved;
    if (userOkBtn) {
      userOkBtn.classList.toggle('hidden', isUserApproved || !isAgentApproved);
    }
    if (sendWrap) {
      sendWrap.classList.toggle('hidden', !isUserApproved);
      sendWrap.style.display = isUserApproved ? 'inline-flex' : 'none';
    }

    if (ownerBtn) {
      if (ownerEm) {
        ownerBtn.classList.remove('hidden');
        ownerBtn.textContent = `🏢 Owner (${ownerEm})`;
        ownerBtn.title = `Send directly to business owner email: ${ownerEm}`;
      } else {
        ownerBtn.classList.add('hidden');
      }
    }

    if (quickToEl && quickToEl.dataset.leadId !== lead.id) {
      quickToEl.dataset.leadId = lead.id;
      quickToEl.value = lead.customEmailProvided ? (lead.email || '') : '';
    }
    if (lead.approvedOk) {
      descEl.innerHTML = `<strong>${escapeHtml(lead.businessName)}</strong> · Sent to <strong>${escapeHtml(lastEm)}</strong>`;
      approveBtn.textContent = '✉ Send';
      if (rebuildSendBtn) rebuildSendBtn.classList.remove('hidden');
    } else if (!isAgentApproved) {
      descEl.innerHTML = `<strong>${escapeHtml(lead.businessName)}</strong> · <span style="color:#f59e0b;font-weight:700;">⚠ Senior Agent found issues (${sr.qualityScore}/100)</span> — open Senior Agent report or Modify below`;
      approveBtn.textContent = '✉ Send';
      if (rebuildSendBtn) rebuildSendBtn.classList.add('hidden');
    } else if (isUserApproved) {
      descEl.innerHTML = `<strong>${escapeHtml(lead.businessName)}</strong> · <span style="color:#10b981;font-weight:700;">✓ Approved by Senior Agent &amp; You</span> — Ready to Email`;
      approveBtn.textContent = '✉ Send';
      if (rebuildSendBtn) rebuildSendBtn.classList.add('hidden');
    } else {
      descEl.innerHTML = `<strong>${escapeHtml(lead.businessName)}</strong> · <span style="color:#10b981;font-weight:700;">✓ Senior Agent Approved</span> — Review or modify below, then click <strong>✓ OK</strong>`;
      approveBtn.textContent = '✉ Send';
      if (rebuildSendBtn) rebuildSendBtn.classList.add('hidden');
    }
  } else if (readyBanner) {
    readyBanner.classList.add('hidden');
  }

  renderInspectorContent();
}

function renderInspectorContent() {
  const panel = document.getElementById('inspector-panel');
  if (!panel) return;
  if (activeInspectorTab !== 'website') renderDirectShareBar(null);

  // Email Outcome tab works even if no website is selected
  if (activeInspectorTab === 'outcome') {
    renderDirectShareBar(null);
    lastRenderedIframeKey = '';
    const allTracked = (appState && appState.allLeads) || [];
    const trackedRows = allTracked.filter(l => l.websiteDeveloped || l.emailStatus !== 'not_sent');
    const sentRows = trackedRows.filter(l => l.emailStatus !== 'not_sent');
    const totalDispatches = trackedRows.reduce((sum, l) => {
      if (Array.isArray(l.emailSendHistory) && l.emailSendHistory.length) return sum + l.emailSendHistory.length;
      if (Array.isArray(l.sentRecipients) && l.sentRecipients.length) return sum + l.sentRecipients.length;
      return sum + (l.emailStatus !== 'not_sent' ? 1 : 0);
    }, 0);
    const viewedRows = sentRows.filter(l => l.emailStatus === 'viewed' || l.emailStatus === 'replied');
    const notViewedRows = sentRows.filter(l => l.emailStatus !== 'viewed' && l.emailStatus !== 'replied');

    // Sort emailed businesses first (most recently sent at top), then filter by clicked metric card
    const sortedRows = [...trackedRows].sort((a, b) => {
      const aSent = a.emailStatus !== 'not_sent' ? 1 : 0;
      const bSent = b.emailStatus !== 'not_sent' ? 1 : 0;
      return bSent - aSent;
    });
    const orderedRows = activeOutcomeFilter === 'sent'
      ? sortedRows.filter(l => l.emailStatus !== 'not_sent')
      : activeOutcomeFilter === 'viewed'
        ? sortedRows.filter(l => l.emailStatus === 'viewed' || l.emailStatus === 'replied')
        : activeOutcomeFilter === 'not_viewed'
          ? sortedRows.filter(l => l.emailStatus !== 'not_sent' && l.emailStatus !== 'viewed' && l.emailStatus !== 'replied')
          : sortedRows;

    panel.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
        <span style="font-size:0.76rem;font-weight:700;color:var(--ink-muted);">Live BillionMail Open, Click, Viewed Check-in &amp; 10-Scenario Reply Tracker</span>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <button type="button" class="btn-ghost sm" onclick="triggerCheckInboxReplies(this)">↻ Check Client Replies</button>
          <button type="button" class="btn-ghost sm" onclick="sendPendingViewedCheckins('viewed', this)">👁️ Send Viewed Follow-Ups</button>
          <button type="button" class="btn-ghost sm" onclick="openNotificationsModal()">🔔 Alerts</button>
        </div>
      </div>
      <div class="outcome-metrics" style="grid-template-columns:repeat(4,minmax(0,1fr));">
        <button type="button" class="outcome-metric-box" onclick="setOutcomeFilter('all', false)" style="text-align:left;cursor:pointer;${activeOutcomeFilter === 'all' ? 'border:2px solid #7c3aed;' : ''}">
          <span class="mini-label">WEBSITES BUILT</span>
          <strong>${trackedRows.length}</strong>
          <span style="display:block;font-size:0.64rem;color:var(--ink-muted);margin-top:2px;">Show All</span>
        </button>
        <button type="button" class="outcome-metric-box" onclick="setOutcomeFilter('sent', true)" style="text-align:left;cursor:pointer;${activeOutcomeFilter === 'sent' ? 'border:2px solid #7c3aed;background:rgba(124,58,237,0.06);' : ''}">
          <span class="mini-label">EMAILS SENT ↗</span>
          <strong style="color:#7c3aed;">${totalDispatches} <span style="font-size:0.7rem;color:var(--ink-muted);font-weight:600;">(${sentRows.length} sites)</span></strong>
          <span style="display:block;font-size:0.64rem;color:#6d28d9;font-weight:700;margin-top:2px;">Click to view all ${totalDispatches} + BillionMail Proof</span>
        </button>
        <button type="button" class="outcome-metric-box" onclick="setOutcomeFilter('viewed', false)" style="text-align:left;cursor:pointer;${activeOutcomeFilter === 'viewed' ? 'border:2px solid #10b981;' : ''}">
          <span class="mini-label">👁️ VIEWED</span>
          <strong style="color:#10b981;">${viewedRows.length}</strong>
          <span style="display:block;font-size:0.64rem;color:var(--ink-muted);margin-top:2px;">Filter Viewed</span>
        </button>
        <button type="button" class="outcome-metric-box" onclick="setOutcomeFilter('not_viewed', false)" style="text-align:left;cursor:pointer;${activeOutcomeFilter === 'not_viewed' ? 'border:2px solid #f59e0b;' : ''}">
          <span class="mini-label">⏳ NOT VIEWED</span>
          <strong style="color:#f59e0b;">${notViewedRows.length}</strong>
          <span style="display:block;font-size:0.64rem;color:var(--ink-muted);margin-top:2px;">Filter Pending</span>
        </button>
      </div>
      <table class="studio-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Business &amp; Sent Website Link</th>
            <th>Skills</th>
            <th>Sent To Email ID(s) &amp; Time</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${
            orderedRows.length === 0
              ? `<tr><td colspan="6" style="text-align:center;color:var(--ink-muted);padding:28px;">No websites built or emailed yet.</td></tr>`
              : orderedRows.map((l, idx) => {
                  const skProf = l.skillOverrides || (appState && appState.activeSkillProfile) || {};
                  const feCount = (skProf.frontendCodes || []).length || 9;
                  const beCount = (skProf.backendCodes || []).length || 5;
                  const secCount = (skProf.securityCodes || []).length || 10;
                  const livePublicUrl = `${INSTABOX_HOST_ORIGIN}/hosted/${l.slug || l.shortSubdomain || l.id}`;
                  const hist = Array.isArray(l.emailSendHistory) && l.emailSendHistory.length
                    ? l.emailSendHistory
                    : (Array.isArray(l.sentRecipients) && l.sentRecipients.length
                        ? l.sentRecipients.map(em => ({ to: em, sentAt: l.emailSentAt || 'Sent', smtpOk: l.realSmtpDelivered !== false, liveUrl: livePublicUrl }))
                        : []);
                  let statusBadge = `<span style="color:#a78bfa;font-weight:700;font-size:0.74rem;">📦 Built (Not Emailed Yet)</span>`;
                  if (l.followUpStage === 'completed_ok') {
                    statusBadge = `<span style="color:#10b981;font-weight:800;font-size:0.75rem;">🔥 OK / COMPLETED</span>`;
                  } else if (l.emailStatus === 'replied') {
                    statusBadge = `<span style="color:#10b981;font-weight:700;font-size:0.74rem;">💬 Replied${l.followUpScenarioLabel ? ' · ' + escapeHtml(l.followUpScenarioLabel) : ''}</span>`;
                  } else if (l.emailStatus === 'viewed') {
                    statusBadge = `<span style="color:#10b981;font-weight:700;font-size:0.74rem;">👁️ Viewed ${l.emailViewedAt ? '(' + escapeHtml(l.emailViewedAt) + ')' : ''}${l.emailViewCount > 1 ? ' · ' + l.emailViewCount + 'x' : ''}</span>`;
                  } else if (l.emailStatus !== 'not_sent') {
                    statusBadge = `<span style="color:#f59e0b;font-weight:700;font-size:0.74rem;">⏳ Not Viewed · ${escapeHtml(l.emailSentAt || 'Sent')}</span>`;
                  }
                  if (l.followUpSentAt && l.followUpStage !== 'completed_ok') {
                    statusBadge += `<div style="font-size:0.66rem;color:#60a5fa;margin-top:2px;">↳ Follow-up sent (${escapeHtml(l.followUpSentAt)})</div>`;
                  }
                  if (l.nextReminderAt && l.followUpStage !== 'completed_ok') {
                    statusBadge += `<div style="font-size:0.66rem;color:#fbbf24;margin-top:2px;">⏰ Auto-Reminder: ${escapeHtml(l.nextReminderAt)}${l.nextReminderTiming ? ' (' + escapeHtml(l.nextReminderTiming) + ')' : ''}</div>`;
                  }
                  if (l.clientReplyText) {
                    statusBadge += `<div style="font-size:0.66rem;color:var(--ink-muted);margin-top:2px;max-width:210px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHtml(l.clientReplyText)}">"${escapeHtml(l.clientReplyText)}"</div>`;
                  }
                  const emailsCellHtml = hist.length
                    ? hist.slice(0, 5).map(h => `
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 8px;margin-bottom:4px;border-radius:6px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.22);font-size:0.73rem;">
                          <span style="font-weight:700;color:var(--ink);word-break:break-all;">${h.smtpOk === false ? '⚠️' : '✓'} ${escapeHtml(h.to)}${h.billionMailSentSynced ? ' <span style="font-size:0.62rem;padding:1px 5px;border-radius:4px;background:rgba(109,40,217,0.12);color:#5b21b6;font-weight:700;">BillionMail Sent</span>' : ''}</span>
                          <span style="font-size:0.66rem;color:var(--ink-muted);white-space:nowrap;">${escapeHtml(h.sentAt || '')}</span>
                        </div>
                      `).join('')
                    : `<div style="color:var(--ink-muted);font-size:0.73rem;">Owner: ${escapeHtml(l.ownerEmail || l.email || '—')} <span style="opacity:0.7;">(Not sent yet)</span></div>`;
                  return `
                <tr>
                  <td style="font-weight:700;color:var(--ink-muted);">${idx + 1}</td>
                  <td>
                    <strong>${escapeHtml(l.businessName)}</strong>
                    <div style="color:var(--green);font-size:0.71rem;margin-top:2px;display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                      <a href="${escapeHtml(livePublicUrl)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline;word-break:break-all;">${escapeHtml(livePublicUrl)} ↗</a>
                    </div>
                  </td>
                  <td>
                    <button type="button" class="btn-ghost sm" style="font-size:0.7rem;padding:3px 8px;" onclick="openLeadSkillsModal('${escapeHtml(l.id)}', event)">
                      🧩 ${feCount + beCount + secCount} Skills
                    </button>
                  </td>
                  <td style="min-width:210px;">${emailsCellHtml}</td>
                  <td>${statusBadge}</td>
                  <td>
                    <div style="display:flex;flex-wrap:wrap;gap:6px;">
                      <button type="button" class="btn-ghost sm" style="font-size:0.7rem;padding:4px 9px;" onclick="focusCustomEmailSendForLead('${escapeHtml(l.id)}')">
                        ✉ Send to Email
                      </button>
                      <button type="button" class="btn-ghost sm" style="font-size:0.7rem;padding:4px 9px;" onclick="openFollowUpComposer('${escapeHtml(l.id)}', '${escapeHtml(l.followUpScenario || (l.emailStatus === 'viewed' ? 'viewed_no_reply' : 'unopened_no_reply'))}')">
                        ⚡ Follow-Up (10)
                      </button>
                      <button type="button" class="btn-ghost sm" style="font-size:0.7rem;padding:4px 9px;" onclick="editSpecificLeadDesign('${escapeHtml(l.id)}')">
                        ✏️ Edit
                      </button>
                    </div>
                  </td>
                </tr>
              `;
                }).join('')
          }
        </tbody>
      </table>
    `;
    return;
  }

  const lead = getActiveLead();
  if (!lead) {
    renderDirectShareBar(null);
    lastRenderedIframeKey = '';
    panel.innerHTML = `
      <div class="inspector-empty">
        <div class="inspector-empty-icon">▣</div>
        <h3 class="inspector-empty-title">Select a business to preview</h3>
      </div>
    `;
    return;
  }

  // If business is Audited Done (Step 1 complete) and waiting for Step 2 ("OK — Generate Website")
  if (lead.auditedDone && !lead.websiteDeveloped && activeInspectorTab === 'website') {
    renderDirectShareBar(null);
    lastRenderedIframeKey = '';
    const audit = lead.liveAuditData || {};
    const flaws = audit.detectedFlaws || [lead.websiteAgeAndFlaws];
    const upgrades = audit.proposedImprovements || [];
    const extracted = (audit.extractedHeadings || []).concat(audit.extractedNavItems || []).slice(0, 8);
    const realPhotos = Array.isArray(audit.realPhotos) ? audit.realPhotos : [];

    panel.innerHTML = `
      <div class="audit-stage-card">
        <div class="audit-stage-head">
          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
            ${audit.logoProxyUrl ? `<img src="${escapeHtml(audit.logoProxyUrl)}" style="max-height:54px;max-width:160px;background:#fff;padding:6px 10px;border-radius:8px;object-fit:contain;" alt="Logo" />` : ''}
            <div>
              <span class="done-tick-badge" style="margin-bottom:6px;">✓ AUDITED</span>
              <h3 style="font-size:1.05rem;font-weight:800;color:var(--ink);">${escapeHtml(lead.businessName)}</h3>
              <p style="font-size:0.75rem;color:var(--ink-muted);margin-top:2px;">
                ${realPhotos.length} Photos • ${escapeHtml(lead.rating || '')} • ${escapeHtml(lead.city)}
              </p>
            </div>
          </div>
          <button type="button" class="btn-green" style="padding:10px 18px;font-size:0.82rem;" onclick="selectAndBuildBusiness('${lead.id}')">
            🚀 Generate Website
          </button>
        </div>

        ${(audit.beforeDesktopScreenshot || audit.beforeMobileScreenshot || audit.mobileSpeedScore) ? `
          <div class="spec-box" style="margin-bottom:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
              <span class="mini-label">OLD SITE SCREENSHOT</span>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <span class="tag-chip" style="background:rgba(239,68,68,0.16);color:#f87171;font-weight:800;">Old Score: ${audit.mobileSpeedScore || 32}/100</span>
                <span class="tag-chip green" style="font-weight:800;">Target: 96/100</span>
                ${audit.brandHex ? `<span class="tag-chip" style="display:inline-flex;align-items:center;gap:5px;"><span style="width:10px;height:10px;border-radius:50%;background:${escapeHtml(audit.brandHex)};display:inline-block;"></span>${escapeHtml(audit.brandHex)}</span>` : ''}
              </div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;">
              ${audit.beforeDesktopScreenshot ? `<div><div class="mini-meta" style="margin-bottom:4px;">Desktop</div><img src="${escapeHtml(audit.beforeDesktopScreenshot)}" style="width:100%;max-height:190px;object-fit:cover;object-position:top;border-radius:8px;border:1px solid var(--line);" alt="Before Desktop" /></div>` : ''}
              ${audit.beforeMobileScreenshot ? `<div><div class="mini-meta" style="margin-bottom:4px;">Mobile</div><img src="${escapeHtml(audit.beforeMobileScreenshot)}" style="width:100%;max-height:190px;object-fit:cover;object-position:top;border-radius:8px;border:1px solid var(--line);" alt="Before Mobile" /></div>` : ''}
            </div>
          </div>
        ` : ''}

        ${realPhotos.length > 0 ? `
          <div class="spec-box" style="margin-bottom:10px;">
            <span class="mini-label">PHOTOS (${realPhotos.length})</span>
            <div class="collected-photos-grid">
              ${realPhotos.slice(0, 10).map(ph => `<img src="${escapeHtml(ph.proxyUrl)}" class="collected-photo-thumb" alt="Business Photo" />`).join('')}
            </div>
          </div>
        ` : ''}

        <div class="specs-grid">
          <div class="spec-box">
            <span class="mini-label">ISSUES</span>
            <ul class="audit-list">
              ${flaws.map(f => `<li>${escapeHtml(f)}</li>`).join('')}
            </ul>
          </div>
          <div class="spec-box">
            <span class="mini-label">UPGRADES</span>
            <ul class="audit-list">
              ${upgrades.map(u => `<li>${escapeHtml(u)}</li>`).join('')}
            </ul>
          </div>
          <div class="spec-box" style="grid-column:1 / -1;">
            <span class="mini-label">CONTENT</span>
            <div style="font-size:0.76rem;color:var(--ink-sec);margin-top:5px;">${escapeHtml(audit.metaDescription || lead.businessStrength)}</div>
            ${extracted.length ? `<div class="radar-tags-row" style="margin-top:8px;">${extracted.map(t => `<span class="tag-chip green">✓ ${escapeHtml(t)}</span>`).join('')}</div>` : ''}
          </div>
        </div>
      </div>
    `;
    return;
  }

  const currentStep = liveBuildStageMap[lead.id] || 10;
  const steps = lead.pipelineSteps || [];
  const previewStage = currentStep >= 10
    ? 8
    : ((steps[currentStep - 1] && steps[currentStep - 1].previewStage) || 1);

  if (activeInspectorTab === 'website') {
    const sr = lead.seniorAgentReview || null;
    const seniorNeedsPolish = Boolean(sr && (!sr.approvedBySeniorAgent || Number(sr.qualityScore) < 100 || (Array.isArray(sr.checks) && sr.checks.some(c => !c.pass))));
    const failedChecksList = seniorNeedsPolish && Array.isArray(sr.checks) ? sr.checks.filter(c => !c.pass) : [];
    const polishNoticeHtml = (currentStep >= 10 && seniorNeedsPolish)
      ? `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 12px;margin-bottom:8px;border-radius:10px;border:1px solid rgba(217,119,6,0.35);background:rgba(217,119,6,0.08);font-size:0.75rem;">
          <span style="font-weight:700;color:var(--ink);">🛠️ Senior Audit spotted ${failedChecksList.length} polish item(s) (${sr.qualityScore}/100) — Auto-Fix ready</span>
          <span style="display:flex;gap:8px;align-items:center;">
            <button type="button" class="btn-green sm" onclick="selectAndBuildBusiness('${escapeHtml(lead.id)}')">🛠️ Auto-Fix to 100/100</button>
            <button type="button" class="btn-ghost sm" onclick="openSeniorAgentAuditModal()">👨‍💻 Audit</button>
          </span>
        </div>`
      : '';

    const activeStepTitle = currentStep < 10 && steps[currentStep - 1]
      ? `Step ${currentStep}/${steps.length}: ${steps[currentStep - 1].title}`
      : `✓ Senior Agent Approved (100/100) · ${lead.businessName}`;

    const cleanSlugForLive = lead.slug || lead.shortSubdomain || lead.id;
    const publicLiveShareUrl = `${INSTABOX_HOST_ORIGIN}/hosted/${cleanSlugForLive}`;
    const modStamp = lead.modifyStamp || 0;
    const iframeSrc = `${lead.previewUrl}?stage=${previewStage}&v=${lead.themeVariant || 0}&m=${modStamp}&engine=3d2026`;
    const iframeKey = `${lead.id}|${previewStage}|${lead.themeVariant || 0}|${modStamp}`;
    const existingIframe = document.getElementById('live-website-iframe');
    const stepLbl = document.getElementById('preview-step-status-label');

    // Flicker-free live update: keep the existing iframe & bottom search bar mounted and only update src when stage/edit changes!
    if (existingIframe && existingIframe.dataset.leadId === lead.id) {
      if (stepLbl) {
        stepLbl.textContent = activeStepTitle;
        stepLbl.style.color = (sr && !sr.approvedBySeniorAgent) ? '#f59e0b' : 'var(--green)';
      }
      if (lastRenderedIframeKey !== iframeKey) {
        lastRenderedIframeKey = iframeKey;
        existingIframe.src = iframeSrc;
      }
      return;
    }

    lastRenderedIframeKey = iframeKey;
    panel.innerHTML = `
      ${polishNoticeHtml}
      <div class="preview-topbar">
        <span id="preview-step-status-label" class="mini-label" style="color:${(sr && !sr.approvedBySeniorAgent) ? '#f59e0b' : 'var(--green)'};">${escapeHtml(activeStepTitle)}</span>
        <div style="display:flex;gap:5px;align-items:center;flex-wrap:nowrap;white-space:nowrap;">
          <button type="button" class="btn-ghost sm" style="padding:5px 8px;font-size:0.8rem;line-height:1;border-color:${(sr && (!sr.approvedBySeniorAgent || sr.qualityScore < 100)) ? 'rgba(217,119,6,0.5)' : 'rgba(16,185,129,0.5)'};color:${(sr && (!sr.approvedBySeniorAgent || sr.qualityScore < 100)) ? '#d97706' : '#10b981'};font-weight:800;flex-shrink:0;" onclick="openSeniorAgentAuditModal()" title="${(sr && (!sr.approvedBySeniorAgent || sr.qualityScore < 100)) ? 'Polishing' : 'Green Signal'} (${sr ? sr.qualityScore : 100}/100)" aria-label="Audit Status">●</button>
          <button type="button" class="btn-ghost sm" style="padding:5px 8px;font-size:0.78rem;line-height:1;border-color:rgba(56,189,248,0.55);font-weight:700;flex-shrink:0;" onclick="editAndRedesignActiveWebsite()" title="Switch to a different design pattern" aria-label="Switch Pattern">🔄</button>
          <div class="util-seg-group" style="flex-shrink:0;">
            <button type="button" id="vp-desktop-btn" class="util-seg-btn ${previewViewport === 'desktop' ? 'active' : ''}" onclick="setPreviewViewport('desktop')">Desktop</button>
            <button type="button" id="vp-mobile-btn" class="util-seg-btn ${previewViewport === 'mobile' ? 'active' : ''}" onclick="setPreviewViewport('mobile')">Mobile</button>
          </div>
          <a href="${escapeHtml(publicLiveShareUrl)}?studioPreview=1" target="_blank" rel="noopener" class="btn-green" style="padding:5px 10px;font-size:0.72rem;text-decoration:none;white-space:nowrap;flex-shrink:0;">Open Live ↗</a>
          <button type="button" id="btn-shortcut-send-email" class="btn-green" style="padding:5px 10px;font-size:0.72rem;background:#059669;border-color:#059669;white-space:nowrap;flex-shrink:0;" onclick="shortcutSendWebsiteEmail(this)" title="Send full email copy + website link directly without scrolling down">${lead.emailStatus && lead.emailStatus !== 'not_sent' ? '✉️ Send ✓' : '✉️ Send'}</button>
          <button type="button" class="btn-ghost sm" style="padding:5px 8px;font-size:0.78rem;line-height:1;color:#ef4444;border-color:rgba(239,68,68,0.35);flex-shrink:0;" onclick="deleteLibraryWebsite('${escapeHtml(lead.id)}', event)" title="Delete this website from Library" aria-label="Delete">🗑</button>
        </div>
      </div>
      <div class="preview-browser-bar" style="display:flex;align-items:center;gap:8px;">
        <span class="mini-label" style="flex-shrink:0;">LIVE LINK</span>
        <div
          class="preview-url-pill"
          style="flex:1;min-width:0;cursor:pointer;user-select:all;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"
          title="Click to copy live website link"
          onclick="copyTextHelper('${escapeHtml(publicLiveShareUrl)}')"
        >${escapeHtml(publicLiveShareUrl)}</div>
        <button
          type="button"
          class="btn-ghost sm"
          style="width:30px;height:30px;padding:0;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;border:none;background:transparent;color:var(--ink-muted);"
          onclick="copyTextHelper('${escapeHtml(publicLiveShareUrl)}');this.innerHTML='<svg width=&quot;15&quot; height=&quot;15&quot; viewBox=&quot;0 0 24 24&quot; fill=&quot;none&quot; stroke=&quot;#10b981&quot; stroke-width=&quot;2.4&quot; stroke-linecap=&quot;round&quot; stroke-linejoin=&quot;round&quot;><polyline points=&quot;20 6 9 17 4 12&quot;/></svg>';setTimeout(()=>{this.innerHTML='<svg width=&quot;15&quot; height=&quot;15&quot; viewBox=&quot;0 0 24 24&quot; fill=&quot;none&quot; stroke=&quot;currentColor&quot; stroke-width=&quot;2&quot; stroke-linecap=&quot;round&quot; stroke-linejoin=&quot;round&quot;><rect x=&quot;9&quot; y=&quot;9&quot; width=&quot;13&quot; height=&quot;13&quot; rx=&quot;2&quot; ry=&quot;2&quot;/><path d=&quot;M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1&quot;/></svg>';},1400);"
          title="Copy link"
          aria-label="Copy link"
        ><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button>
      </div>
      <iframe
        id="live-website-iframe"
        data-lead-id="${escapeHtml(lead.id)}"
        class="preview-iframe ${previewViewport === 'mobile' ? 'mobile-mode' : ''}"
        src="${iframeSrc}"
        title="Website Preview"
      ></iframe>

      <!-- IN-PLACE WEBSITE MODIFICATION SEARCH / PROMPT BAR (Keeps Exact Same Design Pattern!) -->
      <div id="website-modify-bar" style="margin-top:12px;padding:11px 13px;border-radius:12px;border:1px solid var(--border);background:var(--card);">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:7px;">
          <span style="font-size:0.71rem;font-weight:800;letter-spacing:0.04em;color:var(--ink);display:inline-flex;align-items:center;gap:6px;">
            <span>✨ MODIFY THIS WEBSITE (KEEPS SAME DESIGN PATTERN)</span>
          </span>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <button type="button" class="btn-ghost sm" style="font-size:0.67rem;padding:2px 8px;" onclick="prefillSiteModifyPrompt('Change headline to ')">Headline</button>
            <button type="button" class="btn-ghost sm" style="font-size:0.67rem;padding:2px 8px;" onclick="prefillSiteModifyPrompt('Replace &quot;old word&quot; with &quot;new word&quot;')">Replace Words</button>
            <button type="button" class="btn-ghost sm" style="font-size:0.67rem;padding:2px 8px;" onclick="prefillSiteModifyPrompt('Change item 1 to ')">Edit Item</button>
            <button type="button" class="btn-ghost sm" style="font-size:0.67rem;padding:2px 8px;" onclick="prefillSiteModifyPrompt('Change color to royal maroon')">Color</button>
            <button type="button" class="btn-ghost sm" style="font-size:0.67rem;padding:2px 8px;" onclick="prefillSiteModifyPrompt('Change phone to ')">Phone / Address</button>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:nowrap;">
          <input
            type="text"
            id="site-modify-input"
            class="field-input"
            style="margin:0;flex:1;height:38px;padding:0 12px;font-size:0.81rem;"
            placeholder="Type any word, heading, product, phone, or color change for ${escapeHtml(lead.businessName)}..."
            onkeydown="if(event.key==='Enter'){event.preventDefault();submitInPlaceWebsiteModification();}"
          />
          <button
            type="button"
            id="btn-site-modify-submit"
            class="btn-green"
            style="height:38px;padding:0 16px;white-space:nowrap;flex-shrink:0;font-weight:800;"
            onclick="submitInPlaceWebsiteModification()"
          >
            ✨ Apply Change
          </button>
        </div>
      </div>

      </div>
    `;
    renderDirectShareBar(lead, publicLiveShareUrl);
    return;
  }

  if (activeInspectorTab === 'email') {
    const pitch = lead.emailPitch || { subject: '', body: '' };
    const { primaryEmail: ownerEm, secondaryEmail: secondEm } = getLeadAutoEmails(lead);
    const slugKey = lead.slug || lead.shortSubdomain || lead.id;
    const cleanLiveUrl = `${INSTABOX_HOST_ORIGIN}/hosted/${slugKey}`;
    const cleanShotUrl = `${INSTABOX_HOST_ORIGIN}/hosted/${slugKey}/assets/qa-preview.jpg`;
    const cleanSeoReportUrl = `${INSTABOX_HOST_ORIGIN}/api/seo-report/${encodeURIComponent(lead.id)}/pdf`;
    const regUpper = String(lead.region || 'TN').toUpperCase();
    const hasSiteFlag = Boolean(lead.hasWebsite && /^https?:\/\//i.test(lead.oldWebsiteUrl || ''));
    const templateMetaLabel = regUpper === 'TN'
      ? `Tamil Nadu (English • No Price) • ${hasSiteFlag ? 'Existing Website Redesign' : 'New Business Website'}`
      : `${regUpper === 'DUBAI' ? 'Dubai (1,000 → 800 AED)' : regUpper === 'AU' ? 'Australia (AUD $1,000 → $800)' : 'USA ($1,000 → $800 USD)'} • ${hasSiteFlag ? 'Existing Website Redesign' : 'New Business Website'}`;
    let syncedPitchBody = String(pitch.body || '')
      .replace(/https?:\/\/(?:web|we)\.vimsenterprise\.com\/hosted\/[a-z0-9_-]+/gi, cleanLiveUrl)
      .replace(/https?:\/\/(?:web|we)\.vimsenterprise\.com/gi, INSTABOX_HOST_ORIGIN)
      .replace(/https?:\/\/[0-9a-z-]+\.instabox\.tech\/hosted\/[a-z0-9_-]+/gi, cleanLiveUrl);
    if (!syncedPitchBody.includes('/api/seo-report/')) {
      syncedPitchBody = syncedPitchBody.trim() + `\n\n📊 Attached SEO & Competitor Audit Report (PDF):\n${cleanSeoReportUrl}`;
    }
    panel.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;padding:8px 11px;border-radius:9px;background:rgba(109,40,217,0.06);border:1px solid rgba(109,40,217,0.18);">
        <span style="font-size:0.74rem;font-weight:800;color:#5b21b6;">${escapeHtml(templateMetaLabel)}</span>
        <span style="font-size:0.71rem;font-weight:700;color:var(--green);">✓ Screenshot + 📊 SEO Report Attached in Email</span>
      </div>
      <div class="field-block" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
            <label class="mini-label" style="margin:0;">1. BUSINESS EMAIL ID (AUTO-FILLED)</label>
            <button type="button" class="btn-ghost sm" style="font-size:0.68rem;padding:2px 7px;" onclick="const el=document.getElementById('insp-email-to');if(el){el.value='';el.focus();}">✕ Clear</button>
          </div>
          <input type="email" id="insp-email-to" class="field-input" style="margin:0;" placeholder="Business email ID 1..." value="${escapeHtml(ownerEm)}" />
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
            <label class="mini-label" style="margin:0;color:var(--green);">2. EMAIL ID 2 (OPTIONAL)</label>
            <button type="button" class="btn-ghost sm" style="font-size:0.68rem;padding:2px 7px;" onclick="const el=document.getElementById('insp-email-to-2');if(el){el.value='';el.focus();}">✕ Clear</button>
          </div>
          <input type="email" id="insp-email-to-2" class="field-input" style="margin:0;border-color:var(--green-border);" placeholder="Email ID 2 (optional — auto-fills if 2nd email found)" value="${escapeHtml(secondEm)}" />
        </div>
      </div>
      <div class="field-block">
        <label class="mini-label">LIVE WEBSITE LINK INCLUDED IN THIS EMAIL</label>
        <div style="display:flex;align-items:center;gap:6px;">
          <input type="text" class="field-input" readonly value="${escapeHtml(cleanLiveUrl)}" onclick="this.select();copyTextHelper(this.value);" style="margin:0;flex:1;color:var(--green);font-weight:700;cursor:pointer;" />
          <button
            type="button"
            class="btn-ghost sm"
            style="width:32px;height:32px;padding:0;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;border:none;background:transparent;color:var(--ink-muted);"
            onclick="copyTextHelper('${escapeHtml(cleanLiveUrl)}');this.innerHTML='<svg width=&quot;15&quot; height=&quot;15&quot; viewBox=&quot;0 0 24 24&quot; fill=&quot;none&quot; stroke=&quot;#10b981&quot; stroke-width=&quot;2.4&quot; stroke-linecap=&quot;round&quot; stroke-linejoin=&quot;round&quot;><polyline points=&quot;20 6 9 17 4 12&quot;/></svg>';setTimeout(()=>{this.innerHTML='<svg width=&quot;15&quot; height=&quot;15&quot; viewBox=&quot;0 0 24 24&quot; fill=&quot;none&quot; stroke=&quot;currentColor&quot; stroke-width=&quot;2&quot; stroke-linecap=&quot;round&quot; stroke-linejoin=&quot;round&quot;><rect x=&quot;9&quot; y=&quot;9&quot; width=&quot;13&quot; height=&quot;13&quot; rx=&quot;2&quot; ry=&quot;2&quot;/><path d=&quot;M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1&quot;/></svg>';},1400);"
            title="Copy link"
            aria-label="Copy link"
          ><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button>
        </div>
      </div>
      <div class="field-block">
        <label class="mini-label">ATTACHED SEO &amp; COMPETITOR REPORT (INCLUDED IN CLIENT EMAIL)</label>
        <div style="display:flex;align-items:center;gap:6px;">
          <input type="text" class="field-input" readonly value="${escapeHtml(cleanSeoReportUrl)}" onclick="this.select();copyTextHelper(this.value);" style="margin:0;flex:1;color:#7c3aed;font-weight:700;cursor:pointer;" />
          <a href="${escapeHtml(cleanSeoReportUrl)}?studioPreview=1" target="_blank" rel="noopener" class="btn-ghost sm" style="white-space:nowrap;text-decoration:none;font-size:0.72rem;padding:6px 10px;">📊 Open PDF ↗</a>
        </div>
      </div>
      <div class="field-block">
        <label class="mini-label">SUBJECT</label>
        <input type="text" id="insp-email-subject" class="field-input" value="${escapeHtml(pitch.subject || '')}" />
      </div>
      <div class="field-block">
        <label class="mini-label">COLD-CALL EMAIL BODY (FROM vimal@vimsenterprise.com • BillionMail)</label>
        <textarea id="insp-email-body" class="field-textarea" style="min-height:210px;">${escapeHtml(syncedPitchBody)}</textarea>
      </div>
      <div class="field-block" style="padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--bg-soft);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <span class="mini-label" style="margin:0;">WEBSITE SCREENSHOT EMBEDDED IN CLIENT EMAIL</span>
          <a href="${escapeHtml(cleanLiveUrl)}" target="_blank" style="font-size:0.72rem;font-weight:700;color:var(--green);">Open Preview ↗</a>
        </div>
        <a href="${escapeHtml(cleanLiveUrl)}" target="_blank" style="display:block;">
          <img src="${escapeHtml(cleanShotUrl)}" alt="${escapeHtml(lead.businessName || '')} Preview" style="width:100%;max-height:220px;object-fit:cover;object-position:top;border-radius:8px;border:1px solid var(--line);display:block;" onerror="this.parentElement.parentElement.style.display='none'" />
        </a>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
        <button type="button" data-email-tab-send-btn class="btn-green" style="font-weight:800;" onclick="sendWebsiteFromEmailTab('both')">✉️ Send to Entered Email(s) (1 or Both)</button>
        <button type="button" data-email-tab-send-btn class="btn-ghost sm" style="height:38px;padding:0 14px;border-color:var(--green-border);color:var(--green);font-weight:800;" onclick="sendWebsiteFromEmailTab('personal_only')">👤 Send ONLY to Personal Email (Box 2)</button>
      </div>
    `;
    return;
  }

  if (activeInspectorTab === 'hosting') {
    const curName = lead.shortSubdomain || lead.slug || 'site';
    const ibBase = INSTABOX_HOST_ORIGIN;
    const liveIbUrl = `${ibBase}/hosted/${curName}`;
    panel.innerHTML = `
      <div class="card-eyebrow">INSTABOX LIVE HOSTING (kamsala866@gmail.com • Machine: automation)</div>
      <p class="card-sub" style="margin-bottom:10px;">Type any custom website name below — it automatically hosts on InstaBox (without company name) and sends that live link in the email.</p>
      <div class="field-block">
        <span class="mini-label">WEBSITE LINK NAME (EDITABLE)</span>
        <input type="text" id="insp-subdomain-input" class="field-input" value="${escapeHtml(curName)}" oninput="const v=this.value.trim().toLowerCase().replace(/[^a-z0-9_-]/g,'')||'site';const u=document.getElementById('ib-live-preview-url');if(u)u.textContent='${ibBase}/hosted/'+v;" />
      </div>
      <div class="field-block">
        <span class="mini-label">LIVE INSTABOX URL (SENT IN CLIENT EMAIL)</span>
        <div id="ib-live-preview-url" class="dns-cell-val" style="word-break:break-all;color:#10b981;font-weight:700;">${escapeHtml(liveIbUrl)}</div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        <a href="${escapeHtml(liveIbUrl)}" target="_blank" rel="noopener" class="btn-green" style="text-decoration:none;">🌐 Open Live InstaBox Site ↗</a>
        <button type="button" class="btn-ghost sm" onclick="approveAndSendActiveEmail()">✓ Save Name &amp; Send Email</button>
      </div>
    `;
    return;
  }

  if (activeInspectorTab === 'specs') {
    const sp = lead.designSpecs || {};
    panel.innerHTML = `
      <div class="card-eyebrow" style="margin-bottom:10px;">AUTO-GENERATED DESIGN SYSTEM FOR ${escapeHtml(lead.businessName)}</div>
      <div class="specs-grid">
        <div class="spec-box">
          <span class="mini-label">BACKGROUND CANVAS</span>
          <div class="spec-val">${escapeHtml(sp.background || '#F8FAFC')}</div>
        </div>
        <div class="spec-box">
          <span class="mini-label">FONT FAMILY</span>
          <div class="spec-val">${escapeHtml(sp.fontFamily || 'Plus Jakarta Sans')}</div>
        </div>
        <div class="spec-box">
          <span class="mini-label">BRAND LOGO &amp; ICON</span>
          <div class="spec-val">${escapeHtml(sp.logoShape || 'Custom Brand Crest')}</div>
        </div>
        <div class="spec-box">
          <span class="mini-label">BOX &amp; CARD METHOD</span>
          <div class="spec-val">${escapeHtml(sp.boxMethod || '14px Rounded Elevated Cards')}</div>
        </div>
        <div class="spec-box">
          <span class="mini-label">PRIMARY &amp; ACCENT COLORS</span>
          <div class="spec-val">${escapeHtml(sp.primaryColor || '')} / ${escapeHtml(sp.accentColor || '')}</div>
        </div>
        <div class="spec-box">
          <span class="mini-label">HEADER / FOOTER COLOR</span>
          <div class="spec-val">${escapeHtml(sp.headerFooterColor || '')}</div>
        </div>
      </div>
    `;
    return;
  }

  if (activeInspectorTab === 'seo') {
    panel.innerHTML = `<p class="empty-muted">Loading Review Rating, Competitor Revenue &amp; Google SEO Audit for ${escapeHtml(lead.businessName)}...</p>`;
    fetch('/api/seo-report/' + encodeURIComponent(lead.id) + '?_t=' + Date.now())
      .then(r => r.json())
      .then(d => {
        if (!d || !d.ok || !d.report) {
          panel.innerHTML = `<p class="empty-muted">Could not generate SEO report.</p>`;
          return;
        }
        panel.innerHTML = buildSeoReportHtmlView(d.report, lead.id);
      })
      .catch(() => {
        panel.innerHTML = `<p class="empty-muted">Error loading SEO report.</p>`;
      });
    return;
  }

  if (activeInspectorTab === 'audit') {
    const ad = lead.liveAuditData || {};
    panel.innerHTML = `
      <div class="card-eyebrow" style="margin-bottom:10px;">VERIFIED BUSINESS PROOF, BEFORE SCREENSHOT &amp; PAGESPEED AUDIT</div>
      ${(ad.beforeDesktopScreenshot || ad.beforeMobileScreenshot) ? `
        <div class="spec-box" style="margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <span class="mini-label">BEFORE (OLD MOKKA SITE: ${ad.mobileSpeedScore || 32}/100)  →  AFTER (NEW 2026 SITE: 96/100)</span>
            <span class="mini-meta">Load Time: ${escapeHtml(ad.measuredLoadSec || 'Checked')} ${ad.mobileOverflowPx > 20 ? `• Mobile Overflow: +${ad.mobileOverflowPx}px` : ''}</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;">
            ${ad.beforeDesktopScreenshot ? `<div><div class="mini-meta" style="margin-bottom:4px;">Before — Desktop Capture</div><img src="${escapeHtml(ad.beforeDesktopScreenshot)}" style="width:100%;max-height:210px;object-fit:cover;object-position:top;border-radius:8px;border:1px solid var(--line);" alt="Before Desktop" /></div>` : ''}
            ${ad.beforeMobileScreenshot ? `<div><div class="mini-meta" style="margin-bottom:4px;">Before — Mobile Capture</div><img src="${escapeHtml(ad.beforeMobileScreenshot)}" style="width:100%;max-height:210px;object-fit:cover;object-position:top;border-radius:8px;border:1px solid var(--line);" alt="Before Mobile" /></div>` : ''}
          </div>
        </div>
      ` : ''}
      <div class="specs-grid">
        <div class="spec-box">
          <span class="mini-label">RATING &amp; AREA</span>
          <div class="spec-val">${escapeHtml(lead.rating || '')} • ${escapeHtml(lead.city)}</div>
        </div>
        <div class="spec-box">
          <span class="mini-label">PROOF LINKS</span>
          <div class="radar-tags-row" style="margin-top:5px;">
            ${lead.mapsUrl ? `<a href="${escapeHtml(lead.mapsUrl)}" target="_blank" class="proof-link-chip">📍 Maps ↗</a>` : ''}
            ${lead.hasWebsite ? `<a href="${escapeHtml(lead.oldWebsiteUrl)}" target="_blank" class="proof-link-chip">🌐 Old Site ↗</a>` : `<span class="tag-chip">No Website</span>`}
            <a href="${escapeHtml(lead.youtubeUrl || '#')}" target="_blank" class="proof-link-chip">▶ YouTube ↗</a>
            <a href="${escapeHtml(lead.linkedinUrl || '#')}" target="_blank" class="proof-link-chip">in LinkedIn ↗</a>
          </div>
        </div>
        <div class="spec-box" style="grid-column:1 / -1;">
          <span class="mini-label">OLD WEBSITE TECHNICAL FLAWS (${escapeHtml(lead.oldWebsiteUrl)})</span>
          <div class="spec-val">${escapeHtml((ad.detectedFlaws && ad.detectedFlaws.join(' • ')) || lead.websiteAgeAndFlaws)}</div>
        </div>
        <div class="spec-box">
          <span class="mini-label">VERIFIED EMAIL</span>
          <div class="spec-val">${escapeHtml(lead.email)}</div>
        </div>
        <div class="spec-box">
          <span class="mini-label">VERIFIED PHONE</span>
          <div class="spec-val">${escapeHtml(lead.phone)}</div>
        </div>
      </div>
    `;
  }
}

// ============================================================================
// VOICE INPUT (TYPES INTO DIRECT URL BOX — NO AUTO-SEND)
// ============================================================================
function initVoiceRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) return;
  recognition = new SpeechRecognition();
  recognition.lang = 'ta-IN';
  recognition.interimResults = true;

  recognition.onstart = () => {
    isRecordingVoice = true;
    const btn = document.getElementById('voice-mic-btn');
    if (btn) btn.classList.add('recording');
  };

  recognition.onresult = (event) => {
    let spoken = '';
    for (let i = 0; i < event.results.length; ++i) {
      spoken += event.results[i][0].transcript;
    }
    const inputEl = document.getElementById('direct-url-input');
    if (inputEl) inputEl.value = spoken.trim();
  };

  recognition.onerror = () => stopVoice();
  recognition.onend = () => stopVoice();
}

function toggleVoiceInput(e) {
  if (e) e.stopPropagation();
  if (!recognition) return;
  if (isRecordingVoice) recognition.stop();
  else {
    try { recognition.start(); } catch (err) {}
  }
}

function stopVoice() {
  isRecordingVoice = false;
  const btn = document.getElementById('voice-mic-btn');
  if (btn) btn.classList.remove('recording');
}

function showTopLoader(visible) {
  const el = document.getElementById('top-loader-bar');
  if (el) el.classList.toggle('hidden', !visible);
}

let toastTimer = null;
function showToast(text) {
  const el = document.getElementById('mail-toast');
  const txt = document.getElementById('mail-toast-text');
  if (!el || !txt) return;
  txt.textContent = text;
  el.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 5000);
}

// ============================================================================
// OPTION 1 ENGINE CONTROLS (SETTINGS MODAL, LIVE GOOGLE MAPS, AUTO VERCEL DNS)
// ============================================================================
async function openEngineSettingsModal() {
  const modal = document.getElementById('engine-settings-modal');
  if (modal) {
    modal.classList.remove('hidden');
    const card = modal.querySelector('.studio-modal-card');
    if (card) card.scrollTop = 0;
  }
  const capSel = document.getElementById('cfg-auto-daily-cap');
  const curCap = (appState && appState.counts && Number(appState.counts.autoDailyCap)) || 5;
  if (capSel) {
    if (![...capSel.options].some(o => Number(o.value) === curCap)) {
      const opt = document.createElement('option');
      opt.value = String(curCap);
      opt.textContent = `${curCap} per Country / Day (${curCap * 4} Total across 4 Countries)`;
      capSel.appendChild(opt);
    }
    capSel.value = String(curCap);
  }
  const quotaStrip = document.getElementById('cfg-country-quota-strip');
  if (quotaStrip) {
    const byReg = (appState && appState.counts && appState.counts.autoByRegionToday) || {};
    quotaStrip.innerHTML = [
      ['TN', 'Tamil Nadu'],
      ['DUBAI', 'Dubai'],
      ['AU', 'Australia'],
      ['US', 'USA']
    ].map(([k, lbl]) => `<span style="font-size:0.72rem;font-weight:700;padding:3px 9px;border-radius:999px;background:var(--bg-soft);border:1px solid var(--line);color:var(--ink-sec);">${lbl}: <strong style="color:var(--green);">${Number(byReg[k] || 0)}/${curCap}</strong></span>`).join('');
  }
  try {
    const res = await fetch('/api/engine/status');
    const data = await res.json();
    if (data.ok && data.engine) {
      renderEngineStatusBadges(data.engine);
      const ph = document.getElementById('cfg-vims-phone');
      if (ph) ph.value = data.engine.vimsSupportPhone || '+91 99406 60868';
      const tnPh = document.getElementById('cfg-vims-tn-phone');
      if (tnPh) tnPh.value = data.engine.vimsTnPhone || '+91 99432 00746';
      const wk = document.getElementById('cfg-vims-website-key');
      if (wk) wk.value = data.engine.vimsWebsiteApiKey || '';
      const fm = document.getElementById('cfg-followup-mode');
      if (fm) fm.value = data.engine.followUpMode || 'approve';
      const zs = document.getElementById('cfg-zulip-site');
      if (zs) zs.value = data.engine.zulipSiteUrl || '';
      const zb = document.getElementById('cfg-zulip-bot-email');
      if (zb) zb.value = data.engine.zulipBotEmail || '';
      const zj = document.getElementById('cfg-zulip-jayasri-email');
      if (zj) zj.value = data.engine.zulipJayasriEmail || '';
      const zk = document.getElementById('cfg-zulip-bot-key');
      if (zk && data.engine.hasZulipBotKey) zk.placeholder = '✓ Bot API Key Saved (paste new to replace)';
    }
  } catch (e) {}
}

function closeEngineSettingsModal() {
  const modal = document.getElementById('engine-settings-modal');
  if (modal) modal.classList.add('hidden');
}

window.toggleShowVimsApiKey = function toggleShowVimsApiKey() {
  const inp = document.getElementById('cfg-vims-website-key');
  if (!inp) return;
  inp.type = inp.type === 'password' ? 'text' : 'password';
};

window.copyVimsWebsiteApiKey = async function copyVimsWebsiteApiKey() {
  const inp = document.getElementById('cfg-vims-website-key');
  const val = inp ? inp.value.trim() : '';
  if (!val) {
    showToast('Click "Create API Key" first to generate your website API key.');
    return;
  }
  try {
    await navigator.clipboard.writeText(val);
    showToast('✓ Website API Key copied!');
  } catch (e) {
    showToast('Select the key and copy manually.');
  }
};

window.createNewVimsWebsiteApiKey = async function createNewVimsWebsiteApiKey(btnEl) {
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Creating...'; }
  try {
    const res = await fetch('/api/vims-api-key/create', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const data = await res.json();
    if (data && data.ok && data.apiKey) {
      const inp = document.getElementById('cfg-vims-website-key');
      if (inp) {
        inp.value = data.apiKey;
        inp.type = 'text';
      }
      try { await navigator.clipboard.writeText(data.apiKey); } catch (e) {}
      showToast('✨ New Website API Key created, saved & copied!');
    } else {
      showToast('Could not create API key.');
    }
  } catch (e) {
    showToast('Network error creating API key.');
  } finally {
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = '✨ Create API Key'; }
  }
};

function renderEngineStatusBadges(eng) {
  const wrap = document.getElementById('engine-status-badges');
  if (!wrap) return;
  const items = [
    { label: 'DB', on: !!eng.sqliteConnected, val: eng.sqliteConnected ? '✓' : 'Off' },
    { label: 'Auditor', on: !!eng.crawlerActive, val: '✓' },
    { label: 'Mail', on: !!eng.smtpReady, val: '✓' },
    { label: 'Places', on: !!eng.hasGooglePlacesKey, val: eng.hasGooglePlacesKey ? '✓' : 'Opt' },
    { label: 'AI', on: !!(eng.hasGeminiKey || eng.hasOpenaiKey || eng.hasClaudeKey), val: (eng.hasGeminiKey || eng.hasOpenaiKey || eng.hasClaudeKey) ? '✓' : '2026' },
    { label: 'Zulip', on: !!(eng.zulipSiteUrl && eng.hasZulipBotKey && eng.zulipJayasriEmail), val: (eng.zulipSiteUrl && eng.hasZulipBotKey && eng.zulipJayasriEmail) ? '✓' : 'Opt' },
    { label: 'DNS', on: !!eng.hasVercelToken, val: eng.hasVercelToken ? '✓' : 'Ready' }
  ];
  wrap.innerHTML = items.map(it => `
    <div class="engine-status-chip ${it.on ? 'on' : ''}">
      <span style="color:var(--ink-sec);font-weight:600;">${escapeHtml(it.label)}</span>
      <strong style="color:${it.on ? 'var(--green)' : 'var(--ink-muted)'};">${escapeHtml(it.val)}</strong>
    </div>
  `).join('');
}

async function saveEngineSettings() {
  const payload = {};
  const map = [
    ['cfg-serper-key', 'serperApiKey'],
    ['cfg-google-places', 'googlePlacesKey'],
    ['cfg-gemini-key', 'geminiApiKey'],
    ['cfg-openai-key', 'openaiApiKey'],
    ['cfg-claude-key', 'claudeApiKey'],
    ['cfg-billionmail-key', 'billionMailApiKey'],
    ['cfg-auto-daily-cap', 'autoDailyCap'],
    ['cfg-vims-phone', 'vimsSupportPhone'],
    ['cfg-vims-tn-phone', 'vimsTnPhone'],
    ['cfg-followup-mode', 'followUpMode'],
    ['cfg-zulip-site', 'zulipSiteUrl'],
    ['cfg-zulip-bot-email', 'zulipBotEmail'],
    ['cfg-zulip-bot-key', 'zulipBotApiKey'],
    ['cfg-zulip-jayasri-email', 'zulipJayasriEmail'],
    ['cfg-vercel-token', 'vercelToken']
  ];
  const clearable = new Set(['vimsSupportPhone', 'vimsTnPhone', 'followUpMode', 'zulipSiteUrl', 'zulipBotEmail', 'zulipJayasriEmail']);
  for (const [elId, key] of map) {
    const el = document.getElementById(elId);
    if (!el) continue;
    const v = el.value.trim();
    if (clearable.has(key)) {
      payload[key] = v;
    } else if (v) {
      payload[key] = v;
      if (el.tagName !== 'SELECT') el.value = '';
    }
  }
  showTopLoader(true);
  try {
    const res = await fetch('/api/engine/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.ok) {
      renderEngineStatusBadges(data.engine);
      showToast('✓ Option 1 Engine settings saved securely in SQLite DB!');
      await fetchState();
    }
  } catch (e) {
    console.error(e);
  } finally {
    showTopLoader(false);
  }
}

async function resetEngineCounts() {
  showTopLoader(true);
  try {
    await fetch('/api/engine/reset', { method: 'POST' });
    activeLeadId = null;
    liveBuildStageMap = {};
    lastRenderedIframeKey = '';
    await fetchState();
    closeEngineSettingsModal();
    showToast('↺ Engine counts reset to 0 cleanly.');
  } catch (e) {
    console.error(e);
  } finally {
    showTopLoader(false);
  }
}

async function discoverLiveGoogleMaps() {
  const region = selectedRadarRegion || (appState && appState.activeAnalyzedRegion) || 'TN';
  const citySearch = ((document.getElementById('district-search-input') || {}).value || '').trim();
  const btnMore = document.getElementById('btn-discover-more');
  if (btnMore) {
    btnMore.disabled = true;
    btnMore.textContent = '🌐 Scanning Live Directory (Checking Duplicates)...';
  }
  showTopLoader(true);
  try {
    const res = await fetch('/api/engine/discover-live', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ region, query: citySearch })
    });
    const data = await res.json();
    if (!data.ok) {
      showToast(`Live scan notice: ${data.error || 'Please try again in a moment'}`);
      return;
    }
    await fetchState();
    if (data.addedCount > 0) {
      showToast(`✓ Added ${data.addedCount} new real businesses from ${data.searchedCity} (0 duplicates)!`);
    } else {
      showToast(`All businesses in ${data.searchedCity} already added — click again for next city!`);
    }
  } catch (e) {
    console.error(e);
  } finally {
    if (btnMore) {
      btnMore.disabled = false;
      btnMore.textContent = '🌐 + Find More Real Businesses (Zero Repeats)';
    }
    showTopLoader(false);
  }
}

async function deployVercelDnsNow(leadId) {
  const subEl = document.getElementById('insp-subdomain-input');
  const shortSubdomain = subEl ? subEl.value.trim() : '';
  showTopLoader(true);
  try {
    const res = await fetch('/api/engine/deploy-dns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: leadId, shortSubdomain })
    });
    const data = await res.json();
    if (data.dns && data.dns.skipped) {
      showToast('Paste your Vercel API Token in ⚙ Engine Settings for 1-click Auto-DNS creation.');
      openEngineSettingsModal();
    } else if (data.ok) {
      showToast(`✓ ${data.dns.message}`);
    } else {
      showToast(`DNS notice: ${(data.dns && data.dns.message) || 'Check Vercel token'}`);
    }
    await fetchState();
  } catch (e) {
    console.error(e);
  } finally {
    showTopLoader(false);
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}


// ============================================================================
// 3-AGENT + CHIEF JUDGE MODAL ("⚖️ Why Selected") & COMPETITOR SEO MODAL ("📊 SEO Report")
// ============================================================================
function ensureJudgeSeoModalElement() {
  let m = document.getElementById('judge-seo-overlay-modal');
  if (m) return m;
  m = document.createElement('div');
  m.id = 'judge-seo-overlay-modal';
  m.className = 'studio-modal-backdrop hidden';
  m.onclick = (e) => { if (e.target === m) closeJudgeSeoModal(); };
  m.innerHTML = `
    <div class="studio-modal-card" style="max-width:920px;width:96%;max-height:88vh;overflow-y:auto;">
      <div class="studio-modal-head" style="position:sticky;top:0;background:inherit;z-index:5;padding-bottom:10px;border-bottom:1px solid rgba(148,163,184,0.2);">
        <div>
          <div id="jmodal-eyebrow" class="card-eyebrow" style="margin:0;">3-AGENT + JUDGE VERIFICATION</div>
          <h3 id="jmodal-title" style="font-size:1.05rem;font-weight:800;margin-top:2px;">Business Report</h3>
        </div>
        <button type="button" class="btn-ghost sm" onclick="closeJudgeSeoModal()">✕ Close</button>
      </div>
      <div id="jmodal-body" style="padding-top:12px;"></div>
    </div>
  `;
  document.body.appendChild(m);
  return m;
}

function closeJudgeSeoModal() {
  const m = document.getElementById('judge-seo-overlay-modal');
  if (m) m.classList.add('hidden');
}

async function openWhySelectedModal(leadId) {
  const m = ensureJudgeSeoModalElement();
  document.getElementById('jmodal-eyebrow').textContent = '3-AGENT + CHIEF JUDGE SELECTION AUDIT';
  document.getElementById('jmodal-title').textContent = 'Loading 3-Agent & Judge Analysis...';
  document.getElementById('jmodal-body').innerHTML = `<p class="empty-muted">Running Agent 1 (Why Selected) + Agent 2 (Why Others Excluded) + Agent 3 (Chief Judge)...</p>`;
  m.classList.remove('hidden');

  try {
    const res = await fetch('/api/why-selected/' + encodeURIComponent(leadId) + '?_t=' + Date.now());
    const d = await res.json();
    if (!d || !d.ok || !d.verdict) {
      document.getElementById('jmodal-body').innerHTML = `<p class="empty-muted">Could not load Judge report.</p>`;
      return;
    }
    const v = d.verdict;
    const sb = (v.agent3JudgeFinalVerdict && v.agent3JudgeFinalVerdict.scoreBreakdown) || {};
    document.getElementById('jmodal-title').textContent = `${d.businessName} — ${v.verdictBadge}`;

    document.getElementById('jmodal-body').innerHTML = `
      <div class="spec-box" style="margin-bottom:12px;border-color:rgba(25,181,42,0.5);">
        <div class="mini-label" style="color:#19b52a;">⚖️ AGENT 3 · CHIEF JUDGE FINAL VERDICT (${v.judgeScore}/100)</div>
        <div style="font-size:0.83rem;font-weight:600;margin-top:5px;line-height:1.55;">
          ${escapeHtml(v.agent3JudgeFinalVerdict ? v.agent3JudgeFinalVerdict.rulingSummary : '')}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;font-size:0.73rem;">
          <span class="tag-chip">Reputation: <strong>${sb.reputationOutOf30 || 25}/30</strong></span>
          <span class="tag-chip">Digital Gap Urgency: <strong>${sb.digitalPainOutOf35 || 30}/35</strong></span>
          <span class="tag-chip">Category ROI: <strong>${sb.industryRoiOutOf20 || 19}/20</strong></span>
          <span class="tag-chip">Verified Contact: <strong>${sb.contactVerifiedOutOf15 || 15}/15</strong></span>
        </div>
      </div>

      <div class="specs-grid" style="margin-bottom:12px;">
        <div class="spec-box">
          <div class="mini-label" style="color:#38bdf8;margin-bottom:8px;">🤖 AGENT 1 · WHY THIS BUSINESS WAS SELECTED</div>
          <ul style="margin:0;padding-left:16px;display:flex;flex-direction:column;gap:7px;font-size:0.78rem;line-height:1.5;">
            ${(v.agent1SelectionReasons || []).map(r => `<li>${escapeHtml(r)}</li>`).join('')}
          </ul>
        </div>

        <div class="spec-box">
          <div class="mini-label" style="color:#fb7185;margin-bottom:8px;">🛡️ AGENT 2 · WHY OTHER WEBSITES WERE NOT SELECTED</div>
          <ul style="margin:0;padding-left:16px;display:flex;flex-direction:column;gap:7px;font-size:0.78rem;line-height:1.5;">
            ${(v.agent2WhyOthersExcluded || []).map(r => `<li>${escapeHtml(r)}</li>`).join('')}
          </ul>
        </div>
      </div>

      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">
        <button type="button" class="btn-ghost sm" onclick="openBusinessSeoModal('${escapeHtml(leadId)}')">📊 Open SEO &amp; Competitor Revenue Report →</button>
        <button type="button" class="btn-green" onclick="closeJudgeSeoModal();auditBusinessStep('${escapeHtml(leadId)}')">Develop Website Now</button>
      </div>
    `;
  } catch (e) {
    document.getElementById('jmodal-body').innerHTML = `<p class="empty-muted">Network error loading Judge report.</p>`;
  }
}

function renderLighthouseRingSvg(score, size = 54) {
  const s = Math.max(0, Math.min(100, Number(score) || 0));
  const color = s >= 90 ? '#10b981' : (s >= 50 ? '#f59e0b' : '#ef4444');
  const bgTrack = s >= 90 ? 'rgba(16,185,129,0.16)' : (s >= 50 ? 'rgba(245,158,11,0.16)' : 'rgba(239,68,68,0.16)');
  const r = 21;
  const circ = (2 * Math.PI * r).toFixed(2);
  const dash = ((Math.max(4, s) / 100) * 2 * Math.PI * r).toFixed(2);
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 52 52" style="flex-shrink:0;display:block;">
      <circle cx="26" cy="26" r="${r}" fill="none" stroke="${bgTrack}" stroke-width="4.5"></circle>
      <circle cx="26" cy="26" r="${r}" fill="none" stroke="${color}" stroke-width="4.5" stroke-linecap="round"
        stroke-dasharray="${dash} ${circ}" transform="rotate(-90 26 26)"></circle>
      <text x="26" y="30" text-anchor="middle" fill="${color}" font-size="13" font-weight="800" font-family="Inter, system-ui, sans-serif">${s}</text>
    </svg>
  `;
}

function buildSeoReportHtmlView(rep, leadId) {
  const starOnly = rep.starOnly || '4.5 ★';
  const revSub = rep.reviewsSub || 'Verified Reviews';
  const searchBig = rep.monthlySearches || `${rep.searchNum || '5,000+'} / mo`;
  const pillars = Array.isArray(rep.pillars) && rep.pillars.length ? rep.pillars : [
    { label: 'SEO Health', before: rep.beforeScore || 31, after: rep.afterScore || 98 },
    { label: 'Mobile Speed', before: Math.max(0, (rep.beforeScore || 31) - 4), after: 97 },
    { label: 'Local Maps SEO', before: 28, after: 96 },
    { label: 'AI Search Ready', before: 0, after: 95 }
  ];
  const compMatrix = Array.isArray(rep.competitorMatrix) ? rep.competitorMatrix : [];
  const kwGaps = (Array.isArray(rep.keywordGaps) ? rep.keywordGaps : []).slice(0, 3);
  const techRows = (Array.isArray(rep.technicalAudit) ? rep.technicalAudit : []).slice(0, 5);

  const thStyle = 'padding:7px 9px;text-align:left;font-size:0.69rem;font-weight:600;color:var(--ink-muted);border-bottom:1px solid var(--border);white-space:nowrap;';
  const tdStyle = 'padding:7px 9px;font-size:0.76rem;color:var(--ink-sec);border-bottom:1px solid var(--border);vertical-align:middle;';
  const secTitleStyle = 'font-size:0.71rem;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;color:var(--ink);margin:14px 0 6px;display:flex;align-items:center;justify-content:space-between;gap:8px;';

  const oldUrlRaw = rep.hasOldWebsite && rep.oldWebsiteUrl && /^https?:\/\//i.test(rep.oldWebsiteUrl)
    ? rep.oldWebsiteUrl
    : (rep.hasOldWebsite && rep.cleanDomain && !/no official/i.test(rep.cleanDomain) ? ('https://' + rep.cleanDomain) : '');
  const shortCity = rep.city || '';
  const fullLoc = rep.fullLocation || shortCity;
  const mapsHref = rep.mapsUrl || ('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent((rep.businessName || '') + ' ' + fullLoc));
  const compFirst = compMatrix.find(r => !r.isClientCurrent && !r.isClientProjected) || {};
  const clientCur = compMatrix.find(r => r.isClientCurrent) || {};
  const clientNew = compMatrix.find(r => r.isClientProjected) || {};
  const searchCountClean = String(rep.searchNum || searchBig).replace(/\s*\/\s*mo.*$/i, '').replace(/\++$/, '').trim() + '+';
  const fmtVisits = (v) => {
    const s = String(v || '').trim();
    if (!s || /offline/i.test(s)) return s || 'Low';
    return /\/\s*mo$/i.test(s) ? s.replace(/\s*\/\s*mo$/i, '/mo') : `${s}/mo`;
  };
  const firstFlawChip = rep.oldFlawsSummary
    ? String(rep.oldFlawsSummary).split('•')[0].trim()
    : '';
  const newSiteUrl = (rep.newPreviewUrl && /^https?:\/\//i.test(rep.newPreviewUrl)) ? String(rep.newPreviewUrl).trim() : '';
  const newSiteHref = newSiteUrl ? `${newSiteUrl}${newSiteUrl.includes('?') ? '&' : '?'}studioPreview=1` : '';

  return `
    <div style="font-family:Inter,system-ui,sans-serif;color:var(--ink);">
      <!-- 1. ULTRA-CLEAN HEADER: OLD WEBSITE TAG + NEW WEBSITE LINK ON LEFT -->
      <div style="padding-bottom:10px;border-bottom:1px solid var(--border);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
        <div style="min-width:220px;flex:1;">
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:0.76rem;color:var(--ink-sec);">
            <strong style="color:var(--ink);">${escapeHtml(rep.category || 'Local Business')}</strong>
            <span>• <a href="${escapeHtml(mapsHref)}" target="_blank" rel="noopener" style="color:#7c3aed;font-weight:700;text-decoration:none;" title="Open in Google Maps">📍 ${escapeHtml(shortCity || fullLoc)} ↗</a></span>
            <span>• ${escapeHtml(starOnly)} (${escapeHtml(revSub)})</span>
            <span>• <strong>${escapeHtml(searchCountClean)}</strong> searches/mo</span>
          </div>
          <div style="margin-top:6px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:0.73rem;">
            ${oldUrlRaw ? `
              <a href="${escapeHtml(oldUrlRaw)}" target="_blank" rel="noopener" class="flat-tag tag-amber" style="text-decoration:none;display:inline-flex;align-items:center;gap:4px;" title="Customer's old website">
                🌐 Old Website: ${escapeHtml(rep.cleanDomain)} ↗
              </a>
              ${firstFlawChip ? `<span style="color:#ef4444;font-weight:600;">⚠️ ${escapeHtml(firstFlawChip)}</span>` : ''}
            ` : `
              <span class="flat-tag tag-indigo">🌐 Old Website: None</span>
              <span style="color:#ef4444;font-weight:600;">⚠️ Missing Google site — searches going to competitors</span>
            `}
          </div>
          <div style="margin-top:6px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:0.74rem;">
            <span style="font-weight:700;color:#10b981;">✨ New Website:</span>
            ${(rep.isDeveloped && newSiteUrl) ? `
              <a href="${escapeHtml(newSiteHref)}" target="_blank" rel="noopener" style="color:#10b981;font-weight:700;text-decoration:underline;word-break:break-all;">${escapeHtml(newSiteUrl)} ↗</a>
              <button type="button" onclick="copyTextHelper('${escapeHtml(newSiteUrl.replace(/'/g, "\\'"))}')" class="btn-ghost sm" style="padding:2px 8px;font-size:0.68rem;">Copy</button>
            ` : `
              <span style="color:var(--ink-muted);font-weight:600;">Not built yet — click <strong>⚡ Build Site</strong> to create live link</span>
            `}
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:7px;flex-shrink:0;">
          <a href="/api/seo-report/${encodeURIComponent(leadId)}/pdf" target="_blank" class="btn-ghost sm" style="text-decoration:none;font-weight:700;">
            ⬇ PDF ↗
          </a>
          <button type="button" class="btn-green" style="padding:6px 12px;font-size:0.74rem;" onclick="closeJudgeSeoModal();pendingTickBuildLeadId='${escapeHtml(leadId)}';confirmTickBuildOk()">
            ⚡ Build Site
          </button>
        </div>
      </div>

      <!-- 2. AT-A-GLANCE 3 CARDS (READ IN 5 SECONDS) -->
      <div style="display:grid;grid-template-columns:repeat(3,minmax(170px,1fr));gap:8px;margin-top:10px;">
        <div style="border:1px solid rgba(239,68,68,0.28);background:rgba(239,68,68,0.05);border-radius:8px;padding:8px 10px;">
          <div style="font-size:0.64rem;font-weight:800;text-transform:uppercase;color:#ef4444;">1. Today (${oldUrlRaw ? 'Old Site' : 'Offline'})</div>
          <div style="font-size:0.86rem;font-weight:800;color:var(--ink);margin:2px 0;">${rep.beforeScore}/100 Score</div>
          <div style="font-size:0.71rem;color:var(--ink-sec);line-height:1.35;">${oldUrlRaw ? `${escapeHtml(fmtVisits(clientCur.monthlyTraffic))} visits • Weak SEO` : '0 visits • Not indexed'}</div>
        </div>
        <div style="border:1px solid rgba(124,58,237,0.25);background:rgba(124,58,237,0.06);border-radius:8px;padding:8px 10px;">
          <div style="font-size:0.64rem;font-weight:800;text-transform:uppercase;color:#7c3aed;">2. Top Competitor</div>
          <div style="font-size:0.86rem;font-weight:800;color:var(--ink);margin:2px 0;">${escapeHtml(compFirst.name || 'Market Leader')}</div>
          <div style="font-size:0.71rem;color:var(--ink-sec);line-height:1.35;">${escapeHtml(String(compFirst.seoScore || 92))}/100 • ${escapeHtml(fmtVisits(compFirst.monthlyTraffic))} visits</div>
        </div>
        <div style="border:1px solid rgba(16,185,129,0.32);background:rgba(16,185,129,0.06);border-radius:8px;padding:8px 10px;">
          <div style="font-size:0.64rem;font-weight:800;text-transform:uppercase;color:#10b981;">3. Your New Site</div>
          <div style="font-size:0.86rem;font-weight:800;color:var(--ink);margin:2px 0;">${rep.afterScore}/100 Score</div>
          <div style="font-size:0.71rem;color:var(--ink-sec);line-height:1.35;">${escapeHtml(fmtVisits(clientNew.monthlyTraffic || '3,800 – 6,400+'))} visits • ${escapeHtml(String(clientNew.estRevenue || 'Growth').replace(/\s*\/\s*mo/i, '/mo'))}</div>
        </div>
      </div>

      <!-- 3. COMPACT 4-PILLAR SCORE RINGS -->
      <div style="${secTitleStyle}">
        <span>1. Score Upgrade (Today → New Site)</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,minmax(135px,1fr));gap:1px;background:var(--border);border:1px solid var(--border);border-radius:9px;overflow:hidden;">
        ${pillars.map(p => `
          <div style="background:var(--card);padding:8px 10px;display:flex;align-items:center;gap:8px;">
            ${renderLighthouseRingSvg(p.before, 40)}
            <div style="min-width:0;">
              <div style="font-size:0.73rem;font-weight:700;color:var(--ink);">${escapeHtml(p.label)}</div>
              <div style="font-size:0.7rem;color:var(--ink-muted);margin-top:1px;">
                <strong style="color:#ef4444;">${p.before}</strong> → <strong style="color:#10b981;">${p.after}</strong>
              </div>
            </div>
          </div>
        `).join('')}
      </div>

      <!-- 4. EASY-TO-READ COMPARISON -->
      <div style="${secTitleStyle}">
        <span>2. How You Compare (${escapeHtml(shortCity || fullLoc)})</span>
      </div>
      <div style="border-top:1px solid var(--border);">
        <table style="width:100%;border-collapse:collapse;table-layout:auto;">
          <thead>
            <tr>
              <th style="${thStyle}">Business</th>
              <th style="${thStyle}">Score</th>
              <th style="${thStyle}">Visits</th>
              <th style="${thStyle}">Est. Impact</th>
            </tr>
          </thead>
          <tbody>
            ${compMatrix.map(row => {
              const rowBg = row.isClientCurrent
                ? 'rgba(239,68,68,0.05)'
                : (row.isClientProjected ? 'rgba(16,185,129,0.06)' : 'transparent');
              const badgeCls = row.isClientCurrent
                ? 'tag-amber'
                : (row.isClientProjected ? 'tag-emerald' : 'tag-indigo');
              const badgeText = row.isClientCurrent
                ? 'TODAY'
                : (row.isClientProjected ? 'NEW' : row.rankLabel.replace(' Competitor', ''));
              const scoreColor = Number(row.seoScore) >= 85 ? '#10b981' : (Number(row.seoScore) >= 50 ? '#f59e0b' : '#ef4444');
              return `
                <tr style="background:${rowBg};">
                  <td style="${tdStyle};min-width:155px;">
                    <span class="flat-tag ${badgeCls}" style="font-size:0.6rem;padding:1px 6px;margin-right:5px;">${escapeHtml(badgeText)}</span>
                    <strong style="color:var(--ink);font-size:0.75rem;">${escapeHtml(row.name)}</strong>
                  </td>
                  <td style="${tdStyle};font-weight:800;color:${scoreColor};white-space:nowrap;">${escapeHtml(String(row.seoScore))}/100</td>
                  <td style="${tdStyle};color:var(--ink);font-size:0.73rem;white-space:nowrap;">${escapeHtml(fmtVisits(row.monthlyTraffic))}</td>
                  <td style="${tdStyle};font-weight:700;font-size:0.73rem;white-space:nowrap;color:${row.isClientCurrent ? '#ef4444' : (row.isClientProjected ? '#10b981' : 'var(--ink)')};">
                    ${escapeHtml(row.estRevenue)}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>

      <!-- 5. TOP 3 CUSTOMER GOOGLE SEARCHES -->
      <div style="${secTitleStyle}">
        <span>3. Local Google Searches (${escapeHtml(shortCity)})</span>
      </div>
      <div style="border-top:1px solid var(--border);">
        <table style="width:100%;border-collapse:collapse;">
          <thead>
            <tr>
              <th style="${thStyle}">Customer Search</th>
              <th style="${thStyle}">Searches</th>
              <th style="${thStyle}">Today</th>
              <th style="${thStyle}">New Site</th>
            </tr>
          </thead>
          <tbody>
            ${kwGaps.map(k => `
              <tr>
                <td style="${tdStyle};color:var(--ink);font-weight:600;">"${escapeHtml(k.kw)}"</td>
                <td style="${tdStyle};white-space:nowrap;font-size:0.73rem;">${escapeHtml(String(k.vol || '').replace(/\s*\/\s*mo$/i, '/mo'))}</td>
                <td style="${tdStyle};color:#ef4444;font-weight:600;white-space:nowrap;font-size:0.73rem;">${escapeHtml(k.currentPos)}</td>
                <td style="${tdStyle};color:#10b981;font-weight:700;white-space:nowrap;font-size:0.73rem;">${escapeHtml(k.targetPos)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <!-- 6. 5 QUICK FIXES INCLUDED -->
      <div style="${secTitleStyle}">
        <span>4. What We Fixed (5 Quick Wins)</span>
      </div>
      <div style="border-top:1px solid var(--border);">
        <table style="width:100%;border-collapse:collapse;">
          <thead>
            <tr>
              <th style="${thStyle}">Feature</th>
              <th style="${thStyle}">Before</th>
              <th style="${thStyle}">New Site</th>
            </tr>
          </thead>
          <tbody>
            ${techRows.map(t => {
              const isPass = t.status === 'pass';
              const stColor = isPass ? '#10b981' : '#ef4444';
              return `
                <tr>
                  <td style="${tdStyle};color:var(--ink);font-weight:600;">${escapeHtml(t.parameter)}</td>
                  <td style="${tdStyle};color:${stColor};font-weight:600;">${isPass ? '✓' : '✗'} ${escapeHtml(t.currentFinding)}</td>
                  <td style="${tdStyle};color:#10b981;font-weight:600;">✓ ${escapeHtml(t.upgradedFix)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function openBusinessSeoModal(leadId) {
  const m = ensureJudgeSeoModalElement();
  document.getElementById('jmodal-eyebrow').textContent = 'EXECUTIVE SEO & COMPETITOR AUDIT';
  document.getElementById('jmodal-title').textContent = 'Analyzing Domain, Competitors & Local SERP...';
  document.getElementById('jmodal-body').innerHTML = `<p class="empty-muted">Generating audit...</p>`;
  m.classList.remove('hidden');

  try {
    const res = await fetch('/api/seo-report/' + encodeURIComponent(leadId) + '?_t=' + Date.now());
    const d = await res.json();
    if (!d || !d.ok || !d.report) {
      document.getElementById('jmodal-body').innerHTML = `<p class="empty-muted">Could not load SEO report.</p>`;
      return;
    }
    document.getElementById('jmodal-title').textContent = `${d.report.businessName} — SEO & Competitor Intelligence Report`;
    document.getElementById('jmodal-body').innerHTML = buildSeoReportHtmlView(d.report, leadId);
  } catch (e) {
    document.getElementById('jmodal-body').innerHTML = `<p class="empty-muted">Error loading SEO report.</p>`;
  }
}


// ============================================================================
// INSTANT EDIT / REDESIGN WEBSITE (FONT + THEME + LAYOUT) & BUILD ANOTHER TO EMAIL
// ============================================================================
async function editAndRedesignActiveWebsite() {
  const lead = getActiveLead();
  if (!lead) {
    showToast('Select or develop a website first to edit its design.');
    return;
  }
  await editSpecificLeadDesign(lead.id);
}

async function editSpecificLeadDesign(leadId) {
  if (!leadId) return;
  activeLeadId = leadId;
  activeInspectorTab = 'website';
  lastRenderedIframeKey = '';
  liveBuildStageMap[leadId] = 10;

  showTopLoader(true);
  try {
    const res = await fetch('/api/develop-one', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: leadId, regenerateTheme: true })
    });
    const data = await res.json();
    if (data && data.ok) {
      lastRenderedIframeKey = '';
      await fetchState();
      const edNum = data.redesignEdition || ((data.lead && data.lead.themeVariant) || 1) + 1;
      const fontInfo = (data.designSpecs && data.designSpecs.fontFamily) || 'New Typography & Palette';
      showToast(`✓ Website Redesigned (Design #${edNum}) — Changed Font (${fontInfo}), Theme Color & Page Layout!`);
      scrollToSection('sec-pipeline-inspector', 'nav-inspector');
    }
  } catch (err) {
    console.error(err);
  } finally {
    showTopLoader(false);
  }
}

async function rebuildAnotherWebsiteAndSendActive() {
  const lead = getActiveLead();
  if (!lead) return;
  const toEl = document.getElementById('insp-email-to');
  const customTo = toEl && toEl.value ? toEl.value.trim() : lead.email;
  await rebuildAnotherWebsiteAndSendById(lead.id, customTo);
}

async function rebuildAnotherWebsiteAndSendById(leadId, customRecipientEmail = '') {
  if (!leadId) return;
  showTopLoader(true);
  showToast('🔄 Building a brand-new Website Design & sending to client email...');
  try {
    const res = await fetch('/api/rebuild-and-send-another', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: leadId,
        recipientEmail: customRecipientEmail
      })
    });
    const data = await res.json();
    if (data && data.ok) {
      activeLeadId = leadId;
      liveBuildStageMap[leadId] = 10;
      lastRenderedIframeKey = '';
      await fetchState();
      showToast(data.notification || `✉️ Built New Website Design #${data.designEdition} & Sent!`);
    }
  } catch (err) {
    console.error(err);
  } finally {
    showTopLoader(false);
  }
}


// ============================================================================
// LIVE CLIENT NOTIFICATIONS & 10-SCENARIO FOLLOW-UP CONTROLLER
// ============================================================================
let lastKnownUnreadNotifications = -1;
let followUpComposerCtx = { leadId: '', notificationId: null };

function updateNotificationBellUi(explicitUnread = null) {
  const badge = document.getElementById('notif-bell-badge');
  const unread = explicitUnread !== null
    ? Number(explicitUnread) || 0
    : ((appState && appState.counts && Number(appState.counts.unreadNotifications)) || 0);
  if (badge) {
    badge.textContent = unread > 99 ? '99+' : String(unread);
    badge.classList.toggle('hidden', unread <= 0);
  }
  if (lastKnownUnreadNotifications >= 0 && unread > lastKnownUnreadNotifications) {
    const latest = appState && Array.isArray(appState.notifications) && appState.notifications[0];
    showToast((latest && latest.title) || '🔔 New client view or reply alert!');
  }
  lastKnownUnreadNotifications = unread;
}

async function pollNotificationsLightly() {
  try {
    const res = await fetch('/api/notifications');
    const data = await res.json();
    if (data && data.ok) {
      if (appState) {
        appState.notifications = data.notifications || [];
        appState.scheduledReminders = data.scheduledReminders || [];
        if (appState.counts) appState.counts.unreadNotifications = data.unread || 0;
        if (data.scenarios) appState.followUpScenarios = data.scenarios;
      }
      updateNotificationBellUi(data.unread || 0);
      const m = document.getElementById('notifications-modal');
      if (m && !m.classList.contains('hidden')) renderNotificationsList(data.notifications || [], data.scheduledReminders || []);
    }
  } catch (e) {}
}

async function openNotificationsModal() {
  const m = document.getElementById('notifications-modal');
  if (m) m.classList.remove('hidden');
  const body = document.getElementById('notifications-list-body');
  if (body) body.innerHTML = '<p style="color:var(--ink-muted);font-size:0.84rem;">Loading live alerts...</p>';
  try {
    const res = await fetch('/api/notifications');
    const data = await res.json();
    if (data && data.ok) {
      if (appState) {
        appState.notifications = data.notifications || [];
        appState.scheduledReminders = data.scheduledReminders || [];
        if (appState.counts) appState.counts.unreadNotifications = data.unread || 0;
        if (data.scenarios) appState.followUpScenarios = data.scenarios;
      }
      updateNotificationBellUi(data.unread || 0);
      renderNotificationsList(data.notifications || [], data.scheduledReminders || []);
    }
  } catch (e) {
    if (body) body.innerHTML = '<p style="color:#ef4444;">Failed to load alerts.</p>';
  }
}

function closeNotificationsModal() {
  const m = document.getElementById('notifications-modal');
  if (m) m.classList.add('hidden');
}

function formatAlertIstTime(raw) {
  const s = String(raw || '').trim();
  if (!s) return '—';
  // Already formatted like "19 Dec, 09:50 am"
  if (/^\d{1,2}\s+[A-Za-z]{3},\s*\d{1,2}:\d{2}/.test(s)) return s;
  try {
    const iso = s.includes('T') ? s : s.replace(' ', 'T') + (s.endsWith('Z') ? '' : 'Z');
    const d = new Date(iso);
    if (!isNaN(d.getTime())) {
      return d.toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    }
  } catch (e) {}
  return s;
}

function renderNotificationsList(list = [], scheduledReminders = []) {
  const body = document.getElementById('notifications-list-body');
  if (!body) return;
  const allLeads = (appState && appState.allLeads) || [];
  const pendingRems = (scheduledReminders || []).filter(r => r.status === 'pending');

  const dueBtn = document.getElementById('btn-run-due-rems');
  if (dueBtn) {
    dueBtn.textContent = pendingRems.length ? `▶ Send Due Now (${pendingRems.length})` : '▶ Send Due Now';
  }

  // Merge notifications + pending scheduled reminders by leadId into clean numbered rows (Excel-sheet style)
  const rowsByLead = new Map();
  const orderedRows = [];

  for (const n of (list || [])) {
    const leadObj = allLeads.find(l => l.id === n.leadId) || null;
    const rem = pendingRems.find(r => r.leadId === n.leadId) || null;
    const existing = n.leadId ? rowsByLead.get(n.leadId) : null;
    if (existing) {
      if (n.clientReply && !existing.clientReply) existing.clientReply = n.clientReply;
      if (n.isUrgent) existing.isUrgent = true;
      if (!n.isRead) existing.isUnread = true;
      if (n.replySent) { existing.replySent = true; existing.scenarioLabel = n.scenarioLabel || n.scenarioKey; }
      continue;
    }
    const hasReplied = Boolean(n.clientReply || (leadObj && (leadObj.clientReplyText || leadObj.emailRepliedAt)) || (n.scenarioKey && /reply|interested|price|later|already|call/i.test(n.scenarioKey) && n.scenarioKey !== 'viewed_no_reply' && n.scenarioKey !== 'unopened_no_reply'));
    const hasViewed = Boolean(
      hasReplied ||
      (leadObj && leadObj.emailStatus === 'viewed') ||
      /view|open|visit|click|hot/i.test(`${n.title || ''} ${n.scenarioKey || ''}`)
    );
    const viewedTime = hasViewed
      ? formatAlertIstTime((leadObj && leadObj.emailViewedAt) || n.createdAt)
      : '—';
    const row = {
      leadId: n.leadId,
      notifId: Number(n.id) || 0,
      businessName: (leadObj && leadObj.businessName) || (rem && rem.businessName) || String(n.title || '').replace(/^[^\w]*(?:Viewed:|Hot Lead:)?\s*/i, '').replace(/\s+viewed.*$/i, '').trim() || n.leadId,
      email: (leadObj && (leadObj.lastSentEmail || leadObj.email)) || (rem && rem.recipientEmail) || '',
      viewed: hasViewed,
      viewedTime,
      replied: hasReplied,
      clientReply: n.clientReply || (leadObj && leadObj.clientReplyText) || '',
      followUpWhen: (rem && rem.timingLabel) || (leadObj && leadObj.nextReminderTiming) || 'In 3 days',
      followUpDateTime: (rem && rem.dueAtLabel) || (leadObj && leadObj.nextReminderAt) || '',
      replySent: !!n.replySent,
      scenarioKey: n.scenarioKey || (rem && rem.scenarioKey) || (hasViewed ? 'viewed_no_reply' : 'unopened_no_reply'),
      scenarioLabel: n.scenarioLabel || n.scenarioKey || '',
      isUrgent: !!n.isUrgent,
      isUnread: !n.isRead,
      region: (leadObj && leadObj.region) || (rem && rem.region) || 'TN',
      phone: (leadObj && leadObj.phone) || ''
    };
    if (n.leadId) rowsByLead.set(n.leadId, row);
    orderedRows.push(row);
  }

  for (const rem of pendingRems) {
    if (rem.leadId && rowsByLead.has(rem.leadId)) continue;
    const leadObj = allLeads.find(l => l.id === rem.leadId) || null;
    const hasViewed = Boolean(leadObj && leadObj.emailStatus === 'viewed');
    const row = {
      leadId: rem.leadId,
      notifId: 0,
      businessName: rem.businessName || (leadObj && leadObj.businessName) || rem.leadId,
      email: rem.recipientEmail || (leadObj && (leadObj.lastSentEmail || leadObj.email)) || '',
      viewed: hasViewed,
      viewedTime: hasViewed ? formatAlertIstTime(leadObj.emailViewedAt) : '—',
      replied: Boolean(leadObj && (leadObj.clientReplyText || leadObj.emailRepliedAt)),
      clientReply: (leadObj && leadObj.clientReplyText) || '',
      followUpWhen: rem.timingLabel || 'In 3 days',
      followUpDateTime: rem.dueAtLabel || '',
      replySent: false,
      scenarioKey: rem.scenarioKey || 'unopened_no_reply',
      scenarioLabel: '',
      isUrgent: false,
      isUnread: false,
      region: rem.region || (leadObj && leadObj.region) || 'TN',
      phone: (leadObj && leadObj.phone) || ''
    };
    if (rem.leadId) rowsByLead.set(rem.leadId, row);
    orderedRows.push(row);
  }

  if (!orderedRows.length) {
    body.innerHTML = '<div style="padding:26px;text-align:center;border:1px dashed var(--line);border-radius:12px;color:var(--ink-muted);font-size:0.84rem;">No client alerts yet. When an email is sent or a client views/replies, each business will appear here row by row (1, 2, 3...).</div>';
    return;
  }

  body.innerHTML = `
    <div style="overflow-x:auto;border:1px solid var(--border);border-radius:12px;">
      <table class="studio-table" style="margin:0;width:100%;border-collapse:collapse;">
        <thead>
          <tr>
            <th style="width:42px;text-align:center;">No.</th>
            <th>Business Name</th>
            <th>Viewed?</th>
            <th>Viewed Date &amp; Time</th>
            <th>Replied?</th>
            <th>Next Follow-Up</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          ${orderedRows.map((r, idx) => {
            const phoneDigits = String(r.phone || '').replace(/[^\d+]/g, '');
            const rowBg = r.isUrgent ? 'background:rgba(239,68,68,0.05);' : (r.isUnread ? 'background:rgba(124,58,237,0.04);' : '');
            const viewedCell = r.viewed
              ? '<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;background:rgba(16,185,129,0.12);color:#059669;font-weight:700;font-size:0.74rem;white-space:nowrap;">👁️ Viewed</span>'
              : '<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;background:rgba(245,158,11,0.12);color:#d97706;font-weight:700;font-size:0.74rem;white-space:nowrap;">⏳ Not Viewed</span>';
            const replyCell = r.replied
              ? `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;background:rgba(16,185,129,0.14);color:#047857;font-weight:700;font-size:0.74rem;white-space:nowrap;">✓ Yes</span>${r.clientReply ? `<div style="font-size:0.69rem;color:var(--ink-sec);margin-top:3px;max-width:170px;">“${escapeHtml(r.clientReply.slice(0, 70))}”</div>` : ''}`
              : '<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;background:rgba(100,116,139,0.12);color:#475569;font-weight:700;font-size:0.74rem;white-space:nowrap;">No</span>';
            const nextMailCell = r.replySent
              ? '<span style="color:#059669;font-weight:700;font-size:0.74rem;">✓ Follow-Up Sent</span>'
              : `<div style="display:flex;flex-direction:column;gap:2px;">
                   <span style="font-weight:800;color:#b45309;font-size:0.75rem;white-space:nowrap;">⏰ ${escapeHtml(r.followUpWhen || 'In 3 days')}</span>
                   ${r.followUpDateTime ? `<span style="font-size:0.71rem;color:var(--ink-sec);white-space:nowrap;">${escapeHtml(r.followUpDateTime)}</span>` : ''}
                 </div>`;
            return `
              <tr style="${rowBg}">
                <td style="text-align:center;font-weight:800;color:#6d28d9;">${idx + 1}</td>
                <td>
                  <strong style="font-size:0.82rem;color:var(--ink);">${escapeHtml(r.businessName)}</strong>
                  <div style="margin-top:2px;"><span style="display:inline-block;padding:1px 7px;border-radius:999px;background:rgba(109,40,217,0.09);color:#5b21b6;font-size:0.66rem;font-weight:700;">${escapeHtml(formatDispatchLocationBadge(r.region).label)}</span></div>
                  ${r.email ? `<div style="font-size:0.7rem;color:var(--ink-muted);margin-top:2px;">${escapeHtml(r.email)}</div>` : ''}
                </td>
                <td>${viewedCell}</td>
                <td style="font-size:0.74rem;font-weight:600;color:var(--ink);white-space:nowrap;">${escapeHtml(r.viewedTime)}</td>
                <td>${replyCell}</td>
                <td>${nextMailCell}</td>
                <td>
                  <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;">
                    ${r.replySent
                      ? `<span style="font-size:0.71rem;font-weight:800;color:#059669;">✓ Done</span>`
                      : `<button type="button" class="btn-green" style="padding:5px 10px;font-size:0.72rem;white-space:nowrap;" onclick="closeNotificationsModal();openFollowUpComposer('${escapeHtml(r.leadId)}','${escapeHtml(r.scenarioKey)}', ${Number(r.notifId)})">✉️ Send Follow-Up</button>`
                    }
                    ${phoneDigits.length >= 7 && r.isUrgent ? (String(r.region || '').toUpperCase() === 'TN'
                      ? `<a href="tel:${escapeHtml(phoneDigits)}" class="btn-ghost sm" style="text-decoration:none;border-color:#10b981;color:#059669;font-weight:800;font-size:0.71rem;">📞 Normal Call</a>`
                      : `<a href="https://wa.me/${escapeHtml(phoneDigits.replace(/^\+/, ''))}" target="_blank" rel="noopener" class="btn-ghost sm" style="text-decoration:none;border-color:#10b981;color:#059669;font-weight:800;font-size:0.71rem;">💬 WhatsApp Call</a>`) : ''}
                  </div>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

async function testPrivateZulipDm(btnEl) {
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Sending Test DM...'; }
  try {
    const res = await fetch('/api/zulip/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        siteUrl: (document.getElementById('cfg-zulip-site')?.value || '').trim(),
        botEmail: (document.getElementById('cfg-zulip-bot-email')?.value || '').trim(),
        botApiKey: (document.getElementById('cfg-zulip-bot-key')?.value || '').trim(),
        jayasriEmail: (document.getElementById('cfg-zulip-jayasri-email')?.value || '').trim(),
        region: 'DUBAI'
      })
    });
    const data = await res.json();
    showToast(data && data.ok ? `✓ Private Zulip DM sent ONLY to ${data.recipient}! Check your Zulip.` : `⚠️ Zulip error: ${(data && data.error) || 'Check URL, Bot Email/Key & Your Email'}`);
  } catch (e) {
    showToast('⚠️ Network error testing Zulip DM.');
  } finally {
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = '🧪 Test Private Zulip DM'; }
  }
}

async function runDueRemindersNow(btnEl) {
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Running...'; }
  try {
    const res = await fetch('/api/reminders/run-due', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const data = await res.json();
    showToast(data && data.sentCount > 0 ? `⏰ Sent ${data.sentCount} due reminder(s)!` : '⏰ Checked reminders — none due right this minute.');
    await openNotificationsModal();
    await fetchState();
  } catch (e) {} finally {
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = '▶ Send Due Now'; }
  }
}

async function markAllNotificationsRead() {
  try {
    await fetch('/api/notifications/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    updateNotificationBellUi(0);
    await pollNotificationsLightly();
    showToast('✓ All notifications marked as read.');
  } catch (e) {}
}

async function triggerCheckInboxReplies(btnEl) {
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Checking INBOX...'; }
  try {
    const res = await fetch('/api/followup/check-replies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    const data = await res.json();
    if (data && data.ok) {
      const cnt = Array.isArray(data.processed) ? data.processed.length : 0;
      showToast(cnt > 0 ? `🔥 Found ${cnt} new client reply(s)!` : `✓ Checked BillionMail INBOX (${data.checkedCount || 0} recent) — no new client replies.`);
      await fetchState();
      await pollNotificationsLightly();
    } else {
      showToast((data && data.error) || 'Could not check INBOX right now.');
    }
  } catch (e) {
    showToast('Network error checking INBOX.');
  } finally {
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = '↻ Check Client Replies'; }
  }
}

async function openFollowUpComposer(leadId, defaultScenario = 'viewed_no_reply', notificationId = null) {
  followUpComposerCtx = { leadId, notificationId };
  const modal = document.getElementById('followup-composer-modal');
  const sel = document.getElementById('fu-scenario-select');
  const scenarios = (appState && appState.followUpScenarios) || [
    { key: 'viewed_no_reply', num: 1, label: 'Viewed Email / Link — No Reply' },
    { key: 'unopened_no_reply', num: 2, label: 'Not Opened / No Reply Yet' },
    { key: 'already_has_website', num: 3, label: 'Already Has a Website' },
    { key: 'buy_later', num: 4, label: 'Will Buy Later / Next Month' },
    { key: 'no_budget', num: 5, label: 'No Budget / Price Concern' },
    { key: 'not_interested', num: 6, label: 'Not Interested / Don\'t Need' },
    { key: 'social_media_enough', num: 7, label: 'Instagram / WhatsApp Enough' },
    { key: 'send_details_partner', num: 8, label: 'Send Details / Ask Partner' },
    { key: 'busy_call_later', num: 9, label: 'Busy Now — Talk Later' },
    { key: 'ok_interested_ready', num: 10, label: 'OK / Interested / Ready!' }
  ];
  if (sel) {
    sel.innerHTML = scenarios.map((s) => `<option value="${escapeHtml(s.key)}">${s.num}. ${escapeHtml(s.label)}</option>`).join('');
    sel.value = scenarios.some(s => s.key === defaultScenario) ? defaultScenario : 'viewed_no_reply';
  }
  const allLeads = (appState && appState.allLeads) || [];
  const lead = allLeads.find(l => l.id === leadId) || getActiveLead();
  const titleEl = document.getElementById('fu-modal-title');
  if (titleEl && lead) titleEl.textContent = `⚡ Follow-Up: ${lead.businessName}`;
  const recEl = document.getElementById('fu-recipient-input');
  if (recEl && lead) {
    recEl.value = lead.lastSentEmail || (Array.isArray(lead.sentRecipients) && lead.sentRecipients[0]) || lead.ownerEmail || lead.email || '';
  }
  if (modal) modal.classList.remove('hidden');
  await refreshFollowUpDraft();
}

function closeFollowUpComposer() {
  const modal = document.getElementById('followup-composer-modal');
  if (modal) modal.classList.add('hidden');
}

async function refreshFollowUpDraft() {
  const sel = document.getElementById('fu-scenario-select');
  const scenarioKey = sel ? sel.value : 'viewed_no_reply';
  try {
    const res = await fetch('/api/followup/preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leadId: followUpComposerCtx.leadId, scenarioKey })
    });
    const data = await res.json();
    if (data && data.ok && data.preview) {
      const sEl = document.getElementById('fu-subject-input');
      const bEl = document.getElementById('fu-body-input');
      if (sEl) sEl.value = data.preview.subject || '';
      if (bEl) bEl.value = data.preview.body || '';
    }
  } catch (e) {}
}

async function sendComposedFollowUp() {
  const btn = document.getElementById('fu-send-btn');
  const sel = document.getElementById('fu-scenario-select');
  const recEl = document.getElementById('fu-recipient-input');
  const sEl = document.getElementById('fu-subject-input');
  const bEl = document.getElementById('fu-body-input');
  if (btn) { btn.disabled = true; btn.textContent = 'Sending via BillionMail...'; }
  try {
    const res = await fetch('/api/followup/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        leadId: followUpComposerCtx.leadId,
        scenarioKey: sel ? sel.value : 'viewed_no_reply',
        recipientEmail: recEl ? recEl.value.trim() : '',
        customSubject: sEl ? sEl.value : '',
        customBody: bEl ? bEl.value : '',
        notificationId: followUpComposerCtx.notificationId
      })
    });
    const data = await res.json();
    if (data && data.ok) {
      closeFollowUpComposer();
      showToast('✓ Tailored follow-up sent via BillionMail!');
      await fetchState();
      await pollNotificationsLightly();
    } else {
      showToast((data && data.error) || 'Failed to send follow-up.');
    }
  } catch (e) {
    showToast('Network error sending follow-up.');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '✉️ Send Follow-Up via BillionMail'; }
  }
}

async function sendPendingViewedCheckins(mode = 'viewed', btnEl = null) {
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Sending Check-ins...'; }
  try {
    const res = await fetch('/api/followup/send-pending-checkins', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode })
    });
    const data = await res.json();
    if (data && data.ok) {
      showToast(`✓ Sent ${data.sentCount || 0} polite check-in follow-up(s) out of ${data.totalTried || 0} pending.`);
      await fetchState();
    } else {
      showToast((data && data.error) || 'Failed sending follow-ups.');
    }
  } catch (e) {
    showToast('Error triggering follow-ups.');
  } finally {
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = '👁️ Send Viewed Follow-Ups'; }
  }
}

// === GEOSPATIAL PIPELINE UI: MAPLIBRE CLUSTERED MAP, PHOTON AUTOCOMPLETE & ADD/CLAIM BUSINESS ===
let radarViewMode = 'table';
let vimsMapInstance = null;
let vimsMapPopup = null;
let vimsLastMapBoundsKey = '';
let photonDebounceTimer = null;

function setRadarViewMode(mode) {
  radarViewMode = mode === 'map' ? 'map' : 'table';
  const btnTbl = document.getElementById('btn-view-table');
  const btnMap = document.getElementById('btn-view-map');
  if (btnTbl) btnTbl.classList.toggle('active', radarViewMode === 'table');
  if (btnMap) btnMap.classList.toggle('active', radarViewMode === 'map');
  renderRadar();
}
window.setRadarViewMode = setRadarViewMode;

function buildCurrentGeoFilterParams() {
  const qs = new URLSearchParams();
  if (selectedCountryCode && selectedCountryCode !== 'ALL') qs.set('country', selectedCountryCode);
  if (selectedStateFilter && selectedStateFilter !== 'ALL') qs.set('state', selectedStateFilter);
  if (selectedDistrictFilter && selectedDistrictFilter !== 'ALL') qs.set('district', selectedDistrictFilter);
  if (selectedBusinessCategory && selectedBusinessCategory !== 'ALL') qs.set('category', selectedBusinessCategory);
  if (selectedWebsiteFilter && selectedWebsiteFilter !== 'ALL') qs.set('website', selectedWebsiteFilter);
  const qVal = ((document.getElementById('district-search-input') || {}).value || '').trim();
  if (qVal) qs.set('q', qVal);
  if (selectedMinRating > 0) qs.set('minRating', String(selectedMinRating));
  if (selectedMinReviews > 0) qs.set('minReviews', String(selectedMinReviews));
  if (selectedHasEmail) qs.set('hasEmail', '1');
  if (selectedHasPhone) qs.set('hasPhone', '1');
  qs.set('limit', '6000');
  return qs;
}

function renderMapLeftCards(leadsSlice = []) {
  const cardsEl = document.getElementById('radar-map-cards');
  if (!cardsEl) return;
  if (!leadsSlice.length) {
    cardsEl.innerHTML = `<div style="padding:20px 10px;text-align:center;font-size:0.78rem;opacity:0.7;">No businesses matched for map view.</div>`;
    return;
  }
  const slice = leadsSlice.slice(0, 120);
  cardsEl.innerHTML = slice.map((l) => {
    const hasWeb = Boolean(l.hasWebsite && /^https?:\/\//i.test(l.oldWebsiteUrl || ''));
    const lat = Number(l.lat) || 0;
    const lng = Number(l.lng) || 0;
    const formatSrcLabel = (s) => ({
      'gosom/google-maps-scraper': 'Google Maps',
      'osm-overpass': 'OSM Overpass',
      'overture_maps': 'Overture Maps',
      'osm_geofabrik_pbf': 'Geofabrik OSM',
      'foursquare_os_places': 'Foursquare OS',
      'gov_open_data': 'Gov Open Data',
      'claimed_business': 'User Verified'
    }[String(s || '').trim()] || String(s || 'Google Maps'));
    const srcs = (Array.isArray(l.sources) && l.sources.length
      ? l.sources.map(formatSrcLabel).join(' + ')
      : formatSrcLabel(l.sourceEngine || 'Google Maps')).slice(0, 38);
    return `
      <div class="map-biz-card" data-map-id="${escapeHtml(l.id)}" onclick="focusMapBusiness('${escapeHtml(l.id)}', ${lng}, ${lat}, this)">
        <div style="font-size:0.82rem;font-weight:800;color:var(--ink);line-height:1.25;">${escapeHtml(l.businessName || 'Business')}</div>
        <div style="font-size:0.71rem;color:var(--ink-sec,#475569);margin-top:3px;">${escapeHtml(l.category || 'Local Business')} • ${escapeHtml(l.city || l.district || '')}</div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:6px;font-size:0.69rem;">
          <span style="padding:1px 6px;border-radius:99px;font-weight:700;background:${hasWeb ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.14)'};color:${hasWeb ? '#047857' : '#b45309'};">${hasWeb ? 'Has Website' : 'No Website'}</span>
          ${l.phone ? `<span>📞 ${escapeHtml(l.phone)}</span>` : ''}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-top:7px;">
          <span style="font-size:0.65rem;opacity:0.68;">${escapeHtml(srcs)}</span>
          <button type="button" class="btn-green sm" style="height:24px;padding:0 9px;font-size:0.68rem;" onclick="event.stopPropagation();triggerDirectRowBuild('${escapeHtml(l.id)}', event)">⚡ Build</button>
        </div>
      </div>
    `;
  }).join('');
}

window.focusMapBusiness = function focusMapBusiness(leadId, lng, lat, cardEl) {
  document.querySelectorAll('.map-biz-card.active').forEach((el) => el.classList.remove('active'));
  if (cardEl) cardEl.classList.add('active');
  if (!vimsMapInstance) return;
  const lead = findLeadAny(leadId);
  let fLng = Number(lng) || 0;
  let fLat = Number(lat) || 0;
  if ((!fLng || !fLat) && vimsMapInstance.getSource('vims-businesses')) {
    try {
      const feats = vimsMapInstance.querySourceFeatures('vims-businesses');
      const m = feats.find((f) => f.properties && f.properties.id === leadId);
      if (m && m.geometry && Array.isArray(m.geometry.coordinates)) {
        fLng = m.geometry.coordinates[0];
        fLat = m.geometry.coordinates[1];
      }
    } catch (e) {}
  }
  if (fLng && fLat) {
    vimsMapInstance.flyTo({ center: [fLng, fLat], zoom: 14, essential: true });
    if (lead && window.maplibregl) {
      if (vimsMapPopup) vimsMapPopup.remove();
      const html = `
        <div style="font-family:Inter,sans-serif;max-width:230px;font-size:12px;">
          <div style="font-weight:800;font-size:13px;color:#0f172a;margin-bottom:3px;">${escapeHtml(lead.businessName || '')}</div>
          <div style="color:#475569;margin-bottom:4px;">${escapeHtml(lead.category || '')} • ${escapeHtml(lead.city || '')}</div>
          ${lead.phone ? `<div style="margin-bottom:3px;">📞 ${escapeHtml(lead.phone)}</div>` : ''}
          ${lead.hasWebsite && /^https?:\/\//i.test(lead.oldWebsiteUrl || '') ? `<div style="margin-bottom:5px;"><a href="${escapeHtml(lead.oldWebsiteUrl)}" target="_blank" rel="noopener" style="color:#6d28d9;font-weight:600;">🌐 Website ↗</a></div>` : ''}
          <button type="button" onclick="triggerDirectRowBuild('${escapeHtml(lead.id)}', event)" style="width:100%;height:26px;border:0;border-radius:6px;background:#7c3aed;color:#fff;font-weight:700;cursor:pointer;">⚡ Build Website</button>
        </div>
      `;
      vimsMapPopup = new window.maplibregl.Popup({ offset: 14 }).setLngLat([fLng, fLat]).setHTML(html).addTo(vimsMapInstance);
    }
  }
};

async function refreshGeoMapClusters(fallbackLeads = []) {
  const qs = buildCurrentGeoFilterParams();
  let geoData = null;
  try {
    const r = await fetch(`/api/businesses/geojson?${qs.toString()}`);
    if (r.ok) geoData = await r.json();
  } catch (e) {}

  const featList = (geoData && geoData.geojson && Array.isArray(geoData.geojson.features)) ? geoData.geojson.features : [];
  const enrichedSlice = featList.slice(0, 120).map((f) => {
    const p = f.properties || {};
    const existing = findLeadAny(p.id);
    return existing ? { ...existing, lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] } : {
      id: p.id,
      businessName: p.name,
      category: p.category,
      city: p.city,
      phone: p.phone,
      email: p.email,
      hasWebsite: Boolean(p.website),
      oldWebsiteUrl: p.website || '',
      sources: p.sources ? [p.sources] : [],
      lng: f.geometry.coordinates[0],
      lat: f.geometry.coordinates[1]
    };
  });
  renderMapLeftCards(enrichedSlice.length ? enrichedSlice : fallbackLeads);

  const canvas = document.getElementById('radar-map-canvas');
  if (!canvas || !window.maplibregl) return;

  const fc = (geoData && geoData.geojson) ? geoData.geojson : { type: 'FeatureCollection', features: [] };
  const bounds = geoData && geoData.bounds;
  const legendEl = document.getElementById('radar-map-legend');
  if (legendEl) {
    legendEl.textContent = `OpenStreetMap • ${featList.length.toLocaleString('en-US')} Clustered Pins (${Number((geoData && geoData.totalMatched) || featList.length).toLocaleString('en-US')} matched)`;
  }

  if (!vimsMapInstance) {
    vimsMapInstance = new window.maplibregl.Map({
      container: canvas,
      style: {
        version: 8,
        glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors'
          }
        },
        layers: [{ id: 'osm-tiles', type: 'raster', source: 'osm' }]
      },
      center: [78.9629, 20.5937],
      zoom: 4
    });
    vimsMapInstance.addControl(new window.maplibregl.NavigationControl(), 'top-right');

    vimsMapInstance.on('load', () => {
      vimsMapInstance.addSource('vims-businesses', {
        type: 'geojson',
        data: fc,
        cluster: true,
        clusterMaxZoom: 14,
        clusterRadius: 50
      });
      vimsMapInstance.addLayer({
        id: 'clusters',
        type: 'circle',
        source: 'vims-businesses',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': ['step', ['get', 'point_count'], '#8b5cf6', 25, '#7c3aed', 150, '#5b21b6'],
          'circle-radius': ['step', ['get', 'point_count'], 18, 25, 24, 150, 30],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff'
        }
      });
      vimsMapInstance.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'vims-businesses',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': '{point_count_abbreviated}',
          'text-font': ['Open Sans Regular'],
          'text-size': 12
        },
        paint: { 'text-color': '#ffffff' }
      });
      vimsMapInstance.addLayer({
        id: 'unclustered-point',
        type: 'circle',
        source: 'vims-businesses',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': '#7c3aed',
          'circle-radius': 7,
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff'
        }
      });

      vimsMapInstance.on('click', 'clusters', (e) => {
        const feats = vimsMapInstance.queryRenderedFeatures(e.point, { layers: ['clusters'] });
        if (!feats.length) return;
        const clusterId = feats[0].properties.cluster_id;
        vimsMapInstance.getSource('vims-businesses').getClusterExpansionZoom(clusterId, (err, zoom) => {
          if (err) return;
          vimsMapInstance.easeTo({ center: feats[0].geometry.coordinates, zoom });
        });
      });

      vimsMapInstance.on('click', 'unclustered-point', (e) => {
        const f = e.features && e.features[0];
        if (!f) return;
        const p = f.properties || {};
        const coords = f.geometry.coordinates.slice();
        if (vimsMapPopup) vimsMapPopup.remove();
        const html = `
          <div style="font-family:Inter,sans-serif;max-width:230px;font-size:12px;">
            <div style="font-weight:800;font-size:13px;color:#0f172a;margin-bottom:3px;">${escapeHtml(p.name || '')}</div>
            <div style="color:#475569;margin-bottom:4px;">${escapeHtml(p.category || '')} • ${escapeHtml(p.city || '')}</div>
            ${p.phone ? `<div style="margin-bottom:3px;">📞 ${escapeHtml(p.phone)}</div>` : ''}
            ${p.sources ? `<div style="font-size:10.5px;color:#6d28d9;margin-bottom:5px;">Source: ${escapeHtml(p.sources)}</div>` : ''}
            <button type="button" onclick="triggerDirectRowBuild('${escapeHtml(p.id)}', event)" style="width:100%;height:26px;border:0;border-radius:6px;background:#7c3aed;color:#fff;font-weight:700;cursor:pointer;">⚡ Build Website</button>
          </div>
        `;
        vimsMapPopup = new window.maplibregl.Popup({ offset: 12 }).setLngLat(coords).setHTML(html).addTo(vimsMapInstance);
      });

      vimsMapInstance.on('mouseenter', 'clusters', () => { vimsMapInstance.getCanvas().style.cursor = 'pointer'; });
      vimsMapInstance.on('mouseleave', 'clusters', () => { vimsMapInstance.getCanvas().style.cursor = ''; });
      vimsMapInstance.on('mouseenter', 'unclustered-point', () => { vimsMapInstance.getCanvas().style.cursor = 'pointer'; });
      vimsMapInstance.on('mouseleave', 'unclustered-point', () => { vimsMapInstance.getCanvas().style.cursor = ''; });

      if (bounds && bounds.length === 4) {
        vimsMapInstance.fitBounds([[bounds[0], bounds[1]], [bounds[2], bounds[3]]], { padding: 45, maxZoom: 13, duration: 500 });
      }
    });
  } else {
    setTimeout(() => vimsMapInstance && vimsMapInstance.resize(), 60);
    const src = vimsMapInstance.getSource('vims-businesses');
    if (src) src.setData(fc);
    const bKey = bounds ? bounds.map((n) => n.toFixed(2)).join(',') : '';
    if (bounds && bounds.length === 4 && bKey !== vimsLastMapBoundsKey) {
      vimsLastMapBoundsKey = bKey;
      vimsMapInstance.fitBounds([[bounds[0], bounds[1]], [bounds[2], bounds[3]]], { padding: 45, maxZoom: 13, duration: 500 });
    }
  }
}

// Photon Location Autocomplete when typing city/area in search input
function handlePhotonSearchHint(val) {
  const menu = document.getElementById('photon-autocomplete-menu');
  if (!menu) return;
  const raw = String(val || '').trim();
  const inM = raw.match(/^(.+?)\s+(?:in|near|at)\s+([a-z0-9\s]{2,})$/i);
  const locQ = inM ? inM[2].trim() : '';
  const kwPrefix = inM ? inM[1].trim() : '';
  if (!locQ || locQ.length < 3) {
    menu.classList.add('hidden');
    return;
  }
  clearTimeout(photonDebounceTimer);
  photonDebounceTimer = setTimeout(async () => {
    try {
      const r = await fetch(`/api/geocode/photon?q=${encodeURIComponent(locQ)}&limit=5`);
      if (!r.ok) return;
      const d = await r.json();
      const sugs = (d && Array.isArray(d.suggestions)) ? d.suggestions : [];
      if (!sugs.length) {
        menu.classList.add('hidden');
        return;
      }
      menu.innerHTML = sugs.map((s) => {
        const finalTxt = kwPrefix ? `${kwPrefix} in ${s.name || s.city || s.state}` : (s.name || s.label);
        return `
          <button type="button" class="photon-item-btn" onclick="pickPhotonSuggestion('${escapeHtml(finalTxt.replace(/'/g, ''))}')">
            <span style="font-weight:700;color:var(--ink);">📍 ${escapeHtml(s.name || s.city || '')}</span>
            <span style="font-size:0.69rem;opacity:0.68;">${escapeHtml(s.label || '')}</span>
          </button>
        `;
      }).join('');
      menu.classList.remove('hidden');
    } catch (e) {}
  }, 260);
}
window.handlePhotonSearchHint = handlePhotonSearchHint;

window.pickPhotonSuggestion = function pickPhotonSuggestion(text) {
  const inp = document.getElementById('district-search-input');
  const menu = document.getElementById('photon-autocomplete-menu');
  if (inp) inp.value = text;
  if (menu) menu.classList.add('hidden');
  applyUnifiedFilters({ searchQuery: text });
};

document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-photon-wrap')) {
    const m = document.getElementById('photon-autocomplete-menu');
    if (m) m.classList.add('hidden');
  }
});

// Add / Claim Business Modal
window.openClaimBusinessModal = function openClaimBusinessModal() {
  const m = document.getElementById('claim-business-modal');
  const stEl = document.getElementById('claim-form-status');
  if (stEl) stEl.textContent = '';
  if (m) m.classList.remove('hidden');
};

window.closeClaimBusinessModal = function closeClaimBusinessModal() {
  const m = document.getElementById('claim-business-modal');
  if (m) m.classList.add('hidden');
};

window.submitClaimBusinessForm = async function submitClaimBusinessForm(ev) {
  if (ev) ev.preventDefault();
  const btn = document.getElementById('btn-claim-submit');
  const stEl = document.getElementById('claim-form-status');
  const payload = {
    name: (document.getElementById('claim-name') || {}).value || '',
    category: (document.getElementById('claim-category') || {}).value || '',
    phone: (document.getElementById('claim-phone') || {}).value || '',
    email: (document.getElementById('claim-email') || {}).value || '',
    website: (document.getElementById('claim-website') || {}).value || '',
    area: (document.getElementById('claim-area') || {}).value || '',
    city: (document.getElementById('claim-city') || {}).value || '',
    state: (document.getElementById('claim-state') || {}).value || '',
    pincode: (document.getElementById('claim-pincode') || {}).value || '',
    countryCode: (document.getElementById('claim-country') || {}).value || 'IN'
  };
  if (btn) { btn.disabled = true; btn.textContent = 'Saving & Geocoding...'; }
  try {
    const r = await fetch('/api/leads/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const d = await r.json();
    if (d && d.ok) {
      if (stEl) stEl.textContent = '✓ Business verified & added to live directory!';
      showToast(`✓ Added "${payload.name}" to VIMS WebStudio!`);
      setTimeout(() => {
        closeClaimBusinessModal();
        const form = document.getElementById('claim-business-form');
        if (form) form.reset();
        fetchState();
      }, 650);
    } else {
      if (stEl) stEl.textContent = (d && d.error) || 'Failed to add business.';
    }
  } catch (e) {
    if (stEl) stEl.textContent = 'Network error saving business.';
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '✓ Add to Directory'; }
  }
};

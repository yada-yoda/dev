/* ============================================================
   The Ledger — Inventory Application
   Pure vanilla JS, localStorage persistence
   Features: UPC lookup, barcode scanning, Beanie DB auto-fill,
             Multi-format import/export
   ============================================================ */

const APP_VERSION = '1.4.1';

// What the UI prints where a value is missing (P&L rows, card SKU, days,
// suggested price). An en dash reads as "nothing here" without looking
// like a minus sign or a sentence break.
const NO_VALUE = '\u2013';

const STORAGE_KEY = 'theLedger.inventory.v1';
const SETTINGS_KEY = 'theLedger.settings.v1';
// Set ONLY when the user clicks "Exit demo" — that's an explicit "I want
// to start fresh, don't auto-demo me again." Auto-demo otherwise fires on
// every load when there's no inventory data and the user hasn't signed in,
// so visitors keep seeing the populated app even on repeat visits.
const DEMO_DISMISSED_KEY = 'theLedger.demoDismissed.v1';

// Backend for "Import from an eBay or Poshmark listing" (the inven-worker
// repo). A static page can't reach either site itself: listing pages 403
// anything that isn't a real browser, and eBay's Browse API needs an app
// secret. The Worker does the lookup and proxies the photos with CORS; until
// its eBay keys are configured it answers not_configured for eBay links and
// the card says so instead of failing.
const LISTING_WORKER_URL = 'https://inven-worker.sevendwarfs.workers.dev';
// Listings can carry two dozen photos; the form keeps the first few so a
// single import doesn't push a dozen 900px images into local storage.
const EBAY_IMPORT_MAX_PHOTOS = 8;
// Photo backfill attaches fewer per item: it can run over hundreds of items.
const BACKFILL_MAX_PHOTOS = 6;
const BACKFILL_DELAY_MS = 300;
// Title match score (shared tokens / tokens in the shorter title) at or above
// which a closet match is accepted without asking.
const BACKFILL_AUTO_SCORE = 0.75;

const DEFAULT_FIELDS = {
  id: '', name: '', category: 'Beanie Baby', sku: '', upc: '',
  brand: '', model: '', size: '', color: '', material: '',
  country: '', location: '', quantity: 1,
  // Beanie-specific
  bb_year: '', bb_birthday: '', bb_poem: '',
  bb_swing_gen: '', bb_tush_gen: '',
  bb_swing_cond: 'Mint (no creases/bends)', bb_tush_cond: 'Mint',
  bb_style_num: '', bb_pellets: '',
  bb_errors: '', bb_rarity: '',
  // Variations (each one is unique — tye-dye, hand-painted, color-varied)
  has_variations: false, variation_description: '',
  // Condition
  condition: 'Like New / Excellent Used', condition_notes: '',
  has_packaging: 'No',
  environment: 'Smoke-free & Pet-free home',
  authentication: '',
  // Listing
  listing_title: '', listing_desc: '',
  listing_desc_ebay: '', listing_desc_poshmark: '',
  tags: '',
  cost: '', price: '', min_price: '', sold_price: '',
  // Additional cost basis
  item_tax: '', other_expenses: '', other_expenses_notes: '',
  status: 'Draft', sold_platform: '',
  date_listed: '', date_sold: '', date_shipped: '',
  url_poshmark: '', url_ebay: '',
  ebay_item_number: '', poshmark_order_number: '',
  // Private: who bought it (disputes, repeat customers). Never written into
  // the Poshmark TXT or eBay File Exchange listing exports.
  buyer: '',
  // Pricing research (manual entries with date stamps)
  research_ebay_avg: '', research_ebay_date: '', research_ebay_notes: '',
  research_poshmark_avg: '', research_poshmark_date: '', research_poshmark_notes: '',
  research_guide_avg: '', research_guide_date: '', research_guide_notes: '',
  // Shipping
  weight_value: '', weight_unit: 'oz', dim_unit: 'in',
  box_length: '', box_width: '', box_height: '',
  package_type: 'Padded Mailer / Bubble Mailer',
  carrier: 'USPS Ground Advantage',
  ship_cost: '',     // Postage charged to buyer (kept name for back-compat)
  postage_paid: '',  // Actual label cost we paid
  tracking_number: '', // Carrier tracking number from the label
  ship_notes: '',
  // Platform fees (filled when sold; Auto-fill button computes standard rates)
  fee_ebay_insertion: '',
  fee_ebay_fvf: '',
  fee_ebay_fvf_shipping: '',
  fee_ebay_per_order: '',
  fee_poshmark: '',
  fee_paypal: '',
  fee_other: '', fee_other_notes: '',
  // Photos & notes
  photos: [], private_notes: '',
  // Activity log and sync/reminder state. Objects here are only templates:
  // normalizeItem gives every item its own copy.
  history: [], original_price: '', listing_sync: {}, reminders: {},
  // Meta
  created_at: '', updated_at: ''
};

// Select options whose wording changed. Older saves are mapped on load so the
// select still matches them and the listing description reads cleanly.
const LEGACY_VALUES = {
  has_packaging: {
    'Yes \u2014 Original Box': 'Yes, original box',
    'Yes \u2014 Original Bag': 'Yes, original bag',
  },
};
function normalizeItem(item) {
  if (!item) return item;
  Object.entries(LEGACY_VALUES).forEach(([field, map]) => {
    if (map[item[field]]) item[field] = map[item[field]];
  });
  if (!Array.isArray(item.history) || item.history === DEFAULT_FIELDS.history) item.history = [];
  ['listing_sync', 'reminders'].forEach(k => {
    const v = item[k];
    if (!v || typeof v !== 'object' || Array.isArray(v) || v === DEFAULT_FIELDS[k]) item[k] = {};
  });
  if (typeof item.original_price !== 'string') {
    item.original_price = item.original_price == null ? '' : String(item.original_price);
  }
  return item;
}

// ============ STATE ============
let state = {
  items: [],
  settings: { view: 'grid' },
  currentEditId: null,
  currentPhotos: [],
  filter: { search: '', category: '', status: '', sort: 'created_desc' },
  scanner: { stream: null, detector: null, loop: null },
  demoMode: false,
  // Signed-in only: reminder settings (meta/reminders), run status
  // (meta/reminderRuns), and whether the worker has reminders switched on.
  reminderSettings: null, reminderRuns: null, reminderRunsState: 'idle',
  remindersConfigured: false, healthChecked: false,
  // Editor working copy of the item's reminder controls and the history notes
  // to write on save (see applyReminderEdits).
  editReminders: null, editReminderNotes: {}
};

// ============ STORAGE ============
function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) state.items = JSON.parse(saved).map(normalizeItem);
    const settings = localStorage.getItem(SETTINGS_KEY);
    if (settings) state.settings = { ...state.settings, ...JSON.parse(settings) };
  } catch (e) {
    console.error('Load failed:', e);
    toast('Could not load saved data', 'error');
  }
}

function saveState() {
  // Demo mode is purely in-memory — never persist.
  if (state.demoMode) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
  } catch (e) {
    console.error('Save failed:', e);
    toast('Save failed: browser storage may be full. Export a backup.', 'error');
  }
}

// ============ UTIL ============
function uid() { return 'it_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function nowISO() { return new Date().toISOString(); }
function formatMoney(v) {
  const n = parseFloat(v);
  if (!isFinite(n) || n === 0) return '';
  return '$' + n.toFixed(2);
}
function money2(v) {
  const n = parseFloat(v);
  return isFinite(n) ? n.toFixed(2) : '';
}

// ============ ACTIVITY LOG ============
// Append-only. Entries: { at, source, kind, field?, from?, to?, note? }.
const HISTORY_MONEY_FIELDS = ['price', 'original_price', 'cost', 'sold_price'];
const HISTORY_FIELDS = {
  name: 'Name', sku: 'SKU', category: 'Category', condition: 'Condition',
  price: 'Price', original_price: 'First asking price', cost: 'Cost',
  quantity: 'Quantity', location: 'Location', status: 'Status',
  date_listed: 'Date listed', sold_platform: 'Sold on', sold_price: 'Sold price',
  date_sold: 'Date sold', date_shipped: 'Date shipped', buyer: 'Buyer',
  url_ebay: 'eBay link', url_poshmark: 'Poshmark link',
  ebay_item_number: 'eBay item number', tracking_number: 'Tracking number'
};

function recordHistory(item, entry) {
  if (!Array.isArray(item.history)) item.history = [];
  item.history.push({ at: nowISO(), ...entry });
}

function historyValue(field, v) {
  if (v == null) return '';
  if (HISTORY_MONEY_FIELDS.includes(field)) return money2(v);
  return String(v).trim();
}

// One user-source entry per changed field between two item snapshots.
function recordFieldChanges(item, prev) {
  Object.keys(HISTORY_FIELDS).forEach(field => {
    const from = historyValue(field, prev[field]);
    const to = historyValue(field, item[field]);
    if (from === to) return;
    recordHistory(item, {
      source: 'user',
      kind: field === 'price' ? 'price' : field === 'status' ? 'status' : 'field',
      field, from, to
    });
  });
}

function recordPhotoChange(item, beforeCount, afterCount, source) {
  const diff = afterCount - beforeCount;
  if (!diff) return;
  const n = Math.abs(diff);
  recordHistory(item, {
    source, kind: 'photos',
    note: `${diff > 0 ? 'Added' : 'Removed'} ${n} photo${n === 1 ? '' : 's'}`
  });
}

// ============ REMINDER RULES ============
// Hand-copied subset of the worker's rules.js (PLAN section 3). Same names and
// logic; diff the two when either changes. Dates are YYYY-MM-DD strings.
const DEFAULT_REMINDER_SETTINGS = {
  enabled: false, interval_days: 90, recipient_email: '', format: 'digest',
  send_hour_local: 9, timezone: 'America/New_York', item_overrides_enabled: true,
  platforms: { ebay: true, poshmark: false }, sync_enabled: true
};
const INACTIVE_SYNC_STATES = ['ended', 'sold_out', 'not_for_sale'];
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function reminderParts(now, tz) {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit'
  });
  const out = {};
  f.formatToParts(now instanceof Date ? now : new Date(now)).forEach(p => { out[p.type] = p.value; });
  return out;
}
function localDate(now, tz) {
  const p = reminderParts(now, tz);
  return `${p.year}-${p.month}-${p.day}`;
}
function localHour(now, tz) { return Number(reminderParts(now, tz).hour) % 24; }

function isValidDate(s) {
  const m = DATE_RE.exec(String(s || ''));
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}
function toLocalDate(value, tz) {
  if (value == null || value === '') return '';
  const s = String(value);
  if (isValidDate(s)) return s;
  const t = Date.parse(s);
  return Number.isFinite(t) ? localDate(new Date(t), tz) : '';
}
function addDays(date, n) {
  const m = DATE_RE.exec(date);
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + n)).toISOString().slice(0, 10);
}

function remOf(item) { return (item && item.reminders) || {}; }
function syncStateOf(item, platform) {
  const ls = (item && item.listing_sync) || {};
  return (ls[platform] && ls[platform].state) || 'unknown';
}

function effectiveInterval(item, settings) {
  if (settings.item_overrides_enabled) {
    const v = remOf(item).interval_days;
    if (typeof v === 'number' && Number.isFinite(v) && v >= 7 && v <= 365) return Math.round(v);
  }
  return settings.interval_days;
}
function effectiveEnabled(item, settings) {
  if (!settings.enabled) return false;
  if (settings.item_overrides_enabled && remOf(item).enabled === false) return false;
  return true;
}
function statusPlatforms(item, settings) {
  const st = String((item && item.status) || '');
  const out = [];
  if (settings.platforms.ebay && (st === 'Listed - eBay' || st === 'Listed - Both')) out.push('ebay');
  if (settings.platforms.poshmark && (st === 'Listed - Poshmark' || st === 'Listed - Both')) out.push('poshmark');
  return out;
}
function qualifyingPlatforms(item, settings) {
  return statusPlatforms(item, settings).filter(p => !INACTIVE_SYNC_STATES.includes(syncStateOf(item, p)));
}
function qualifies(item, settings) { return qualifyingPlatforms(item, settings).length > 0; }
function isSnoozed(item, today) {
  const s = remOf(item).snooze_until;
  return isValidDate(s) && s > today;
}
// 'ok' | 'disabled' | 'not_qualifying' | 'no_date' | 'snoozed'
function eligibilityReason(item, settings, today) {
  if (!effectiveEnabled(item, settings)) return 'disabled';
  if (!qualifies(item, settings)) return 'not_qualifying';
  if (!isValidDate(item.date_listed)) return 'no_date';
  if (isSnoozed(item, today)) return 'snoozed';
  return 'ok';
}
function isEligible(item, settings, today) { return eligibilityReason(item, settings, today) === 'ok'; }
function countdownBase(item, settings) {
  const r = remOf(item);
  return toLocalDate(r.last_sent_at, settings.timezone)
    || toLocalDate(r.reset_at, settings.timezone)
    || (isValidDate(item.date_listed) ? item.date_listed : '');
}
function nextAt(item, settings) {
  const base = countdownBase(item, settings);
  if (!base) return '';
  const due = addDays(base, effectiveInterval(item, settings));
  const snooze = remOf(item).snooze_until;
  return isValidDate(snooze) && snooze > due ? snooze : due;
}
function isDue(item, settings, today) {
  const base = countdownBase(item, settings);
  return !!base && addDays(base, effectiveInterval(item, settings)) <= today;
}
function daysRemaining(item, settings, today) {
  const n = nextAt(item, settings);
  return n ? daysBetween(today, n) : null;
}
function listingAgeDays(item, today) {
  return isValidDate(item.date_listed) ? daysBetween(item.date_listed, today) : null;
}

function normalizeReminderSettings(raw) {
  const s = raw || {};
  const d = DEFAULT_REMINDER_SETTINGS;
  const p = s.platforms || {};
  const int = (v, lo, hi, dflt) => {
    const n = typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);
    return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n) : dflt;
  };
  return {
    enabled: s.enabled === true,
    interval_days: int(s.interval_days, 7, 365, d.interval_days),
    recipient_email: typeof s.recipient_email === 'string' ? s.recipient_email.trim() : '',
    format: s.format === 'individual' ? 'individual' : 'digest',
    send_hour_local: int(s.send_hour_local, 0, 23, d.send_hour_local),
    timezone: validTimeZone(s.timezone) ? s.timezone : browserTimeZone(),
    item_overrides_enabled: s.item_overrides_enabled !== false,
    platforms: { ebay: p.ebay !== false, poshmark: p.poshmark === true },
    sync_enabled: s.sync_enabled !== false
  };
}

function validTimeZone(tz) {
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return !!tz; } catch (e) { return false; }
}

function browserTimeZone() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_REMINDER_SETTINGS.timezone; }
  catch (e) { return DEFAULT_REMINDER_SETTINGS.timezone; }
}

// Settings used for display: the saved ones when signed in, else the defaults
// (90 days) so the demo still shows ages.
function activeReminderSettings() {
  return state.reminderSettings || normalizeReminderSettings({ timezone: browserTimeZone() });
}
function reminderToday(settings) { return localDate(new Date(), settings.timezone); }

function slug(s) { return (s || '').toString().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
function csvEscape(v) {
  if (v === null || v === undefined) return '';
  const s = String(v);
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}
function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function toast(msg, type = '') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast show ' + type;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 3400);
}

function confirmDialog(title, message, options = {}) {
  return new Promise(resolve => {
    const modal = document.getElementById('confirmModal');
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmMessage').textContent = message;
    const ok = document.getElementById('confirmOk');
    const cancel = document.getElementById('confirmCancel');
    ok.textContent = options.okLabel || 'Confirm';
    cancel.textContent = options.cancelLabel || 'Cancel';
    ok.className = 'btn ' + (options.okClass || 'btn-danger');
    modal.classList.add('open');
    const cleanup = (result) => {
      modal.classList.remove('open');
      ok.onclick = null; cancel.onclick = null;
      ok.textContent = 'Confirm';
      ok.className = 'btn btn-danger';
      cancel.textContent = 'Cancel';
      resolve(result);
    };
    ok.onclick = () => cleanup(true);
    cancel.onclick = () => cleanup(false);
    modal.querySelector('.modal-backdrop').onclick = () => cleanup(false);
  });
}

// ============ SKU GEN ============
function nextSku(category) {
  const prefix = (category === 'Beanie Baby') ? 'BB-' : (slug(category).slice(0, 3).toUpperCase() + '-');
  let max = 0;
  state.items.forEach(it => {
    if (it.sku && it.sku.startsWith(prefix)) {
      const num = parseInt(it.sku.slice(prefix.length), 10);
      if (isFinite(num) && num > max) max = num;
    }
  });
  return prefix + String(max + 1).padStart(4, '0');
}

// ============ RENDER ============
function render() {
  renderStats();
  const filtered = applyFilters(state.items);
  const grid = document.getElementById('itemGrid');
  const table = document.getElementById('itemTable');
  const empty = document.getElementById('emptyState');
  const noMatch = document.getElementById('noMatchState');
  const count = document.getElementById('resultCount');
  const view = state.settings.view;

  if (state.items.length === 0) {
    grid.style.display = 'none';
    table.style.display = 'none';
    noMatch.classList.remove('visible');
    empty.classList.add('visible');
    count.textContent = '';
    return;
  }

  empty.classList.remove('visible');
  count.textContent = `${filtered.length} of ${state.items.length} items`;

  if (filtered.length === 0) {
    grid.style.display = 'none';
    table.style.display = 'none';
    document.getElementById('noMatchDetail').textContent = describeActiveFilters();
    noMatch.classList.add('visible');
    populateCategoryFilter();
    return;
  }
  noMatch.classList.remove('visible');

  if (view === 'grid') {
    grid.style.display = '';
    table.style.display = 'none';
    grid.innerHTML = filtered.map(renderCard).join('');
  } else {
    grid.style.display = 'none';
    table.style.display = '';
    table.innerHTML = renderTable(filtered);
  }

  document.querySelectorAll('[data-edit-id]').forEach(el => {
    el.addEventListener('click', () => openEditor(el.dataset.editId));
    // Cards and rows carry tabindex="0" so keyboard users can open them too.
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openEditor(el.dataset.editId);
      }
    });
  });
  // Mark sold lives inside the clickable card/row: swallow its click and key
  // events so they never reach the open-editor handlers above.
  document.querySelectorAll('[data-sold-id]').forEach(btn => {
    btn.addEventListener('click', e => { e.stopPropagation(); openSoldModal(btn.dataset.soldId); });
    btn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
  });
  populateCategoryFilter();
}

// One sentence naming every filter that is hiding items, for the
// "No items match" panel. Sort order never hides anything, so it's skipped.
function describeActiveFilters() {
  const { search, category, status, scope } = state.filter;
  const parts = [];
  if (search) parts.push(`search "${search}"`);
  if (category) parts.push(`category ${category}`);
  if (status) parts.push(`status ${status}`);
  if (scope === 'active') parts.push('the Active card');
  if (scope === 'sold') parts.push('the Sold card');
  if (scope === 'aging') parts.push('the Aging card');
  const total = state.items.length;
  const lead = parts.length ? `Filtering by ${parts.join(', ')}.` : 'The current filters hide every item.';
  return `${lead} Clear filters to see all ${total} item${total === 1 ? '' : 's'}.`;
}

function clearFilters() {
  state.filter = { ...state.filter, search: '', category: '', status: '', scope: '' };
  document.getElementById('searchInput').value = '';
  document.getElementById('filterCategory').value = '';
  document.getElementById('filterStatus').value = '';
  render();
  document.getElementById('searchInput').focus();
}

// Local calendar date as YYYY-MM-DD. toISOString() is UTC, which rolls over
// to tomorrow during a US evening.
function localDateStr(d = new Date()) {
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Ship-by = date sold + 3 business days (Sat/Sun skipped): the handling
// window Poshmark shows on the order page. Only for items still in "Sold"
// with no shipped date; returns null otherwise.
const SHIP_BY_BUSINESS_DAYS = 3;
function shipByInfo(item) {
  if (item.status !== 'Sold' || item.date_shipped) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(item.date_sold || '');
  if (!m) return null;
  const due = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  let added = 0;
  while (added < SHIP_BY_BUSINESS_DAYS) {
    due.setDate(due.getDate() + 1);
    const wd = due.getDay();
    if (wd !== 0 && wd !== 6) added++;
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return {
    label: due.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    late: today > due
  };
}

function shipByHtml(item) {
  const s = shipByInfo(item);
  if (!s) return '';
  return `<span class="ship-by${s.late ? ' late' : ''}">Ship by ${s.label}${s.late ? ' (late)' : ''}</span>`;
}

// Aging = listed on a platform the settings cover, listing still live, and
// listed at least the effective interval. Works with default settings when
// signed out so the demo shows it too.
function isAging(item, s, today) {
  if (!String(item.status || '').startsWith('Listed')) return false;
  if (!qualifies(item, s)) return false;
  const age = listingAgeDays(item, today);
  return age != null && age >= effectiveInterval(item, s);
}

// { text, cls } for the "Listed N days" note, or null when it does not apply.
function ageInfo(item) {
  if (!String(item.status || '').startsWith('Listed')) return null;
  const s = activeReminderSettings();
  const today = reminderToday(s);
  const live = statusPlatforms(item, { ...s, platforms: { ebay: true, poshmark: true } });
  if (live.length && live.every(p => ['ended', 'sold_out'].includes(syncStateOf(item, p)))) {
    return { text: 'Listing ended', cls: ' warn' };
  }
  const age = listingAgeDays(item, today);
  if (age == null) return null;
  if (effectiveEnabled(item, s) && qualifies(item, s) && !isSnoozed(item, today) && isDue(item, s, today)) {
    return { text: 'Reminder due', cls: ' warn' };
  }
  return { text: `Listed ${age} day${age === 1 ? '' : 's'}`, cls: age >= effectiveInterval(item, s) ? ' warn' : '' };
}

function ageHtml(item) {
  const a = ageInfo(item);
  return a ? `<span class="age-note${a.cls}">${a.text}</span>` : '';
}

function renderStats() {
  const total = state.items.length;
  const active = state.items.filter(i => ['Listed - Poshmark','Listed - eBay','Listed - Both','Ready to List'].includes(i.status)).length;
  const sold = state.items.filter(i => ['Sold','Shipped'].includes(i.status)).length;
  const value = state.items.reduce((sum, i) => {
    const price = parseFloat(i.price) || 0;
    return (['Sold','Shipped','Archived'].includes(i.status)) ? sum : sum + price;
  }, 0);
  document.getElementById('statTotal').textContent = total;
  document.getElementById('statActive').textContent = active;
  document.getElementById('statSold').textContent = sold;
  document.getElementById('statValue').textContent = '$' + value.toFixed(0);
  const rs = activeReminderSettings();
  const rToday = reminderToday(rs);
  const aging = state.items.filter(i => isAging(i, rs, rToday));
  const agingValue = aging.reduce((sum, i) => sum + (parseFloat(i.price) || 0), 0);
  document.getElementById('statAging').textContent = aging.length;
  document.getElementById('statAgingBtn').title =
    `Listed longer than ${rs.interval_days} days. Asking value $${agingValue.toFixed(2)}.`;
  // Reflect current scope filter on the stat cards
  const scope = state.filter.scope || '';
  document.querySelectorAll('.stat[data-scope]').forEach(el => {
    const elScope = el.dataset.scope;
    const matches = (elScope === 'all' && !scope) || (elScope === scope);
    el.classList.toggle('selected', matches);
  });
}

// Statuses that can still be marked sold from the grid/table: anything not
// already sold, shipped, or archived.
const MARK_SOLD_STATUSES = ['Draft', 'Ready to List', 'Listed - Poshmark', 'Listed - eBay', 'Listed - Both'];

function markSoldButton(item) {
  if (!MARK_SOLD_STATUSES.includes(item.status || 'Draft')) return '';
  return `<button type="button" class="btn btn-ghost btn-sold" data-sold-id="${escapeHtml(item.id)}" aria-label="Mark ${escapeHtml(item.name || 'Untitled')} as sold">Mark sold</button>`;
}

function renderCard(item) {
  const img = (item.photos && item.photos[0])
    ? `<img src="${item.photos[0]}" alt="${escapeHtml(item.name)}" />`
    : `<span class="card-image-placeholder">
        <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="20" cy="22" r="6"/><circle cx="44" cy="22" r="6"/>
          <circle cx="32" cy="34" r="14"/>
          <circle cx="26" cy="32" r="1.5" fill="currentColor"/><circle cx="38" cy="32" r="1.5" fill="currentColor"/>
          <path d="M 28 40 Q 32 42.5 36 40" stroke-linecap="round"/>
        </svg>
      </span>`;
  const metaParts = [];
  if (item.category) metaParts.push(escapeHtml(item.category));
  if (item.bb_year) metaParts.push(escapeHtml(item.bb_year));
  if (item.brand && item.category !== 'Beanie Baby') metaParts.push(escapeHtml(item.brand));
  if (item.location) metaParts.push(escapeHtml(item.location));

  const statusClass = 'status-' + slug(item.status || 'draft');
  const price = item.status === 'Sold' || item.status === 'Shipped'
    ? (item.sold_price ? `<span class="card-price sold">${formatMoney(item.sold_price)}</span>` : `<span class="card-price no-price">Sold</span>`)
    : (item.price ? `<span class="card-price">${formatMoney(item.price)}</span>` : `<span class="card-price no-price">unpriced</span>`);

  return `
    <div class="item-card" data-edit-id="${item.id}" tabindex="0" role="button" aria-label="Edit ${escapeHtml(item.name || 'Untitled')}">
      <div class="card-image">${img}</div>
      <div class="card-body">
        <div class="card-sku">${escapeHtml(item.sku || NO_VALUE)}</div>
        <div class="card-name">${escapeHtml(item.name || 'Untitled')}</div>
        <div class="card-meta">${metaParts.map((p, i) => i === 0 ? p : `<span class="card-meta-dot">·</span>${p}`).join(' ')}</div>
        ${shipByHtml(item)}${ageHtml(item)}
        <div class="card-footer">
          ${price}
          <span class="status-badge ${statusClass}">${escapeHtml(item.status || 'Draft')}</span>
        </div>
        ${markSoldButton(item)}
      </div>
    </div>`;
}

function renderTable(items) {
  const L = escapeHtml;
  return `<table><thead><tr>
    <th>SKU</th><th>Name</th><th>Category</th><th>Year</th>
    <th>Condition</th><th>Status</th><th>Price</th><th>Location</th>
  </tr></thead><tbody>${items.map(i => `
    <tr data-edit-id="${i.id}" tabindex="0" aria-label="Edit ${L(i.name || 'Untitled')}">
      <td class="col-thumb" aria-hidden="true">${(i.photos && i.photos[0]) ? `<img src="${i.photos[0]}" alt="" />` : ''}</td>
      <td class="col-sku" data-label="SKU">${L(i.sku || NO_VALUE)}</td>
      <td class="col-name" data-label="Name">${L(i.name || 'Untitled')}</td>
      <td data-label="Category">${L(i.category || '')}</td>
      <td data-label="Year">${L(i.bb_year || '')}</td>
      <td data-label="Condition">${L(i.condition || '')}</td>
      <td class="col-status" data-label="Status"><span class="status-badge status-${slug(i.status || 'draft')}">${L(i.status || 'Draft')}</span>${shipByHtml(i)}${ageHtml(i)}${markSoldButton(i)}</td>
      <td class="col-price" data-label="Price">${formatMoney(i.status === 'Sold' || i.status === 'Shipped' ? i.sold_price : i.price) || NO_VALUE}</td>
      <td data-label="Location">${L(i.location || '')}</td>
    </tr>`).join('')}</tbody></table>`;
}

function populateCategoryFilter() {
  const sel = document.getElementById('filterCategory');
  const current = sel.value;
  const cats = [...new Set(state.items.map(i => i.category).filter(Boolean))].sort();
  sel.innerHTML = '<option value="">All Categories</option>' + cats.map(c => `<option value="${escapeHtml(c)}"${c === current ? ' selected' : ''}>${escapeHtml(c)}</option>`).join('');
}

// ============ FILTERS ============
// Active = items currently for sale or queued to list. Drafts are excluded
// because the stat-card count (renderStats) also excludes them — keep
// these two definitions in sync.
const ACTIVE_STATUSES = ['Ready to List', 'Listed - Poshmark', 'Listed - eBay', 'Listed - Both'];
const SOLD_STATUSES = ['Sold', 'Shipped'];

function applyFilters(items) {
  const { search, category, status, sort, scope } = state.filter;
  const rs = activeReminderSettings();
  const rToday = reminderToday(rs);
  let result = items.filter(i => {
    if (scope === 'aging' && !isAging(i, rs, rToday)) return false;
    if (scope === 'active' && !ACTIVE_STATUSES.includes(i.status)) return false;
    if (scope === 'sold' && !SOLD_STATUSES.includes(i.status)) return false;
    if (category && i.category !== category) return false;
    if (status && i.status !== status) return false;
    if (search) {
      const q = search.toLowerCase();
      const blob = [i.name, i.sku, i.upc, i.brand, i.tags, i.location, i.listing_title, i.bb_year, i.category, i.buyer, i.tracking_number]
        .join(' ').toLowerCase();
      if (!blob.includes(q)) return false;
    }
    return true;
  });
  const sorters = {
    created_desc: (a, b) => (b.created_at || '').localeCompare(a.created_at || ''),
    created_asc: (a, b) => (a.created_at || '').localeCompare(b.created_at || ''),
    name_asc: (a, b) => (a.name || '').localeCompare(b.name || ''),
    name_desc: (a, b) => (b.name || '').localeCompare(a.name || ''),
    price_desc: (a, b) => (parseFloat(b.price) || 0) - (parseFloat(a.price) || 0),
    price_asc: (a, b) => (parseFloat(a.price) || 0) - (parseFloat(b.price) || 0),
    sku_asc: (a, b) => (a.sku || '').localeCompare(b.sku || '', undefined, { numeric: true }),
    // Blank dates sort last.
    listed_asc: (a, b) => blankLast(isValidDate(a.date_listed) ? a.date_listed : '', isValidDate(b.date_listed) ? b.date_listed : ''),
    next_reminder: (a, b) => blankLast(nextAt(a, rs), nextAt(b, rs)),
  };
  result.sort(sorters[sort] || sorters.created_desc);
  return result;
}

function blankLast(a, b) {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a.localeCompare(b);
}

// ============ EDITOR ============
function setFieldValue(el, value) {
  if (!el || el.type === 'file') return;
  if (el.type === 'checkbox') {
    el.checked = !!value;
  } else {
    el.value = value ?? '';
  }
}

function syncVariationFieldVisibility() {
  const toggle = document.getElementById('hasVariationsToggle');
  const field = document.getElementById('variationDescField');
  if (!toggle || !field) return;
  field.style.display = toggle.checked ? '' : 'none';
}

// ============ PRICING RESEARCH ============
// Estimate net after typical platform fees:
//   Poshmark — 20% on sales >= $15, flat $2.95 below; we use the 80% rule
//              for any price (close enough for the suggest panel).
//   eBay     — ~13% final value fee + tiny payment-processing flat. We
//              approximate as 87% of asking price.
const POSHMARK_NET_RATE = 0.80;
const EBAY_NET_RATE     = 0.87;
const STALE_DAYS = 30;

function isResearchStale(dateStr) {
  if (!dateStr) return false;
  const t = Date.parse(dateStr);
  if (isNaN(t)) return false;
  const daysOld = (Date.now() - t) / (1000 * 60 * 60 * 24);
  return daysOld > STALE_DAYS;
}

function updateResearchSummary() {
  const form = document.getElementById('itemForm');
  if (!form) return;

  const ebayVal = parseFloat(form.elements.research_ebay_avg.value);
  const poshVal = parseFloat(form.elements.research_poshmark_avg.value);
  const guideVal = parseFloat(form.elements.research_guide_avg.value);

  const present = [ebayVal, poshVal, guideVal].filter(v => isFinite(v) && v > 0);
  const valueEl = document.getElementById('suggestedPrice');
  const subEl   = document.getElementById('suggestedSub');
  const useBtn  = document.getElementById('useSuggestedPrice');
  const marginRow = document.getElementById('marginRow');

  if (present.length === 0) {
    valueEl.textContent = NO_VALUE;
    valueEl.classList.add('empty');
    subEl.textContent = 'Fill in any platform above';
    useBtn.disabled = true;
    marginRow.hidden = true;
  } else {
    const avg = present.reduce((a, b) => a + b, 0) / present.length;
    valueEl.textContent = '$' + avg.toFixed(2);
    valueEl.classList.remove('empty');
    subEl.textContent = `Average of ${present.length} ${present.length === 1 ? 'source' : 'sources'}`;
    useBtn.disabled = false;
    useBtn.dataset.value = avg.toFixed(2);

    // Margin estimate uses the suggested avg as the asking price proxy
    const cost = parseFloat(form.elements.cost.value) || 0;
    const poshNet = avg * POSHMARK_NET_RATE;
    const ebayNet = avg * EBAY_NET_RATE;
    document.getElementById('marginPoshmark').textContent = '$' + poshNet.toFixed(2);
    document.getElementById('marginEbay').textContent = '$' + ebayNet.toFixed(2);
    if (cost > 0) {
      const poshProfit = poshNet - cost;
      const ebayProfit = ebayNet - cost;
      const psub = document.getElementById('marginPoshmarkSub');
      const esub = document.getElementById('marginEbaySub');
      psub.textContent = (poshProfit >= 0 ? 'Profit ' : 'Loss ') + '$' + Math.abs(poshProfit).toFixed(2) + ' over $' + cost.toFixed(2) + ' cost';
      esub.textContent = (ebayProfit >= 0 ? 'Profit ' : 'Loss ') + '$' + Math.abs(ebayProfit).toFixed(2) + ' over $' + cost.toFixed(2) + ' cost';
      document.getElementById('marginPoshmark').classList.toggle('profit', poshProfit >= 0);
      document.getElementById('marginPoshmark').classList.toggle('loss', poshProfit < 0);
      document.getElementById('marginEbay').classList.toggle('profit', ebayProfit >= 0);
      document.getElementById('marginEbay').classList.toggle('loss', ebayProfit < 0);
    } else {
      document.getElementById('marginPoshmarkSub').innerHTML = '&nbsp;';
      document.getElementById('marginEbaySub').innerHTML = '&nbsp;';
      document.getElementById('marginPoshmark').classList.remove('profit', 'loss');
      document.getElementById('marginEbay').classList.remove('profit', 'loss');
    }
    marginRow.hidden = false;
  }

  // Stale badges
  const platformDates = {
    ebay: form.elements.research_ebay_date.value,
    poshmark: form.elements.research_poshmark_date.value,
    guide: form.elements.research_guide_date.value
  };
  Object.entries(platformDates).forEach(([key, date]) => {
    const badge = document.querySelector(`.research-stale[data-stale-for="${key}"]`);
    if (badge) badge.hidden = !isResearchStale(date);
  });
}

function openEditor(id = null) {
  const modal = document.getElementById('itemModal');
  const form = document.getElementById('itemForm');
  form.reset();
  state.currentEditId = id;
  state.currentPhotos = [];
  state.pendingImport = null;

  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === 'basics'));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.dataset.panel === 'basics'));
  document.getElementById('upcStatus').textContent = '';
  document.getElementById('upcStatus').className = 'lookup-status';
  setListingImportStatus('');
  document.getElementById('beanieLookupResults').classList.remove('open');

  let item;
  if (id) {
    item = state.items.find(i => i.id === id);
    if (!item) return;
    document.getElementById('modalEyebrow').textContent = `Entry · ${item.sku || NO_VALUE}`;
    document.getElementById('modalTitle').textContent = item.name || 'Untitled';
    document.getElementById('deleteBtn').style.display = '';
    Object.entries(item).forEach(([k, v]) => {
      setFieldValue(form.elements[k], v);
    });
    state.currentPhotos = [...(item.photos || [])];
  } else {
    item = { ...DEFAULT_FIELDS };
    document.getElementById('modalEyebrow').textContent = 'New Entry';
    document.getElementById('modalTitle').textContent = 'Catalogue Item';
    document.getElementById('deleteBtn').style.display = 'none';
    Object.entries(DEFAULT_FIELDS).forEach(([k, v]) => {
      const el = form.elements[k];
      if (!el) return;
      if (el.type === 'checkbox') {
        el.checked = !!v;
      } else if (el.type !== 'file' && v !== '' && v != null) {
        el.value = v;
      }
    });
    form.elements.sku.value = nextSku(form.elements.category.value);
  }

  toggleBeanieTab(form.elements.category.value);
  syncVariationFieldVisibility();
  updateResearchSummary();
  updatePnl();
  renderPhotoPreview();
  updateTitleCount();
  renderHistory(id ? item : null);
  state.editReminders = pickReminderControls(id ? item.reminders : null);
  state.editReminderNotes = {};
  document.getElementById('remSnoozeSel').selectedIndex = 0;
  setReminderControlValues();
  renderListingBlock();
  modal.classList.add('open');
  setTimeout(() => form.elements.name.focus(), 100);
}

function closeEditor() {
  document.getElementById('itemModal').classList.remove('open');
  state.currentEditId = null;
  state.currentPhotos = [];
  state.pendingImport = null;
  document.getElementById('beanieSuggest').classList.remove('open');
}

function toggleBeanieTab(category) {
  const tab = document.getElementById('beanieTab');
  tab.style.display = (category === 'Beanie Baby') ? '' : 'none';
}

function updateTitleCount() {
  const input = document.querySelector('[name="listing_title"]');
  const counter = document.getElementById('titleCount');
  if (input && counter) {
    const len = input.value.length;
    counter.textContent = `${len} / 80${len > 50 ? ' (over Poshmark limit)' : ''}`;
    counter.className = 'char-count' + (len > 80 ? ' error' : len > 50 ? ' over' : '');
  }
}

// ============ HISTORY TAB ============
function historySourceLabel(e) {
  switch (e.source) {
    case 'user': return { text: 'You', cls: 'you' };
    case 'import': return { text: 'Import', cls: 'import' };
    case 'backfill': return { text: 'Backfill', cls: 'import' };
    case 'reminder': return { text: 'Reminder', cls: 'reminder' };
    case 'sync': {
      const note = String(e.note || '');
      if (/poshmark/i.test(note)) return { text: 'Poshmark sync', cls: 'poshmark' };
      if (/ebay/i.test(note)) return { text: 'eBay sync', cls: 'ebay' };
      return { text: 'Sync', cls: 'ebay' };
    }
    default: return { text: 'System', cls: 'import' };
  }
}

function historySentence(e) {
  const note = e.note ? String(e.note) : '';
  if (e.kind === 'created') return 'Created';
  if (e.kind === 'price' || e.kind === 'status' || e.kind === 'field') {
    const label = HISTORY_FIELDS[e.field] || e.field || 'Field';
    let s;
    if (e.from && e.to) s = `${label} ${e.from} to ${e.to}`;
    else if (e.to) s = `${label} set to ${e.to}`;
    else s = `${label} cleared`;
    return note ? `${s} (${note})` : s;
  }
  if (e.kind === 'reminder') return note || 'Reminder sent';
  return note || 'Updated';
}

function historyDate(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function renderHistory(item) {
  const list = document.getElementById('historyList');
  if (!list) return;
  const entries = item && Array.isArray(item.history) ? item.history.filter(e => e && typeof e === 'object') : [];
  if (!entries.length) {
    list.innerHTML = '<p class="hist-empty">No changes recorded yet.</p>';
    return;
  }
  // Same-second entries keep their stored order: reverse a copy, then a stable sort on time.
  const rows = entries.slice().reverse().sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
  list.innerHTML = '<ol class="hist-list">' + rows.map(e => {
    const src = historySourceLabel(e);
    return `<li class="hist-row"><span class="hist-meta"><time datetime="${escapeHtml(e.at || '')}">${escapeHtml(historyDate(e.at))}</time> <span class="hist-pill hist-${src.cls}">${escapeHtml(src.text)}</span></span><span class="hist-text">${escapeHtml(historySentence(e))}</span></li>`;
  }).join('') + '</ol>';
}

async function saveItem(e) {
  e.preventDefault();
  const form = document.getElementById('itemForm');
  const data = {};
  Array.from(form.elements).forEach(el => {
    if (!el.name) return;
    data[el.name] = (el.type === 'checkbox') ? el.checked : el.value;
  });

  if (remIntervalInvalid) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === 'listing'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.dataset.panel === 'listing'));
    $id('remItemInterval').focus();
    toast('Fix the reminder interval first', 'error');
    return;
  }
  if (!data.name.trim()) { toast('Name is required', 'error'); return; }
  if (!data.sku.trim()) { toast('SKU is required', 'error'); return; }
  const dup = state.items.find(i => i.sku === data.sku && i.id !== state.currentEditId);
  if (dup) { toast(`SKU "${data.sku}" is already used by "${dup.name}"`, 'error'); return; }

  data.quantity = parseInt(data.quantity, 10) || 1;
  data.photos = state.currentPhotos;

  const pendingImport = state.pendingImport;
  let savedItem;
  if (state.currentEditId) {
    const idx = state.items.findIndex(i => i.id === state.currentEditId);
    if (idx >= 0) {
      const prev = state.items[idx];
      data.id = state.currentEditId;
      data.created_at = prev.created_at || nowISO();
      data.updated_at = nowISO();
      const next = normalizeItem({ ...DEFAULT_FIELDS, ...prev, ...data });
      // A listing import is logged as one entry, not itemised field by field.
      if (!pendingImport) recordFieldChanges(next, prev);
      // First price change: keep the old price as the first asking price (not itemised).
      if (!historyValue('original_price', next.original_price)
          && historyValue('price', prev.price) !== historyValue('price', next.price)
          && historyValue('price', prev.price)) {
        next.original_price = historyValue('price', prev.price);
      }
      recordPhotoChange(next, (prev.photos || []).length, (next.photos || []).length, 'user');
      applyReminderEdits(next, prev);
      if (pendingImport) {
        recordHistory(next, { source: 'import', kind: 'imported', note: `Filled ${pendingImport.filled} field${pendingImport.filled === 1 ? '' : 's'} from ${pendingImport.platform} listing` });
      }
      state.items[idx] = next;
      savedItem = next;
    }
  } else {
    data.id = uid();
    data.created_at = nowISO();
    data.updated_at = nowISO();
    savedItem = normalizeItem({ ...DEFAULT_FIELDS, ...data });
    recordHistory(savedItem, { source: 'user', kind: 'created' });
    applyReminderEdits(savedItem, null);
    if (pendingImport) {
      recordHistory(savedItem, { source: 'import', kind: 'imported', note: `Filled ${pendingImport.filled} field${pendingImport.filled === 1 ? '' : 's'} from ${pendingImport.platform} listing` });
    }
    state.items.unshift(savedItem);
  }
  state.pendingImport = null;
  saveState();
  closeEditor();
  render();
  toast('Saved', 'success');

  await persistItemPhotos(savedItem);
}

// Cloud half of a save: when signed in, upload any base64 photos to Storage,
// swap them for their URLs, then write the item to Firestore. Resolves true
// when every photo made it, false when the upload failed (the item still
// reaches the cloud, without the new photos; they stay on this device). Does
// nothing when signed out. Shared by the editor's save and the photo backfill.
async function persistItemPhotos(savedItem) {
  if (!savedItem || !isSignedIn()) return true;
  try {
    const hasBase64 = (savedItem.photos || []).some(p => typeof p === 'string' && p.startsWith('data:'));
    if (hasBase64 && window.firebaseStorageApi) {
      const urls = await Promise.all((savedItem.photos || []).map(async (p) => {
        if (typeof p === 'string' && p.startsWith('data:')) {
          return await window.firebaseStorageApi.uploadPhoto(cloudUid, savedItem.id, p);
        }
        return p;
      }));
      savedItem.photos = urls;
      const idx = state.items.findIndex(i => i.id === savedItem.id);
      if (idx >= 0) state.items[idx].photos = urls;
      saveState();
      render();
    }
    cloudSaveItemSafe(savedItem);
    return true;
  } catch (err) {
    console.error('Photo upload failed:', err);
    toast('Photo upload failed. The item saved to the cloud without its new photos; they stay on this device.', 'error');
    cloudSaveItemSafe(savedItem);
    return false;
  }
}

async function deleteCurrentItem() {
  if (!state.currentEditId) return;
  const item = state.items.find(i => i.id === state.currentEditId);
  if (!item) return;
  const ok = await confirmDialog('Delete Item', `Permanently delete "${item.name}"? This cannot be undone.`);
  if (!ok) return;
  const deletedId = state.currentEditId;
  state.items = state.items.filter(i => i.id !== deletedId);
  saveState();
  cloudDeleteItemSafe(deletedId);
  if (isSignedIn() && window.firebaseStorageApi) {
    window.firebaseStorageApi.deleteItemPhotos(cloudUid, deletedId);
  }
  closeEditor();
  render();
  toast('Item deleted', 'success');
}

// ============ UPC LOOKUP ============
async function lookupUPC(upc) {
  const status = document.getElementById('upcStatus');
  const code = upc.replace(/\D/g, '');
  if (code.length < 8) {
    status.textContent = 'Enter at least 8 digits';
    status.className = 'lookup-status error';
    return;
  }

  status.textContent = 'Looking up product data…';
  status.className = 'lookup-status loading';

  // Try multiple free APIs in sequence.
  // 1) Open Food Facts (free, no key) - general products despite the name
  // 2) Open Library - books (ISBN)
  const results = await Promise.allSettled([
    fetchOpenFoodFacts(code),
    (code.length === 10 || code.length === 13) ? fetchOpenLibrary(code) : Promise.reject()
  ]);

  let found = null;
  for (const r of results) {
    if (r.status === 'fulfilled' && r.value) { found = r.value; break; }
  }

  if (found) {
    applyProductData(found);
    status.innerHTML = `Found via <strong>${escapeHtml(found.source)}</strong>. Review the auto-filled fields.`;
    status.className = 'lookup-status success';
  } else {
    status.innerHTML = `No match found in public databases. This is normal for vintage and collectible items, so fill in the details manually. The UPC is saved for reference.`;
    status.className = 'lookup-status';
  }
}

async function fetchOpenFoodFacts(code) {
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json`);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.status !== 1 || !data.product) return null;
    const p = data.product;
    return {
      source: 'Open Food Facts',
      name: p.product_name || p.generic_name || '',
      brand: p.brands || '',
      country: p.countries || '',
      material: p.packaging || '',
      size: p.quantity || '',
      image: (p.image_front_url || p.image_url || '')
    };
  } catch (e) { return null; }
}

async function fetchOpenLibrary(isbn) {
  try {
    const res = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${encodeURIComponent(isbn)}&format=json&jscmd=data`);
    if (!res.ok) return null;
    const data = await res.json();
    const key = `ISBN:${isbn}`;
    if (!data[key]) return null;
    const b = data[key];
    return {
      source: 'Open Library',
      name: b.title || '',
      brand: (b.authors && b.authors[0]) ? b.authors[0].name : '',
      model: b.publishers && b.publishers[0] ? b.publishers[0].name : '',
      country: '',
      size: b.number_of_pages ? b.number_of_pages + ' pages' : '',
      material: 'Book',
      image: (b.cover && (b.cover.large || b.cover.medium)) || ''
    };
  } catch (e) { return null; }
}

function applyProductData(data) {
  const form = document.getElementById('itemForm');
  // Only fill empty fields — don't overwrite user-entered data
  const setIfEmpty = (name, value) => {
    if (!value) return;
    const el = form.elements[name];
    if (el && !el.value) el.value = value;
  };
  setIfEmpty('name', data.name);
  setIfEmpty('brand', data.brand);
  setIfEmpty('country', data.country);
  setIfEmpty('material', data.material);
  setIfEmpty('size', data.size);
  setIfEmpty('model', data.model);

  // If there's an image and user has no photos, try to add it
  if (data.image && state.currentPhotos.length === 0) {
    addPhotoFromUrl(data.image).catch(() => {/* ignore */});
  }

  // Switch category away from Beanie Baby if it was the default and this looks non-Beanie
  const cat = form.elements.category;
  if (cat.value === 'Beanie Baby' && data.source !== 'Ty') {
    if (data.material === 'Book') cat.value = 'Books / Media';
    else cat.value = 'Other';
    toggleBeanieTab(cat.value);
  }
}

// Resolves true once the photo is in state.currentPhotos (false on any
// failure, never throws) so callers can add several in a known order.
async function addPhotoFromUrl(url) {
  const data = await fetchPhotoDataUrl(url);
  if (!data) return false;
  state.currentPhotos.push(data);
  renderPhotoPreview();
  return true;
}

// Downloads an image and returns it downscaled to 900px as a data URL, or
// null on any failure (CORS, network, non-image). Never throws.
async function fetchPhotoDataUrl(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = e => resolve(e.target.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    return await downscaleImage(dataUrl, 900);
  } catch (e) { return null; /* CORS or network issue; caller decides */ }
}

// Sequential on purpose: the gallery order on eBay is the order the seller
// chose, and the first photo becomes the card thumbnail.
async function addPhotosFromUrls(urls) {
  let added = 0;
  for (const u of urls) {
    if (await addPhotoFromUrl(u)) added++;
  }
  return added;
}

// ============ LISTING IMPORT (eBay + Poshmark) ============

function setListingImportStatus(html, cls = '') {
  const el = document.getElementById('ebayImportStatus');
  if (!el) return;
  el.innerHTML = html;
  el.className = 'lookup-status' + (cls ? ' ' + cls : '');
}

// One lookup against the Worker. Resolves { ok:true, item } or
// { ok:false, error, message, httpStatus }; only a network failure throws.
// Shared by the Add Item card and the photo backfill.
async function fetchListing(raw) {
  const res = await fetch(`${LISTING_WORKER_URL}/listing?url=${encodeURIComponent(raw)}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok || !data.item) {
    return { ok: false, error: data.error || '', message: data.message || '', httpStatus: res.status };
  }
  return { ok: true, item: { ...data.item, source: data.item.source || data.source || '' } };
}

function listingSource(item) {
  if (item.source === 'ebay' || item.source === 'poshmark') return item.source;
  if (item.url_poshmark && !item.url_ebay && !item.ebay_item_number) return 'poshmark';
  return 'ebay';
}

async function importFromListing(raw) {
  const input = String(raw || '').trim();
  const btn = document.getElementById('ebayImportBtn');
  if (!input) {
    setListingImportStatus('Paste an eBay or Poshmark listing link, or an eBay item number, first', 'error');
    return;
  }
  btn.disabled = true;
  setListingImportStatus('Fetching the listing…', 'loading');
  try {
    const r = await fetchListing(input);
    if (!r.ok) {
      const msg = r.error === 'not_configured'
        ? 'eBay import is not switched on yet: the lookup service is still waiting for its eBay API keys. Add the item by hand for now.'
        : (r.message || (r.error === 'not_found'
          ? 'The lookup service did not find that listing. Check the link, or it may not support this kind of link yet.'
          : `Listing lookup failed (${r.httpStatus}). Check the link and try again.`));
      setListingImportStatus(escapeHtml(msg), 'error');
      return;
    }
    const item = r.item;
    const source = listingSource(item);
    const { filled, statusNote, conditionFromDescription: condFromDesc } = applyListing(item);
    // Logged as one 'imported' entry when the editor is saved.
    state.pendingImport = filled > 0 ? { platform: source === 'poshmark' ? 'Poshmark' : 'eBay', filled } : null;
    const title = `<strong>${escapeHtml(item.title)}</strong>`;
    let note = statusNote ? ' ' + escapeHtml(statusNote) : '';
    if (!item.ended && source === 'poshmark' && ['not_for_sale', 'reserved'].includes(item.status)) {
      note += ` Note: Poshmark shows this listing as ${item.status === 'reserved' ? 'reserved' : 'not for sale'}.`;
    }
    if (condFromDesc) note += ' Condition read from the description.';

    let photoNote = '';
    const wanted = (item.photos || []).slice(0, EBAY_IMPORT_MAX_PHOTOS);
    if (wanted.length && state.currentPhotos.length === 0) {
      setListingImportStatus(`Imported ${title}. Pulling ${wanted.length} photo${wanted.length === 1 ? '' : 's'}…`, 'loading');
      const added = await addPhotosFromUrls(wanted);
      photoNote = added
        ? `, ${added} photo${added === 1 ? '' : 's'}`
        : ' (photos could not be downloaded)';
    }
    setListingImportStatus(`Imported ${title}: ${filled} field${filled === 1 ? '' : 's'}${photoNote} filled. Review before saving.${note}`, 'success');
  } catch (err) {
    console.error('Listing import failed:', err);
    setListingImportStatus('Could not reach the listing lookup service. Check your connection and try again.', 'error');
  } finally {
    btn.disabled = false;
  }
}

// Listing condition text -> the form's 8-level scale. Order matters: the
// specific phrases sit above the generic ones they contain.
const LISTING_CONDITION_MAP = [
  [/new with tags|\bnwt\b/i, 'New With Tags (NWT)'],
  [/new without tags|new w\/o|\bnwot\b|new without box|new \(other\)|new other|open box/i, 'New Without Tags (NWOT)'],
  [/with defects|with imperfections|refurbished/i, 'New With Defects'],
  [/^new$|brand new|new in box|new with box/i, 'New With Tags (NWT)'],
  [/like new|excellent|\bmint\b/i, 'Like New / Excellent Used'],
  [/very good/i, 'Very Good'],
  [/\bgood\b/i, 'Good'],
  [/acceptable|\bfair\b/i, 'Fair'],
  [/parts|not working|\bpoor\b/i, 'Poor / For Parts'],
  [/used|pre-owned/i, 'Good'],
];
// "Used" tells a reseller nothing: Poshmark has only NWT and Used, and sellers
// often write the real condition in the first lines of the description.
const GENERIC_CONDITION_RE = /^(used|pre-?owned)$/i;

function conditionFromDescription(description, allowTags) {
  const d = String(description || '').slice(0, 300).toLowerCase();
  if (!d) return '';
  if (/\bnwot\b|new without tags|new w\/o/.test(d)) return 'New Without Tags (NWOT)';
  if (allowTags && /\bnwt\b|new with tags/.test(d)) return 'New With Tags (NWT)';
  if (/brand new|never worn/.test(d)) return 'New Without Tags (NWOT)';
  return '';
}

// Returns { value, fromDescription }. value '' = no opinion. The description
// only decides when the raw condition is empty or generic.
function mapListingCondition(text, description) {
  const t = String(text || '').trim();
  if (!t || GENERIC_CONDITION_RE.test(t)) {
    const fromDesc = conditionFromDescription(description, !t);
    if (fromDesc) return { value: fromDesc, fromDescription: true };
  }
  if (!t) return { value: '', fromDescription: false };
  for (const [re, value] of LISTING_CONDITION_MAP) {
    if (re.test(t)) return { value, fromDescription: false };
  }
  return { value: '', fromDescription: false };
}

// Category path (eBay "Toys & Hobbies|Beanbag Plush|Ty|Beanie Babies-Original",
// Poshmark "Men|Shirts|Tees - Short Sleeve") plus the title -> one of the
// form's categories. Empty string = no opinion.
function mapListingCategory(item) {
  const text = `${item.title || ''} ${item.category_path || ''}`.toLowerCase();
  const segs = String(item.category_path || '').toLowerCase().split('|').map(s => s.trim()).filter(Boolean);
  const top = segs[0] || '';
  const second = segs[1] || '';
  const sub = segs.slice(1).join(' | ');
  const all = segs.join(' | ');
  if (/beanie bab|ty beanie|beanie buddies|teenie beanie/.test(text)) return 'Beanie Baby';
  if (/plush|stuffed animal|beanbag/.test(text)) return 'Plush / Stuffed Animal';
  if (/trading card|sports cards|ccg|non-sport/.test(all)) return 'Trading Cards';
  // Poshmark: Women / Men / Kids, then a department.
  if (top === 'women' || top === 'men' || top === 'kids') {
    if (top === 'kids' && /^toys/.test(second)) return 'Toys & Collectibles';
    if (/^shoes/.test(second)) return 'Shoes';
    if (/^(bags|accessories|hats|belts|sunglasses|wallets)/.test(second)) return 'Accessories';
    if (/^(jewelry|watches)/.test(second)) return 'Jewelry';
    return 'Clothing';
  }
  if (top === 'home') {
    return /games|toys/.test(second) ? 'Toys & Collectibles' : 'Home & Decor';
  }
  if (top === 'electronics') return 'Electronics';
  if (top === 'pets') return 'Other';
  // eBay: shoes / accessories only exist as sub-categories of the clothing
  // umbrella; tested anywhere else, "Action Figures & Accessories" would match too.
  if (/clothing, shoes & accessories/.test(top)) {
    if (/\bshoes\b|footwear|sneakers|boots/.test(sub)) return 'Shoes';
    if (/jewelry|watches/.test(sub)) return 'Jewelry';
    if (/accessor|handbag|\bbags\b|wallet|\bhats\b|belts|sunglasses/.test(sub)) return 'Accessories';
    return 'Clothing';
  }
  if (/jewelry/.test(all)) return 'Jewelry';
  if (/books|movies|music|dvd|blu-ray|vinyl|magazines/.test(all)) return 'Books / Media';
  if (/electronics|cell phones|computers|cameras|video games|audio/.test(all)) return 'Electronics';
  if (/home & garden|home decor|home décor|kitchen|furniture/.test(all)) return 'Home & Decor';
  if (/vintage|antiques/.test(all)) return 'Vintage';
  if (/toys|collectibles|dolls|action figures/.test(all)) return 'Toys & Collectibles';
  return '';
}

// Fills the open editor from a normalized listing. Empty fields are filled;
// anything the user already typed is left alone, except the source's
// identifiers (always overwritten, they ARE the listing) and status, which
// steps up to "Listed" because the item is demonstrably live. Selects with a
// default value (condition, category) are only overridden on a NEW entry;
// on an existing item the user chose those on purpose.
// Returns { filled, statusNote, conditionFromDescription }.
function applyListing(item) {
  const form = document.getElementById('itemForm');
  const isNew = !state.currentEditId;
  const source = listingSource(item);
  const platformName = source === 'poshmark' ? 'Poshmark' : 'eBay';
  let filled = 0;

  const set = (name, value, overwrite = false) => {
    if (value == null || value === '') return;
    const el = form.elements[name];
    if (!el || el.type === 'checkbox' || el.type === 'file') return;
    if (!overwrite && el.value) return;
    if (el.tagName === 'SELECT' && ![...el.options].some(o => o.value === value)) return;
    el.value = value;
    filled++;
  };

  // Category first: it drives the SKU prefix and the Beanie tab, and the
  // default "Beanie Baby" only wins when the listing actually looks like one.
  const cat = mapListingCategory(item);
  if (isNew && cat && cat !== form.elements.category.value) {
    form.elements.category.value = cat;
    filled++;
    toggleBeanieTab(cat);
    form.elements.sku.value = nextSku(cat);
  }

  set('name', item.title);
  set('listing_title', item.title);
  const price = Number(item.price);
  if (isFinite(price) && price > 0) set('price', price.toFixed(2));
  set('brand', item.brand);
  set('model', item.model);
  set('size', item.size);
  set('color', item.color);
  set('material', item.material);
  set('country', item.country);
  set('upc', item.upc);
  set(source === 'poshmark' ? 'listing_desc_poshmark' : 'listing_desc_ebay', item.description);
  set('date_listed', item.date_listed);
  if (isNew && Number(item.quantity) > 1) set('quantity', String(item.quantity), true);

  const mapped = mapListingCondition(item.condition, item.description);
  const cond = mapped.value;
  if (cond) set('condition', cond, isNew);
  const condNote = [item.condition, item.condition_description].filter(Boolean).join(': ');
  if (condNote && (!cond || item.condition_description)) set('condition_notes', platformName + ': ' + condNote);

  if (source === 'ebay') {
    set('ebay_item_number', item.ebay_item_number, true);
    set('url_ebay', item.url_ebay, true);
  } else {
    let url = item.url_poshmark;
    if (!url && item.listing_id) url = `https://poshmark.com/listing/${item.listing_id}`;
    set('url_poshmark', url, true);
  }

  // Status follows whether the listing is live. A sold-out Poshmark listing
  // means the item sold; any other ended listing leaves the status alone.
  const status = form.elements.status;
  let statusNote = '';
  if (item.ended && item.status === 'sold_out') {
    if (['Sold', 'Shipped'].includes(status.value)) {
      statusNote = `This listing is sold out on ${platformName}; status left as ${status.value}.`;
    } else {
      status.value = 'Sold';
      filled++;
      set('sold_platform', platformName);
      const sp = Number(item.price);
      if (isFinite(sp) && sp > 0) set('sold_price', sp.toFixed(2));
      statusNote = `This listing is sold out on ${platformName}: status set to Sold. Add the sale date and fees (or use Mark sold on the card).`;
    }
  } else if (item.ended) {
    statusNote = `This listing is no longer active on ${platformName}; status left as ${status.value}.`;
  } else {
    const own = source === 'poshmark' ? 'Listed - Poshmark' : 'Listed - eBay';
    const other = source === 'poshmark' ? 'Listed - eBay' : 'Listed - Poshmark';
    const next = status.value === other ? 'Listed - Both'
      : (status.value === 'Draft' || status.value === 'Ready to List') ? own
      : '';
    if (next) { status.value = next; filled++; }
  }

  updateTitleCount();
  updatePnl();
  updateResearchSummary();
  syncVariationFieldVisibility();
  return { filled, statusNote, conditionFromDescription: mapped.fromDescription && !!cond };
}

// ============ BARCODE SCANNER ============

// Lazy-load the barcode-detector polyfill ONLY if native BarcodeDetector
// is missing. Avoids paying ~280 KB on Chrome/Edge/Samsung where it's
// built in. Side-effects entry patches globalThis.BarcodeDetector for us
// so the rest of this code can keep using `new BarcodeDetector()`.
let polyfillPromise = null;
async function ensureBarcodeDetector() {
  if ('BarcodeDetector' in window) return true;
  if (!polyfillPromise) {
    polyfillPromise = import('https://cdn.jsdelivr.net/npm/barcode-detector@2/dist/es/side-effects.min.js')
      .catch(err => { polyfillPromise = null; throw err; });
  }
  try {
    await polyfillPromise;
    return 'BarcodeDetector' in window;
  } catch (err) {
    console.error('Failed to load barcode-detector polyfill:', err);
    return false;
  }
}

async function openScanner() {
  const modal = document.getElementById('scannerModal');
  const video = document.getElementById('scannerVideo');
  const status = document.getElementById('scannerStatus');

  modal.classList.add('open');

  if (!('BarcodeDetector' in window)) {
    status.textContent = 'Loading scanner for this browser…';
  } else {
    status.textContent = 'Starting camera…';
  }

  const supported = await ensureBarcodeDetector();
  if (!supported) {
    status.textContent = 'Barcode scanning is not available here.';
    toast('Scanner could not load. You can still type the UPC manually above.', 'error');
    return;
  }
  status.textContent = 'Starting camera…';

  try {
    const formats = await BarcodeDetector.getSupportedFormats();
    state.scanner.detector = new BarcodeDetector({ formats: formats });
    state.scanner.stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' }
    });
    video.srcObject = state.scanner.stream;
    await video.play();
    status.textContent = 'Position the barcode in the frame…';
    scanLoop();
  } catch (e) {
    console.error(e);
    status.textContent = 'Camera access denied or unavailable.';
    toast('Camera access failed: ' + e.message, 'error');
  }
}

function scanLoop() {
  const video = document.getElementById('scannerVideo');
  const modal = document.getElementById('scannerModal');
  if (!modal.classList.contains('open') || !state.scanner.detector) return;
  state.scanner.detector.detect(video)
    .then(codes => {
      if (codes && codes.length > 0) {
        const code = codes[0].rawValue;
        closeScanner();
        document.getElementById('upcInput').value = code;
        toast(`Scanned: ${code}`, 'success');
        lookupUPC(code);
      } else {
        state.scanner.loop = requestAnimationFrame(scanLoop);
      }
    })
    .catch(() => {
      state.scanner.loop = requestAnimationFrame(scanLoop);
    });
}

function closeScanner() {
  const modal = document.getElementById('scannerModal');
  modal.classList.remove('open');
  if (state.scanner.stream) {
    state.scanner.stream.getTracks().forEach(t => t.stop());
    state.scanner.stream = null;
  }
  if (state.scanner.loop) {
    cancelAnimationFrame(state.scanner.loop);
    state.scanner.loop = null;
  }
  state.scanner.detector = null;
}

// ============ BEANIE DB ============
function onBeanieNameInput(value) {
  const form = document.getElementById('itemForm');
  if (form.elements.category.value !== 'Beanie Baby') return;

  const sug = document.getElementById('beanieSuggest');
  if (!value || value.length < 2) {
    sug.classList.remove('open');
    return;
  }
  const results = searchBeanieDB(value);
  if (results.length === 0) {
    sug.classList.remove('open');
    return;
  }
  sug.innerHTML = results.map((r, idx) => `
    <button type="button" data-bb-idx="${idx}">
      <strong>${escapeHtml(r.name)}</strong>
      <small>${escapeHtml(r.year || '')}${r.style ? ' · Style #' + escapeHtml(r.style) : ''}${r.retired ? ' · Retired ' + escapeHtml(r.retired) : ''}</small>
    </button>
  `).join('');
  sug.classList.add('open');
  sug.querySelectorAll('button').forEach(btn => {
    btn.onclick = () => {
      fillFromBeanieEntry(results[parseInt(btn.dataset.bbIdx, 10)]);
      sug.classList.remove('open');
    };
  });
}

function doBeanieLookup() {
  const query = document.getElementById('beanieLookupInput').value;
  const results = searchBeanieDB(query);
  const resEl = document.getElementById('beanieLookupResults');
  if (results.length === 0) {
    resEl.innerHTML = `<div style="padding: 0.7rem; color: var(--text-2); font-size: 0.85rem;">No matches found. Try a different spelling, or fill fields below and click <strong>Save to DB</strong> to add your own entry.</div>`;
    resEl.classList.add('open');
    return;
  }
  resEl.innerHTML = results.map((r, idx) => `
    <button type="button" class="beanie-result" data-bb-idx="${idx}">
      <strong>${escapeHtml(r.name)}</strong>
      <small>${escapeHtml(r.year || '')}${r.style ? ' · Style #' + escapeHtml(r.style) : ''}${r.retired ? ' · Retired ' + escapeHtml(r.retired) : ''}${r.notes ? ' · ' + escapeHtml(r.notes.slice(0, 80)) + (r.notes.length > 80 ? '…' : '') : ''}</small>
    </button>
  `).join('');
  resEl.classList.add('open');
  resEl.querySelectorAll('.beanie-result').forEach(btn => {
    btn.onclick = () => fillFromBeanieEntry(results[parseInt(btn.dataset.bbIdx, 10)]);
  });
}

function fillFromBeanieEntry(entry) {
  const form = document.getElementById('itemForm');
  const setIfEmpty = (name, val) => {
    if (!val) return;
    const el = form.elements[name];
    if (el && !el.value) el.value = val;
  };
  // Name is ALWAYS replaced with the canonical DB value — the user's partial
  // typing (which triggered the suggest in the first place) shouldn't win
  // over the entry they just clicked on.
  if (entry.name) form.elements.name.value = entry.name;
  setIfEmpty('bb_year', entry.year);
  setIfEmpty('bb_birthday', entry.birthday);
  setIfEmpty('bb_poem', entry.poem);
  setIfEmpty('bb_style_num', entry.style);
  setIfEmpty('brand', 'Ty Inc.');
  // Retirement → rarity field
  if (entry.retired || entry.notes) {
    const el = form.elements.bb_rarity;
    if (el && !el.value) {
      const parts = [];
      if (entry.retired) parts.push('Retired ' + entry.retired);
      if (entry.notes) parts.push(entry.notes);
      el.value = parts.join('. ');
    }
  }
  toast(`Filled from: ${entry.name}`, 'success');
  // Switch to beanie tab to show results
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === 'beanie'));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.dataset.panel === 'beanie'));
}

function saveCurrentAsBeanie() {
  const form = document.getElementById('itemForm');
  const name = form.elements.name.value.trim();
  if (!name) { toast('Enter a name first', 'error'); return; }
  const entry = {
    name,
    year: form.elements.bb_year.value,
    birthday: form.elements.bb_birthday.value,
    style: form.elements.bb_style_num.value,
    poem: form.elements.bb_poem.value,
    retired: '',
    notes: form.elements.bb_rarity.value,
    custom: true
  };
  saveUserBeanie(entry);
  cloudSaveBeanieSafe(entry);
  toast(`"${name}" saved to your reference DB`, 'success');
}

// ============ PHOTOS ============
function handlePhotoFiles(files) {
  Array.from(files).forEach(file => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = e => {
      downscaleImage(e.target.result, 900).then(data => {
        state.currentPhotos.push(data);
        renderPhotoPreview();
      });
    };
    reader.readAsDataURL(file);
  });
}

function downscaleImage(dataUrl, maxDim) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function renderPhotoPreview() {
  const el = document.getElementById('photoPreview');
  el.innerHTML = state.currentPhotos.map((src, idx) => `
    <div class="photo-thumb">
      <img src="${src}" alt="photo ${idx + 1}" />
      <button type="button" class="photo-remove" data-idx="${idx}" aria-label="Remove photo ${idx + 1}">×</button>
    </div>`).join('');
  el.querySelectorAll('.photo-remove').forEach(btn => {
    btn.onclick = () => {
      state.currentPhotos.splice(parseInt(btn.dataset.idx, 10), 1);
      renderPhotoPreview();
    };
  });
}

// ============ IMPORT / EXPORT ============
function exportJSON() {
  const payload = {
    exported_at: nowISO(),
    app: 'The Ledger',
    version: 1,
    count: state.items.length,
    items: state.items,
    userBeanies: getUserBeanies()
  };
  downloadBlob(JSON.stringify(payload, null, 2), `ledger-backup-${todayStr()}.json`, 'application/json');
  toast(`Exported ${state.items.length} items`, 'success');
}

// Activity log and sync/reminder state travel only in the JSON backup.
const SHEET_SKIP_FIELDS = new Set(['history', 'listing_sync', 'reminders']);

function exportCSV() {
  if (!state.items.length) { toast('No items to export', 'error'); return; }
  const fields = Object.keys(DEFAULT_FIELDS).filter(f => f !== 'photos' && !SHEET_SKIP_FIELDS.has(f));
  const header = fields.join(',');
  const rows = state.items.map(i => fields.map(f => csvEscape(i[f])).join(','));
  downloadBlob([header, ...rows].join('\n'), `ledger-${todayStr()}.csv`, 'text/csv');
  toast('CSV exported', 'success');
}

// Same column set as exportCSV, but a real workbook — opens directly in
// Excel / Numbers / Google Sheets with a frozen header row and sized columns.
// Round-trips cleanly: the resulting .xlsx re-imports through doImport.
async function exportXLSX() {
  if (!state.items.length) { toast('No items to export', 'error'); return; }
  try {
    toast('Building workbook…', '');
    const XLSX = await ensureXLSX();
    const fields = Object.keys(DEFAULT_FIELDS).filter(f => f !== 'photos' && !SHEET_SKIP_FIELDS.has(f));
    const rows = state.items.map(i => {
      const o = {};
      fields.forEach(f => { o[f] = i[f] == null ? '' : i[f]; });
      return o;
    });
    const ws = XLSX.utils.json_to_sheet(rows, { header: fields });
    ws['!cols'] = fields.map(f => ({ wch: Math.min(Math.max(f.length + 2, 12), 40) }));
    ws['!freeze'] = { xSplit: 0, ySplit: 1 };
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Inventory');
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    downloadBlob(out, `ledger-${todayStr()}.xlsx`, XLSX_MIME);
    toast(`Excel workbook exported (${state.items.length} items)`, 'success');
  } catch (err) {
    console.error(err);
    toast('Excel export failed: ' + err.message, 'error');
  }
}

function exportPoshmark() {
  const listable = state.items.filter(i => !['Sold','Shipped','Archived'].includes(i.status));
  if (!listable.length) { toast('No listable items', 'error'); return; }
  const out = listable.map(i => {
    const title = i.listing_title || i.name;
    const lines = [];
    lines.push('═══════════════════════════════════════════');
    lines.push(`TITLE (${(title || '').length}/50): ${title}`);
    lines.push(`SKU: ${i.sku}`);
    lines.push(`CATEGORY: ${i.category}`);
    if (i.brand) lines.push(`BRAND: ${i.brand}`);
    if (i.size) lines.push(`SIZE: ${i.size}`);
    if (i.color) lines.push(`COLOR: ${i.color}`);
    lines.push(`CONDITION: ${i.condition}`);
    lines.push(`PRICE: ${formatMoney(i.price) || NO_VALUE}`);
    if (i.min_price) lines.push(`MIN ACCEPT: ${formatMoney(i.min_price)}`);
    lines.push('');
    lines.push('DESCRIPTION:');
    lines.push(buildDescription(i, 'poshmark'));
    lines.push('');
    if (i.tags) lines.push(`TAGS: ${i.tags}`);
    lines.push('');
    return lines.join('\n');
  }).join('\n\n');
  downloadBlob(out, `poshmark-listings-${todayStr()}.txt`, 'text/plain');
  toast(`${listable.length} Poshmark listings prepared`, 'success');
}

function exportEbay() {
  const listable = state.items.filter(i => !['Sold','Shipped','Archived'].includes(i.status));
  if (!listable.length) { toast('No listable items', 'error'); return; }
  const header = [
    'Action(SiteID=US|Country=US|Currency=USD|Version=1193)',
    'CustomLabel', 'Category', 'Title', 'ConditionID', 'Description',
    'PicURL', 'Quantity', 'Format', 'StartPrice', 'Duration',
    'Location', 'ShippingService-1:Option', 'ShippingService-1:Cost',
    'DispatchTimeMax', 'ReturnsAcceptedOption', 'Brand', 'UPC',
    'C:Type', 'C:Character', 'C:Year Manufactured', 'C:Country/Region of Manufacture',
    'PackageLength', 'PackageWidth', 'PackageDepth', 'WeightMajor', 'WeightMinor'
  ];
  const conditionMap = {
    'New With Tags (NWT)': '1000', 'New Without Tags (NWOT)': '1500',
    'New With Defects': '1750', 'Like New / Excellent Used': '3000',
    'Very Good': '4000', 'Good': '5000', 'Fair': '6000', 'Poor / For Parts': '7000'
  };
  const rows = listable.map(i => {
    const weightLb = i.weight_unit === 'lb' ? Math.floor(parseFloat(i.weight_value) || 0) : 0;
    const weightOz = i.weight_unit === 'oz' ? (parseFloat(i.weight_value) || 0) :
                     i.weight_unit === 'lb' ? Math.round(((parseFloat(i.weight_value) || 0) - weightLb) * 16) :
                     i.weight_unit === 'g' ? Math.round((parseFloat(i.weight_value) || 0) / 28.3495) :
                     i.weight_unit === 'kg' ? Math.round((parseFloat(i.weight_value) || 0) * 35.274) : '';
    return [
      'Add', i.sku, '', i.listing_title || i.name,
      conditionMap[i.condition] || '3000',
      buildDescription(i, 'ebay').replace(/\n/g, '<br>'),
      '', i.quantity || 1, 'FixedPrice', i.price || '', 'GTC',
      '', 'USPSGroundAdvantage', i.ship_cost || '',
      '1', 'ReturnsAccepted', i.brand || '', i.upc || '',
      i.category === 'Beanie Baby' ? 'Plush Beanbag' : '',
      i.name || '', i.bb_year || '', i.country || '',
      i.box_length || '', i.box_width || '', i.box_height || '',
      weightLb || '', weightOz || ''
    ].map(csvEscape).join(',');
  });
  downloadBlob([header.join(','), ...rows].join('\n'), `ebay-file-exchange-${todayStr()}.csv`, 'text/csv');
  toast(`${listable.length} eBay listings prepared`, 'success');
}

function buildDescription(i, platform) {
  const parts = [];
  // Prefer platform-specific description when present, then the shared
  // listing_desc, then fall back to auto-generated lead text.
  const platformDesc = platform === 'ebay' ? i.listing_desc_ebay
                     : platform === 'poshmark' ? i.listing_desc_poshmark
                     : '';
  if (platformDesc) {
    parts.push(platformDesc);
  } else if (i.listing_desc) {
    parts.push(i.listing_desc);
  } else {
    parts.push(`${i.name}${i.brand ? ' by ' + i.brand : ''}`);
  }
  parts.push('');
  parts.push('DETAILS:');
  if (i.category === 'Beanie Baby') {
    if (i.bb_year) parts.push(`• Year: ${i.bb_year}`);
    if (i.bb_birthday) parts.push(`• Date of Birth: ${i.bb_birthday}`);
    if (i.bb_swing_gen) parts.push(`• Heart Tag Generation: ${i.bb_swing_gen}`);
    if (i.bb_tush_gen) parts.push(`• Tush Tag Generation: ${i.bb_tush_gen}`);
    if (i.bb_swing_cond) parts.push(`• Heart Tag Condition: ${i.bb_swing_cond}`);
    if (i.bb_tush_cond) parts.push(`• Tush Tag Condition: ${i.bb_tush_cond}`);
    if (i.bb_style_num) parts.push(`• Style #: ${i.bb_style_num}`);
    if (i.bb_pellets) parts.push(`• Pellet Type: ${i.bb_pellets}`);
    if (i.bb_errors) parts.push(`• Errors/Variations: ${i.bb_errors}`);
    if (i.bb_rarity) parts.push(`• Rarity: ${i.bb_rarity}`);
  } else {
    if (i.brand) parts.push(`• Brand: ${i.brand}`);
    if (i.model) parts.push(`• Model: ${i.model}`);
    if (i.size) parts.push(`• Size: ${i.size}`);
    if (i.color) parts.push(`• Color: ${i.color}`);
    if (i.material) parts.push(`• Material: ${i.material}`);
    if (i.country) parts.push(`• Country of Manufacture: ${i.country}`);
    if (i.upc) parts.push(`• UPC: ${i.upc}`);
  }
  if (i.has_variations && i.variation_description) {
    parts.push(`• Variation: ${i.variation_description}`);
  } else if (i.has_variations) {
    parts.push(`• Variation: each one is unique, colors and patterns vary`);
  }
  parts.push(`• Condition: ${i.condition}`);
  if (i.condition_notes) parts.push(`• Flaws/Notes: ${i.condition_notes}`);
  if (i.has_packaging && i.has_packaging !== 'No') parts.push(`• Packaging: ${i.has_packaging}`);
  if (i.environment) parts.push(`• From: ${i.environment}`);
  if (i.authentication) parts.push(`• Authentication: ${i.authentication}`);
  parts.push('');
  const dim = [i.box_length, i.box_width, i.box_height].filter(Boolean);
  if (dim.length === 3) parts.push(`Ships in ${dim.join(' × ')} ${i.dim_unit} package`);
  if (i.weight_value) parts.push(`Weight: ${i.weight_value} ${i.weight_unit}`);
  parts.push('');
  parts.push('Thank you for looking! Message with any questions.');
  return parts.join('\n');
}

function todayStr() { return new Date().toISOString().slice(0, 10); }

function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function openImportModal() {
  document.getElementById('importModal').classList.add('open');
  document.getElementById('importFile').value = '';
}

// ============ SheetJS (xlsx) lazy loader ============
// Only fetched the first time someone imports or exports a spreadsheet —
// it's ~1 MB, so guests and CSV-only users never pay for it. Same pattern
// as the barcode-detector polyfill.
let _xlsxPromise = null;
async function ensureXLSX() {
  if (window.XLSX) return window.XLSX;
  if (!_xlsxPromise) {
    _xlsxPromise = import('https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs')
      .then(mod => { window.XLSX = mod; return mod; })
      .catch(err => { _xlsxPromise = null; throw err; });
  }
  return _xlsxPromise;
}

function readFileAs(file, how) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target.result);
    reader.onerror = () => reject(new Error('Could not read the file'));
    if (how === 'buffer') reader.readAsArrayBuffer(file);
    else reader.readAsText(file);
  });
}

function isSpreadsheetFile(name) {
  const n = (name || '').toLowerCase();
  return n.endsWith('.xlsx') || n.endsWith('.xls') || n.endsWith('.xlsm');
}

// Shared by CSV and spreadsheet paths — rows are {header: value} objects
// either way, so eBay detection and column mapping work identically.
function rowsToIncoming(rows, sourceLabel) {
  if (rows.length && looksLikeEbayCsv(Object.keys(rows[0]))) {
    return { incoming: rows.map(ebayRowToItem), formatLabel: 'eBay Seller Hub ' + sourceLabel };
  }
  return { incoming: rows, formatLabel: 'The Ledger ' + sourceLabel };
}

function applyImport(incoming, userBeanies, mode, formatLabel) {
  if (!incoming.length) throw new Error('No items found in file');

  const isJson = /JSON/.test(formatLabel);
  const importNote = (isJson ? 'JSON' : /spreadsheet/.test(formatLabel) ? 'XLSX' : 'CSV') + ' import';

  incoming = incoming.map(raw => {
    const item = { ...DEFAULT_FIELDS };
    Object.entries(raw).forEach(([k, v]) => {
      if (!(k in DEFAULT_FIELDS)) return;
      if (!isJson && SHEET_SKIP_FIELDS.has(k)) return;
      item[k] = v;
    });
    item.id = item.id || uid();
    item.created_at = item.created_at || nowISO();
    item.updated_at = nowISO();
    item.photos = Array.isArray(item.photos) ? item.photos : [];
    return normalizeItem(item);
  });

  if (mode === 'replace') {
    state.items = incoming;
    incoming.forEach(imp => recordHistory(imp, { source: 'import', kind: 'imported', note: importNote }));
  } else {
    incoming.forEach(imp => {
      const existingIdx = state.items.findIndex(i => i.id === imp.id || (imp.sku && i.sku === imp.sku));
      if (existingIdx >= 0) {
        // A sheet import never carries the log, so keep the stored one.
        if (!isJson) {
          const old = state.items[existingIdx];
          SHEET_SKIP_FIELDS.forEach(k => { imp[k] = old[k]; });
        }
        state.items[existingIdx] = imp;
      } else {
        state.items.push(imp);
      }
      recordHistory(imp, { source: 'import', kind: 'imported', note: importNote });
    });
  }
  saveState();
  // Also restore user beanie entries
  if (userBeanies && Array.isArray(userBeanies)) {
    localStorage.setItem('theLedger.userBeanies.v1', JSON.stringify(userBeanies));
  }
  render();
  document.getElementById('importModal').classList.remove('open');
  toast(`Imported ${incoming.length} items from ${formatLabel} (${mode})`, 'success');
}

async function doImport() {
  const file = document.getElementById('importFile').files[0];
  if (!file) { toast('Choose a file first', 'error'); return; }
  const mode = document.querySelector('input[name="importMode"]:checked').value;
  const name = file.name.toLowerCase();
  const confirmBtn = document.getElementById('importConfirm');
  const originalLabel = confirmBtn ? confirmBtn.textContent : '';
  try {
    let incoming, formatLabel;
    let userBeanies = null;

    if (name.endsWith('.json')) {
      const data = JSON.parse(await readFileAs(file, 'text'));
      incoming = Array.isArray(data) ? data : (data.items || []);
      if (data.userBeanies) userBeanies = data.userBeanies;
      formatLabel = 'JSON backup';
    } else if (isSpreadsheetFile(name)) {
      if (confirmBtn) { confirmBtn.disabled = true; confirmBtn.textContent = 'Loading reader…'; }
      const XLSX = await ensureXLSX();
      const buf = await readFileAs(file, 'buffer');
      const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
      const sheetName = wb.SheetNames[0];
      if (!sheetName) throw new Error('That workbook has no sheets');
      // defval keeps blank cells as '' (matching parseCSV); raw:false renders
      // dates and numbers as display strings so downstream parsing is uniform.
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '', raw: false });
      ({ incoming, formatLabel } = rowsToIncoming(rows, 'spreadsheet'));
      if (wb.SheetNames.length > 1) formatLabel += `, sheet "${sheetName}"`;
    } else {
      const rows = parseCSV(await readFileAs(file, 'text'));
      ({ incoming, formatLabel } = rowsToIncoming(rows, 'CSV'));
    }

    applyImport(incoming, userBeanies, mode, formatLabel);
  } catch (err) {
    console.error(err);
    toast('Import failed: ' + err.message, 'error');
  } finally {
    if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.textContent = originalLabel || 'Import'; }
  }
}

// ============ Ledger import template (header + 1 example row) ============
// Offered from the Import modal in both CSV and XLSX flavors so users have a
// ready-to-fill template matching exactly the columns the importer expects.
// Built from Object.keys(DEFAULT_FIELDS) at runtime so it never drifts from
// the live schema — a new field added to an item shows up here automatically.
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

function templateFieldsAndExample() {
  const skip = new Set(['id', 'created_at', 'updated_at', 'photos', ...SHEET_SKIP_FIELDS]);
  const fields = Object.keys(DEFAULT_FIELDS).filter(f => !skip.has(f));
  // Plausible example values for the well-known fields — every column the
  // user might fill is demonstrated here. Fields not listed default to ''.
  const example = {
    name: 'Princess',
    category: 'Beanie Baby',
    sku: 'BB-0001',
    brand: 'Ty Inc.',
    color: 'Royal purple',
    material: 'Plush, PE pellets',
    country: 'Indonesia',
    location: 'Bin A-3',
    quantity: 1,
    bb_year: 1997,
    bb_swing_gen: '4th Gen (1996-98)',
    bb_tush_gen: '5th Gen Tush (1997)',
    bb_swing_cond: 'Mint (no creases/bends)',
    bb_tush_cond: 'Mint',
    bb_style_num: '4300',
    bb_pellets: 'PE Pellets',
    bb_rarity: 'Retired 1999-04-13. Diana Memorial bear.',
    has_variations: false,
    condition: 'New With Tags (NWT)',
    condition_notes: 'Mint hang tag, no fading.',
    has_packaging: 'No',
    environment: 'Smoke-free & Pet-free home',
    listing_title: 'VTG 1997 Ty Princess Diana Beanie Baby Mint Tags',
    tags: 'vintage, 90s, beanie, ty, princess',
    cost: '5.00',
    price: '45.00',
    min_price: '38.00',
    item_tax: '0.40',
    other_expenses: '0.50',
    other_expenses_notes: 'Bubble mailer + label',
    status: 'Listed - Both',
    date_listed: '2026-04-25',
    weight_value: '4',
    weight_unit: 'oz',
    dim_unit: 'in',
    box_length: '6',
    box_width: '4',
    box_height: '3',
    package_type: 'Padded Mailer / Bubble Mailer',
    carrier: 'USPS Ground Advantage',
    ship_cost: '4.50',
    private_notes: 'Source: estate sale',
    // buyer, date_sold and date_shipped stay blank on purpose: the example
    // row is a live listing, and a buyer on an unsold item would mislead.
  };
  return { fields, example };
}

function buildCsvTemplate() {
  const { fields, example } = templateFieldsAndExample();
  const header = fields.join(',');
  const row = fields.map(f => csvEscape(example[f] != null ? example[f] : ''));
  return header + '\n' + row.join(',') + '\n';
}

function downloadCsvTemplate(e) {
  if (e) e.preventDefault();
  downloadBlob(buildCsvTemplate(), 'the-ledger-import-template.csv', 'text/csv');
  toast('CSV template downloaded. Fill it in and upload it through Import.', 'success');
}

// Same columns + example row as the CSV template, but a real .xlsx so it
// opens straight into Excel / Numbers / Google Sheets with sane column widths.
async function downloadXlsxTemplate(e) {
  if (e) e.preventDefault();
  const link = document.getElementById('downloadXlsxTemplateLink');
  const original = link ? link.textContent : '';
  try {
    if (link) link.textContent = 'Building…';
    const XLSX = await ensureXLSX();
    const { fields, example } = templateFieldsAndExample();
    const row = {};
    fields.forEach(f => { row[f] = example[f] != null ? example[f] : ''; });
    const ws = XLSX.utils.json_to_sheet([row], { header: fields });
    ws['!cols'] = fields.map(f => ({ wch: Math.min(Math.max(f.length + 2, 12), 40) }));
    ws['!freeze'] = { xSplit: 0, ySplit: 1 };
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Inventory');
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    downloadBlob(out, 'the-ledger-import-template.xlsx', XLSX_MIME);
    toast('Excel template downloaded. Fill it in and upload it through Import.', 'success');
  } catch (err) {
    console.error(err);
    toast('Could not build the Excel template: ' + err.message, 'error');
  } finally {
    if (link) link.textContent = original || 'Excel template';
  }
}

// ============ eBay Seller Hub CSV → The Ledger schema ============
// eBay's "Active listings" / "Sold listings" / "Unsold listings" reports
// all share roughly the same column set. Map only what's useful to us;
// everything else in the row is ignored (rather than dumped into a junk
// field) so the imported item is clean.
const EBAY_COLUMN_MAP = {
  'Item number':         'ebay_item_number',
  'Item ID':             'ebay_item_number',
  'Custom label':        'sku',
  'Custom label (SKU)':  'sku',
  'SKU':                 'sku',
  'Title':               'listing_title',
  'Available quantity':  'quantity',
  'Quantity available':  'quantity',
  'Quantity':            'quantity',
  'Start price':         'price',
  'Current price':       'price',
  'Buy It Now price':    'price',
  'Sold for':            'sold_price',
  'Sale price':          'sold_price',
  'Sold price':          'sold_price',
  'Start date':          'date_listed',
  'Sold date':           'date_sold',
  'Sale date':           'date_sold',
  'Buyer username':      'buyer',
  'Buyer Username':      'buyer',
  'Buyer name':          'buyer',
};

function looksLikeEbayCsv(headers) {
  const set = new Set(headers.map(h => (h || '').trim()));
  return set.has('Item number') || set.has('Item ID') ||
         set.has('Custom label') || set.has('Custom label (SKU)') ||
         set.has('Sold for');
}

function ebayRowToItem(row) {
  const item = {};
  Object.entries(row).forEach(([k, v]) => {
    const dst = EBAY_COLUMN_MAP[(k || '').trim()];
    if (!dst) return;
    const val = String(v == null ? '' : v).trim();
    // Sold reports can carry both "Buyer username" and "Buyer name"; keep
    // whichever non-empty one comes first (the username, in eBay's order).
    if (dst === 'buyer' && item.buyer) return;
    item[dst] = val;
  });
  // Fallback: use the listing title as the item name
  if (!item.name && item.listing_title) item.name = item.listing_title;
  // Strip currency symbols / commas off price-y fields
  ['price', 'sold_price', 'min_price'].forEach(f => {
    if (item[f]) item[f] = item[f].replace(/[$£€¥,]/g, '').trim();
  });
  // Normalize dates (eBay typically gives "MMM-DD-YY" or "MM/DD/YYYY")
  ['date_listed', 'date_sold'].forEach(f => {
    if (item[f]) {
      const d = new Date(item[f]);
      if (!isNaN(d)) item[f] = d.toISOString().slice(0, 10);
    }
  });
  // Status inference — if there's a sold price, treat it as a closed sale
  const sp = parseFloat(item.sold_price);
  if (isFinite(sp) && sp > 0) {
    item.status = 'Sold';
    item.sold_platform = 'eBay';
  } else {
    item.status = 'Listed - eBay';
  }
  // Default category for unmapped imports — user can adjust per item
  if (!item.category) item.category = 'Other';
  // Quantity defaults to 1 if missing
  if (!item.quantity) item.quantity = 1;
  return item;
}

function parseCSV(text) {
  const rows = [];
  let cur = [], field = '', inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else field += ch;
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ',') { cur.push(field); field = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (field !== '' || cur.length > 0) { cur.push(field); rows.push(cur); cur = []; field = ''; }
        if (ch === '\r' && text[i + 1] === '\n') i++;
      } else field += ch;
    }
  }
  if (field !== '' || cur.length > 0) { cur.push(field); rows.push(cur); }
  if (!rows.length) return [];
  const header = rows[0];
  return rows.slice(1).map(r => {
    const o = {};
    header.forEach((h, idx) => { o[h.trim()] = r[idx] ?? ''; });
    return o;
  });
}

// ============ WIRE UP ============
// ============ FEES & PROFIT ============
// Standard fee rates as of 2026 — close enough for Auto-fill defaults.
// User can override every value to match their actual seller statement.
const EBAY_FVF_RATE       = 0.1325;   // 13.25%, most categories
const EBAY_PER_ORDER_FEE  = 0.30;     // flat per-order fixed
const POSHMARK_HIGH_RATE  = 0.20;     // 20% on sales >= $15
const POSHMARK_LOW_FLAT   = 2.95;     // flat $2.95 on sales < $15
const POSHMARK_THRESHOLD  = 15.00;

function num(v) { const n = parseFloat(v); return isFinite(n) ? n : 0; }
function fmt$(n) {
  const sign = n < 0 ? '-' : '';
  return sign + '$' + Math.abs(n).toFixed(2);
}

function computeStandardFees(soldPlatform, soldPrice, postageCharged) {
  const fees = {
    fee_ebay_insertion: '',
    fee_ebay_fvf: '',
    fee_ebay_fvf_shipping: '',
    fee_ebay_per_order: '',
    fee_poshmark: '',
    fee_paypal: '',
  };
  const sp = num(soldPrice);
  const sh = num(postageCharged);
  const isEbay = /ebay/i.test(soldPlatform || '');
  const isPosh = /posh/i.test(soldPlatform || '');
  if (isEbay) {
    fees.fee_ebay_fvf = (sp * EBAY_FVF_RATE).toFixed(2);
    fees.fee_ebay_fvf_shipping = (sh * EBAY_FVF_RATE).toFixed(2);
    fees.fee_ebay_per_order = sp > 0 ? EBAY_PER_ORDER_FEE.toFixed(2) : '';
    fees.fee_ebay_insertion = ''; // usually $0 under free quota
  }
  if (isPosh) {
    if (sp >= POSHMARK_THRESHOLD) fees.fee_poshmark = (sp * POSHMARK_HIGH_RATE).toFixed(2);
    else if (sp > 0) fees.fee_poshmark = POSHMARK_LOW_FLAT.toFixed(2);
  }
  return fees;
}

// The field values "Auto-fill standard fees" would write for a sale: the
// platform's fee fields, plus (Poshmark only) postage charged and postage
// paid set to 0.00 when blank. Poshmark sales ship on a prepaid label: the
// buyer pays Poshmark for postage, so the seller neither charges nor pays any.
// Only blanks are filled, so a value the user typed (e.g. an upgraded label)
// survives. Shared by the editor's Auto-fill button and the Mark sold modal.
function standardFeeUpdates(platform, soldPrice, shipCost, postagePaid) {
  const updates = {};
  Object.entries(computeStandardFees(platform, soldPrice, shipCost)).forEach(([k, v]) => {
    if (v !== '') updates[k] = v;
  });
  const isPosh = /posh/i.test(platform || '');
  if (isPosh) {
    const blank = v => v == null || v === '';
    if (blank(postagePaid)) updates.postage_paid = '0.00';
    if (blank(shipCost)) updates.ship_cost = '0.00';
  }
  return { updates, isPosh };
}

function autoFillFees() {
  const form = document.getElementById('itemForm');
  const { updates, isPosh } = standardFeeUpdates(
    form.elements.sold_platform.value,
    form.elements.sold_price.value,
    form.elements.ship_cost.value,
    form.elements.postage_paid.value
  );
  Object.entries(updates).forEach(([k, v]) => {
    if (form.elements[k]) form.elements[k].value = v;
  });
  updatePnl();
  toast(isPosh
    ? 'Poshmark fee filled. Postage is 0.00: prepaid label, the buyer pays Poshmark directly.'
    : 'Standard fees filled. Adjust them to match your seller statement.', 'success');
}

function getPnlInputs() {
  const form = document.getElementById('itemForm');
  if (!form) return null;
  const sold = !!form.elements.sold_price.value && num(form.elements.sold_price.value) > 0;
  // When sold, revenue = sold_price + postage charged. Pre-sale, project from listing price.
  const revenueItem = sold ? num(form.elements.sold_price.value) : num(form.elements.price.value);
  const revenuePostage = num(form.elements.ship_cost.value);
  const cost = num(form.elements.cost.value);
  const itemTax = num(form.elements.item_tax.value);
  const otherExpenses = num(form.elements.other_expenses.value);
  const postagePaid = num(form.elements.postage_paid.value);
  const fees = {
    ebay_insertion: num(form.elements.fee_ebay_insertion.value),
    ebay_fvf:       num(form.elements.fee_ebay_fvf.value),
    ebay_fvf_ship:  num(form.elements.fee_ebay_fvf_shipping.value),
    ebay_per_order: num(form.elements.fee_ebay_per_order.value),
    poshmark:       num(form.elements.fee_poshmark.value),
    paypal:         num(form.elements.fee_paypal.value),
    other:          num(form.elements.fee_other.value),
  };
  return { sold, revenueItem, revenuePostage, cost, itemTax, otherExpenses, postagePaid, fees };
}

function updatePnl() {
  const i = getPnlInputs();
  if (!i) return;
  const $ = id => document.getElementById(id);

  const totalRevenue = i.revenueItem + i.revenuePostage;
  const totalCost = i.cost + i.itemTax + i.otherExpenses + i.postagePaid;
  const totalFees = Object.values(i.fees).reduce((a, b) => a + b, 0);
  const net = totalRevenue - totalCost - totalFees;

  // Status line
  $('pnlStatus').textContent = i.sold
    ? 'Item is sold. Values reflect actuals.'
    : 'Not sold yet. Values are projections based on the listing price.';

  // Revenue
  if (totalRevenue > 0) {
    $('pnlRevenue').textContent = fmt$(totalRevenue);
    const parts = [];
    if (i.revenueItem > 0) parts.push((i.sold ? 'Sold price ' : 'List price ') + fmt$(i.revenueItem));
    if (i.revenuePostage > 0) parts.push('+ postage ' + fmt$(i.revenuePostage));
    $('pnlRevenueDetail').textContent = parts.join('  ');
  } else {
    $('pnlRevenue').textContent = NO_VALUE;
    $('pnlRevenueDetail').textContent = 'No price set';
  }

  // Cost basis
  if (totalCost > 0) {
    $('pnlCost').textContent = '-' + fmt$(totalCost);
    const parts = [];
    if (i.cost > 0) parts.push('Cost ' + fmt$(i.cost));
    if (i.itemTax > 0) parts.push('+ tax ' + fmt$(i.itemTax));
    if (i.otherExpenses > 0) parts.push('+ supplies ' + fmt$(i.otherExpenses));
    if (i.postagePaid > 0) parts.push('+ postage paid ' + fmt$(i.postagePaid));
    $('pnlCostDetail').textContent = parts.join('  ');
  } else {
    $('pnlCost').textContent = NO_VALUE;
    $('pnlCostDetail').textContent = 'No costs entered';
  }

  // Fees
  if (totalFees > 0) {
    $('pnlFees').textContent = '-' + fmt$(totalFees);
    const parts = [];
    const ebayTotal = i.fees.ebay_insertion + i.fees.ebay_fvf + i.fees.ebay_fvf_ship + i.fees.ebay_per_order;
    if (ebayTotal > 0) parts.push('eBay ' + fmt$(ebayTotal));
    if (i.fees.poshmark > 0) parts.push('Poshmark ' + fmt$(i.fees.poshmark));
    if (i.fees.paypal > 0) parts.push('PayPal ' + fmt$(i.fees.paypal));
    if (i.fees.other > 0) parts.push('Other ' + fmt$(i.fees.other));
    $('pnlFeesDetail').textContent = parts.join('  ');
  } else {
    $('pnlFees').textContent = NO_VALUE;
    $('pnlFeesDetail').textContent = i.sold ? 'No fees entered. Try Auto-fill standard fees.' : 'Fees fill in once sold';
  }

  // Net
  const netEl = $('pnlNet');
  if (totalRevenue === 0 && totalCost === 0) {
    netEl.textContent = NO_VALUE;
    netEl.className = 'pnl-row-amount';
    $('pnlMarginDetail').textContent = '';
  } else {
    netEl.textContent = fmt$(net);
    netEl.className = 'pnl-row-amount ' + (net >= 0 ? 'pos' : 'neg');
    if (totalCost > 0) {
      const margin = (net / totalCost) * 100;
      $('pnlMarginDetail').textContent = (net >= 0 ? '+' : '') + margin.toFixed(0) + '% over cost basis';
    } else {
      $('pnlMarginDetail').textContent = '';
    }
  }

  updateDaysPanel();
}

function daysBetween(aStr, bStr) {
  const a = Date.parse(aStr); const b = Date.parse(bStr);
  if (isNaN(a) || isNaN(b)) return null;
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

function updateDaysPanel() {
  const form = document.getElementById('itemForm');
  if (!form) return;
  const listed = form.elements.date_listed.value;
  const sold = form.elements.date_sold.value;
  const panel = document.getElementById('daysPanel');
  const soldBlock = document.getElementById('daysSoldBlock');

  if (!listed) {
    panel.hidden = true;
    return;
  }
  panel.hidden = false;

  const today = new Date().toISOString().slice(0, 10);
  const activeDays = sold ? daysBetween(listed, sold) : daysBetween(listed, today);
  const activeLabel = document.getElementById('daysActiveLabel');
  activeLabel.textContent = sold ? 'Total days listed' : 'Days active';
  document.getElementById('daysActiveValue').textContent = activeDays != null ? activeDays + ' days' : NO_VALUE;
  document.getElementById('daysActiveSub').textContent = sold
    ? `Listed ${listed}, sold ${sold}`
    : `Listed ${listed}`;

  if (sold) {
    soldBlock.hidden = false;
    const dts = daysBetween(listed, sold);
    document.getElementById('daysToSoldValue').textContent = dts != null ? dts + ' days' : NO_VALUE;
    document.getElementById('daysToSoldSub').textContent = dts != null
      ? (dts < 7 ? 'Quick flip' : dts < 30 ? 'Normal turnover' : dts < 90 ? 'Slow mover' : 'Long tail')
      : '';
  } else {
    soldBlock.hidden = true;
  }
}

// ============ MARK SOLD ============
// A one-step version of "open editor, set Sold, fill four fields, press
// Auto-fill": the sale details in a small modal, applied straight to the item.
let soldItemId = null;

function platformFromStatus(status) {
  if (status === 'Listed - Poshmark') return 'Poshmark';
  if (status === 'Listed - eBay') return 'eBay';
  return ''; // Draft, Ready to List, and Listed - Both are ambiguous
}

function syncSoldPlatformGlow() {
  const sel = document.getElementById('soldPlatform');
  sel.classList.toggle('needs-choice', !sel.value);
}

function showSoldError(message, focusEl) {
  const err = document.getElementById('soldError');
  err.textContent = message;
  err.hidden = false;
  if (focusEl) focusEl.focus();
}

function openSoldModal(id) {
  const item = state.items.find(i => i.id === id);
  if (!item) return;
  soldItemId = id;
  const name = item.name || 'Untitled';
  const line = document.getElementById('soldItemLine');
  line.textContent = `${name} · ${item.sku || NO_VALUE}`;
  line.title = line.textContent;
  const platform = document.getElementById('soldPlatform');
  platform.value = platformFromStatus(item.status) || item.sold_platform || '';
  syncSoldPlatformGlow();
  const price = Number(item.price);
  document.getElementById('soldPrice').value = isFinite(price) && price > 0 ? price.toFixed(2) : '';
  document.getElementById('soldDate').value = localDateStr();
  document.getElementById('soldBuyer').value = item.buyer || '';
  document.getElementById('soldAutoFees').checked = true;
  document.getElementById('soldError').hidden = true;
  document.getElementById('soldModal').classList.add('open');
  setTimeout(() => (platform.value ? document.getElementById('soldPrice') : platform).focus(), 100);
}

function closeSoldModal() {
  soldItemId = null;
  document.getElementById('soldModal').classList.remove('open');
}

function submitSold(e) {
  e.preventDefault();
  const item = state.items.find(i => i.id === soldItemId);
  if (!item) { closeSoldModal(); return; }
  const platformEl = document.getElementById('soldPlatform');
  const priceEl = document.getElementById('soldPrice');
  const platform = platformEl.value;
  const priceRaw = priceEl.value.trim();
  const price = Number(priceRaw);
  if (!platform) {
    showSoldError('Choose the platform it sold on. Fees and the ship-by reminder depend on it.', platformEl);
    return;
  }
  if (priceRaw === '' || !isFinite(price) || price < 0) {
    showSoldError('Enter what the buyer paid as a number, 0 or more (for example 24.00).', priceEl);
    return;
  }
  const buyer = document.getElementById('soldBuyer').value.trim();
  const prevStatus = item.status;
  if (prevStatus !== 'Sold') {
    recordHistory(item, { source: 'user', kind: 'status', field: 'status', from: prevStatus, to: 'Sold' });
  }
  recordHistory(item, { source: 'user', kind: 'sold', note: `Marked sold on ${platform} for $${price.toFixed(2)}` });
  item.status = 'Sold';
  item.sold_platform = platform;
  item.sold_price = price.toFixed(2);
  item.date_sold = document.getElementById('soldDate').value || localDateStr();
  if (buyer) item.buyer = buyer;
  if (document.getElementById('soldAutoFees').checked) {
    const { updates } = standardFeeUpdates(platform, item.sold_price, item.ship_cost, item.postage_paid);
    Object.assign(item, updates);
  }
  item.updated_at = nowISO();
  saveState();
  cloudSaveItemSafe(item);
  const name = item.name || 'Untitled';
  closeSoldModal();
  render();
  toast(`Marked sold: ${name}`, 'success');
}

// ============ PHOTO BACKFILL ============
// Items catalogued without photos (the sheet migration) get theirs from the
// eBay or Poshmark listing. Linked items are looked up directly; unlinked
// ones are matched by title against the owner's Poshmark closet. One request
// is ever in flight, and the run is safe to repeat: it only looks at items
// that still have zero photos.
const backfill = { running: false, cancelled: false, done: false, resolveReview: null, stats: null };

// Words that appear in dozens of titles and say nothing about WHICH item it
// is: condition tags, product types, the subscription box name, sizes.
const BACKFILL_STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'of', 'for', 'with', 'size', 'mens', 'men', 'womens', 'women',
  'large', 'medium', 'small', 'l', 'm', 's', 'xl', 'xs', 'xxl',
  'new', 'exclusive', 'nwt', 'nib', 'nip', 'sealed', 'socks', 'sock', 'shirt', 'tee',
  'pin', 'figure', 'mini', 'vinyl', 'funko', 'loot', 'crate', 'lootcrate', 'lootwear',
  'geek', 'fuel'
]);
const BACKFILL_MONTHS = new Set(['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec',
  'january', 'february', 'march', 'april', 'june', 'july', 'august', 'september', 'october', 'november', 'december']);
// Below this a closet title is too far off to be worth asking about.
const BACKFILL_REVIEW_MIN_SCORE = 0.4;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function itemHasPhotos(it) { return Array.isArray(it.photos) && it.photos.some(Boolean); }

// Poshmark first when both exist: its listings are the ones that hold photos
// for items migrated from the sheet.
function itemListingLink(it) {
  return String(it.url_poshmark || '').trim() || String(it.url_ebay || '').trim() || String(it.ebay_item_number || '').trim();
}

function scanMissingPhotos() {
  const missing = state.items.filter(it => !itemHasPhotos(it));
  return {
    missing,
    linked: missing.filter(it => itemListingLink(it)),
    unlinked: missing.filter(it => !itemListingLink(it))
  };
}

// Distinctive tokens only: parenthetical tails ("(Loot Crate - 8/18)"), m/yy
// dates, month names, years, and the generic words above are dropped first.
function titleTokens(title) {
  const t = String(title || '').toLowerCase()
    .replace(/\([^)]*\)?/g, ' ')                       // anything in parentheses
    .replace(/\b\d{1,2}\/\d{2,4}\b/g, ' ')              // 8/18 style dates
    .replace(/['’]/g, '')                          // men's -> mens
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter(w => w && !BACKFILL_STOP_WORDS.has(w) && !BACKFILL_MONTHS.has(w) && !/^(19|20)\d{2}$/.test(w));
  return new Set(t);
}

// shared distinctive tokens / distinctive tokens in the shorter title.
// No shared distinctive token means 0, whatever else the titles have in common.
function titleMatch(a, b) {
  const small = Math.min(a.size, b.size);
  const sharedTokens = [];
  a.forEach(w => { if (b.has(w)) sharedTokens.push(w); });
  if (!small || !sharedTokens.length) return { score: 0, shared: 0, sharedTokens: [] };
  return { score: sharedTokens.length / small, shared: sharedTokens.length, sharedTokens };
}

function setBackfillStep(step) {
  const order = ['scan', 'linked', 'unlinked', 'summary'];
  const at = order.indexOf(step);
  document.querySelectorAll('#backfillStepper li').forEach(li => {
    const i = order.indexOf(li.dataset.step);
    li.classList.toggle('active', i === at);
    li.classList.toggle('done', i < at);
    if (i === at) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  });
}

const BACKFILL_LABEL = { ok: 'Added', skip: 'Skipped', fail: 'Failed', busy: 'Working' };

function backfillLog(text, cls) {
  const list = document.getElementById('backfillLog');
  const li = document.createElement('li');
  backfillLogSet(li, text, cls);
  list.appendChild(li);
  list.scrollTop = list.scrollHeight;
  return li;
}

function backfillLogSet(li, text, cls) {
  li.className = cls || '';
  li.textContent = '';
  const tag = document.createElement('span');
  tag.className = 'log-tag';
  tag.textContent = BACKFILL_LABEL[cls] || 'Note';
  li.appendChild(tag);
  li.appendChild(document.createTextNode(' ' + text));
}

function openPhotoBackfill() {
  if (state.demoMode) { toast('Exit demo and sign in to use this.', 'error'); return; }
  if (backfill.running) { toast('Still stopping the last run. Try again in a moment.', 'error'); return; }
  closeSettings();
  backfill.cancelled = false;
  backfill.done = false;
  backfill.stats = { photos: 0, linked: 0, skipped: 0, failed: 0 };
  const { missing, linked, unlinked } = scanMissingPhotos();
  const handle = (state.settings.poshmarkCloset || '').trim().replace(/^@/, '');
  setBackfillStep('scan');
  document.getElementById('backfillLog').textContent = '';
  document.getElementById('backfillReview').hidden = true;
  document.getElementById('backfillSummary').hidden = true;
  const start = document.getElementById('backfillStart');
  start.textContent = 'Start';
  start.disabled = missing.length === 0;
  const cancel = document.getElementById('backfillCancel');
  cancel.hidden = false;
  cancel.textContent = 'Cancel';

  const scan = document.getElementById('backfillScan');
  if (!missing.length) {
    scan.textContent = 'Every item already has at least one photo. Nothing to do.';
  } else {
    let text = `${missing.length} item${missing.length === 1 ? ' has' : 's have'} no photos: ${linked.length} linked, ${unlinked.length} without a link. Linked items whose listing has no photos also try the closet.`;
    if (unlinked.length && !handle) {
      text += ` Without a link they can only be matched by title against your Poshmark closet. Add your Poshmark closet username in Settings, Photos, and run this again; until then they are skipped.`;
    } else if (unlinked.length) {
      text += ` Items without a link will be matched by title against the closet "${handle}". Close calls ask you first.`;
    }
    scan.textContent = text;
  }
  document.getElementById('photoBackfillModal').classList.add('open');
  setTimeout(() => (start.disabled ? document.getElementById('backfillCancel') : start).focus(), 100);
}

function closeBackfill() {
  backfill.cancelled = true;
  if (backfill.resolveReview) {
    const resolve = backfill.resolveReview;
    backfill.resolveReview = null;
    resolve('skipall');
  }
  document.getElementById('photoBackfillModal').classList.remove('open');
}

// Downloads the listing photos and writes them into the item's own photos
// array (never the open editor), then persists exactly as the editor does.
// Resolves the number of photos added.
async function backfillAttachPhotos(itemId, urls, extra, platform) {
  const got = [];
  for (const u of urls) {
    if (backfill.cancelled) break;
    const data = await fetchPhotoDataUrl(u);
    if (data) got.push(data);
  }
  if (!got.length) return 0;
  const live = state.items.find(i => i.id === itemId);
  if (!live) return 0;
  live.photos = [...(Array.isArray(live.photos) ? live.photos.filter(Boolean) : []), ...got];
  if (extra) Object.assign(live, extra);
  recordHistory(live, {
    source: 'backfill', kind: 'photos',
    note: `Added ${got.length} photo${got.length === 1 ? '' : 's'} from ${platform || 'listing'} listing`
  });
  live.updated_at = nowISO();
  saveState();
  await persistItemPhotos(live);
  return got.length;
}

function backfillFailureText(r) {
  if (r.error === 'not_configured') return 'the eBay lookup is not switched on yet';
  return r.message || `lookup failed (${r.httpStatus})`;
}

// Errors that mean "nothing to take from this link". An item that also lacks a
// Poshmark link then falls through to closet matching (step 3).
const BACKFILL_NO_PHOTO_ERRORS = ['not_found', 'upstream_error', 'unsupported_host', 'unsupported', 'not_configured'];

// Resolves the items that fell through to the closet step.
async function backfillLinked(items) {
  const fell = [];
  const fallThrough = (it, li, name) => {
    backfillLogSet(li, `${name}: no photos from the link, trying the closet`, 'note');
    fell.push(it);
  };
  for (const it of items) {
    if (backfill.cancelled) return fell;
    const name = it.name || 'Untitled';
    const li = backfillLog(`${name}: looking up the listing`, 'busy');
    let r = null;
    try { r = await fetchListing(itemListingLink(it)); } catch (err) { r = null; }
    if (!r) {
      backfillLogSet(li, `${name}: could not reach the lookup service`, 'fail');
      backfill.stats.failed++;
    } else if (!r.ok) {
      const canFall = !String(it.url_poshmark || '').trim() && BACKFILL_NO_PHOTO_ERRORS.includes(r.error);
      if (canFall) {
        fallThrough(it, li, name);
      } else if (r.error === 'not_found') {
        backfillLogSet(li, `${name}: listing not found, it may have been removed`, 'skip');
        backfill.stats.skipped++;
      } else {
        backfillLogSet(li, `${name}: ${backfillFailureText(r)}`, 'fail');
        backfill.stats.failed++;
      }
    } else {
      const urls = (r.item.photos || []).slice(0, BACKFILL_MAX_PHOTOS);
      if (!urls.length) {
        if (!String(it.url_poshmark || '').trim()) {
          fallThrough(it, li, name);
        } else {
          backfillLogSet(li, `${name}: ${r.item.ended ? 'the listing ended and kept no photos' : 'the listing has no photos'}`, 'skip');
          backfill.stats.skipped++;
        }
      } else {
        const added = await backfillAttachPhotos(it.id, urls, null, listingSource(r.item) === 'poshmark' ? 'Poshmark' : 'eBay');
        if (added) {
          backfillLogSet(li, `${name}: ${added} photo${added === 1 ? '' : 's'}`, 'ok');
          backfill.stats.photos += added;
        } else {
          backfillLogSet(li, `${name}: the photos could not be downloaded`, 'fail');
          backfill.stats.failed++;
        }
      }
    }
    await sleep(BACKFILL_DELAY_MS);
  }
  return fell;
}

// Shows one review row with up to two candidates and resolves
// { action: 'accept', cand } | { action: 'skip' } | { action: 'skipall' }.
// The row is cleared the instant a button is pressed, so it can not be
// double-clicked while the chosen item downloads.
function backfillAsk(item, cands) {
  return new Promise(resolve => {
    const box = document.getElementById('backfillReview');
    box.textContent = '';
    let settled = false;
    const finish = result => {
      if (settled) return;
      settled = true;
      backfill.resolveReview = null;
      box.hidden = true;
      box.textContent = '';
      resolve(result);
    };
    const mk = (label, cls, onClick, aria) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn ' + cls;
      b.textContent = label;
      if (aria) b.setAttribute('aria-label', aria);
      b.onclick = onClick;
      return b;
    };
    const head = document.createElement('p');
    head.className = 'review-item';
    head.textContent = item.name || 'Untitled';
    box.appendChild(head);

    let firstAccept = null;
    cands.forEach((cand, idx) => {
      const row = document.createElement('div');
      row.className = 'review-row';
      if (cand.c.cover) {
        const img = document.createElement('img');
        img.className = 'review-thumb';
        img.alt = '';
        img.src = cand.c.cover;
        row.appendChild(img);
      } else {
        const ph = document.createElement('span');
        ph.className = 'review-thumb';
        row.appendChild(ph);
      }
      const text = document.createElement('div');
      text.className = 'review-text';
      const title = document.createElement('strong');
      title.textContent = cand.c.title || 'Untitled';
      const score = document.createElement('span');
      score.className = 'review-score';
      score.textContent = `Match ${Math.round(cand.score * 100)}%${idx === 0 ? ' (best)' : ''}`;
      text.append(title, score);
      if (cand.owner) {
        const dup = document.createElement('span');
        dup.className = 'review-dup';
        dup.textContent = `Already linked to ${cand.owner}`;
        text.appendChild(dup);
      }
      const accept = mk('Accept', idx === 0 ? 'btn-primary' : 'btn-accent', () => finish({ action: 'accept', cand }), `Accept ${cand.c.title || 'this listing'}`);
      if (!firstAccept) firstAccept = accept;
      text.appendChild(accept);
      row.appendChild(text);
      box.appendChild(row);
    });
    const actions = document.createElement('div');
    actions.className = 'review-actions';
    actions.append(
      mk('Skip', 'btn-ghost', () => finish({ action: 'skip' })),
      mk('Skip all remaining', 'btn-ghost', () => finish({ action: 'skipall' }))
    );
    box.appendChild(actions);
    box.hidden = false;
    backfill.resolveReview = () => finish({ action: 'skipall' });
    firstAccept.focus();
  });
}

async function backfillUnlinked(items) {
  if (!items.length || backfill.cancelled) return;
  const handle = (state.settings.poshmarkCloset || '').trim().replace(/^@/, '');
  if (!handle) {
    backfillLog(`${items.length} item${items.length === 1 ? '' : 's'} with no usable listing link: no Poshmark closet username is set. Add your Poshmark closet username in Settings, Photos, and run this again.`, 'skip');
    backfill.stats.skipped += items.length;
    return;
  }
  const li = backfillLog(`Loading the closet "${handle}"`, 'busy');
  let closet = null;
  try {
    const res = await fetch(`${LISTING_WORKER_URL}/poshmark/closet?user=${encodeURIComponent(handle)}&availability=all`);
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) closet = data;
    else backfillLogSet(li, `could not load the closet: ${data.message || 'lookup failed (' + res.status + ')'}. Check the username in Settings and try again.`, 'fail');
  } catch (err) {
    backfillLogSet(li, 'could not reach the lookup service to load the closet. Check your connection and try again.', 'fail');
  }
  if (!closet) { backfill.stats.failed += items.length; return; }
  const note = closet.truncated ? ' The list was cut short, so a few items may not match.' : '';
  backfillLogSet(li, `closet loaded, ${closet.count != null ? closet.count : (closet.listings || []).length} listings.${note}`, 'note');

  const cands = (closet.listings || [])
    .filter(c => c && c.title)
    .map(c => ({ c, tokens: titleTokens(c.title) }));
  // How many closet titles carry each distinctive word: a long word found in
  // exactly one title (Battletoads) is evidence enough on its own.
  const docFreq = new Map();
  cands.forEach(x => x.tokens.forEach(w => docFreq.set(w, (docFreq.get(w) || 0) + 1)));
  // Another item already pointing at this listing (two units of one listing is
  // allowed, but the reviewer should see it).
  const ownerOf = (c, itemId) => {
    const o = state.items.find(i => i.id !== itemId && i.url_poshmark &&
      ((c.id && i.url_poshmark.includes(c.id)) || i.url_poshmark === c.url));
    return o ? (o.name || 'Untitled') : '';
  };

  let skipAll = false;
  let skippedQuiet = 0;
  for (const it of items) {
    if (backfill.cancelled) return;
    if (skipAll) { backfill.stats.skipped++; skippedQuiet++; continue; }
    const name = it.name || 'Untitled';
    const mine = titleTokens(it.name || it.listing_title);
    // Ties break toward more shared words, then the shorter title.
    const ranked = cands
      .map(x => ({ c: x.c, size: x.tokens.size, ...titleMatch(mine, x.tokens) }))
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score || b.shared - a.shared || a.size - b.size || (a.c.title || '').length - (b.c.title || '').length);
    const best = ranked[0];
    const second = ranked[1];
    if (!best || best.score < BACKFILL_REVIEW_MIN_SCORE) {
      backfillLog(`${name}: no closet title is close enough`, 'skip');
      backfill.stats.skipped++;
      continue;
    }
    ranked.forEach(x => { x.owner = ownerOf(x.c, it.id); });
    const lone = best.shared === 1 ? best.sharedTokens[0] : '';
    const strongSingle = lone.length >= 7 && docFreq.get(lone) === 1;
    // Never silently link a listing that another item already uses.
    let accepted = !best.owner && best.score >= BACKFILL_AUTO_SCORE &&
      (best.shared >= 2 || strongSingle) && (!second || best.score > second.score);
    let chosen = best;
    if (!accepted) {
      const shown = ranked.slice(0, 2).filter(x => x.score >= BACKFILL_REVIEW_MIN_SCORE);
      const choice = await backfillAsk(it, shown);
      if (choice.action === 'skipall') {
        skipAll = true;
        backfill.stats.skipped++;
        skippedQuiet++;
        continue;
      }
      accepted = choice.action === 'accept';
      if (accepted) chosen = choice.cand;
    }
    if (!accepted) {
      backfillLog(`${name}: skipped, no match chosen`, 'skip');
      backfill.stats.skipped++;
      continue;
    }

    const row = backfillLog(`${name}: linked to "${chosen.c.title}", fetching photos`, 'busy');
    const live = state.items.find(i => i.id === it.id);
    if (!live) continue;
    live.url_poshmark = chosen.c.url;
    live.updated_at = nowISO();
    saveState();
    backfill.stats.linked++;
    await sleep(BACKFILL_DELAY_MS);
    let urls = [];
    try {
      const r = await fetchListing(chosen.c.url);
      if (r.ok) urls = (r.item.photos || []).slice(0, BACKFILL_MAX_PHOTOS);
    } catch (err) { /* fall back to the closet cover below */ }
    if (!urls.length && chosen.c.cover) urls = [chosen.c.cover];
    const added = urls.length ? await backfillAttachPhotos(it.id, urls, null, 'Poshmark') : 0;
    if (added) {
      backfillLogSet(row, `${name}: linked, ${added} photo${added === 1 ? '' : 's'}`, 'ok');
      backfill.stats.photos += added;
    } else {
      cloudSaveItemSafe(live); // the link itself still needs to reach the cloud
      backfillLogSet(row, `${name}: linked, but the photos could not be downloaded`, 'fail');
      backfill.stats.failed++;
    }
    await sleep(BACKFILL_DELAY_MS);
  }
  if (skippedQuiet) backfillLog(`${skippedQuiet} remaining item${skippedQuiet === 1 ? '' : 's'} skipped at your request`, 'skip');
}

async function runBackfill() {
  if (backfill.running) return;
  backfill.running = true;
  backfill.cancelled = false;
  const start = document.getElementById('backfillStart');
  start.disabled = true;
  document.getElementById('backfillLog').textContent = '';
  try {
    // Scan again: a re-run only sees items that still have no photos.
    const { linked, unlinked } = scanMissingPhotos();
    setBackfillStep('linked');
    const fell = await backfillLinked(linked);
    if (!backfill.cancelled) {
      setBackfillStep('unlinked');
      if (fell.length) backfillLog(`${fell.length} item${fell.length === 1 ? '' : 's'} fell through to closet matching`, 'note');
      await backfillUnlinked([...unlinked, ...fell]);
    }
    render();
    if (!backfill.cancelled) {
      setBackfillStep('summary');
      const s = backfill.stats;
      const sum = document.getElementById('backfillSummary');
      sum.textContent = `Photos added: ${s.photos}. Items linked: ${s.linked}. Skipped: ${s.skipped}. Failed: ${s.failed}.` +
        (s.skipped || s.failed ? ' Run it again any time: items that now have photos are left alone.' : '');
      sum.hidden = false;
      backfill.done = true;
      start.textContent = 'Done';
      start.disabled = false;
      document.getElementById('backfillCancel').hidden = true;
      start.focus();
    }
  } finally {
    backfill.running = false;
  }
}

// ============ SETTINGS ============
function openSettings() {
  // Refresh the dynamic fields each open
  document.getElementById('settingsVersion').textContent = 'v' + APP_VERSION;
  document.getElementById('settingsItemCount').textContent = String(state.items.length);
  const user = (window.firebaseAuth && window.firebaseAuth.currentUser) || null;
  const syncEl = document.getElementById('settingsSyncStatus');
  if (user) {
    syncEl.textContent = (user.displayName || user.email || 'Signed in') + ' · synced';
  } else if (state.demoMode) {
    syncEl.textContent = 'Demo mode (in memory only)';
  } else {
    syncEl.textContent = 'Guest, local only';
  }
  // Wipe-button copy varies depending on auth state
  const wipeNote = document.getElementById('wipeNote');
  if (user) {
    wipeNote.innerHTML = 'Clears items, settings, and demo flag from this device\'s localStorage. Your cloud data is <strong>not</strong> touched, so your items come back when you sign in again.';
  } else {
    wipeNote.innerHTML = 'Clears items, settings, and demo flag from this device\'s localStorage. <strong>Cannot be undone</strong> for guest data. Export a JSON backup first if you want to keep it.';
  }
  const closetInput = document.getElementById('poshmarkClosetInput');
  if (closetInput) closetInput.value = state.settings.poshmarkCloset || '';
  const findBtn = document.getElementById('findPhotosBtn');
  const findNote = document.getElementById('findPhotosNote');
  if (findBtn && findNote) {
    findBtn.disabled = state.demoMode;
    findNote.hidden = !state.demoMode;
    findNote.textContent = state.demoMode
      ? 'Exit demo and sign in to use this.'
      : '';
  }
  renderReminderSettings();
  if (isSignedIn()) fetchHealthOnce();
  document.getElementById('settingsModal').classList.add('open');
}

function closeSettings() {
  document.getElementById('settingsModal').classList.remove('open');
}

function reenableDemoOnNextVisit() {
  try { localStorage.removeItem(DEMO_DISMISSED_KEY); } catch (e) {}
  toast('Demo will auto-load on your next visit', 'success');
  closeSettings();
}

async function wipeLocalData() {
  const user = (window.firebaseAuth && window.firebaseAuth.currentUser) || null;
  const msg = user
    ? 'Sign out (if signed in) and clear all local data on this device? Cloud data stays.'
    : 'Clear all local items and settings on this device? This cannot be undone for guest data.';
  const ok = await confirmDialog('Wipe local data', msg, {
    okLabel: 'Wipe', cancelLabel: 'Cancel', okClass: 'btn-danger'
  });
  if (!ok) return;
  try {
    if (user && window.firebaseSignOut) {
      await window.firebaseSignOut();
    }
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(DEMO_DISMISSED_KEY);
    localStorage.removeItem('theLedger.userBeanies.v1');
  } catch (e) {
    console.error('Wipe failed:', e);
  }
  // Reload so the app re-inits cleanly (auto-demo will fire if no inventory)
  location.reload();
}

// ============ LISTING REMINDERS ============
const REMINDERS_OFF_TIP = 'Reminders are not switched on yet.';
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const remPending = {};
let remSaveTimer = null;
let remActionBusy = false;
let syncItemBusy = false;
let remIntervalInvalid = false;
let cloudUnsubReminders = null;
let cloudUnsubRuns = null;

function $id(id) { return document.getElementById(id); }
function plural(n, one, many) { return `${n} ${n === 1 ? one : (many || one + 's')}`; }
function hourLabel(h) { return `${h % 12 === 0 ? 12 : h % 12}:00 ${h < 12 ? 'AM' : 'PM'}`; }
function signedInEmail() {
  const u = window.firebaseAuth && window.firebaseAuth.currentUser;
  return (u && u.email) || '';
}

function formatDay(ymd, withYear = true) {
  const m = DATE_RE.exec(String(ymd || ''));
  if (!m) return '';
  const opts = withYear ? { month: 'short', day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric' };
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString('en-US', opts);
}
function formatIsoDay(iso) {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
function addMonths(date, n) {
  const m = DATE_RE.exec(date);
  const mo = +m[2] - 1 + n;
  const last = new Date(Date.UTC(+m[1], mo + 1, 0)).getUTCDate();
  return new Date(Date.UTC(+m[1], mo, Math.min(+m[3], last))).toISOString().slice(0, 10);
}

// Disables a button and gives the reason as a title; the optional info-tip
// beside it carries the same text for keyboard and touch users.
function setDisabledReason(btn, reason, tip) {
  if (!btn) return;
  btn.disabled = !!reason;
  btn.title = reason || '';
  if (tip) {
    tip.hidden = !reason;
    tip.dataset.tip = reason || '';
    tip.setAttribute('aria-label', reason || '');
  }
}

// ---- Worker calls ----
// Resolves { ok:true, data } or { ok:false, message } where message is the toast text.
async function callReminderRoute(path, body) {
  const user = window.firebaseAuth && window.firebaseAuth.currentUser;
  if (!user) return { ok: false, message: 'Sign in again to do that.' };
  let token;
  try { token = await user.getIdToken(); } catch (e) { return { ok: false, message: 'Sign in again to do that.' }; }
  let res;
  try {
    res = await fetch(LISTING_WORKER_URL + path, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    });
  } catch (e) {
    return { ok: false, message: 'Could not reach the reminder service.' };
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 503 && data.error === 'not_configured') {
    state.remindersConfigured = false;
    renderReminderSettings();
    renderListingBlock();
    return { ok: false, message: REMINDERS_OFF_TIP };
  }
  if (res.status === 401) return { ok: false, message: 'Sign in again to do that.' };
  if (res.status === 400 && data.error === 'no_recipient') {
    return { ok: false, message: 'Add a "Send to" address in Settings first.' };
  }
  if (!res.ok) return { ok: false, message: 'Could not reach the reminder service.' };
  return { ok: true, data };
}

async function fetchHealthOnce() {
  if (state.healthChecked) return;
  try {
    const res = await fetch(LISTING_WORKER_URL + '/health');
    const d = await res.json();
    state.remindersConfigured = !!(d && d.reminders && d.reminders.configured);
    state.healthChecked = true;
  } catch (e) { /* stays not configured; the next Settings open retries */ }
  renderReminderSettings();
  renderListingBlock();
}

function runSummaryMessage(r) {
  if (r.skipped) {
    const why = {
      disabled: 'Turn on reminders or daily checks first.',
      no_settings: 'Save your reminder settings first.',
      locked: 'A check is already running.',
      not_configured: REMINDERS_OFF_TIP
    }[r.skipped];
    return why || 'Nothing to check right now.';
  }
  const failed = Number(r.failed) || 0;
  return `Check finished: ${plural(Number(r.sync_checked) || 0, 'listing')} checked, ${plural(Number(r.sync_changed) || 0, 'listing change')}, ${plural(Number(r.sent) || 0, 'reminder')} sent.` +
    (failed ? ` ${plural(failed, 'reminder')} failed to send.` : '');
}

async function sendTestEmail() {
  if (remActionBusy) return;
  await flushReminderSave();
  remActionBusy = true;
  const btn = $id('rsTestBtn');
  btn.textContent = 'Sending...';
  renderReminderSettings();
  const r = await callReminderRoute('/reminders/test-email', {});
  remActionBusy = false;
  btn.textContent = 'Send test email';
  renderReminderSettings();
  const to = (state.reminderSettings && state.reminderSettings.recipient_email) || signedInEmail();
  toast(r.ok ? `Test email sent to ${to}.` : r.message, r.ok ? 'success' : 'error');
}

async function runReminderCheck() {
  if (remActionBusy) return;
  const okRun = await confirmDialog('Run the listing check now?',
    'This checks your listings right away and sends any reminders that are due. Continue?',
    { okLabel: 'Run now', cancelLabel: 'Cancel', okClass: 'btn-primary' });
  if (!okRun) return;
  await flushReminderSave();
  remActionBusy = true;
  const btn = $id('rsRunBtn');
  btn.textContent = 'Running...';
  renderReminderSettings();
  const r = await callReminderRoute('/reminders/run', { ignoreHour: true });
  remActionBusy = false;
  btn.textContent = 'Run the check now';
  renderReminderSettings();
  if (!r.ok) { toast(r.message, 'error'); return; }
  toast(runSummaryMessage(r.data), r.data.skipped ? '' : 'success');
}

function syncStatesSummary(ls) {
  const parts = [];
  ['ebay', 'poshmark'].forEach(p => {
    const st = ls && ls[p] && ls[p].state;
    if (st && st !== 'unknown') parts.push(`${p === 'ebay' ? 'eBay' : 'Poshmark'} ${syncStateText(p, st)}`);
  });
  return parts.join(', ');
}

async function checkListingNow() {
  if (syncItemBusy || !state.currentEditId) return;
  const id = state.currentEditId;
  syncItemBusy = true;
  const btn = $id('syncItemBtn');
  btn.textContent = 'Checking...';
  btn.disabled = true;
  const r = await callReminderRoute('/reminders/sync-item', { itemId: id });
  syncItemBusy = false;
  btn.textContent = 'Check listing now';
  renderListingBlock();
  if (!r.ok) { toast(r.message, 'error'); return; }
  const d = r.data;
  if (d.skipped === 'no_link') { toast('Add an eBay item number or a Poshmark link first.', ''); return; }
  if (d.skipped === 'not_listed') { toast('Only listed items can be checked.', ''); return; }
  if (d.error) { toast('Could not check the listing right now.', 'error'); return; }
  // The cloud snapshot carries the worker's changes; read them back from state.
  const fresh = state.items.find(i => i.id === id);
  const summary = syncStatesSummary((fresh && fresh.listing_sync) || d.listing_sync) || 'no change';
  toast(`Checked: ${summary}`, 'success');
  renderListingBlock();
}

// ---- Settings: Listing reminders ----
function syncStateText(platform, st) {
  if (platform === 'ebay') return st === 'ended' ? 'listing is no longer active' : 'active';
  return { available: 'available', sold_out: 'sold out', not_for_sale: 'not for sale', ended: 'listing is no longer available' }[st] || st;
}

function setFieldError(errEl, inputEl, msg) {
  errEl.hidden = !msg;
  errEl.textContent = msg || '';
  inputEl.setAttribute('aria-invalid', msg ? 'true' : 'false');
}

function validateReminderPatch(patch) {
  let ok = true;
  if ('interval_days' in patch) {
    const n = patch.interval_days;
    const bad = !(Number.isInteger(n) && n >= 7 && n <= 365);
    setFieldError($id('rsIntervalErr'), $id('rsInterval'), bad ? 'Enter a whole number of days from 7 to 365.' : '');
    if (bad) ok = false;
  }
  if ('recipient_email' in patch) {
    const bad = !EMAIL_SHAPE.test(patch.recipient_email);
    setFieldError($id('rsEmailErr'), $id('rsEmail'), bad ? 'Enter a valid email address, like name@example.com.' : '');
    if (bad) ok = false;
  }
  if ('send_hour_local' in patch) {
    const n = patch.send_hour_local;
    if (!(Number.isInteger(n) && n >= 0 && n <= 23)) ok = false;
  }
  return ok;
}

async function writeReminderSettings(patch) {
  if (!isSignedIn() || !window.firestoreApi) return false;
  const base = state.reminderSettings || normalizeReminderSettings({ recipient_email: signedInEmail() });
  const merged = { ...base, ...patch, platforms: { ...base.platforms, ...(patch.platforms || {}) }, timezone: browserTimeZone() };
  const doc = { ...normalizeReminderSettings(merged), updated_at: nowISO() };
  state.reminderSettings = doc;
  render();
  renderReminderSettings();
  renderListingBlock();
  try {
    await window.firestoreApi.setMeta(cloudUid, 'reminders', doc);
    return true;
  } catch (err) {
    console.error('Saving reminder settings failed:', err);
    toast('Could not save the reminder settings. Check your connection and try again.', 'error');
    return false;
  }
}

function flushReminderSave() {
  clearTimeout(remSaveTimer);
  const patch = { ...remPending };
  Object.keys(remPending).forEach(k => delete remPending[k]);
  if (!Object.keys(patch).length) return Promise.resolve(true);
  return writeReminderSettings(patch);
}

// Validates first; a bad value shows under its field and is never written.
function queueReminderSave(patch, delay) {
  if (!validateReminderPatch(patch)) return;
  Object.assign(remPending, patch);
  clearTimeout(remSaveTimer);
  if (delay) remSaveTimer = setTimeout(flushReminderSave, delay);
  else flushReminderSave();
}

async function restoreReminderDefaults() {
  const ok = await confirmDialog('Restore defaults',
    'Put the reminder settings back to their defaults? Your items and their reminder history are not changed.',
    { okLabel: 'Restore', okClass: 'btn-primary' });
  if (!ok) return;
  clearTimeout(remSaveTimer);
  Object.keys(remPending).forEach(k => delete remPending[k]);
  setFieldError($id('rsIntervalErr'), $id('rsInterval'), '');
  setFieldError($id('rsEmailErr'), $id('rsEmail'), '');
  const saved = await writeReminderSettings({
    ...DEFAULT_REMINDER_SETTINGS, platforms: { ...DEFAULT_REMINDER_SETTINGS.platforms }, recipient_email: signedInEmail()
  });
  if (saved) toast('Reminder settings restored to defaults', 'success');
}

function setIfIdle(el, value) {
  if (document.activeElement === el) return;
  if (el.type === 'checkbox') el.checked = !!value; else el.value = value;
}

function nextCheckText(s, runs) {
  if (!s.enabled && !s.sync_enabled) return 'Next check: none, because reminders and daily checks are both off.';
  const now = new Date();
  const today = localDate(now, s.timezone);
  const ranToday = runs && runs.last_run_local_date === today;
  const day = (!ranToday && localHour(now, s.timezone) <= s.send_hour_local) ? today : addDays(today, 1);
  return `Next check: ${formatDay(day, false)}, ${hourLabel(s.send_hour_local)} (${s.timezone}).`;
}

function renderReminderActivity() {
  const box = $id('rsActivity');
  if (!box) return;
  const s = activeReminderSettings();
  const line = (txt, cls = '') => `<p class="rs-line${cls}">${escapeHtml(txt)}</p>`;
  if (state.reminderRunsState === 'error') {
    box.innerHTML = line('Could not load the activity. Check your connection and reopen Settings.', ' rs-err');
    return;
  }
  if (state.reminderRunsState !== 'ready') {
    box.innerHTML = line('Loading activity...');
    return;
  }
  const runs = state.reminderRuns;
  const parts = [];
  if (!runs || !runs.last_run_at) {
    parts.push(line('No check has run yet.'));
  } else {
    const when = new Date(runs.last_run_at).toLocaleString('en-US', {
      month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: s.timezone
    });
    const lr = runs.last_run || {};
    parts.push(line(`Last check: ${when}. ${plural(Number(lr.sync_checked) || 0, 'listing')} checked, ${plural(Number(lr.sync_changed) || 0, 'listing change')}, ${plural(Number(lr.sent) || 0, 'reminder')} sent.`));
    const errs = Array.isArray(lr.errors) ? lr.errors.filter(Boolean) : [];
    if (errs.length) parts.push(line(`Last problem: ${errs[0]}`, ' rs-err'));
  }
  parts.push(line(nextCheckText(s, runs)));
  box.innerHTML = parts.join('');
}

function renderReminderSettings() {
  const signed = isSignedIn();
  const out = $id('remSignedOut');
  const controls = $id('remControls');
  if (!out || !controls) return;
  out.hidden = signed;
  controls.hidden = !signed;
  if (!signed) return;
  const s = activeReminderSettings();
  setIfIdle($id('rsEnabled'), s.enabled);
  setIfIdle($id('rsInterval'), s.interval_days);
  setIfIdle($id('rsEmail'), s.recipient_email || signedInEmail());
  setIfIdle($id('rsFormat'), s.format);
  setIfIdle($id('rsHour'), String(s.send_hour_local));
  setIfIdle($id('rsPoshmark'), s.platforms.poshmark);
  setIfIdle($id('rsOverrides'), s.item_overrides_enabled);
  setIfIdle($id('rsSync'), s.sync_enabled);
  $id('rsTz').textContent = s.timezone;
  const off = !state.remindersConfigured;
  $id('rsNotConfigured').hidden = !off;
  ['rsTestBtn', 'rsRunBtn'].forEach(id => {
    const b = $id(id);
    b.disabled = off || remActionBusy;
    b.title = off ? REMINDERS_OFF_TIP : '';
  });
  $id('rsRestoreBtn').disabled = remActionBusy;
  renderReminderActivity();
}

function subscribeReminderMeta(user) {
  state.reminderRunsState = 'loading';
  cloudUnsubReminders = window.firestoreApi.subscribeMeta(user.uid, 'reminders',
    (data) => {
      state.reminderSettings = normalizeReminderSettings({
        ...(data || {}),
        recipient_email: (data && data.recipient_email) || user.email || ''
      });
      render();
      renderReminderSettings();
      renderListingBlock();
    },
    (err) => {
      console.error('Reminder settings listener failed:', err);
      toast('Could not load the reminder settings.', 'error');
    });
  cloudUnsubRuns = window.firestoreApi.subscribeMeta(user.uid, 'reminderRuns',
    (data) => {
      state.reminderRuns = data;
      state.reminderRunsState = 'ready';
      renderReminderActivity();
    },
    (err) => {
      console.error('Reminder activity listener failed:', err);
      state.reminderRunsState = 'error';
      renderReminderActivity();
    });
  fetchHealthOnce();
}

function unsubscribeReminderMeta() {
  if (cloudUnsubReminders) { cloudUnsubReminders(); cloudUnsubReminders = null; }
  if (cloudUnsubRuns) { cloudUnsubRuns(); cloudUnsubRuns = null; }
  clearTimeout(remSaveTimer);
  Object.keys(remPending).forEach(k => delete remPending[k]);
  state.reminderSettings = null;
  state.reminderRuns = null;
  state.reminderRunsState = 'idle';
  renderReminderSettings();
}

function wireReminderSettings() {
  const hour = $id('rsHour');
  if (!hour) return;
  for (let h = 0; h < 24; h++) hour.add(new Option(hourLabel(h), String(h)));
  $id('rsEnabled').onchange = e => queueReminderSave({ enabled: e.target.checked }, 0);
  $id('rsInterval').addEventListener('input', e => {
    const raw = e.target.value.trim();
    queueReminderSave({ interval_days: raw === '' ? NaN : Number(raw) }, 400);
  });
  $id('rsEmail').addEventListener('input', e => queueReminderSave({ recipient_email: e.target.value.trim() }, 400));
  $id('rsFormat').onchange = e => queueReminderSave({ format: e.target.value }, 0);
  hour.onchange = e => queueReminderSave({ send_hour_local: Number(e.target.value) }, 0);
  $id('rsPoshmark').onchange = e => queueReminderSave({ platforms: { poshmark: e.target.checked } }, 0);
  $id('rsOverrides').onchange = e => queueReminderSave({ item_overrides_enabled: e.target.checked }, 0);
  $id('rsSync').onchange = e => queueReminderSave({ sync_enabled: e.target.checked }, 0);
  $id('rsTestBtn').onclick = sendTestEmail;
  $id('rsRunBtn').onclick = runReminderCheck;
  $id('rsRestoreBtn').onclick = restoreReminderDefaults;
}

// ---- Item editor: Listing status and reminders ----
function pickReminderControls(r) {
  const x = r || {};
  return {
    enabled: typeof x.enabled === 'boolean' ? x.enabled : null,
    interval_days: typeof x.interval_days === 'number' ? x.interval_days : null,
    snooze_until: isValidDate(x.snooze_until) ? x.snooze_until : '',
    reset_at: isValidDate(x.reset_at) ? x.reset_at : ''
  };
}

function syncLineText(platform, ls) {
  const label = platform === 'ebay' ? 'eBay' : 'Poshmark';
  const st = ls.state;
  const checked = ls.checked_at ? `, checked ${formatIsoDay(ls.checked_at)}` : '';
  if (st === 'ended') return `${label}: ${syncStateText(platform, st)}`;
  return `${label}: ${syncStateText(platform, st)}${checked}`;
}

function priceDropCount(item) {
  return (item.history || []).filter(e => {
    if (!e || e.kind !== 'price') return false;
    const from = parseFloat(e.from), to = parseFloat(e.to);
    return isFinite(from) && isFinite(to) && to < from;
  }).length;
}

function reminderFacts(item, saved) {
  const s = activeReminderSettings();
  const today = reminderToday(s);
  const facts = [];
  const age = listingAgeDays(item, today);
  if (age != null) facts.push(`Listed ${plural(age, 'day')}`);
  const first = money2(item.original_price) || money2(item.price);
  if (first) facts.push(`First asked $${first}`);
  const drops = priceDropCount(saved || {});
  if (drops) facts.push(plural(drops, 'price drop'));
  const reason = eligibilityReason(item, s, today);
  if (isSnoozed(item, today)) {
    facts.push(`Snoozed until ${formatDay(item.reminders.snooze_until)}`);
  } else if (reason === 'disabled') {
    facts.push('Reminders off');
  } else if (reason === 'no_date') {
    facts.push('Add a listing date to get reminders');
  } else if (reason === 'not_qualifying') {
    facts.push('No reminders: the listing is not live on a platform you get reminders for');
  } else {
    const n = nextAt(item, s);
    const d = daysRemaining(item, s, today);
    facts.push(d <= 0 ? `Next reminder ${formatDay(n)} (due now)` : `Next reminder ${formatDay(n)} (in ${plural(d, 'day')})`);
  }
  const rem = (saved && saved.reminders) || {};
  const count = Number(rem.count) || 0;
  if (count) {
    const last = toLocalDate(rem.last_sent_at, s.timezone);
    facts.push(`${plural(count, 'reminder')} sent${last ? `, last ${formatDay(last)}` : ''}`);
  }
  return facts;
}

function renderListingBlock() {
  const block = $id('listingStatusBlock');
  const form = $id('itemForm');
  if (!block || !form) return;
  const saved = state.currentEditId ? state.items.find(i => i.id === state.currentEditId) : null;
  const f = form.elements;
  const status = f.status.value;
  const known = !!saved && ['ebay', 'poshmark'].some(p => syncStateOf(saved, p) !== 'unknown');
  block.hidden = !(String(status).startsWith('Listed') || known);
  if (block.hidden) return;

  const ls = (saved && saved.listing_sync) || {};
  const lines = ['ebay', 'poshmark']
    .filter(p => syncStateOf(saved || {}, p) !== 'unknown')
    .map(p => syncLineText(p, ls[p]));
  $id('listingSyncLines').innerHTML = (lines.length ? lines : ['Not checked yet'])
    .map(t => `<li>${escapeHtml(t)}</li>`).join('');

  const links = [];
  const ebayUrl = f.url_ebay.value.trim();
  const poshUrl = f.url_poshmark.value.trim();
  if (/^https?:\/\//i.test(ebayUrl)) links.push(`<a href="${escapeHtml(ebayUrl)}" target="_blank" rel="noopener">Open on eBay</a>`);
  if (/^https?:\/\//i.test(poshUrl)) links.push(`<a href="${escapeHtml(poshUrl)}" target="_blank" rel="noopener">Open on Poshmark</a>`);
  $id('listingLinks').innerHTML = links.join('');

  const pseudo = {
    ...(saved || {}), status,
    date_listed: f.date_listed.value, price: f.price.value, original_price: f.original_price.value,
    reminders: { ...((saved && saved.reminders) || {}), ...state.editReminders }
  };
  $id('reminderFacts').innerHTML = reminderFacts(pseudo, saved).map(t => `<li>${escapeHtml(t)}</li>`).join('');

  const btn = $id('syncItemBtn');
  if (!syncItemBusy) {
    let reason = '';
    if (!isSignedIn() || state.demoMode) reason = 'Sign in to check listings.';
    else if (!state.remindersConfigured) reason = REMINDERS_OFF_TIP;
    else if (!state.currentEditId) reason = 'Save the item first.';
    setDisabledReason(btn, reason, $id('syncItemTip'));
  }
}

function setReminderControlValues() {
  const w = state.editReminders;
  $id('remItemEnabled').value = w.enabled === true ? 'on' : w.enabled === false ? 'off' : '';
  $id('remItemInterval').value = w.interval_days == null ? '' : String(w.interval_days);
  setFieldError($id('remItemIntervalErr'), $id('remItemInterval'), '');
  remIntervalInvalid = false;
}

function wireListingBlock() {
  const form = $id('itemForm');
  if (!form) return;
  ['status'].forEach(n => form.elements[n].addEventListener('change', renderListingBlock));
  ['date_listed', 'price', 'original_price', 'url_ebay', 'url_poshmark'].forEach(n => {
    form.elements[n].addEventListener('input', renderListingBlock);
  });
  $id('remItemEnabled').onchange = e => {
    state.editReminders.enabled = e.target.value === 'on' ? true : e.target.value === 'off' ? false : null;
    renderListingBlock();
  };
  $id('remItemInterval').addEventListener('input', e => {
    const raw = e.target.value.trim();
    const n = Number(raw);
    if (raw === '') {
      state.editReminders.interval_days = null;
      remIntervalInvalid = false;
      setFieldError($id('remItemIntervalErr'), e.target, '');
    } else if (Number.isInteger(n) && n >= 7 && n <= 365) {
      state.editReminders.interval_days = n;
      remIntervalInvalid = false;
      setFieldError($id('remItemIntervalErr'), e.target, '');
    } else {
      remIntervalInvalid = true;
      setFieldError($id('remItemIntervalErr'), e.target, 'Enter a whole number of days from 7 to 365, or leave blank.');
    }
    renderListingBlock();
  });
  $id('remSnoozeBtn').onclick = () => {
    const today = reminderToday(activeReminderSettings());
    const v = $id('remSnoozeSel').value;
    const until = v === '7' ? addDays(today, 7) : addMonths(today, v === '1m' ? 1 : 3);
    state.editReminders.snooze_until = until;
    state.editReminderNotes.snooze = `Snoozed until ${formatDay(until)}`;
    renderListingBlock();
  };
  $id('remResetBtn').onclick = () => {
    state.editReminders.reset_at = reminderToday(activeReminderSettings());
    state.editReminderNotes.reset = true;
    renderListingBlock();
  };
  $id('remUseSettingsBtn').onclick = () => {
    state.editReminders.enabled = null;
    state.editReminders.interval_days = null;
    state.editReminders.snooze_until = '';
    state.editReminderNotes.snooze = '';
    setReminderControlValues();
    renderListingBlock();
  };
  $id('syncItemBtn').onclick = checkListingNow;
}

// Merges the editor's reminder controls into the item being saved (only keys
// that changed) and logs the snooze/reset the user chose.
function applyReminderEdits(next, prev) {
  const wc = state.editReminders;
  if (!wc) return;
  const before = pickReminderControls(prev && prev.reminders);
  const rem = { ...(next.reminders || {}) };
  Object.keys(before).forEach(k => { if (wc[k] !== before[k]) rem[k] = wc[k]; });
  next.reminders = rem;
  const notes = state.editReminderNotes || {};
  if (notes.snooze && wc.snooze_until !== before.snooze_until) {
    recordHistory(next, { source: 'user', kind: 'reminder', note: notes.snooze });
  }
  if (notes.reset && wc.reset_at !== before.reset_at) {
    recordHistory(next, { source: 'user', kind: 'reminder', note: 'Countdown reset' });
  }
}

// ============ DEMO MODE ============
function shouldAutoDemo() {
  // Auto-demo on every load when there's no real inventory and the user
  // hasn't explicitly dismissed it. So a visitor who hasn't signed up sees
  // the populated app on every visit, not just the first one.
  try {
    if (localStorage.getItem(STORAGE_KEY)) return false;
    if (localStorage.getItem(DEMO_DISMISSED_KEY)) return false;
  } catch (e) {
    return false; // localStorage disabled / private mode: bail safely
  }
  return true;
}

function enterDemoMode() {
  if (isSignedIn()) {
    toast('Sign out first to try demo mode', 'error');
    return;
  }
  if (typeof DEMO_ITEMS === 'undefined') {
    console.warn('DEMO_ITEMS not loaded');
    return;
  }
  state.demoMode = true;
  state.items = DEMO_ITEMS.map(i => normalizeItem({ ...DEFAULT_FIELDS, ...i, history: (i.history || []).map(e => ({ ...e })) }));
  state.filter = { search: '', category: '', status: '', sort: 'created_desc', scope: '' };
  document.getElementById('searchInput').value = '';
  document.getElementById('filterCategory').value = '';
  document.getElementById('filterStatus').value = '';
  const banner = document.getElementById('demoBanner');
  if (banner) banner.hidden = false;
  document.body.classList.add('demo-mode');
  render();
  toast('Demo mode on: sample data, nothing is saved', 'success');
}

// userDismissed=true means the visitor clicked "Exit demo" deliberately —
// remember that choice so auto-demo doesn't keep loading on every reload.
// Sign-in-driven exits (which also clear demo state) pass userDismissed=false
// so a future sign-out restores auto-demo eligibility.
function exitDemoMode(userDismissed = true) {
  state.demoMode = false;
  const banner = document.getElementById('demoBanner');
  if (banner) banner.hidden = true;
  document.body.classList.remove('demo-mode');
  if (userDismissed) {
    try { localStorage.setItem(DEMO_DISMISSED_KEY, '1'); } catch (e) {}
  }
  loadState();
  render();
  // Strip ?demo=1 from URL so a refresh doesn't re-enter demo
  if (location.search.includes('demo=')) {
    const url = new URL(location.href);
    url.searchParams.delete('demo');
    history.replaceState(null, '', url.toString());
  }
  toast('Demo mode off', '');
}

// ============ AUTH UI ============
function renderAuthState(user) {
  const bar = document.querySelector('.auth-bar');
  const signInBtn = document.getElementById('signInBtn');
  const pill = document.getElementById('signedInPill');
  const statusText = document.querySelector('.auth-status-text');
  const userName = document.getElementById('userName');

  if (user) {
    bar.classList.add('signed-in');
    signInBtn.hidden = true;
    pill.hidden = false;
    userName.textContent = user.displayName || user.email || 'Account';
    statusText.textContent = 'Signed in · syncing across devices';
  } else {
    bar.classList.remove('signed-in');
    signInBtn.hidden = false;
    pill.hidden = true;
    userName.textContent = '';
    statusText.textContent = 'Guest mode · data stored locally on this device';
  }
}

// ============ CLOUD SYNC ============
let cloudUid = null;
let cloudUnsubItems = null;
let cloudUnsubBeanies = null;
let cloudUserBeanies = [];
let cloudMigrationOffered = false;

function isSignedIn() { return !!cloudUid; }

function getLocalStorageItems() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function getEffectiveUserBeanies() {
  return isSignedIn() ? cloudUserBeanies.slice() : getUserBeanies();
}
window.getEffectiveUserBeanies = getEffectiveUserBeanies;

function onCloudAuthChanged(user) {
  if (cloudUnsubItems) { cloudUnsubItems(); cloudUnsubItems = null; }
  if (cloudUnsubBeanies) { cloudUnsubBeanies(); cloudUnsubBeanies = null; }
  cloudUserBeanies = [];
  unsubscribeReminderMeta();

  if (user) {
    // If demo auto-loaded for a visitor whose Firebase session is now
    // restoring, silently exit demo before subscribing to cloud data so
    // we don't flash demo content over their real inventory.
    if (state.demoMode) {
      state.demoMode = false;
      document.body.classList.remove('demo-mode');
      const banner = document.getElementById('demoBanner');
      if (banner) banner.hidden = true;
      if (location.search.includes('demo=')) {
        const url = new URL(location.href);
        url.searchParams.delete('demo');
        history.replaceState(null, '', url.toString());
      }
    }
    cloudUid = user.uid;
    cloudMigrationOffered = false;
    if (!window.firestoreApi) {
      console.warn('Firestore bridge not ready; skipping cloud subscription');
      return;
    }
    cloudUnsubItems = window.firestoreApi.subscribeItems(
      user.uid,
      async (items) => {
        const prevById = new Map(state.items.map(i => [i.id, i]));
        let keptLocalPhotos = false;
        state.items = items.map(i => {
          const merged = normalizeItem({ ...DEFAULT_FIELDS, ...i });
          const prev = prevById.get(merged.id);
          // A failed Storage upload makes saveItem strip data: photos before the Firestore write; keep the local copies instead of letting this echo wipe them.
          if ((!Array.isArray(merged.photos) || merged.photos.length === 0) && prev && Array.isArray(prev.photos)
              && prev.photos.some(p => typeof p === 'string' && p.startsWith('data:'))) {
            merged.photos = prev.photos;
            keptLocalPhotos = true;
          }
          return merged;
        });
        if (keptLocalPhotos) saveState();
        render();
        if (state.currentEditId) {
          renderHistory(state.items.find(i => i.id === state.currentEditId));
          renderListingBlock();
        }
        tryDeepLink();
        if (!cloudMigrationOffered) {
          cloudMigrationOffered = true;
          maybeOfferMigration();
        }
      },
      (err) => {
        const code = err && err.code;
        if (code === 'permission-denied') {
          toast('Cloud access denied. Check the Firestore rules for this project.', 'error');
        } else {
          toast('Cloud sync error: ' + (code || err.message || 'unknown'), 'error');
        }
      }
    );
    cloudUnsubBeanies = window.firestoreApi.subscribeBeanies(
      user.uid,
      (beanies) => { cloudUserBeanies = beanies; }
    );
    subscribeReminderMeta(user);
  } else {
    cloudUid = null;
    cloudMigrationOffered = false;
    loadState();
    render();
    renderReminderSettings();
    tryDeepLink();
  }
}

// ?item=<id> (from the reminder email) opens that item once items are loaded:
// after the first cloud snapshot when signed in, from local storage otherwise.
// The param is consumed either way. Ignored in demo mode.
let deepLinkId = new URLSearchParams(location.search).get('item');

function tryDeepLink() {
  if (!deepLinkId || state.demoMode) return;
  const id = deepLinkId;
  deepLinkId = null;
  const url = new URL(location.href);
  url.searchParams.delete('item');
  history.replaceState(null, '', url.toString());
  if (state.items.some(i => i.id === id)) openEditor(id);
}

async function maybeOfferMigration() {
  if (!isSignedIn()) return;

  const localItems = getLocalStorageItems();
  const cloudIds = new Set(state.items.map(i => i.id));
  const localOnlyItems = localItems.filter(i => i && i.id && !cloudIds.has(i.id));

  const localBeanies = (typeof getUserBeanies === 'function') ? getUserBeanies() : [];
  const cloudBeanieKeys = new Set(cloudUserBeanies.map(b => slug(b.name || '')));
  const localOnlyBeanies = localBeanies.filter(b => b && b.name && !cloudBeanieKeys.has(slug(b.name)));

  if (localOnlyItems.length === 0 && localOnlyBeanies.length === 0) return;

  const parts = [];
  if (localOnlyItems.length > 0) parts.push(`${localOnlyItems.length} item${localOnlyItems.length === 1 ? '' : 's'}`);
  if (localOnlyBeanies.length > 0) parts.push(`${localOnlyBeanies.length} custom Beanie reference${localOnlyBeanies.length === 1 ? '' : 's'}`);
  const summary = parts.join(' and ');

  const ok = await confirmDialog(
    'Upload local data to your account?',
    `Found ${summary} saved on this device that aren't in your cloud account yet. Upload now? Your local copy stays as a backup either way.`,
    { okLabel: 'Upload', cancelLabel: 'Not Now', okClass: 'btn-primary' }
  );
  if (!ok) return;

  toast(`Uploading ${summary}…`, '');
  let itemsOk = 0, itemsFail = 0;
  for (const item of localOnlyItems) {
    try {
      const toUpload = { ...item };
      if (Array.isArray(item.photos) && item.photos.length > 0 && window.firebaseStorageApi) {
        const urls = await Promise.all(item.photos.map(async (p) => {
          if (typeof p === 'string' && p.startsWith('data:')) {
            return await window.firebaseStorageApi.uploadPhoto(cloudUid, item.id, p);
          }
          return p;
        }));
        toUpload.photos = urls;
      }
      await window.firestoreApi.saveItem(cloudUid, toUpload);
      itemsOk++;
    } catch (err) {
      console.error('Migration upload failed for item', item.id, err);
      itemsFail++;
    }
  }

  let beaniesOk = 0;
  for (const beanie of localOnlyBeanies) {
    try {
      const key = slug(beanie.name);
      if (key) {
        await window.firestoreApi.saveBeanie(cloudUid, key, beanie);
        beaniesOk++;
      }
    } catch (err) {
      console.error('Migration upload failed for beanie', beanie.name, err);
    }
  }

  if (itemsFail > 0) {
    toast(`Uploaded ${itemsOk} of ${localOnlyItems.length} items (${itemsFail} failed, see the browser console)`, 'error');
  } else {
    const summaryDone = [];
    if (itemsOk > 0) summaryDone.push(`${itemsOk} item${itemsOk === 1 ? '' : 's'}`);
    if (beaniesOk > 0) summaryDone.push(`${beaniesOk} Beanie reference${beaniesOk === 1 ? '' : 's'}`);
    toast(`Uploaded ${summaryDone.join(' and ')} to your account`, 'success');
  }
}

function cloudSaveItemSafe(item) {
  if (!isSignedIn() || !window.firestoreApi) return;
  window.firestoreApi.saveItem(cloudUid, item).catch(err => {
    console.error('Cloud save failed:', err);
    toast('Cloud save failed. The change is saved on this device.', 'error');
  });
}

function cloudDeleteItemSafe(itemId) {
  if (!isSignedIn() || !window.firestoreApi) return;
  window.firestoreApi.deleteItem(cloudUid, itemId).catch(err => {
    console.error('Cloud delete failed:', err);
    toast('Cloud delete failed. Try again when you are online.', 'error');
  });
}

function cloudSaveBeanieSafe(entry) {
  if (!isSignedIn() || !window.firestoreApi) return;
  const key = slug(entry.name);
  if (!key) return;
  window.firestoreApi.saveBeanie(cloudUid, key, entry).catch(err => {
    console.error('Cloud beanie save failed:', err);
  });
}

function wireAuthUI() {
  const signInBtn = document.getElementById('signInBtn');
  const signOutBtn = document.getElementById('signOutBtn');

  signInBtn.onclick = async () => {
    if (!window.firebaseSignIn) {
      toast('Sign-in not loaded yet, try again in a moment', 'error');
      return;
    }
    // Clear demo state to make room for the user's cloud data — but don't
    // mark them as having "dismissed" demo, since signing out later should
    // restore auto-demo eligibility.
    if (state.demoMode) exitDemoMode(false);
    signInBtn.disabled = true;
    try {
      await window.firebaseSignIn();
    } catch (err) {
      const code = err && err.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        // user dismissed — silent
      } else if (code === 'auth/popup-blocked') {
        toast('Popup blocked. Allow popups for this site and try again.', 'error');
      } else {
        toast('Sign-in failed. Check your connection and try again.', 'error');
      }
    } finally {
      signInBtn.disabled = false;
    }
  };

  signOutBtn.onclick = async () => {
    if (!window.firebaseSignOut) return;
    try {
      await window.firebaseSignOut();
      toast('Signed out', 'success');
    } catch (err) {
      toast('Sign-out failed', 'error');
    }
  };

  // Skip a repeat of the same sign-in state (replay followed by a late event)
  // so the cloud subscription and the migration offer run once.
  let lastAuthKey;
  const applyAuth = (user) => {
    const key = user ? user.uid : null;
    if (key === lastAuthKey) return;
    lastAuthKey = key;
    renderAuthState(user);
    onCloudAuthChanged(user);
  };
  window.addEventListener('firebaseAuthChanged', (e) => applyAuth(e.detail));
  // The sign-in may have finished before this page was ready to listen.
  if (window.firebaseAuthState && window.firebaseAuthState.resolved) {
    applyAuth(window.firebaseAuthState.user);
  }
  window.addEventListener('firebaseAuthError', (e) => {
    console.error('Firebase auth error:', e.detail);
  });
}

function init() {
  loadState();

  const verEl = document.getElementById('appVersion');
  if (verEl) verEl.textContent = 'v' + APP_VERSION;
  // Keep <title> in sync with APP_VERSION as the single source of truth —
  // covers the case where someone forgets to bump the static title on
  // release. The static title still matters for SEO + social cards, so
  // we leave a sensible hardcoded fallback in index.html.
  document.title = 'The Ledger v' + APP_VERSION + ' \u00b7 Collectibles Inventory';

  wireAuthUI();

  // Settings panel
  const settingsBtn = document.getElementById('settingsBtn');
  if (settingsBtn) settingsBtn.onclick = openSettings;
  const settingsClose = document.getElementById('settingsClose');
  if (settingsClose) settingsClose.onclick = closeSettings;
  const settingsModal = document.getElementById('settingsModal');
  if (settingsModal) settingsModal.querySelector('.modal-backdrop').onclick = closeSettings;
  const reenableDemoBtn = document.getElementById('reenableDemoBtn');
  if (reenableDemoBtn) reenableDemoBtn.onclick = reenableDemoOnNextVisit;
  const wipeLocalBtn = document.getElementById('wipeLocalBtn');
  if (wipeLocalBtn) wipeLocalBtn.onclick = wipeLocalData;
  const closetInput = document.getElementById('poshmarkClosetInput');
  if (closetInput) closetInput.addEventListener('input', () => {
    state.settings.poshmarkCloset = closetInput.value.trim().replace(/^@/, '');
    saveState();
  });
  const findPhotosBtn = document.getElementById('findPhotosBtn');
  if (findPhotosBtn) findPhotosBtn.onclick = openPhotoBackfill;
  wireReminderSettings();
  wireListingBlock();

  // Mark sold and photo backfill modals: like the editor, no backdrop close.
  // X, Cancel, Save/Done, or Escape.
  document.getElementById('soldClose').onclick = closeSoldModal;
  document.getElementById('soldCancel').onclick = closeSoldModal;
  document.getElementById('soldForm').onsubmit = submitSold;
  document.getElementById('soldPlatform').addEventListener('change', () => {
    syncSoldPlatformGlow();
    document.getElementById('soldError').hidden = true;
  });
  document.getElementById('soldPrice').addEventListener('input', () => { document.getElementById('soldError').hidden = true; });
  document.getElementById('backfillClose').onclick = closeBackfill;
  document.getElementById('backfillCancel').onclick = closeBackfill;
  document.getElementById('backfillStart').onclick = () => { if (backfill.done) closeBackfill(); else runBackfill(); };

  // Demo mode buttons + ?demo=1 URL param + auto-demo on first visit
  const tryDemoBtn = document.getElementById('tryDemoBtn');
  if (tryDemoBtn) tryDemoBtn.onclick = enterDemoMode;
  const exitDemoBtn = document.getElementById('exitDemoBtn');
  if (exitDemoBtn) exitDemoBtn.onclick = () => exitDemoMode(true);
  // Footer demo link: real href so right-click-copy gives a shareable URL,
  // but left-click triggers demo mode in place (no page reload).
  const demoFooterLink = document.getElementById('demoFooterLink');
  if (demoFooterLink) {
    demoFooterLink.onclick = (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; // honor open-in-new-tab
      e.preventDefault();
      if (state.demoMode) { toast('Already in demo mode', ''); return; }
      enterDemoMode();
      if (state.demoMode && !location.search.includes('demo=')) {
        const url = new URL(location.href);
        url.searchParams.set('demo', '1');
        history.replaceState(null, '', url.toString());
      }
    };
  }
  const urlParams = new URLSearchParams(location.search);
  const urlDemo = urlParams.get('demo');
  if (urlDemo === '1') {
    setTimeout(enterDemoMode, 50);
  } else if (urlDemo !== '0' && shouldAutoDemo()) {
    // No inventory, not explicitly dismissed, not ?demo=0 — auto-load demo
    // so the visitor sees the populated app every visit (not just first).
    setTimeout(enterDemoMode, 50);
  }

  // If Firebase never loads (blocked, offline), no auth event will arrive.
  setTimeout(() => { if (!window.firebaseAuth) tryDeepLink(); }, 5000);

  document.getElementById('addBtn').onclick = () => openEditor();
  document.getElementById('modalClose').onclick = closeEditor;
  document.getElementById('cancelBtn').onclick = closeEditor;
  // No backdrop close on purpose: a stray tap outside the form must not throw
  // away a half-filled entry. X, Cancel, Save, or Escape close it.
  document.getElementById('deleteBtn').onclick = deleteCurrentItem;
  document.getElementById('itemForm').onsubmit = saveItem;

  // Tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.dataset.panel === btn.dataset.tab));
    };
  });

  // Category change
  document.getElementById('categorySelect').onchange = e => {
    toggleBeanieTab(e.target.value);
    if (!state.currentEditId) {
      document.querySelector('[name="sku"]').value = nextSku(e.target.value);
    }
  };
  document.getElementById('autoSku').onclick = () => {
    const cat = document.getElementById('categorySelect').value;
    document.querySelector('[name="sku"]').value = nextSku(cat);
  };
  document.querySelector('[name="listing_title"]').addEventListener('input', updateTitleCount);

  // Moving an item to Shipped stamps today's date, unless the user already
  // typed one (they may be catching up on yesterday's drop-off).
  const statusSelect = document.querySelector('#itemForm [name="status"]');
  statusSelect.addEventListener('change', () => {
    const shipped = document.querySelector('#itemForm [name="date_shipped"]');
    if (statusSelect.value === 'Shipped' && shipped && !shipped.value) {
      shipped.value = localDateStr();
    }
  });

  // Tooltip badges: reachable by keyboard, and read aloud by screen readers.
  document.querySelectorAll('.info-tip').forEach(el => {
    el.tabIndex = 0;
    el.setAttribute('role', 'note');
    el.setAttribute('aria-label', el.dataset.tip || '');
  });

  const origPrice = document.querySelector('#itemForm [name="original_price"]');
  if (origPrice) origPrice.addEventListener('blur', () => {
    if (origPrice.value !== '') origPrice.value = money2(origPrice.value);
  });

  // Reference DB size, counted from the data instead of hardcoded copy.
  const beanieCountEl = document.getElementById('beanieDbCount');
  if (beanieCountEl && typeof BEANIE_DB !== 'undefined') {
    beanieCountEl.textContent = String(BEANIE_DB.length);
  }

  const clearFiltersBtn = document.getElementById('clearFiltersBtn');
  if (clearFiltersBtn) clearFiltersBtn.onclick = clearFilters;

  const hasVarToggle = document.getElementById('hasVariationsToggle');
  if (hasVarToggle) hasVarToggle.addEventListener('change', syncVariationFieldVisibility);

  // Pricing research: live-update the suggest + margin panel as fields change.
  // Cost field also matters for margin, so include it.
  ['research_ebay_avg', 'research_ebay_date',
   'research_poshmark_avg', 'research_poshmark_date',
   'research_guide_avg', 'research_guide_date',
   'cost'].forEach(name => {
    const el = document.querySelector(`[name="${name}"]`);
    if (el) el.addEventListener('input', updateResearchSummary);
  });
  const useBtn = document.getElementById('useSuggestedPrice');
  if (useBtn) useBtn.onclick = () => {
    const v = useBtn.dataset.value;
    if (!v) return;
    const priceField = document.querySelector('[name="price"]');
    if (priceField) {
      priceField.value = v;
      toast(`Listing price set to $${v}`, 'success');
    }
  };

  // P&L panel: live-update when any cost / price / fee / postage / date field changes.
  ['cost', 'item_tax', 'other_expenses',
   'price', 'sold_price', 'ship_cost', 'postage_paid',
   'sold_platform', 'date_listed', 'date_sold',
   'fee_ebay_insertion', 'fee_ebay_fvf', 'fee_ebay_fvf_shipping', 'fee_ebay_per_order',
   'fee_poshmark', 'fee_paypal', 'fee_other'].forEach(name => {
    const el = document.querySelector(`[name="${name}"]`);
    if (el) el.addEventListener('input', updatePnl);
    if (el && (el.tagName === 'SELECT' || el.type === 'date')) {
      el.addEventListener('change', updatePnl);
    }
  });
  const autoFillBtn = document.getElementById('autoFillFeesBtn');
  if (autoFillBtn) autoFillBtn.onclick = autoFillFees;

  // UPC lookup
  document.getElementById('upcLookup').onclick = () => {
    const val = document.getElementById('upcInput').value.trim();
    if (!val) { toast('Enter a UPC', 'error'); return; }
    lookupUPC(val);
  };
  document.getElementById('upcInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); document.getElementById('upcLookup').click(); }
  });
  document.getElementById('upcScan').onclick = openScanner;
  document.getElementById('scannerClose').onclick = closeScanner;
  document.querySelector('#scannerModal .modal-backdrop').onclick = closeScanner;

  // Beanie name typeahead
  const nameInput = document.getElementById('nameInput');
  nameInput.addEventListener('input', e => onBeanieNameInput(e.target.value));
  nameInput.addEventListener('blur', () => setTimeout(() => document.getElementById('beanieSuggest').classList.remove('open'), 200));
  nameInput.addEventListener('focus', e => {
    if (e.target.value.length >= 2) onBeanieNameInput(e.target.value);
  });

  // Beanie lookup on beanie tab
  document.getElementById('beanieLookupInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); doBeanieLookup(); }
  });
  document.getElementById('beanieLookupInput').addEventListener('input', () => doBeanieLookup());
  document.getElementById('saveBeanieBtn').onclick = saveCurrentAsBeanie;

  // Photos
  const photoInput = document.getElementById('photoInput');
  photoInput.onchange = e => handlePhotoFiles(e.target.files);
  const drop = document.getElementById('photoDrop');
  drop.addEventListener('click', e => {
    if (e.target.tagName !== 'BUTTON') photoInput.click();
  });
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('dragover'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('dragover'));
  drop.addEventListener('drop', e => {
    e.preventDefault();
    drop.classList.remove('dragover');
    handlePhotoFiles(e.dataTransfer.files);
  });

  // Search / filters
  document.getElementById('searchInput').addEventListener('input', e => {
    state.filter.search = e.target.value;
    render();
  });
  document.getElementById('filterCategory').onchange = e => { state.filter.category = e.target.value; render(); };
  document.getElementById('filterStatus').onchange = e => { state.filter.status = e.target.value; render(); };
  document.getElementById('sortBy').onchange = e => { state.filter.sort = e.target.value; render(); };

  // Interactive stat cards: click to filter the grid to Items/Active/Sold.
  // Clicking the currently-selected card clears the scope.
  document.querySelectorAll('.stat[data-scope]').forEach(el => {
    el.onclick = () => {
      const target = el.dataset.scope === 'all' ? '' : el.dataset.scope;
      state.filter.scope = (state.filter.scope === target && target !== '') ? '' : target;
      render();
    };
  });

  // View toggle
  document.querySelectorAll('.view-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.settings.view = btn.dataset.view;
      saveState();
      render();
    };
  });

  // Export dropdown
  const exportBtn = document.getElementById('exportBtn');
  const exportMenu = document.getElementById('exportMenu');
  exportBtn.onclick = e => {
    e.stopPropagation();
    exportMenu.classList.toggle('open');
  };
  document.addEventListener('click', () => exportMenu.classList.remove('open'));
  exportMenu.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const format = btn.dataset.format;
    exportMenu.classList.remove('open');
    if (format === 'json') exportJSON();
    else if (format === 'csv') exportCSV();
    else if (format === 'xlsx') exportXLSX();
    else if (format === 'poshmark') exportPoshmark();
    else if (format === 'ebay') exportEbay();
  });

  // Import
  document.getElementById('importBtn').onclick = openImportModal;
  document.getElementById('importCancel').onclick = () => document.getElementById('importModal').classList.remove('open');
  document.getElementById('importConfirm').onclick = doImport;
  document.getElementById('importFromEbayLink').onclick = e => {
    e.preventDefault();
    document.getElementById('importModal').classList.remove('open');
    openEditor();
    setTimeout(() => document.getElementById('ebayImportInput').focus(), 150);
  };
  document.getElementById('ebayImportBtn').onclick = () => {
    importFromListing(document.getElementById('ebayImportInput').value);
  };
  document.getElementById('ebayImportInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); document.getElementById('ebayImportBtn').click(); }
  });
  const dlTpl = document.getElementById('downloadTemplateLink');
  if (dlTpl) dlTpl.onclick = downloadCsvTemplate;
  const dlXlsxTpl = document.getElementById('downloadXlsxTemplateLink');
  if (dlXlsxTpl) dlXlsxTpl.onclick = downloadXlsxTemplate;
  // Import modal: like the editor, closes only via Cancel, Import, or Escape.

  // Restore view
  document.querySelectorAll('.view-btn').forEach(b => b.classList.toggle('active', b.dataset.view === state.settings.view));

  // Keyboard
  document.addEventListener('keydown', e => {
    // Escape is the keyboard X: it closes every modal, the form ones included.
    if (e.key === 'Escape') {
      closeScanner();
      if (document.getElementById('itemModal').classList.contains('open')) closeEditor();
      if (document.getElementById('photoBackfillModal').classList.contains('open')) closeBackfill();
      document.querySelectorAll('.modal.open').forEach(m => m.classList.remove('open'));
    }
    if ((e.metaKey || e.ctrlKey) && e.key === 'n' && !document.querySelector('.modal.open')) {
      e.preventDefault();
      openEditor();
    }
    if ((e.metaKey || e.ctrlKey) && e.key === 's' && document.getElementById('itemModal').classList.contains('open')) {
      e.preventDefault();
      document.getElementById('itemForm').requestSubmit();
    }
  });

  render();
}

document.addEventListener('DOMContentLoaded', init);

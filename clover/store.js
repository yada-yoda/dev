// ============================================================
// Clover — client data store (Phase 1)
// Holds the meta doc (settings, persons, categories, accounts,
// catalog) in memory, seeds sensible defaults on first run,
// and persists to Firestore (debounced). Views subscribe to
// change notifications and re-render.
//
// Persistence uses window.cloverData (firebase-config.js):
//   finance/{uid}  ← this whole meta object.
// ============================================================

function uid() {
  return (crypto.randomUUID ? crypto.randomUUID().slice(0, 8)
                            : Math.random().toString(36).slice(2, 10));
}
function mkId(p) { return p + '_' + uid(); }

// ---------- generic, non-personal seed catalog ----------
// Common institutions/programs anyone might use — the user's ACTUAL
// accounts are created from these (or free-typed) and live only in
// their private Firestore, never in this public repo.
const SEED_INSTITUTIONS = [
  'Ally', 'Chase', 'Bank of America', 'Wells Fargo', 'Citi', 'Capital One',
  'US Bank', 'PNC', 'Truist', 'Fifth Third', 'Huntington', 'Barclays',
  'Synchrony', 'Marcus by Goldman Sachs', 'Discover', 'American Express',
  'Apple', 'SoFi', 'Fidelity', 'Charles Schwab', 'Vanguard', 'Robinhood',
  'Webull', 'E*Trade', 'TD Ameritrade', 'M1 Finance', 'Interactive Brokers',
  'Merrill', 'Ameriprise', 'Tastytrade', 'Coinbase', 'Kraken', 'Uphold', 'PayPal'
];
const SEED_REWARD_PROGRAMS = [
  'Rakuten', 'TopCashback', 'Swagbucks', 'Fetch Rewards', 'Microsoft Rewards',
  'ReceiptPal', 'Shopkick', 'Honey', 'Ibotta', 'Upside'
];
const SEED_GIFT_CARD_TYPES = [
  'Amazon', 'Target', 'Walmart', 'Cash Back', 'Statement Credit', 'PayPal', 'Visa'
];
const SEED_PAY_METHODS = ['Direct deposit', 'Check', 'Office pickup', 'Other'];
const SEED_CHECK_TYPES = ['Regular', 'Bonus', 'Reimbursement', 'Adjustment', 'Other one-time'];
const SEED_INCOME_GROUPS = [
  'Wages', 'Acting', 'Side Jobs', 'Dividends', 'Investments', 'Interest',
  'Passive / Affiliate', 'Rewards', 'Selling',
  { name: 'Retirement / IRA', subs: ['Inheritance'] },
  { name: 'Other', subs: ['Class Action Settlement', 'Lawsuit / Settlement', 'Gift', 'Inheritance',
      'Rebate', 'Refund', 'Stimulus', 'Winnings'] }
];
// Expense groups seed with useful default subcategories (only applied on first
// run — existing users keep their own lists and can add these in Settings).
const SEED_EXPENSE_GROUPS = [
  { name: 'Housing', subs: ['Mortgage', 'Rent', 'HOA', 'Property Tax', 'Home Maintenance'] },
  { name: 'Utility', subs: ['Electric', 'Gas', 'Water', 'Sewer', 'Trash'] },
  { name: 'Insurance', subs: ['Auto', 'Home', 'Renters', 'Life', 'Health', 'Pet'] },
  { name: 'Streaming', subs: ['Video', 'Music', 'Sports'] },
  { name: 'Membership', subs: ['Gym', 'Warehouse Club', 'Professional'] },
  { name: 'Software', subs: ['Apps & Services', 'Domains & Hosting', 'Cloud Storage'] },
  { name: 'Medical', subs: ['Doctor', 'Dental', 'Vision', 'Pharmacy'] },
  { name: 'Pet', subs: ['Food', 'Vet', 'Grooming', 'Supplies'] },
  'Phone', 'Internet', 'Credit Card',
  { name: 'Loan', subs: ['Student', 'Personal', 'Auto'] },
  { name: 'Tax', subs: ['Federal', 'State', 'Property'] },
  { name: 'Auto', subs: ['Fuel', 'Maintenance', 'Registration', 'Parking & Tolls'] },
  { name: 'Food', subs: ['Groceries', 'Dining Out', 'Delivery'] },
  { name: 'Entertainment', subs: ['Games', 'Events', 'Hobbies'] },
  { name: 'Personal Care', subs: ['Hair / Barber', 'Nails', 'Spa & Massage', 'Cosmetics'] },
  { name: 'Education', subs: ['Tuition', 'Books & Supplies', 'Courses', 'Fees'] },
  // Money moved into savings/investments isn't "spent" — but it leaves your
  // spendable pool, so it's tracked here as an allocation (pay-yourself-first).
  { name: 'Savings & Investments', subs: ['Brokerage', 'Retirement / IRA', '401(k)', 'HSA', 'Emergency Fund', 'Crypto', 'College / 529', 'Other savings'] },
  { name: 'Other', subs: ['Bank Fees', 'Investment Fees'] }
];

export const ACCOUNT_TYPES = [
  'Checking', 'Savings', 'Money Market', 'CD', 'Credit Card', 'Brokerage',
  'Cash / Sweep', 'Retirement', 'Cash App / Payment', 'Other'
];

// One-time additive migration for accounts created before v1.0.50's seed
// defaults existed: rename "Mortgage / Rent" to "Housing" (unless the user
// already has a Housing group) and add any missing default subcategories to
// seed-named expense groups. Never removes or renames anything user-made.
function migrateExpenseSeeds(cats) {
  if (!Array.isArray(cats)) return false;
  let changed = false;
  const norm = s => (s || '').trim().toLowerCase();
  const mr = cats.find(c => norm(c.name) === 'mortgage / rent');
  if (mr && !cats.some(c => norm(c.name) === 'housing')) { mr.name = 'Housing'; changed = true; }
  // Existing users predate the Savings & Investments group — add it once so money
  // moved into investments/savings has a home. Guard on /saving/ (not /invest/) so
  // a legacy "Investment Fees" category doesn't suppress it. Subs are filled below.
  if (!cats.some(c => /saving/i.test(c.name || '') || norm(c.name) === 'investments')) {
    cats.push({ id: mkId('cat'), name: 'Savings & Investments', order: cats.length, subs: [] });
    changed = true;
  }
  // Later-added lifestyle groups — insert once if missing (subs filled by the
  // seed loop below). Guarded by exact name so a user who added their own
  // "Education"/"Personal Care" keeps theirs untouched.
  ['Personal Care', 'Education'].forEach(name => {
    if (!cats.some(c => norm(c.name) === norm(name))) {
      cats.push({ id: mkId('cat'), name, order: cats.length, subs: [] });
      changed = true;
    }
  });
  SEED_EXPENSE_GROUPS.forEach(it => {
    if (typeof it === 'string' || !it.subs || !it.subs.length) return;
    const g = cats.find(c => norm(c.name) === norm(it.name));
    if (!g) return;
    if (!Array.isArray(g.subs)) g.subs = [];
    it.subs.forEach(sn => {
      if (!g.subs.some(s => norm(s.name) === norm(sn))) { g.subs.push({ id: mkId('sub'), name: sn }); changed = true; }
    });
  });
  return changed;
}

// Existing users predate the Retirement / IRA income group — add it once so
// IRA/estate distributions have a home (additive, idempotent).
function migrateIncomeSeeds(cats) {
  if (!Array.isArray(cats)) return false;
  let changed = false;
  const norm = s => (s || '').trim().toLowerCase();
  if (!cats.some(c => /\bira\b|retire/i.test(c.name || ''))) {
    cats.push({ id: mkId('cat'), name: 'Retirement / IRA', order: cats.length, subs: [] });
    changed = true;
  }
  // An inherited IRA or estate payout belongs here, not under Other, so the
  // group offers Inheritance as a source. The category name stays as it is:
  // folding Inheritance into it would claim every retirement payout was inherited.
  const ret = cats.find(c => /\bira\b|retire/i.test(c.name || ''));
  if (ret) {
    if (!Array.isArray(ret.subs)) ret.subs = [];
    if (!ret.subs.some(s => norm(s.name) === 'inheritance')) {
      ret.subs.push({ id: mkId('sub'), name: 'Inheritance' });
      changed = true;
    }
  }
  // Keep the "Other" income group's sources in step with the Type suggestions
  // the income form offers, so Inheritance and friends don't have to be added by
  // hand. Matched on name, so anything you already added stays as it is.
  const other = cats.find(c => norm(c.name) === 'other');
  if (other) {
    if (!Array.isArray(other.subs)) other.subs = [];
    ['Class Action Settlement', 'Lawsuit / Settlement', 'Gift', 'Inheritance', 'Rebate', 'Refund', 'Stimulus', 'Winnings'].forEach(sn => {
      if (!other.subs.some(s => norm(s.name) === norm(sn))) {
        other.subs.push({ id: mkId('sub'), name: sn });
        changed = true;
      }
    });
  }
  return changed;
}

// One-time, per-year remap: if the user has a legacy top-level "Investment
// Fees" expense category, move its logged expenses into the new
// Other → Investment Fees subcategory. Safe & idempotent — only touches
// entries that reference that exact category. Leaves the now-empty legacy
// category in place for the user to delete.
function migrateLegacyFees(yd) {
  if (!yd || !Array.isArray(yd.expensePayments)) return false;
  const cats = state.expenseCategories || [];
  const norm = s => (s || '').trim().toLowerCase();
  const legacy = cats.find(c => /^investment\s*fees?$/i.test((c.name || '').trim()));
  const other = cats.find(c => norm(c.name) === 'other');
  if (!legacy || !other) return false;
  const invSub = (other.subs || []).find(su => norm(su.name) === 'investment fees');
  if (!invSub) return false;
  let changed = false;
  yd.expensePayments.forEach(e => {
    if (e.categoryId === legacy.id) { e.categoryId = other.id; e.subId = invSub.id; changed = true; }
  });
  return changed;
}

// v1.0.102 unified the three account APY columns (apy / cdApy / savingsRate)
// into one "apy" column — remap any saved accounts column layout so users who
// customized their columns see the unified one instead of losing it.
function migrateAccountApyCols(settings) {
  const tc = settings && settings.tableCols; if (!tc || !Array.isArray(tc.accounts)) return false;
  const before = tc.accounts.join(',');
  const seen = new Set(), out = [];
  tc.accounts.forEach(k => { const nk = (k === 'cdApy' || k === 'savingsRate') ? 'apy' : k; if (!seen.has(nk)) { seen.add(nk); out.push(nk); } });
  tc.accounts = out;
  return out.join(',') !== before;
}

// Accounts whose APY was entered before the "APY as of" date existed have no
// date to show. Stamp them with today's date once (the user can correct it per
// account) so every rate in the APY column shows a date.
function migrateAccountApyDates(accounts) {
  if (!Array.isArray(accounts)) return false;
  const p = k => String(k).padStart(2, '0');
  const d = new Date(); const today = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  let changed = false;
  accounts.forEach(a => {
    const hasOwn = (a.type === 'CD') ? (a.cdApy != null && a.cdApy !== '') : (a.type !== 'Credit Card' && a.apy != null && a.apy !== '');
    if (hasOwn && !a.apyAsOf) { a.apyAsOf = today; changed = true; }
  });
  return changed;
}

// Records carry when they were first logged and when they were last touched, so
// a list can show "added 3:42 PM" / "last edited …" — the entry's own date is
// the day the money moved, which is often not the day it was typed in.
// createdAt is set only for a genuinely new entry (no id yet, or the caller says
// so via isNew). An existing entry that never had one stays without, so editing
// old imported records can't make them look like they were added today.
function stampSaved(entry, isNew) {
  const now = new Date().toISOString();
  const fresh = isNew === undefined ? !entry.id : !!isNew;
  if (!entry.createdAt && fresh) entry.createdAt = now;
  entry.updatedAt = now;
  return entry;
}

// ---- per-record edit history ----
// Every save diffs the incoming record against the stored one and appends what
// changed, so each item can show its own audit trail. Capped so a long-lived
// record can't bloat its year doc.
// cdRenewals is its own structured log (the Renewals tab) — diffing it here
// would double-report every renewal as a noisy "1 item -> 2 items" entry.
// ---- CD start dates ----
// A CD's start is derivable: maturity minus its term. parseTermMonths reads the
// free-text term ("12 months", "1 year"); subMonthsClamped does REAL calendar
// math with the day clamped (May 31 minus 3 months is Feb 28/29, not Mar 3).
function parseTermMonths(t) {
  const s2 = String(t || '').trim();
  // A bare number is months — CDs are conventionally quoted that way ("13" = 13 months).
  if (/^\d+(\.\d+)?$/.test(s2)) return Math.round(parseFloat(s2)) || null;
  const m = /([\d.]+)[\s-]*(year|yr|month|mo)/i.exec(s2);   // "12 months", "18-month", "1yr"
  if (!m) return null;
  const n = parseFloat(m[1]); if (!n) return null;
  const u = m[2].toLowerCase();
  return (u === 'yr' || u.indexOf('year') === 0) ? Math.round(n * 12) : Math.round(n);
}
function subMonthsClamped(iso, months) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); if (!m) return '';
  let y = +m[1], mo = +m[2] - 1 - months; const d = +m[3];
  y += Math.floor(mo / 12); mo = ((mo % 12) + 12) % 12;
  const dim = new Date(y, mo + 1, 0).getDate();
  return y + '-' + String(mo + 1).padStart(2, '0') + '-' + String(Math.min(d, dim)).padStart(2, '0');
}
// Backfill an ESTIMATED start (flagged cdStartEst) for CDs recorded before the
// start-date field existed — an estimate is presented as one, never as fact,
// and editing the field in the modal replaces it with the real date.
// Whole calendar months from start to maturity — the reverse of
// subMonthsClamped, with the same clamp awareness: Jan 31 -> Feb 28 counts as
// one month (Feb simply has no 31st), not zero.
function monthsBetween(startIso, endIso) {
  const a = /^(\d{4})-(\d{2})-(\d{2})/.exec(startIso || ''), b = /^(\d{4})-(\d{2})-(\d{2})/.exec(endIso || '');
  if (!a || !b) return null;
  let months = (+b[1] - +a[1]) * 12 + (+b[2] - +a[2]);
  const d1 = +a[3], d2 = +b[3];
  const endDim = new Date(+b[1], +b[2], 0).getDate();
  if (d2 < d1 && d2 !== endDim) months -= 1;
  return months >= 1 ? months : null;
}
// The mirror of migrateCdStarts: a CD with both dates but no recorded term gets
// one CALCULATED from them, flagged cdTermEst so the UI can say it wasn't typed.
function migrateCdTerms(accounts) {
  let changed = false;
  (accounts || []).forEach(a => {
    if (a.type !== 'CD' || a.cdTerm || !a.cdStart || !a.cdMaturity) return;
    const mo = monthsBetween(a.cdStart, a.cdMaturity);
    if (!mo) return;
    a.cdTerm = mo + ' months';
    a.cdTermEst = true;
    changed = true;
  });
  return changed;
}
function migrateCdStarts(accounts) {
  let changed = false;
  (accounts || []).forEach(a => {
    if (a.type !== 'CD' || a.cdStart || !a.cdMaturity) return;
    const mo = parseTermMonths(a.cdTerm);
    if (!mo) return;
    a.cdStart = subMonthsClamped(a.cdMaturity, mo);
    a.cdStartEst = true;
    changed = true;
  });
  return changed;
}

const HISTORY_SKIP = new Set(['id', 'createdAt', 'updatedAt', 'history', 'batchId', 'priceHistory', 'cdRenewals', 'cdFundedBy', 'balanceAsOf', 'cdPrincipalAsOf', 'cdStartEst', 'cdTermEst', 'incomeYears', 'srcSettlement', 'srcPayment']);
const HISTORY_MAX = 25;
function histSnap(v) {
  if (v == null || v === '') return '';
  if (Array.isArray(v)) return v.length ? (v.length + ' item' + (v.length === 1 ? '' : 's')) : '';
  if (typeof v === 'object') return JSON.stringify(v);
  return v;
}
function diffRecord(before, after) {
  const out = [];
  const keys = new Set(Object.keys(before || {}).concat(Object.keys(after || {})));
  keys.forEach(k => {
    if (HISTORY_SKIP.has(k)) return;
    const a = histSnap(before ? before[k] : ''), b = histSnap(after ? after[k] : '');
    if (String(a) !== String(b)) out.push({ f: k, from: a, to: b });
  });
  return out;
}
// `before` is the record as currently stored; creation needs no entry (createdAt covers it).
function pushHistory(entry, before) {
  if (!before || before === entry) return;
  const changes = diffRecord(before, entry);
  if (!changes.length) return;
  const hist = Array.isArray(before.history) ? before.history.slice() : [];
  const h = { at: new Date().toISOString(), changes };
  // Which account number this record carried WHEN the edit was made -- so a
  // renewed CD's log stays attributable across number changes.
  if (before.last4 || entry.last4) h.l4 = before.last4 || entry.last4 || '';
  hist.push(h);
  entry.history = hist.slice(-HISTORY_MAX);
}

function seedGroups(items) {
  return items.map((it, i) => {
    const name = typeof it === 'string' ? it : it.name;
    const subs = (typeof it === 'string' ? [] : (it.subs || [])).map(sn => ({ id: mkId('sub'), name: sn }));
    return { id: mkId('cat'), name, order: i, subs };
  });
}
const SEED_TAX_FORMS = [
  '1040', '1040-SR', '1040-NR', '1040-X', 'Schedule 1', 'Schedule 2', 'Schedule 3',
  'Schedule A', 'Schedule B', 'Schedule C', 'Schedule D', 'Schedule E', 'Schedule SE',
  'Form 8949', 'Form 8889', 'Form 2441', 'Form 8863'
];
function seedList(names) {
  return names.map(name => ({ id: mkId('item'), name }));
}

function defaults() {
  return {
    settings: {
      activeYear: new Date().getFullYear(),
      warnWindows: [7, 14, 30, 60],
      netMonthlyIncome: 0,   // reference figure for "% of net income" on subscriptions
      // which flags start checked when adding a NEW account
      accountDefaults: { active: true, usedForIncome: false, usedForExpenses: false, usedForAutopay: false, rewardsCard: false },
      paycheckCols: null,  // legacy (pre-1.0.24) paycheck column list
      tableCols: {},       // per-table ordered visible-column lists, keyed by table
      dashPanels: null,    // legacy dashboard panel layout [{k, c}]
      pagePanels: {},      // per-page panel layouts { pageKey: [{k, c, w, off}] }
      extraYears: []       // user-added years beyond the automatic 2020..next-year range
      // runbook (Estate runbook page) is optional; read it through store.runbook()
    },
    // The "self" person is renamed at runtime to "Me (<Google first name>)" —
    // the real name is never hard-coded here (public repo); it comes from the
    // signed-in account and lives only in the user's private data.
    persons: [
      { id: mkId('p'), name: 'Me', self: true },
      { id: mkId('p'), name: 'Joint' }
    ],
    incomeCategories: seedGroups(SEED_INCOME_GROUPS),
    expenseCategories: seedGroups(SEED_EXPENSE_GROUPS),
    accounts: [],
    recurring: [],   // subscriptions & recurring bills (Phase 3)
    catalog: {
      institutions: seedList(SEED_INSTITUTIONS),
      rewardPrograms: seedList(SEED_REWARD_PROGRAMS),
      giftCardTypes: seedList(SEED_GIFT_CARD_TYPES),
      // Federal forms offered in tax-history pickers — editable in Settings
      // so the list can keep up if the IRS changes things.
      taxForms: seedList(SEED_TAX_FORMS),
      // Paycheck method + check-type dropdowns — user-extensible in Settings.
      payMethods: seedList(SEED_PAY_METHODS),
      checkTypes: seedList(SEED_CHECK_TYPES),
      // Named beneficiaries to pick from per account (empty by default). Only in
      // the defaults, so older saved docs inherit the empty list automatically.
      beneficiaries: []
    },
    creditScores: [],   // {id, date, score, provider}
    rateHistory: [],    // {id, date, accountId, apy}
    // Expected-payroll schedules: {id, name, employer, incomeCategoryId, personId,
    // frequency, anchorDate, day2, gross, net, active} — drive missing-paycheck
    // detection + auto period numbers.
    paySchedules: [],
    // Tax filing history: {id, taxYear, kind:'original'|'amendment', fedForm, stateForm,
    // fedOutcome:'refund'|'owed'|'none', fedAmount, stateOutcome, stateAmount,
    // prepCost, preparer, extended, filedDate, notes}
    taxRecords: [],
    // Raise history per employer: {id, employer, date, amount (new gross per check),
    // prevAmount, notes}
    raises: [],
    // Class-action settlement claims tracker: {id, name, caseName, status, dateFiled,
    // deadline, claimNumber, claimId, method, expectedAmount, proofRequired, url,
    // notes, personId, payments:[{id,date,amount,method}]}. Cross-year, meta doc.
    settlements: []
  };
}

// Ensure every expected key exists (forward-compat when the model grows).
function withDefaults(data) {
  const d = defaults();
  const s = Object.assign({}, d, data || {});
  s.settings = Object.assign({}, d.settings, data && data.settings);
  s.settings.accountDefaults = Object.assign({}, d.settings.accountDefaults, data && data.settings && data.settings.accountDefaults);
  s.catalog  = Object.assign({}, d.catalog,  data && data.catalog);
  return s;
}

const state = { _uid: null, _loaded: false, _dirty: false, years: {}, _yearLoading: {}, _yearFailed: {} };
const subscribers = new Set();
let saveTimer = null;
const yearSaveTimers = {};

function emptyYear() { return { income: [], paychecks: [], expensePayments: [], sales: [], importBatches: [] }; }

// Coalesce synchronous notify() calls into one microtask render, so a burst of
// mutations (e.g. loading several years at once) can't cause re-entrant renders.
let _notifyScheduled = false;
function notify() {
  if (_notifyScheduled) return;
  _notifyScheduled = true;
  Promise.resolve().then(() => { _notifyScheduled = false; subscribers.forEach(cb => { try { cb(); } catch (e) { console.error(e); } }); });
}

function scheduleSave() {
  state._dirty = true;
  if (!state._uid) return;             // no owner (e.g. preview) — keep in memory
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 600);
}

async function flush() {
  if (!state._uid || !state._dirty) return;
  const snap = snapshot();
  state._dirty = false;
  try {
    await window.cloverData.saveMeta(state._uid, snap);
  } catch (e) {
    state._dirty = true;               // retry on next change
    console.warn('save failed:', e);
    window.cloverToast && window.cloverToast('⚠️ Couldn’t save — will retry', 'warn');
  }
}

function snapshot() {
  return {
    settings: state.settings,
    persons: state.persons,
    incomeCategories: state.incomeCategories,
    expenseCategories: state.expenseCategories,
    accounts: state.accounts,
    recurring: state.recurring,
    catalog: state.catalog,
    creditScores: state.creditScores,
    rateHistory: state.rateHistory,
    paySchedules: state.paySchedules,
    taxRecords: state.taxRecords,
    raises: state.raises,
    settlements: state.settlements
  };
}

function apply(data) {
  const s = withDefaults(data);
  state.settings = s.settings;
  state.persons = s.persons;
  state.incomeCategories = s.incomeCategories;
  state.expenseCategories = s.expenseCategories;
  if (migrateExpenseSeeds(state.expenseCategories)) scheduleSave();
  if (migrateIncomeSeeds(state.incomeCategories)) scheduleSave();
  if (migrateAccountApyCols(state.settings)) scheduleSave();
  state.accounts = s.accounts;
  if (migrateAccountApyDates(state.accounts)) scheduleSave();
  if (migrateCdStarts(state.accounts)) scheduleSave();
  if (migrateCdTerms(state.accounts)) scheduleSave();
  state.recurring = s.recurring || [];
  state.catalog = s.catalog;
  state.creditScores = s.creditScores || [];
  state.rateHistory = s.rateHistory || [];
  state.paySchedules = s.paySchedules || [];
  state.taxRecords = s.taxRecords || [];
  state.raises = s.raises || [];
  state.settlements = s.settlements || [];
  state._loaded = true;
}

// ============================================================
// Public store API
// ============================================================
window.cloverStore = {
  state,
  ACCOUNT_TYPES,
  subscribe(cb) { subscribers.add(cb); return () => subscribers.delete(cb); },
  isLoaded() { return state._loaded; },

  async load(ownerUid) {
    state._uid = ownerUid || null;
    let data = null;
    if (ownerUid) {
      try { data = await window.cloverData.getMeta(ownerUid); }
      catch (e) { console.warn('load failed (using defaults):', e); }
    }
    apply(data);
    if (ownerUid && !data) { scheduleSave(); }   // first run — persist the seed
    notify();
  },

  // --- persons ---
  addPerson(name) { state.persons.push({ id: mkId('p'), name: name.trim() }); scheduleSave(); notify(); },
  renamePerson(id, name) { const p = state.persons.find(x => x.id === id); if (p) { p.name = name.trim(); if (p.self) p.selfNamed = true; scheduleSave(); notify(); } },
  removePerson(id) { state.persons = state.persons.filter(x => x.id !== id); scheduleSave(); notify(); },
  // Auto-label the self person "Me (<first name>)" from the Google display name,
  // unless the user has already renamed it. Called once after load with the
  // signed-in account's displayName. Never hard-codes a real name.
  setSelfNameFromDisplay(displayName) {
    const self = state.persons.find(p => p.self) || state.persons[0];
    if (!self || self.selfNamed) return;
    if (self.name === 'Me' || self.name === 'You') {
      const first = (displayName || '').trim().split(/\s+/)[0];
      const next = first ? ('Me (' + first + ')') : 'Me';
      if (next !== self.name) { self.name = next; scheduleSave(); notify(); }
    }
  },

  // --- categories (kind = 'income' | 'expense') ---
  _cats(kind) { return kind === 'income' ? state.incomeCategories : state.expenseCategories; },
  addGroup(kind, name) { const a = this._cats(kind); a.push({ id: mkId('cat'), name: name.trim(), order: a.length, subs: [] }); scheduleSave(); notify(); },
  renameGroup(kind, id, name) { const g = this._cats(kind).find(x => x.id === id); if (g) { g.name = name.trim(); scheduleSave(); notify(); } },
  removeGroup(kind, id) { const k = kind === 'income' ? 'incomeCategories' : 'expenseCategories'; state[k] = state[k].filter(x => x.id !== id); scheduleSave(); notify(); },
  addSub(kind, groupId, name) { const g = this._cats(kind).find(x => x.id === groupId); if (g) { g.subs.push({ id: mkId('sub'), name: name.trim() }); scheduleSave(); notify(); } },
  removeSub(kind, groupId, subId) { const g = this._cats(kind).find(x => x.id === groupId); if (g) { g.subs = g.subs.filter(s => s.id !== subId); scheduleSave(); notify(); } },

  // --- settings ---
  accountDefaults() { return state.settings.accountDefaults; },
  setAccountDefault(key, val) { state.settings.accountDefaults[key] = !!val; scheduleSave(); notify(); },
  netMonthlyIncome() { return Number(state.settings.netMonthlyIncome) || 0; },
  setNetMonthlyIncome(v) { state.settings.netMonthlyIncome = Number(v) || 0; scheduleSave(); notify(); },
  setPaycheckCols(arr) { state.settings.paycheckCols = (Array.isArray(arr) && arr.length) ? arr.slice() : null; scheduleSave(); notify(); },
  setTableCols(tableKey, arr) {
    if (!state.settings.tableCols) state.settings.tableCols = {};
    if (Array.isArray(arr) && arr.length) state.settings.tableCols[tableKey] = arr.slice();
    else delete state.settings.tableCols[tableKey];
    scheduleSave(); notify();
  },
  setDashPanels(arr) { state.settings.dashPanels = (Array.isArray(arr) && arr.length) ? arr.map(p => ({ k: p.k, c: p.c ? 1 : 0, w: (p.w === 1 || p.w === 2 || p.w === 3) ? p.w : 0, h: p.h ? 1 : 0, off: p.off ? 1 : 0 })) : null; scheduleSave(); notify(); },
  setPagePanels(pageKey, arr) {
    if (!state.settings.pagePanels) state.settings.pagePanels = {};
    state.settings.pagePanels[pageKey] = (Array.isArray(arr) && arr.length) ? arr.map(p => ({ k: p.k, c: p.c ? 1 : 0, w: (p.w === 1 || p.w === 2 || p.w === 3) ? p.w : 0, h: p.h ? 1 : 0, off: p.off ? 1 : 0 })) : null;
    scheduleSave(); notify();
  },
  setGcal(patch) { state.settings.gcal = Object.assign({}, state.settings.gcal, patch); scheduleSave(); notify(); },
  // Estate runbook page: its notes, include toggles, contacts and per-institution
  // phone numbers. Read through runbook() so a doc saved before the page existed
  // gets the defaults. Returns copies; change it only through setRunbook.
  runbook() {
    const r = state.settings.runbook || {};
    const info = {};
    Object.keys(r.institutionInfo || {}).forEach(k => { info[k] = Object.assign({ phone: '', notes: '' }, r.institutionInfo[k]); });
    return {
      startNote: r.startNote || '', documentsNote: r.documentsNote || '',
      includeBalances: r.includeBalances === true, includeClosed: r.includeClosed !== false,
      includeBills: r.includeBills !== false, includeIncome: r.includeIncome !== false,
      contacts: Array.isArray(r.contacts) ? r.contacts.map(c => Object.assign({}, c)) : [],
      institutionInfo: info
    };
  },
  // No notify(): the page redraws its own preview, and a full re-render would
  // pull focus out of the field being typed in. The save itself is debounced.
  setRunbook(patch) { state.settings.runbook = JSON.parse(JSON.stringify(Object.assign(this.runbook(), patch))); scheduleSave(); },
  parseTermMonths, subMonthsClamped, monthsBetween,
  // Same calendar math as subMonthsClamped, forward: Jan 31 + 1 month = Feb 28.
  addMonthsClamped: (iso, months) => subMonthsClamped(iso, -months),
  // Generic top-level settings flag (e.g. showFomc). Use for simple booleans that
  // don't warrant their own method; anything structured deserves a dedicated one.
  setSetting(key, val) { state.settings[key] = val; scheduleSave(); notify(); },
  addExtraYear(y) {
    y = Math.floor(+y);
    if (!y || y < 1980 || y > 2100) return false;
    if (!state.settings.extraYears) state.settings.extraYears = [];
    if (!state.settings.extraYears.includes(y)) { state.settings.extraYears.push(y); scheduleSave(); notify(); }
    return true;
  },
  removeExtraYear(y) {
    state.settings.extraYears = (state.settings.extraYears || []).filter(v => v !== +y);
    scheduleSave(); notify();
  },

  // --- recurring / subscriptions ---
  saveRecurring(item) {
    stampSaved(item);
    if (item.id) { const i = state.recurring.findIndex(x => x.id === item.id); if (i >= 0) { pushHistory(item, state.recurring[i]); state.recurring[i] = item; } else state.recurring.push(item); }
    else { item.id = mkId('rec'); state.recurring.push(item); }
    scheduleSave(); notify(); return item;
  },
  // Persists changes the app made to bills in place on its own (a scheduled
  // price reaching its start date), without an edit-history entry, since the
  // owner did not make an edit.
  saveRecurringInPlace() { scheduleSave(); notify(); },
  removeRecurring(id) { state.recurring = state.recurring.filter(x => x.id !== id); scheduleSave(); notify(); },
  // Budget-placeholder reconciliation: mark a given 'YYYY-MM' as "didn't happen"
  // (skip) or clear that mark. A logged actual (recurringId link) covers the
  // "did happen" case, so this only tracks the not-used decision.
  setBudgetSkip(id, ym, skip) {
    const b = state.recurring.find(x => x.id === id); if (!b) return;
    const arr = Array.isArray(b.budgetSkips) ? b.budgetSkips.slice() : [];
    const i = arr.indexOf(ym);
    if (skip && i < 0) arr.push(ym);
    else if (!skip && i >= 0) arr.splice(i, 1);
    else return;
    b.budgetSkips = arr; scheduleSave(); notify();
  },
  expenseGroup(id) { return state.expenseCategories.find(c => c.id === id) || null; },
  expenseGroupName(id) { const g = this.expenseGroup(id); return g ? g.name : '—'; },

  // --- class-action settlement claims (meta doc, cross-year) ---
  saveSettlement(item) {
    stampSaved(item);
    if (item.id) { const i = state.settlements.findIndex(x => x.id === item.id); if (i >= 0) { pushHistory(item, state.settlements[i]); state.settlements[i] = item; } else state.settlements.push(item); }
    else { item.id = mkId('set'); state.settlements.push(item); }
    scheduleSave(); notify(); return item;
  },
  removeSettlement(id) { state.settlements = state.settlements.filter(x => x.id !== id); scheduleSave(); notify(); },

  // Target for auto-posted class-action payouts: Other → a class-action sub.
  // Prefers a "Lawsuit" sub, then any class-action/settlement sub, and creates a
  // "Lawsuit" sub if none exists so payouts always have a home in the grid.
  _classActionIncomeTarget() {
    const cats = state.incomeCategories || [];
    const other = cats.find(c => /^other$/i.test((c.name || '').trim())) || cats.find(c => /other/i.test(c.name || ''));
    if (!other) return { cat: null, sub: null };
    if (!Array.isArray(other.subs)) other.subs = [];
    let sub = other.subs.find(s => /lawsuit/i.test(s.name || ''))
           || other.subs.find(s => /class.?action|settlement/i.test(s.name || ''));
    if (!sub) { sub = { id: mkId('sub'), name: 'Lawsuit' }; other.subs.push(sub); scheduleSave(); }
    return { cat: other, sub };
  },
  // Mirror a settlement's payouts into the Income grid as linked entries
  // (srcSettlement + srcPayment), one per valid payout, under Other → Lawsuit.
  // Idempotent: updates the matching linked entry, removes ones whose payout was
  // deleted/moved to another year, and ADOPTS a matching pre-existing manual
  // entry (same amount+date) instead of creating a duplicate. Pass {remove:true}
  // to strip all of a settlement's linked income (used before deletion).
  async reconcileSettlementIncome(st, opts) {
    if (!state._uid || !st || !st.id) return;
    const remove = !!(opts && opts.remove);
    const { cat, sub } = this._classActionIncomeTarget();
    if (!cat) return;
    const yearOf = p => (p.date || '').slice(0, 4);
    const valid = remove ? [] : (st.payments || []).filter(p => p && p.id && /^\d{4}/.test(p.date || '') && Number(p.amount) > 0);
    const desiredYears = [...new Set(valid.map(yearOf))];
    const prevYears = Array.isArray(st.incomeYears) ? st.incomeYears.map(String) : [];
    const years = [...new Set([...desiredYears, ...prevYears])];
    for (const y of years) {
      await this.loadYear(y);
      const d = state.years[String(y)]; if (!d) continue;
      if (!Array.isArray(d.income)) d.income = [];
      const want = valid.filter(p => yearOf(p) === y);
      const wantIds = new Set(want.map(p => p.id));
      let changed = false;
      // Drop linked entries whose payout no longer lives in this year.
      const before = d.income.length;
      d.income = d.income.filter(e => !(e.srcSettlement === st.id && !wantIds.has(e.srcPayment)));
      if (d.income.length !== before) changed = true;
      // Upsert one linked income entry per payout.
      want.forEach(p => {
        const amt = Number(p.amount) || 0;
        let e = d.income.find(x => x.srcSettlement === st.id && x.srcPayment === p.id);
        if (!e) {
          // Adopt a matching manual "+ Income" entry rather than duplicating it.
          e = d.income.find(x => !x.srcSettlement && x.categoryId === cat.id
            && Math.round((Number(x.gross) || 0) * 100) === Math.round(amt * 100)
            && (x.date || '') === (p.date || '')
            && ((x.description || '') === (st.name || '') || /class.?action|lawsuit|settlement/i.test(x.otherType || '') || x.subId === sub.id));
        }
        const isNew = !e;
        const base = e || { id: mkId('inc'), status: 'received', taxable: 'yes' };
        Object.assign(base, {
          categoryId: cat.id, subId: sub.id,
          otherType: base.otherType || 'Class Action Settlement',
          description: st.name || base.description || 'Class action payout',
          gross: amt, net: amt, date: p.date,
          receivedVia: base.receivedVia || p.method || st.method || '',
          srcSettlement: st.id, srcPayment: p.id
        });
        stampSaved(base, isNew);
        if (isNew) d.income.push(base);
        changed = true;
      });
      if (changed) this.scheduleSaveYear(y);
    }
    const newYears = desiredYears.slice().sort();
    if (JSON.stringify(newYears) !== JSON.stringify(prevYears.slice().sort())) {
      st.incomeYears = newYears; scheduleSave();
    }
    notify();
  },

  // --- credit scores + savings-rate history (Phase 5, meta doc, cross-year) ---
  saveCreditScore(entry) {
    stampSaved(entry);
    if (entry.id) { const i = state.creditScores.findIndex(x => x.id === entry.id); if (i >= 0) { pushHistory(entry, state.creditScores[i]); state.creditScores[i] = entry; } else state.creditScores.push(entry); }
    else { entry.id = mkId('cs'); state.creditScores.push(entry); }
    scheduleSave(); notify(); return entry;
  },
  removeCreditScore(id) { state.creditScores = state.creditScores.filter(x => x.id !== id); scheduleSave(); notify(); },
  saveRate(entry) {
    stampSaved(entry);
    if (entry.id) { const i = state.rateHistory.findIndex(x => x.id === entry.id); if (i >= 0) { pushHistory(entry, state.rateHistory[i]); state.rateHistory[i] = entry; } else state.rateHistory.push(entry); }
    else { entry.id = mkId('rate'); state.rateHistory.push(entry); }
    scheduleSave(); notify(); return entry;
  },
  removeRate(id) { state.rateHistory = state.rateHistory.filter(x => x.id !== id); scheduleSave(); notify(); },
  savePaySchedule(entry) {
    stampSaved(entry);
    if (entry.id) { const i = state.paySchedules.findIndex(x => x.id === entry.id); if (i >= 0) { pushHistory(entry, state.paySchedules[i]); state.paySchedules[i] = entry; } else state.paySchedules.push(entry); }
    else { entry.id = mkId('sch'); state.paySchedules.push(entry); }
    scheduleSave(); notify(); return entry;
  },
  removePaySchedule(id) { state.paySchedules = state.paySchedules.filter(x => x.id !== id); scheduleSave(); notify(); },
  saveTaxRecord(entry) {
    stampSaved(entry);
    if (entry.id) { const i = state.taxRecords.findIndex(x => x.id === entry.id); if (i >= 0) { pushHistory(entry, state.taxRecords[i]); state.taxRecords[i] = entry; } else state.taxRecords.push(entry); }
    else { entry.id = mkId('tax'); state.taxRecords.push(entry); }
    scheduleSave(); notify(); return entry;
  },
  removeTaxRecord(id) { state.taxRecords = state.taxRecords.filter(x => x.id !== id); scheduleSave(); notify(); },
  saveRaise(entry) {
    stampSaved(entry);
    if (entry.id) { const i = state.raises.findIndex(x => x.id === entry.id); if (i >= 0) { pushHistory(entry, state.raises[i]); state.raises[i] = entry; } else state.raises.push(entry); }
    else { entry.id = mkId('raise'); state.raises.push(entry); }
    scheduleSave(); notify(); return entry;
  },
  removeRaise(id) { state.raises = state.raises.filter(x => x.id !== id); scheduleSave(); notify(); },
  saveSale(y, entry) {
    const d = state.years[String(y)]; if (!d) return null;
    d.sales = d.sales || [];
    stampSaved(entry);
    if (entry.id) { const i = d.sales.findIndex(x => x.id === entry.id); if (i >= 0) { pushHistory(entry, d.sales[i]); d.sales[i] = entry; } else d.sales.push(entry); }
    else { entry.id = mkId('sale'); d.sales.push(entry); }
    this.scheduleSaveYear(y); notify(); return entry;
  },
  removeSale(y, id) { const d = state.years[String(y)]; if (!d) return; d.sales = (d.sales || []).filter(x => x.id !== id); this.scheduleSaveYear(y); notify(); },

  // --- catalog lists (list = 'institutions' | 'rewardPrograms' | 'giftCardTypes') ---
  addCatalog(list, name) { state.catalog[list].push({ id: mkId('item'), name: name.trim() }); scheduleSave(); notify(); },
  renameCatalog(list, id, name) { const it = state.catalog[list].find(x => x.id === id); if (it) { it.name = name.trim(); scheduleSave(); notify(); } },
  removeCatalog(list, id) { state.catalog[list] = state.catalog[list].filter(x => x.id !== id); scheduleSave(); notify(); },

  // --- accounts ---
  saveAccount(acc) {
    stampSaved(acc);
    if (acc.id) {
      const i = state.accounts.findIndex(a => a.id === acc.id);
      if (i >= 0) { pushHistory(acc, state.accounts[i]); state.accounts[i] = acc; } else state.accounts.push(acc);
    } else {
      acc.id = mkId('acct');
      state.accounts.push(acc);
    }
    scheduleSave(); notify();
    return acc;
  },
  removeAccount(id) { state.accounts = state.accounts.filter(a => a.id !== id); scheduleSave(); notify(); },
  // Append a labeled event to an account's edit history (e.g. "Consolidated
  // in: ..."), outside the normal save-diff path. Same shape the History tab
  // renders, same cap.
  logAccountEvent(id, field, text) {
    const a = state.accounts.find(x => x.id === id); if (!a) return;
    const hist = Array.isArray(a.history) ? a.history.slice() : [];
    hist.push({ at: new Date().toISOString(), l4: a.last4 || '', changes: [{ f: field, from: '', to: text }] });
    a.history = hist.slice(-HISTORY_MAX);
    scheduleSave(); notify();
  },

  // --- per-year documents (income, paychecks, expensePayments, importBatches) ---
  isYearLoaded(y) { return !!state.years[String(y)]; },
  // True when the last fetch of this year threw. The year then sits in memory
  // as an EMPTY document, so anything that rewrites whole years (moving import
  // dates, undoing an import) must refuse rather than save over the real one.
  yearLoadFailed(y) { return !!state._yearFailed[String(y)]; },
  yearData(y) { return state.years[String(y)] || emptyYear(); },
  loadYear(y) {
    y = String(y);
    if (state.years[y]) return Promise.resolve(state.years[y]);
    if (state._yearLoading[y]) return state._yearLoading[y];
    state._yearLoading[y] = (async () => {
      let data = null;
      delete state._yearFailed[y];
      if (state._uid) { try { data = await window.cloverData.getYear(state._uid, y); } catch (e) { console.warn('year load failed:', e); state._yearFailed[y] = true; } }
      state.years[y] = Object.assign(emptyYear(), data || {});
      if (migrateLegacyFees(state.years[y])) this.scheduleSaveYear(y);
      delete state._yearLoading[y];
      notify();
      return state.years[y];
    })();
    return state._yearLoading[y];
  },
  // Force a re-fetch of a year from Firestore (drops the cached copy first), so a
  // manual "refresh" picks up changes made elsewhere. Flushes any pending save first.
  async reloadYear(y) {
    y = String(y);
    await this.flushYear(+y);
    delete state.years[y];
    return this.loadYear(y);
  },
  scheduleSaveYear(y) {
    y = String(y);
    if (!state._uid) return;
    clearTimeout(yearSaveTimers[y]);
    yearSaveTimers[y] = setTimeout(() => this.flushYear(y), 600);
  },
  // Resolves true once the year is saved (or there is no signed-in owner, so
  // memory is all there is), false when it is not loaded or the write failed.
  async flushYear(y) {
    y = String(y);
    const d = state.years[y];
    if (!d) return false;
    if (!state._uid) return true;
    try { await window.cloverData.saveYear(state._uid, y, d); return true; }
    catch (e) { console.warn('year save failed:', e); window.cloverToast && window.cloverToast('⚠️ Couldn’t save — will retry', 'warn'); return false; }
  },

  // --- income ---
  saveIncome(y, entry) {
    const d = state.years[String(y)]; if (!d) return null;
    stampSaved(entry);
    if (entry.id) { const i = d.income.findIndex(x => x.id === entry.id); if (i >= 0) { pushHistory(entry, d.income[i]); d.income[i] = entry; } else d.income.push(entry); }
    else { entry.id = mkId('inc'); d.income.push(entry); }
    this.scheduleSaveYear(y); notify(); return entry;
  },
  removeIncome(y, id) { const d = state.years[String(y)]; if (!d) return; d.income = d.income.filter(x => x.id !== id); this.scheduleSaveYear(y); notify(); },

  // --- expense payments (one-off / actual cash-basis expenses) ---
  saveExpense(y, entry) {
    const d = state.years[String(y)]; if (!d) return null;
    stampSaved(entry);
    if (entry.id) { const i = d.expensePayments.findIndex(x => x.id === entry.id); if (i >= 0) { pushHistory(entry, d.expensePayments[i]); d.expensePayments[i] = entry; } else d.expensePayments.push(entry); }
    else { entry.id = mkId('exp'); d.expensePayments.push(entry); }
    this.scheduleSaveYear(y); notify(); return entry;
  },
  removeExpense(y, id) { const d = state.years[String(y)]; if (!d) return; d.expensePayments = d.expensePayments.filter(x => x.id !== id); this.scheduleSaveYear(y); notify(); },

  // --- paychecks (source of truth for wages; roll into income categories) ---
  savePaycheck(y, entry) {
    const d = state.years[String(y)]; if (!d) return null;
    stampSaved(entry);
    if (entry.id) { const i = d.paychecks.findIndex(x => x.id === entry.id); if (i >= 0) { pushHistory(entry, d.paychecks[i]); d.paychecks[i] = entry; } else d.paychecks.push(entry); }
    else { entry.id = mkId('pay'); d.paychecks.push(entry); }
    this.scheduleSaveYear(y); notify(); return entry;
  },
  removePaycheck(y, id) { const d = state.years[String(y)]; if (!d) return; d.paychecks = d.paychecks.filter(x => x.id !== id); this.scheduleSaveYear(y); notify(); },
  bulkUpdatePaychecks(y, ids, changes) {
    const d = state.years[String(y)]; if (!d) return 0;
    const set = new Set(ids); let n = 0;
    d.paychecks.forEach(p => { if (set.has(p.id)) { Object.assign(p, changes); n++; } });
    if (n) { this.scheduleSaveYear(y); notify(); }
    return n;
  },
  // Relabel/merge an employer across every loaded year's paychecks + any pay
  // schedule that used it. Returns how many paychecks were renamed.
  renameEmployer(oldName, newName) {
    const o = (oldName || '').trim().toLowerCase(), n = (newName || '').trim();
    if (!o || !n) return 0;
    let count = 0;
    Object.keys(state.years).forEach(yk => {
      const d = state.years[yk]; if (!d || !d.paychecks) return;
      let changed = false;
      d.paychecks.forEach(p => { if ((p.employer || '').trim().toLowerCase() === o) { p.employer = n; count++; changed = true; } });
      if (changed) this.scheduleSaveYear(+yk);
    });
    (state.paySchedules || []).forEach(sch => { if ((sch.employer || '').trim().toLowerCase() === o) sch.employer = n; });
    scheduleSave(); notify();
    return count;
  },

  // --- lookups ---
  personName(id) { const p = state.persons.find(x => x.id === id); return p ? p.name : '—'; },
  incomeGroup(id) { return state.incomeCategories.find(c => c.id === id) || null; },
  incomeGroupName(id) { const g = this.incomeGroup(id); return g ? g.name : '—'; },
  subName(kind, catId, subId) {
    const cats = kind === 'income' ? state.incomeCategories : state.expenseCategories;
    const g = cats.find(c => c.id === catId); if (!g) return '';
    const s = g.subs.find(x => x.id === subId); return s ? s.name : '';
  },
  accountName(id) { const a = state.accounts.find(x => x.id === id); return a ? a.name : ''; },

  // --- CSV import (batched, undoable) ---
  importEntries(y, target, entries, batch) {
    const d = state.years[String(y)]; if (!d) return;
    if (target === 'subscriptions') {
      // recurring lives in the meta doc; the batch is still logged in the year doc.
      entries.forEach(e => { e.id = mkId('rec'); e.batchId = batch.id; state.recurring.push(e); });
      d.importBatches = d.importBatches || []; d.importBatches.push(batch);
      scheduleSave(); this.scheduleSaveYear(y); notify(); return;
    }
    if (target === 'settlements') {
      // settlements also live in the meta doc; log the batch in the year doc.
      entries.forEach(e => { delete e.amount; delete e.payoutDate; e.id = mkId('set'); e.batchId = batch.id; state.settlements.push(e); });
      d.importBatches = d.importBatches || []; d.importBatches.push(batch);
      scheduleSave(); this.scheduleSaveYear(y); notify(); return;
    }
    const key = target === 'income' ? 'income' : target === 'expenses' ? 'expensePayments' : target === 'sales' ? 'sales' : 'paychecks';
    entries.forEach(e => { stampSaved(e); e.id = mkId(target.slice(0, 3)); e.batchId = batch.id; d[key].push(e); });
    d.importBatches = d.importBatches || [];
    // One history entry per batch per year, even when a batch spans targets
    // (e.g. dividends + their fees land in income AND expensePayments).
    if (!d.importBatches.some(b => b.id === batch.id)) d.importBatches.push(batch);
    this.scheduleSaveYear(y); notify();
  },
  undoImportBatch(y, batchId) {
    // A batch can span multiple years — remove it from every loaded year. The
    // caller loads every year first (moving an import's dates can carry entries
    // into a neighbouring year). Only years that held part of it are saved.
    Object.keys(state.years).forEach(yr => {
      const d = state.years[yr];
      let changed = false;
      ['income', 'expensePayments', 'paychecks', 'sales'].forEach(k => {
        const before = (d[k] || []).length;
        d[k] = (d[k] || []).filter(e => e.batchId !== batchId);
        if (d[k].length !== before) changed = true;
      });
      const nb = (d.importBatches || []).length;
      d.importBatches = (d.importBatches || []).filter(b => b.id !== batchId);
      if (d.importBatches.length !== nb) changed = true;
      if (changed) this.scheduleSaveYear(yr);
    });
    if (state.recurring.some(r => r.batchId === batchId)) { state.recurring = state.recurring.filter(r => r.batchId !== batchId); scheduleSave(); }
    if ((state.settlements || []).some(x => x.batchId === batchId)) { state.settlements = state.settlements.filter(x => x.batchId !== batchId); scheduleSave(); }
    notify();
  },

  // --- backup / restore ---
  exportAll() { return { app: 'clover', meta: snapshot(), years: JSON.parse(JSON.stringify(state.years)) }; },
  async restore(obj) {
    if (obj.meta) { apply(obj.meta); if (state._uid) { try { await window.cloverData.saveMeta(state._uid, snapshot()); } catch (e) { console.warn(e); } } }
    if (obj.years) {
      for (const y of Object.keys(obj.years)) {
        state.years[y] = Object.assign(emptyYear(), obj.years[y]);
        if (state._uid) { try { await window.cloverData.saveYear(state._uid, y, state.years[y]); } catch (e) { console.warn(e); } }
      }
    }
    notify();
  },
  account(id) { return state.accounts.find(a => a.id === id) || null; },
  // The account (if any) that lists `id` as the one it continued from — i.e. `id` was rolled over.
  successorOf(id) { return state.accounts.find(a => a.previousAccountId === id) || null; },
  flush
};

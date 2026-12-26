export const BRANCHES_STORAGE_KEY = 'loomwise-branches';

function norm(v) { return String(v || '').trim().replace(/\s+/g, ' '); }
function normKey(v) { return norm(v).toLowerCase(); }
function isObj(v) { return v != null && typeof v === 'object' && !Array.isArray(v); }
function toIso(v) { if (!v) return ''; const d = new Date(v); return Number.isNaN(d.getTime()) ? '' : d.toISOString(); }

export function formatBranchUpdatedBy(name, iso) {
  const safe = name || '-';
  if (!iso) return safe;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return safe;
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yyyy = d.getFullYear();
  let hours = d.getHours();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  const hh = String(hours).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const sec = String(d.getSeconds()).padStart(2, '0');
  return `${safe} • ${mm}/${dd}/${yyyy} ${hh}:${min}:${sec} ${ampm}`;
}

function normalizeHistoryEntry(e) {
  if (!isObj(e)) return null;
  const at = toIso(e.at || e.time || e.date || '');
  const by = norm(e.by || e.user || '') || '-';
  const field = norm(e.field || '');
  const oldValue = e.oldValue ?? e.from ?? '';
  const newValue = e.newValue ?? e.to ?? '';
  const action = norm(e.action || '');
  if (!at && !by && !field && !action) return null;
  return { at, by, field, oldValue: String(oldValue ?? ''), newValue: String(newValue ?? ''), action };
}

function normalizeBranch(row) {
  if (!isObj(row)) return null;
  const branchCode = norm(row.branchCode || row.code || row.id || '');
  const branchName = norm(row.branchName || row.name || '');
  if (!branchCode && !branchName) return null;
  const history = Array.isArray(row.history) ? row.history.map(normalizeHistoryEntry).filter(Boolean) : [];
  return {
    ...row,
    branchCode,
    branchName,
    phoneCountry: norm(row.phoneCountry || row.phoneCountryCode || '+1'),
    phoneCountryName: norm(row.phoneCountryName || 'United States'),
    phone: String(row.phone ?? '').trim(),
    ext: String(row.ext ?? row.extension ?? '').trim(),
    contactPerson: norm(row.contactPerson || row.contact || ''),
    country: norm(row.country),
    state: norm(row.state),
    city: norm(row.city),
    zipCode: String(row.zipCode ?? row.zip ?? '').trim(),
    address: String(row.address ?? row.address1 ?? '').trim(),
    timezone: norm(row.timezone || row.timeZone || ''),
    defaultCurrency: norm(row.defaultCurrency || row.currency || 'USD') || 'USD',
    status: row.status === 'Inactive' ? 'Inactive' : 'Active',
    updatedBy: row.updatedBy || '-',
    updatedAt: toIso(row.updatedAt) || toIso(row.createdAt),
    createdBy: row.createdBy || row.updatedBy || '-',
    createdAt: toIso(row.createdAt) || toIso(row.updatedAt),
    history,
  };
}

export function loadBranches() {
  try {
    const raw = localStorage.getItem(BRANCHES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeBranch).filter(Boolean);
  } catch {
    return [];
  }
}

export function saveBranches(rows) {
  localStorage.setItem(BRANCHES_STORAGE_KEY, JSON.stringify((rows || []).map(normalizeBranch).filter(Boolean)));
}

export function getBranchByCode(branchCode) {
  const code = norm(branchCode);
  if (!code) return null;
  return loadBranches().find((r) => normKey(r.branchCode) === normKey(code)) || null;
}

export function getNextBranchCode(rows) {
  let max = 0;
  for (const row of rows || []) {
    const m = String(row?.branchCode || '').match(/^BR(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]));
  }
  const next = Math.max(max + 1, 1);
  return `BR${String(next).padStart(3, '0')}`;
}

export function isBranchNameTaken(name, excludeCode = null) {
  const key = normKey(name);
  if (!key) return false;
  return loadBranches().some((r) => normKey(r.branchName) === key && normKey(r.branchCode) !== normKey(excludeCode || ''));
}

export function isBranchCodeTaken(code, excludeCode = null) {
  const key = normKey(code);
  if (!key) return false;
  return loadBranches().some((r) => normKey(r.branchCode) === key && normKey(r.branchCode) !== normKey(excludeCode || ''));
}

export function getActiveBranches() {
  return loadBranches().filter((r) => r.status !== 'Inactive');
}

export function getBranchHistoryLabel(entry) {
  if (!entry) return '';
  if (entry.field) return entry.field;
  return entry.action || 'Change';
}

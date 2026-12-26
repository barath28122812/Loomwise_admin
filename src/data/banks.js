export const BANKS_STORAGE_KEY = 'loomwise-banks';

function norm(v) { return String(v || '').trim().replace(/\s+/g, ' '); }
function normKey(v) { return norm(v).toLowerCase(); }
function digitsLetters(v) { return String(v || '').replace(/[^a-zA-Z0-9]/g, ''); }
function isObj(v) { return v != null && typeof v === 'object' && !Array.isArray(v); }

export function formatBankUpdatedAt(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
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
  return `${mm}/${dd}/${yyyy} ${hh}:${min}:${sec} ${ampm}`;
}
export function formatBankUpdatedBy(name, iso) {
  const safe = name || '-';
  const ts = formatBankUpdatedAt(iso);
  return ts ? `${safe} • ${ts}` : safe;
}

function normalizeBank(row) {
  if (!isObj(row)) return null;
  const bankId = norm(row.bankId || row.id || '');
  const bankName = norm(row.bankName || row.name || '');
  if (!bankId && !bankName) return null;
  const branches = Array.isArray(row.branches) ? row.branches.map(norm).filter(Boolean) : (row.branch ? [norm(row.branch)] : []);
  return {
    ...row,
    bankId,
    bankName,
    routingAch: String(row.routingAch ?? row.routingNumberAch ?? '').trim(),
    routingWire: String(row.routingWire ?? row.routingNumberWire ?? '').trim(),
    accountNumber: String(row.accountNumber ?? row.accountIban ?? '').trim(),
    swiftBic: String(row.swiftBic ?? row.swift ?? '').trim(),
    accountType: norm(row.accountType),
    branches,
    country: norm(row.country),
    state: norm(row.state),
    city: norm(row.city),
    address1: String(row.address1 ?? row.addressLine1 ?? '').trim(),
    address2: String(row.address2 ?? row.addressLine2 ?? '').trim(),
    zipCode: String(row.zipCode ?? row.zip ?? '').trim(),
    status: row.status === 'Inactive' ? 'Inactive' : 'Active',
    updatedBy: row.updatedBy || '-',
    updatedAt: row.updatedAt || row.createdAt || '',
    createdBy: row.createdBy || row.updatedBy || '-',
    createdAt: row.createdAt || row.updatedAt || '',
  };
}

export function loadBanks() {
  try {
    const raw = localStorage.getItem(BANKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeBank).filter(Boolean);
  } catch {
    return [];
  }
}

export function saveBanks(rows) {
  localStorage.setItem(BANKS_STORAGE_KEY, JSON.stringify((rows || []).map(normalizeBank).filter(Boolean)));
}

export function getBankById(bankId) {
  const id = norm(bankId);
  if (!id) return null;
  return loadBanks().find((r) => r.bankId === id) || null;
}

export function getNextBankId(rows) {
  let max = 0;
  for (const row of rows || []) {
    const m = String(row?.bankId || '').match(/^BNK(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]));
  }
  const next = Math.max(max + 1, 1);
  return `BNK${String(next).padStart(2, '0')}`;
}

export function isAccountNumberTaken(accountNumber, excludeBankId = null) {
  const key = digitsLetters(accountNumber).toLowerCase();
  if (!key) return false;
  return loadBanks().some((r) => digitsLetters(r.accountNumber).toLowerCase() === key && r.bankId !== excludeBankId);
}

export function validateBankForm(values, { excludeBankId = null } = {}) {
  const errs = {};
  const req = (k, msg) => { if (!norm(values[k])) errs[k] = msg; };
  req('bankName', 'Bank Name is required.');
  req('routingAch', 'Routing Number (ACH) is required.');
  req('routingWire', 'Routing Number (Wire Transfer) is required.');
  req('accountNumber', 'Account Number/IBAN is required.');
  req('accountType', 'Account Type is required.');
  req('country', 'Country is required.');
  req('state', 'State is required.');
  req('city', 'City is required.');
  req('address1', 'Address Line 1 is required.');
  req('zipCode', 'Zip Code is required.');
  if (!Array.isArray(values.branches) || values.branches.filter(Boolean).length === 0) errs.branches = 'Branches is required.';

  const ach = String(values.routingAch || '').trim();
  if (!errs.routingAch && !/^\d{9}$/.test(ach)) errs.routingAch = 'Routing Number (ACH) must be exactly 9 digits.';
  const wire = String(values.routingWire || '').trim();
  if (!errs.routingWire && !/^\d{9}$/.test(wire)) errs.routingWire = 'Routing Number (Wire Transfer) must be exactly 9 digits.';
  const acct = String(values.accountNumber || '').trim();
  if (!errs.accountNumber && !/^[A-Za-z0-9]{4,34}$/.test(acct)) errs.accountNumber = 'Account Number/IBAN must be 4 to 34 letters and digits.';
  const swift = String(values.swiftBic || '').trim();
  if (swift && !/^[A-Za-z0-9]{8}([A-Za-z0-9]{3})?$/.test(swift)) errs.swiftBic = 'SWIFT/BIC must be 8 or 11 letters and digits.';

  if (!errs.accountNumber && isAccountNumberTaken(acct, excludeBankId)) errs.accountNumber = 'Account number already exists.';
  return errs;
}

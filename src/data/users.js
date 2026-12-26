import { DEFAULT_PHONE_COUNTRY, PHONE_COUNTRIES, getPhoneCountry } from './phoneCountries';
import { formatUserPhone } from './userPhone';

export const USERS_STORAGE_KEY = 'loomwise-users';
const LAST_NUMBER_KEY = 'loomwise-users-last-number';

// Rows saved by the earlier form have one department, a country name and no ISO code or id.
function normalizeUser(row) {
  const departments = Array.isArray(row.departments) ? row.departments : [row.department].filter(Boolean);
  const legacyCountry = PHONE_COUNTRIES.find((c) => c.name === row.phoneCountryName);
  return {
    ...row,
    id: row.id || row.userId,
    departments,
    department: departments.join(', '),
    phoneCountryIso: row.phoneCountryIso || legacyCountry?.iso2.toUpperCase() || DEFAULT_PHONE_COUNTRY,
    phone: row.phone || '',
    extension: row.extension || '',
    history: Array.isArray(row.history) ? row.history : [],
  };
}

// Throws when the stored list is unreadable, so a save never overwrites it with an empty one.
function readUsers() {
  const raw = localStorage.getItem(USERS_STORAGE_KEY);
  if (!raw) return [];
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error('The saved users list is not readable.');
  return parsed.map(normalizeUser);
}

export function loadUsers() {
  try {
    return readUsers();
  } catch {
    return [];
  }
}

export function getUserById(id) {
  return id ? loadUsers().find((row) => row.id === id) || null : null;
}

// Earlier rows use USR001, newer ones US0001. Both count, so numbers stay unique.
export function getUserNumber(userId) {
  const match = String(userId || '').match(/^USR?(\d+)$/i);
  return match ? Number(match[1]) : 0;
}

export function getNextUserId(rows = loadUsers()) {
  const last = Number(localStorage.getItem(LAST_NUMBER_KEY)) || 0;
  const max = rows.reduce((current, row) => Math.max(current, getUserNumber(row.userId)), last);
  return `US${String(max + 1).padStart(4, '0')}`;
}

const sameEmail = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

export function isEmailTaken(email, rows = loadUsers()) {
  return rows.some((row) => sameEmail(row.email, email));
}

function writeUsers(rows) {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(rows));
  } catch (error) {
    throw new Error('The user could not be saved because browser storage is full or unavailable.', { cause: error });
  }
}

function fieldError(field, message) {
  return Object.assign(new Error(message), { field });
}

function createId() {
  return globalThis.crypto?.randomUUID?.() || `user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// Lets the saving state show before the synchronous storage write.
const nextTick = () => new Promise((resolve) => { setTimeout(resolve, 250); });

export async function createUser(userId, fields) {
  await nextTick();
  const rows = readUsers();
  if (isEmailTaken(fields.email, rows)) throw fieldError('email', 'This email is already used by another user.');
  if (getNextUserId(rows) !== userId) {
    throw fieldError('userId', `${userId} was just used by another user. The User Id is now updated, please click Create again.`);
  }
  const now = new Date().toISOString();
  const record = normalizeUser({
    ...fields, id: createId(), userId, status: 'Active', updatedBy: 'Admin', createdAt: now, updatedAt: now, history: [],
  });
  writeUsers([record, ...rows]);
  try {
    localStorage.setItem(LAST_NUMBER_KEY, String(getUserNumber(userId)));
  } catch { /* the saved rows still hold the highest number */ }
  return record;
}

function formatPhoneWithCode(user) {
  return user.phone ? `${getPhoneCountry(user.phoneCountryIso).dialCode} ${formatUserPhone(user.phone, user.phoneCountryIso)}` : '';
}

const phoneWithCountry = (user) => (user.phone ? `${formatPhoneWithCode(user)} (${getPhoneCountry(user.phoneCountryIso).name})` : '');

const HISTORY_FIELDS = [
  ['First Name', (user) => user.firstName],
  ['Last Name', (user) => user.lastName],
  ['Phone', phoneWithCountry],
  ['Extension', (user) => user.extension],
  ['Role', (user) => user.role],
  ['Department', (user) => user.department],
];

export async function updateUser(id, fields) {
  await nextTick();
  const rows = readUsers();
  const current = rows.find((row) => row.id === id);
  if (!current) throw new Error('User not found. It may have been removed.');
  const now = new Date().toISOString();
  const next = normalizeUser({ ...current, ...fields, updatedBy: 'Admin', updatedAt: now });
  const changes = HISTORY_FIELDS
    .map(([field, read]) => ({ date: now, field, oldValue: read(current) || '', newValue: read(next) || '' }))
    .filter((change) => change.oldValue !== change.newValue);
  const saved = { ...next, history: [...changes, ...current.history] };
  writeUsers(rows.map((row) => (row.id === id ? saved : row)));
  return saved;
}

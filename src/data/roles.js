import { buildQaAdminDefaultGrants, hasAnyGranted, migrateLegacyPermissions, sanitizeGrants } from './rolePermissions';

export const ROLES_STORAGE_KEY = 'loomwise-roles';

function isObject(v) {
  return v != null && typeof v === 'object' && !Array.isArray(v);
}

function normalizeName(name) {
  return String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

export function normalizeRoleName(name) {
  return String(name || '').trim().replace(/\s+/g, ' ');
}

function isNewGrantsShape(grants) {
  if (!isObject(grants)) return false;
  // New shape: keys like "Module|||Submodule|||Screen" => string[]
  const keys = Object.keys(grants);
  if (keys.length === 0) return true; // empty object is valid new shape
  return keys.some((k) => k.includes('|||'));
}

function normalizeRole(row) {
  if (!isObject(row)) return null;
  const name = String(row.name || '').trim();
  if (!name) return null;
  const id = String(row.id || '').trim() || `ROLE-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const status = row.status === 'Inactive' ? 'Inactive' : 'Active';

  // Determine grants (new format). Preserve legacy permissions untouched.
  let grants = {};
  if (isNewGrantsShape(row.grants)) {
    grants = sanitizeGrants(row.grants);
  } else if (isNewGrantsShape(row.permissions)) {
    // Some saves may have put new shape in permissions; accept it.
    grants = sanitizeGrants(row.permissions);
  } else if (row.permissions && typeof row.permissions === 'object' && !Array.isArray(row.permissions)) {
    // Legacy module-level permissions: migrate (View->List+View, Create->Create, Edit->Update, Delete->Delete).
    grants = migrateLegacyPermissions(row.permissions);
  } else {
    grants = {};
  }

  // Special case: QA Admin with no granted permissions gets the screenshot defaults.
  if (normalizeName(name) === 'qa admin' && !hasAnyGranted(grants)) {
    grants = buildQaAdminDefaultGrants();
  }

  return {
    ...row,
    id,
    name,
    status,
    updatedBy: row.updatedBy || '-',
    updatedAt: row.updatedAt || '',
    grants,
  };
}

export function loadRoles() {
  try {
    const raw = localStorage.getItem(ROLES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeRole).filter(Boolean);
  } catch {
    return [];
  }
}

export function saveRoles(rows) {
  localStorage.setItem(ROLES_STORAGE_KEY, JSON.stringify(rows));
}

export function getRoleById(id) {
  if (!id) return null;
  return loadRoles().find((r) => r.id === id) || null;
}

export function isRoleNameTaken(name, excludeId = null) {
  const needle = normalizeName(name);
  if (!needle) return false;
  return loadRoles().some((r) => normalizeName(r.name) === needle && r.id !== excludeId);
}

export function upsertRole(role) {
  const rows = loadRoles();
  const idx = rows.findIndex((r) => r.id === role.id);
  const next = idx >= 0 ? rows.map((r) => (r.id === role.id ? { ...r, ...role } : r)) : [role, ...rows];
  saveRoles(next);
  return next;
}

export function formatRoleUpdatedAt(iso) {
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

export function formatRoleUpdatedBy(name, iso) {
  const safeName = name || '-';
  const ts = formatRoleUpdatedAt(iso);
  return ts ? `${safeName} • ${ts}` : safeName;
}

export const ROLES_STORAGE_KEY = 'loomwise-roles';

export function loadRoles() {
  try {
    const raw = localStorage.getItem(ROLES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRoles(rows) {
  localStorage.setItem(ROLES_STORAGE_KEY, JSON.stringify(rows));
}

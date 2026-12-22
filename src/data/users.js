export const USERS_STORAGE_KEY = 'loomwise-users';

export function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUsers(rows) {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(rows));
}

export function getNextUserId(rows) {
  let max = 0;
  for (const row of rows || []) {
    const m = String(row.userId || '').match(/^USR(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `USR${String(max + 1).padStart(3, '0')}`;
}

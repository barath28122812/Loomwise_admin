export const ACCESS_HISTORY_STORAGE_KEY = 'loomwise-access-history';

export function loadAccessHistory() {
  try {
    const raw = localStorage.getItem(ACCESS_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAccessHistory(rows) {
  localStorage.setItem(ACCESS_HISTORY_STORAGE_KEY, JSON.stringify(rows));
}

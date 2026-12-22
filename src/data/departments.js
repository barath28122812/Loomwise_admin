export const DEPARTMENTS_STORAGE_KEY = 'loomwise-departments';

const REMOVED_DEPARTMENTS = new Set(['Purchase', 'Client Success', 'Finance', 'Fulfillment', 'Design']);
const SEED = ['Sales'];

export function loadDepartments() {
  try {
    const raw = localStorage.getItem(DEPARTMENTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.filter((d) => !REMOVED_DEPARTMENTS.has(String(d?.name || '').trim()));
        if (cleaned.length !== parsed.length) {
          localStorage.setItem(DEPARTMENTS_STORAGE_KEY, JSON.stringify(cleaned));
        }
        if (cleaned.length > 0) return cleaned;
      }
    }
  } catch { /* ignore */ }
  const now = new Date().toISOString();
  const seeded = SEED.map((name) => ({
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    name,
    status: 'Active',
    createdBy: 'Admin',
    createdAt: now,
    updatedBy: 'Admin',
    updatedAt: now,
  }));
  localStorage.setItem(DEPARTMENTS_STORAGE_KEY, JSON.stringify(seeded));
  return seeded;
}

export function saveDepartments(rows) {
  localStorage.setItem(DEPARTMENTS_STORAGE_KEY, JSON.stringify(rows));
}

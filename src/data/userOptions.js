// Role and Department options shared by the user form and the Users filter, in display order.
import { loadRoles } from './roles';

const toOptions = (names) => names.map((name) => ({ value: name, label: name }));

const BUILTIN_ROLE_NAMES = [
  'QA Admin', 'new1', 'new', 'vendor cs', 'designer 1', 'Purchase', 'Designer', 'Sales', 'Finance', 'Client Success', 'Admin',
];

export function getUserRoleOptions() {
  let stored = [];
  try {
    stored = loadRoles().map((r) => r.name).filter(Boolean);
  } catch {
    stored = [];
  }
  const seen = new Set();
  const names = [];
  // Stored roles first (newest first as saved) so newly created roles appear.
  [...stored, ...BUILTIN_ROLE_NAMES].forEach((name) => {
    const key = String(name).trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    names.push(String(name).trim());
  });
  return toOptions(names);
}

// Static fallback (used only where dynamic import isn't practical). Prefer getUserRoleOptions().
export const USER_ROLE_OPTIONS = toOptions(BUILTIN_ROLE_NAMES);

export const USER_DEPARTMENT_OPTIONS = toOptions([
  'Purchase', 'Client Success', 'Finance', 'Fulfillment', 'Sales', 'Design',
]);

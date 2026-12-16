/**
 * Leads data store / API.
 * Replace fetchLeads() with a real API call when a backend is available.
 */

const STORAGE_KEY = 'loomwise-leads';
const SEED_CLEARED_FLAG = 'loomwise-leads-seed-cleared';

function clearLegacySampleLeadsOnce() {
  try {
    if (localStorage.getItem(SEED_CLEARED_FLAG) === '1') return;
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('leads');
    localStorage.setItem(SEED_CLEARED_FLAG, '1');
  } catch {
    // Ignore storage access errors (private mode / restricted storage).
  }
}

export async function fetchLeads() {
  clearLegacySampleLeadsOnce();
  // Simulate a small network delay for realistic loading behavior.
  await new Promise((resolve) => setTimeout(resolve, 150));
  return [];
}

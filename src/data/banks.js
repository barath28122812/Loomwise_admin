export const BANKS_STORAGE_KEY = 'loomwise-banks';

export function loadBanks() {
  try {
    const raw = localStorage.getItem(BANKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBanks(rows) {
  localStorage.setItem(BANKS_STORAGE_KEY, JSON.stringify(rows));
}

export function getNextBankId(rows) {
  let max = 0;
  for (const row of rows || []) {
    const m = String(row.bankId || '').match(/^BNK(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]));
  }
  const next = Math.max(max + 1, 1);
  return `BNK${String(next).padStart(2, '0')}`;
}

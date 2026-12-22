export const BRANCHES_STORAGE_KEY = 'loomwise-branches';

export function loadBranches() {
  try {
    const raw = localStorage.getItem(BRANCHES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBranches(rows) {
  localStorage.setItem(BRANCHES_STORAGE_KEY, JSON.stringify(rows));
}

export function getNextBranchCode(rows) {
  let max = 0;
  for (const row of rows || []) {
    const m = String(row.branchCode || '').match(/^BR(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]));
  }
  const next = Math.max(max + 1, 1);
  return `BR${String(next).padStart(3, '0')}`;
}

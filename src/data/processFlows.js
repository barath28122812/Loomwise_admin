export const PROCESS_FLOWS_STORAGE_KEY = 'loomwise-process-flows';

export function loadProcessFlows() {
  try {
    const raw = localStorage.getItem(PROCESS_FLOWS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProcessFlows(rows) {
  localStorage.setItem(PROCESS_FLOWS_STORAGE_KEY, JSON.stringify(rows));
}

export function getNextProcessId(rows) {
  let max = 0;
  for (const row of rows || []) {
    const m = String(row.processId || '').match(/^PP(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `PP${max + 1}`;
}

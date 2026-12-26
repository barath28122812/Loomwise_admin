export const PROCESS_FLOWS_STORAGE_KEY = 'loomwise-process-flows';

function normalizeName(v) {
  return String(v || '').trim().replace(/\s+/g, ' ');
}
function normalizeKey(v) {
  return normalizeName(v).toLowerCase();
}
function isObj(v) { return v != null && typeof v === 'object' && !Array.isArray(v); }

function toIso(v) {
  if (!v) return '';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

export function formatAuditBy(name, iso) {
  const safeName = name || '-';
  if (!iso) return safeName;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return safeName;
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yyyy = d.getFullYear();
  let hours = d.getHours();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  const hh = String(hours).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${safeName} • ${mm}/${dd}/${yyyy} ${hh}:${min}`;
}

export function getNextProcessId(rows) {
  let max = 0;
  for (const row of rows || []) {
    const m = String(row?.processId || '').match(/^PP(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `PP${max + 1}`;
}

export function getNextStepId(steps) {
  let max = 0;
  for (const s of steps || []) {
    const m = String(s?.stepId || '').match(/^STP?(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `STP${max + 1}`;
}

function normalizeStep(row, index) {
  if (!isObj(row)) return null;
  const stepName = normalizeName(row.stepName || row.name || '');
  const stepId = normalizeName(row.stepId || row.id || '') || `STP${index + 1}`;
  const posNum = Number(row.position);
  return {
    ...row,
    stepId,
    position: Number.isFinite(posNum) && posNum > 0 ? Math.floor(posNum) : index + 1,
    stepName,
    approvalFlow: normalizeName(row.approvalFlow || ''),
    stepDescription: String(row.stepDescription || row.description || '').trim(),
    createdBy: row.createdBy || '-',
    createdAt: toIso(row.createdAt),
    updatedBy: row.updatedBy || row.createdBy || '-',
    updatedAt: toIso(row.updatedAt) || toIso(row.createdAt),
  };
}

export function normalizeSteps(steps) {
  const list = Array.isArray(steps) ? steps.map(normalizeStep).filter(Boolean) : [];
  // sort by position then stable by original order; resequence positions to be unique 1..n
  list.sort((a, b) => (a.position - b.position) || String(a.stepId).localeCompare(String(b.stepId)));
  return list.map((s, i) => ({ ...s, position: i + 1 }));
}

function normalizeFlow(row) {
  if (!isObj(row)) return null;
  const processId = normalizeName(row.processId || row.id || '');
  const processName = normalizeName(row.processName || row.name || '');
  if (!processId && !processName) return null;
  const steps = normalizeSteps(row.steps);
  const createdAt = toIso(row.createdAt);
  const updatedAt = toIso(row.updatedAt) || createdAt;
  return {
    ...row,
    processId,
    processName,
    status: row.status === 'Inactive' ? 'Inactive' : 'Active',
    createdBy: row.createdBy || '-',
    createdAt,
    updatedBy: row.updatedBy || row.createdBy || '-',
    updatedAt,
    steps,
    noOfSteps: steps.length,
  };
}

export function loadProcessFlows() {
  try {
    const raw = localStorage.getItem(PROCESS_FLOWS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeFlow).filter(Boolean);
  } catch {
    return [];
  }
}

export function saveProcessFlows(rows) {
  localStorage.setItem(PROCESS_FLOWS_STORAGE_KEY, JSON.stringify((rows || []).map(normalizeFlow).filter(Boolean)));
}

export function getProcessFlowById(processId) {
  const id = normalizeName(processId);
  if (!id) return null;
  return loadProcessFlows().find((r) => r.processId === id) || null;
}

export function isProcessNameTaken(name, excludeProcessId = null) {
  const key = normalizeKey(name);
  if (!key) return false;
  return loadProcessFlows().some((r) => normalizeKey(r.processName) === key && r.processId !== excludeProcessId);
}

export function cloneSteps(steps, actor, nowIso) {
  const src = normalizeSteps(steps);
  let n = 0;
  return src.map((s, i) => {
    n += 1;
    return {
      stepId: `STP${n}`,
      position: i + 1,
      stepName: s.stepName,
      approvalFlow: s.approvalFlow || '',
      stepDescription: s.stepDescription || '',
      createdBy: actor,
      createdAt: nowIso,
      updatedBy: actor,
      updatedAt: nowIso,
    };
  });
}

export function loadApprovalWorkflowOptions() {
  // Best-effort: read saved Approval Workflow records from common localStorage keys.
  const keys = ['loomwise-approval-workflows', 'approvalWorkflows', 'loomwise-approval-workflow'];
  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.items) ? parsed.items : []);
      const opts = arr.map((r) => {
        if (typeof r === 'string') return { value: r, label: r };
        const name = normalizeName(r?.name || r?.workflowName || r?.approvalFlowName || r?.title || '');
        const id = normalizeName(r?.id || r?.workflowId || r?.code || name);
        if (!name && !id) return null;
        return { value: name || id, label: name || id };
      }).filter(Boolean);
      if (opts.length) {
        const seen = new Set();
        return opts.filter((o) => { const k = o.value.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
      }
    } catch { /* ignore */ }
  }
  return [];
}

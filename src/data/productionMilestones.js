export const PRODUCTION_MILESTONES_STORAGE_KEY = 'loomwise-production-milestones';

export function loadProductionMilestones() {
  try {
    const raw = localStorage.getItem(PRODUCTION_MILESTONES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProductionMilestones(rows) {
  localStorage.setItem(PRODUCTION_MILESTONES_STORAGE_KEY, JSON.stringify(rows));
}

export function upsertMilestoneForPurchaseOrder(po) {
  const rows = loadProductionMilestones();
  const ppId = String(po?.poNumber || '').trim();
  if (!ppId) return rows;
  const exists = rows.some((r) => String(r.ppId || '').trim() === ppId);
  if (exists) return rows;
  const next = [
    {
      ppId,
      orderNo: po?.salesOrderNo || '-',
      designRequestId: po?.designRequestId || '-',
      clientName: po?.clientName || '-',
      orderedOn: po?.details?.createdOn || '',
      deliveryDate: po?.details?.deliveryDate || '',
      createdBy: po?.createdBy || 'Admin',
      status: 'Pending',
      createdAt: po?.createdAt || new Date().toISOString(),
    },
    ...rows,
  ];
  saveProductionMilestones(next);
  return next;
}

export function formatDateMDY(iso) {
  if (!iso) return '-';
  const s = String(iso).trim();
  // handle YYYY-MM-DD
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[2]}/${m[3]}/${m[1]}`;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return '-';
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

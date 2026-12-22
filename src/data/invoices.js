export const INVOICES_STORAGE_KEY = 'loomwise-invoices';

export const SEED_INVOICES = [
  {
    invoiceNo: 'Inv/137',
    orderNo: 'SPORD712',
    distributor: 'Tasha Barlow (yzbl)',
    paymentTerm: 'Pre-payment',
    designRequestId: 'Des301 (Aimee Richmond)',
    clientName: 'Aimee Richmond',
    totalAmount: 2450,
    status: 'Sent',
    createdAt: '2026-12-15T11:41:00',
  },
  {
    invoiceNo: 'Inv/136',
    orderNo: 'SPORD708',
    distributor: 'bltiwd',
    paymentTerm: 'Net 30',
    designRequestId: 'Des299 (Karleigh Pacheco)',
    clientName: 'Karleigh Pacheco',
    totalAmount: 1180,
    status: 'Draft',
    createdAt: '2026-12-14T10:05:00',
  },
];

function cloneInvoice(x) { return { ...x }; }

export function loadInvoices() {
  try {
    const raw = localStorage.getItem(INVOICES_STORAGE_KEY);
    if (!raw) return SEED_INVOICES.map(cloneInvoice);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return SEED_INVOICES.map(cloneInvoice);
    return parsed;
  } catch {
    return SEED_INVOICES.map(cloneInvoice);
  }
}

export function saveInvoices(rows) {
  localStorage.setItem(INVOICES_STORAGE_KEY, JSON.stringify(rows));
}

export function getNextInvoiceNo(rows) {
  let max = 135;
  for (const row of rows || []) {
    const m = String(row.invoiceNo || '').match(/^Inv\/(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]));
  }
  if (max < 137) max = 137;
  return `Inv/${String(max + 1)}`;
}

export function formatMoney(value) {
  const n = Number(value);
  const safe = Number.isFinite(n) ? n : 0;
  return `$${safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export const FREIGHT_INVOICES_STORAGE_KEY = 'loomwise-freight-invoices';

export function loadFreightInvoices() {
  try {
    const raw = localStorage.getItem(FREIGHT_INVOICES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFreightInvoices(rows) {
  localStorage.setItem(FREIGHT_INVOICES_STORAGE_KEY, JSON.stringify(rows));
}

export function getNextFreightInvoiceId(rows) {
  let max = 0;
  for (const row of rows || []) {
    const m = String(row.invoiceFreightId || '').match(/FREIGHT\/INV\/(\d+)/i);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `FREIGHT/INV/${max + 1}`;
}

export function formatMoney(value) {
  const n = Number(value);
  const safe = Number.isFinite(n) ? n : 0;
  return `$${safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDateMonDDYYYY(iso) {
  if (!iso) return '-';
  const s = String(iso).trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  let d;
  if (m) d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  else d = new Date(s);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

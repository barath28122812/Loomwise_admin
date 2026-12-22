export const COMMERCIAL_INVOICES_STORAGE_KEY = 'loomwise-commercial-invoices';
const REMOVED_COMMERCIAL_INVOICE_IDS = new Set(['CI/NO/32', 'CI/NO/31']);

export const COMMERCIAL_INVOICES = [];

export function loadCommercialInvoices() {
  try {
    const raw = localStorage.getItem(COMMERCIAL_INVOICES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cleaned = parsed.filter((row) => !REMOVED_COMMERCIAL_INVOICE_IDS.has(String(row?.poId || '').trim().toUpperCase()));
    if (cleaned.length !== parsed.length) {
      localStorage.setItem(COMMERCIAL_INVOICES_STORAGE_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return [];
  }
}

export function formatMoney(value) {
  const n = Number(value);
  const safe = Number.isFinite(n) ? n : 0;
  return `$${safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export const PAYMENT_RECEIPTS_STORAGE_KEY = 'loomwise-payment-receipts';

export function loadPaymentReceipts() {
  try {
    const raw = localStorage.getItem(PAYMENT_RECEIPTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePaymentReceipts(rows) {
  localStorage.setItem(PAYMENT_RECEIPTS_STORAGE_KEY, JSON.stringify(rows));
}

export function getNextPaymentReceiptId(rows) {
  let max = 0;
  for (const row of rows || []) {
    const m = String(row.paymentId || '').match(/^PYMT\/(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `PYMT/${String(max + 1).padStart(3, '0')}`;
}

export function formatMoney(value) {
  const n = Number(value);
  const safe = Number.isFinite(n) ? n : 0;
  return `$${safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

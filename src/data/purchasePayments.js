export const PURCHASE_PAYMENTS_STORAGE_KEY = 'loomwise-purchase-payments';

export function loadPurchasePayments() {
  try {
    const raw = localStorage.getItem(PURCHASE_PAYMENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePurchasePayments(rows) {
  localStorage.setItem(PURCHASE_PAYMENTS_STORAGE_KEY, JSON.stringify(rows));
}

export function getNextPurchasePaymentNo(rows) {
  let max = 29;
  for (const row of rows || []) {
    const m = String(row.paymentNo || '').match(/^PP(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]));
  }
  if (max < 29) max = 29;
  return `PP${max + 1}`;
}

export function formatMoney(value) {
  const n = Number(value);
  const safe = Number.isFinite(n) ? n : 0;
  return `$${safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

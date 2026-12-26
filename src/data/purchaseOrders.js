export const PURCHASE_ORDERS_STORAGE_KEY = 'loomwise-purchase-orders';
const PURCHASE_ORDER_NUMBER_STORAGE_KEY = 'loomwise-purchase-order-number';
const REMOVED_SEED_IDS = new Set([]);

export function loadPurchaseOrders() {
  try {
    const raw = localStorage.getItem(PURCHASE_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((row) => !REMOVED_SEED_IDS.has(String(row?.poNumber || '').trim().toUpperCase()));
  } catch {
    return [];
  }
}

export function savePurchaseOrders(rows) {
  localStorage.setItem(PURCHASE_ORDERS_STORAGE_KEY, JSON.stringify(rows));
}

export function getNextPurchaseOrderNumber(rows) {
  let max = 383;
  for (const row of rows || []) {
    const m = String(row.poNumber || '').match(/^PO\/NO\/(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]));
  }
  const savedNext = Number(localStorage.getItem(PURCHASE_ORDER_NUMBER_STORAGE_KEY));
  if (Number.isSafeInteger(savedNext)) max = Math.max(max, savedNext - 1);
  const next = max + 1;
  localStorage.setItem(PURCHASE_ORDER_NUMBER_STORAGE_KEY, String(next));
  return `PO/NO/${String(next)}`;
}

export function formatPoCreatedAt(value) {
  const d = value ? new Date(value) : null;
  if (!d || Number.isNaN(d.getTime())) return '-';
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yyyy = d.getFullYear();
  let h = d.getHours();
  const min = String(d.getMinutes()).padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${mm}/${dd}/${yyyy} ${String(h).padStart(2, '0')}:${min} ${ampm}`;
}

export function formatDateShort(iso) {
  if (!iso) return '';
  const [y,m,d] = String(iso).split('-').map(Number);
  if (!y||!m||!d) return '';
  const dt = new Date(y, m - 1, d);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

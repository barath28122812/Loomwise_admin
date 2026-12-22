export const PRODUCTS_STORAGE_KEY = 'loomwise-products';

export function loadProducts() {
  try {
    const raw = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProducts(rows) {
  localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(rows));
}

export function getNextProductId(rows) {
  let max = 0;
  for (const row of rows || []) {
    const m = String(row.productId || '').match(/^SPPM(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]));
  }
  const next = Math.max(max + 1, 1);
  return `SPPM${String(next).padStart(3, '0')}`;
}

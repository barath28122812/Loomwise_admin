import { createFileStore } from './fileStore';

export { downloadBlob } from './fileStore';
export const PRODUCTS_STORAGE_KEY = 'loomwise-products';
const LAST_NUMBER_KEY = 'loomwise-products-last-number';
const files = createFileStore('loomwise-products-db', 'sizeCharts', 'sc');

function norm(v) { return String(v || '').trim().replace(/\s+/g, ' '); }
function normKey(v) { return norm(v).toLowerCase(); }
function isObj(v) { return v != null && typeof v === 'object' && !Array.isArray(v); }
function toIso(v) { if (!v) return ''; const d = new Date(v); return Number.isNaN(d.getTime()) ? '' : d.toISOString(); }

function normalizeSizeChart(v) {
  if (!isObj(v)) return null;
  const name = norm(v.name || v.fileName || '');
  if (!name) return null;
  return { id: norm(v.id || ''), name, type: norm(v.type || ''), size: Number(v.size) || 0 };
}

function normalizeProduct(row) {
  if (!isObj(row)) return null;
  const productId = norm(row.productId || row.id || '');
  const productName = norm(row.productName || row.name || '');
  if (!productId && !productName) return null;
  const sizeChart = normalizeSizeChart(row.sizeChart) || (row.sizeChartName ? { id: norm(row.sizeChartId || ''), name: norm(row.sizeChartName), type: '', size: 0 } : null);
  return {
    ...row,
    productId,
    styleId: norm(row.styleId),
    hsCode: String(row.hsCode ?? '').trim(),
    productName,
    category: norm(row.category),
    fitType: norm(row.fitType),
    sleeveType: norm(row.sleeveType),
    sizeChart,
    sizeChartName: sizeChart?.name || norm(row.sizeChartName),
    sizeChartId: sizeChart?.id || norm(row.sizeChartId),
    status: row.status === 'Inactive' ? 'Inactive' : 'Active',
    updatedBy: row.updatedBy || row.createdBy || '-',
    updatedAt: toIso(row.updatedAt) || toIso(row.createdAt),
    createdBy: row.createdBy || row.updatedBy || '-',
    createdAt: toIso(row.createdAt) || toIso(row.updatedAt),
  };
}

export function loadProducts() {
  try {
    const raw = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeProduct).filter(Boolean);
  } catch {
    return [];
  }
}

// Reads the stored rows untouched. Throws instead of returning [] so that a save can never
// replace unreadable data with an almost empty list.
function readStoredRows() {
  const raw = localStorage.getItem(PRODUCTS_STORAGE_KEY);
  if (!raw) return [];
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error('Saved products could not be read');
  return parsed;
}

function rowId(row) { return normKey(row?.productId || row?.id); }

// Adds the product at the top of the list and gives it the next free Product ID.
export function insertProduct(record) {
  const rows = readStoredRows();
  const productId = getNextProductId(rows);
  localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify([{ ...record, productId }, ...rows]));
  try {
    localStorage.setItem(LAST_NUMBER_KEY, String(idNumber(productId)));
  } catch (error) {
    console.warn('Unable to remember the last product number.', error);
  }
  return productId;
}

export function updateProduct(productId, changes) {
  const rows = readStoredRows();
  const key = normKey(productId);
  const index = rows.findIndex((row) => key && rowId(row) === key);
  if (index < 0) throw new Error('Product not found');
  rows[index] = { ...rows[index], ...changes };
  localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(rows));
}

export function getProductById(productId) {
  const id = norm(productId);
  if (!id) return null;
  return loadProducts().find((r) => normKey(r.productId) === normKey(id)) || null;
}

function idNumber(value) {
  const match = String(value || '').trim().match(/^SPPM(\d+)$/i);
  return match ? Number(match[1]) : 0;
}

// The last used number is also stored, so a number is not reused if its product disappears.
export function getNextProductId(rows = loadProducts()) {
  const last = Number(localStorage.getItem(LAST_NUMBER_KEY)) || 0;
  const max = rows.reduce((highest, row) => Math.max(highest, idNumber(row?.productId || row?.id)), last);
  return `SPPM${String(max + 1).padStart(3, '0')}`;
}

export function isStyleIdTaken(styleId, excludeProductId = null) {
  const key = normKey(styleId);
  if (!key) return false;
  return loadProducts().some((r) => normKey(r.styleId) === key && normKey(r.productId) !== normKey(excludeProductId || ''));
}

export function isValidHsCode(v) {
  const s = String(v || '').trim();
  if (!/^[0-9.]+$/.test(s)) return false;
  const digits = s.replace(/\./g, '');
  return digits.length >= 6 && digits.length <= 10;
}

// Size charts and product images are both kept in IndexedDB; the product only stores their ids.
export function putProductFile(file, name) { return files.put(file, name); }

export function getProductFile(id) { return files.get(id); }

// Deletes files that no saved product uses any more.
export async function deleteUnusedProductFiles(ids) {
  try {
    const used = new Set(readStoredRows().flatMap((row) => [
      row?.sizeChart?.id,
      row?.sizeChartId,
      ...(Array.isArray(row?.images) ? row.images.map((image) => image?.fileId) : []),
    ]));
    for (const id of ids) {
      if (id && !used.has(id)) await files.remove(id);
    }
  } catch (error) {
    console.warn('Unable to clean up unused product files.', error);
  }
}

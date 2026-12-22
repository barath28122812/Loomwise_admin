import { apiFetch } from '../api';

export const TRENDING_DESIGNS_STORAGE_KEY = 'loomwise-trending-designs';
const API_PATH = '/api/trending-designs';

function fileUrl(file) {
  return file?.url || file?.fileUrl || file?.downloadUrl || file?.dataUrl || file?.path || '';
}

function fileDetails(row) {
  const rawFile = row.designFile || row.designDocument || row.file || row.uploadedFile;
  const file = typeof rawFile === 'string' ? { url: rawFile } : rawFile || {};
  const url = file.url || file.fileUrl || file.downloadUrl || file.dataUrl
    || file.path || row.designFileUrl || row.fileUrl || row.designFilePath || '';
  const name = file.name || file.fileName || file.originalname || row.designFileName || (url ? url.split('/').pop().split('?')[0] : '');
  return name || url ? { ...file, name, url, dataUrl: file.dataUrl || '' } : null;
}

export function normalizeTrendingDesign(row) {
  const source = row && typeof row === 'object' ? row : {};
  const id = source.code || source.trendingDesignCode || source.trendingDesignId || source.designCode
    || source.id || source._id || '';
  let products = source.products || source.applicableProducts || source.applicableProductTypes || [];
  if (typeof products === 'string') {
    try {
      products = JSON.parse(products);
    } catch {
      products = products.split(',').map((product) => product.trim()).filter(Boolean);
    }
  }
  const normalizedProducts = Array.isArray(products)
    ? products.map((product) => (product && typeof product === 'object' ? product.name || product.label || '' : String(product))).filter(Boolean)
    : [];
  return {
    ...source,
    id: String(id),
    apiId: source.apiId || source._id || source.id || String(id),
    name: source.name || source.trendingDesignName || '',
    products: normalizedProducts,
    designFile: fileDetails(source),
    updatedBy: source.updatedBy || source.updatedByName || '',
    updatedAt: source.updatedAt || source.updatedOn || '',
  };
}

export function saveTrendingDesigns(rows) {
  try {
    localStorage.setItem(TRENDING_DESIGNS_STORAGE_KEY, JSON.stringify(rows));
  } catch (error) {
    console.error('Unable to cache trending designs.', error);
  }
}

export function getNextTrendingDesignId(rows = []) {
  let max = 0;
  for (const row of rows) {
    const match = String(row.id || '').match(/^LWTD(\d+)$/i);
    if (match) max = Math.max(max, Number(match[1]));
  }
  return `LWTD${String(max + 1).padStart(2, '0')}`;
}

export function formatTrendingUpdatedAt(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const year = date.getFullYear();
  const hour = date.getHours();
  const hour12 = String(hour % 12 || 12).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  const second = String(date.getSeconds()).padStart(2, '0');
  return `${month}/${day}/${year} ${hour12}:${minute}:${second}`;
}

async function readResponse(response) {
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.message || payload?.error || `Trending designs API failed (${response.status}).`);
  }
  return payload;
}

function unwrapDesign(payload) {
  return payload?.trendingDesign || payload?.design || payload?.record
    || payload?.data?.trendingDesign || payload?.data?.design || payload?.data?.record
    || payload?.data || payload;
}

export async function fetchTrendingDesignsFromApi() {
  const payload = await readResponse(await apiFetch(API_PATH));
  const rows = Array.isArray(payload)
    ? payload
    : payload?.trendingDesigns
      || payload?.designs
      || payload?.rows
      || payload?.data?.trendingDesigns
      || payload?.data?.designs
      || payload?.data?.rows
      || payload?.data;
  if (!Array.isArray(rows)) {
    throw new Error('The trending designs API returned an invalid list.');
  }
  const normalized = rows.map(normalizeTrendingDesign);
  saveTrendingDesigns(normalized);
  return normalized;
}

export async function fetchNextTrendingDesignCode() {
  const payload = await readResponse(await apiFetch(`${API_PATH}/next-code`));
  const code = payload?.code || payload?.trendingDesignCode || payload?.data?.code || payload?.data?.trendingDesignCode;
  if (!code) throw new Error('The trending designs API did not return the next code.');
  return String(code);
}

function makeFormData(row, file, removeFile) {
  const body = new FormData();
  body.append('id', row.id);
  body.append('name', row.name);
  body.append('products', JSON.stringify(row.products));
  body.append('updatedBy', row.updatedBy);
  body.append('updatedAt', row.updatedAt);
  if (file) body.append('designFile', file);
  else if (!removeFile && fileUrl(row.designFile)) body.append('designFileUrl', fileUrl(row.designFile));
  if (removeFile) body.append('removeDesignFile', 'true');
  return body;
}

export async function createTrendingDesign(row, file) {
  const payload = await readResponse(await apiFetch(API_PATH, {
    method: 'POST',
    body: makeFormData(row, file, false),
  }));
  const saved = unwrapDesign(payload);
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
    throw new Error('The trending designs API did not return the saved record.');
  }
  return normalizeTrendingDesign({
    ...row,
    ...saved,
    id: saved.code || saved.trendingDesignCode || saved.trendingDesignId || row.id,
    apiId: saved.apiId || saved._id || saved.id || row.id,
    updatedBy: row.updatedBy,
    updatedAt: row.updatedAt,
  });
}

export async function updateTrendingDesign(row, file, removeFile = false) {
  const id = row.apiId || row.id;
  const payload = await readResponse(await apiFetch(`${API_PATH}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: makeFormData(row, file, removeFile),
  }));
  const saved = unwrapDesign(payload);
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
    throw new Error('The trending designs API did not return the updated record.');
  }
  return normalizeTrendingDesign({
    ...row,
    ...saved,
    id: saved.code || saved.trendingDesignCode || saved.trendingDesignId || row.id,
    apiId: saved.apiId || saved._id || saved.id || row.apiId || row.id,
    updatedBy: row.updatedBy,
    updatedAt: row.updatedAt,
  });
}

import { apiFetch } from '../api';

const API_PATH = '/api/design-requests';
const STORAGE_KEY = 'loomwise-design-requests';

function readLocalRequests() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const rows = raw ? JSON.parse(raw) : [];
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

function cacheRequest(request) {
  try {
    const rows = readLocalRequests();
    const key = request._id || request.id || request.designRequestId;
    const next = [request, ...rows.filter((row) => (row._id || row.id || row.designRequestId) !== key)];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    console.error('Unable to cache the saved design request.', error);
  }
}

async function readResponse(response) {
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = payload?.message || payload?.error || `Design request API failed (${response.status}).`;
    throw new Error(message);
  }
  return payload;
}

function unwrapRequest(payload) {
  return payload?.designRequest
    || payload?.request
    || payload?.record
    || payload?.data?.designRequest
    || payload?.data?.request
    || payload?.data?.record
    || payload?.data
    || payload;
}

export async function fetchDesignRequests() {
  await new Promise((resolve) => setTimeout(resolve, 150));
  return readLocalRequests();
}

export async function fetchDesignRequestsFromApi() {
  const response = await apiFetch(API_PATH);
  const payload = await readResponse(response);
  const rows = Array.isArray(payload)
    ? payload
    : payload?.designRequests
      || payload?.requests
      || payload?.rows
      || payload?.data?.designRequests
      || payload?.data?.requests
      || payload?.data?.rows
      || payload?.data;
  if (!Array.isArray(rows)) {
    throw new Error('The design request API returned an invalid list.');
  }
  const cachedRows = readLocalRequests();
  const merged = new Map();
  for (const row of cachedRows) {
    const key = row._id || row.id || row.designRequestId;
    if (key) merged.set(String(key), row);
  }
  for (const row of rows) {
    const key = row._id || row.id || row.designRequestId;
    if (key) merged.set(String(key), row);
  }
  return [...merged.values()];
}

export async function fetchDesignRequestById(id) {
  const response = await apiFetch(`${API_PATH}/${encodeURIComponent(id)}`);
  const payload = await readResponse(response);
  const request = unwrapRequest(payload);
  if (!request || typeof request !== 'object' || Array.isArray(request)) {
    throw new Error('The design request API returned an invalid record.');
  }
  return request;
}

export async function fetchNextDesignRequestCode() {
  const response = await apiFetch(`${API_PATH}/next-id`);
  const payload = await readResponse(response);
  const code = payload?.designRequestId || payload?.code || payload?.data?.designRequestId || payload?.data?.code;
  if (!code) throw new Error('The design request API did not return the next ID.');
  return String(code);
}

export function getNextDesignRequestCode(rows = readLocalRequests()) {
  let maxNum = 0;
  for (const row of Array.isArray(rows) ? rows : []) {
    const match = String(row.designRequestId || '').match(/^Des(\d+)$/i);
    if (match) {
      const number = Number.parseInt(match[1], 10);
      if (Number.isFinite(number) && number > maxNum) maxNum = number;
    }
  }
  return `Des${maxNum + 1}`;
}

export async function saveDesignRequest(request, files = {}) {
  const body = new FormData();
  for (const [key, value] of Object.entries(request)) {
    if (value === undefined || value === null) continue;
    body.append(key, Array.isArray(value) ? JSON.stringify(value) : String(value));
  }

  if (files.logoFile) body.append('logoFile', files.logoFile);
  if (files.brandGuidelinesFile) body.append('brandGuidelinesFile', files.brandGuidelinesFile);
  if (files.referenceDesignFile) body.append('referenceDesignFile', files.referenceDesignFile);
  for (const file of files.altLogoFiles || []) body.append('altLogoFiles', file);
  for (const file of files.productImageFiles || []) body.append('productImageFiles', file);

  const response = await apiFetch(API_PATH, { method: 'POST', body });
  const payload = await readResponse(response);
  const saved = unwrapRequest(payload);
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
    throw new Error('The design request API did not return the saved record.');
  }
  const record = { ...request, ...saved };
  cacheRequest(record);
  return record;
}

export async function addDesignRequestComment(id, text) {
  const response = await apiFetch(`${API_PATH}/${encodeURIComponent(id)}/comments`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
  const payload = await readResponse(response);
  return payload?.comment || payload?.data?.comment || payload?.data || payload;
}

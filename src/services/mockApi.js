import {
  MOCK_CS_EXECUTIVES,
  MOCK_DISTRIBUTORS,
  MOCK_PRODUCTS,
  MOCK_PROJECT_TYPES,
} from '../data/designRequestOptionFixtures.js';
import { fetchDashboardMock } from '../data/dashboardMock.js';

const TRENDING_KEY = 'loomwise-trending-designs';
const DESIGN_REQUESTS_KEY = 'loomwise-design-requests';
const FILE_DB_NAME = 'loomwise-mock-api-files';
const FILE_STORE_NAME = 'files';
const fileUrls = new Map();

export function isMockApiPath(path) {
  const { pathname } = new URL(path, window.location.origin);
  return [
    '/api/dashboard',
    '/api/trending-designs',
    '/api/design-requests',
    '/api/distributors',
    '/api/department-pocs',
    '/api/cs-executives',
    '/api/products',
    '/api/project-types',
  ].some((root) => pathname === root || pathname.startsWith(`${root}/`));
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function readRows(key) {
  const raw = localStorage.getItem(key);
  if (!raw) return [];
  const rows = JSON.parse(raw);
  if (!Array.isArray(rows)) throw new Error(`Stored mock data at ${key} is not a list.`);
  return rows;
}

function writeRows(key, rows) {
  localStorage.setItem(key, JSON.stringify(rows));
}

function nextCode(rows, field, prefix, padding) {
  const pattern = new RegExp(`^${prefix}(\\d+)$`, 'i');
  const max = rows.reduce((current, row) => {
    const match = String(row[field] || '').match(pattern);
    return match ? Math.max(current, Number(match[1])) : current;
  }, 0);
  return `${prefix}${String(max + 1).padStart(padding, '0')}`;
}

function createId(prefix) {
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${randomPart}`;
}

function openFileDatabase() {
  if (!globalThis.indexedDB) return Promise.resolve(null);
  return new Promise((resolve, reject) => {
    const request = globalThis.indexedDB.open(FILE_DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(FILE_STORE_NAME)) {
        request.result.createObjectStore(FILE_STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Unable to open local file storage.'));
  });
}

function storeBlob(key, file) {
  return openFileDatabase().then((database) => {
    if (!database) return false;
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(FILE_STORE_NAME, 'readwrite');
      transaction.objectStore(FILE_STORE_NAME).put(file, key);
      transaction.oncomplete = () => {
        database.close();
        resolve(true);
      };
      transaction.onerror = () => {
        database.close();
        reject(transaction.error || new Error('Unable to save an uploaded file.'));
      };
      transaction.onabort = () => {
        database.close();
        reject(transaction.error || new Error('File storage transaction was aborted.'));
      };
    });
  });
}

function readBlob(key) {
  return openFileDatabase().then((database) => {
    if (!database) return null;
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(FILE_STORE_NAME, 'readonly');
      const request = transaction.objectStore(FILE_STORE_NAME).get(key);
      let blob = null;
      request.onsuccess = () => { blob = request.result || null; };
      transaction.oncomplete = () => {
        database.close();
        resolve(blob);
      };
      transaction.onerror = () => {
        database.close();
        reject(transaction.error || request.error || new Error('Unable to read an uploaded file.'));
      };
      transaction.onabort = () => {
        database.close();
        reject(transaction.error || new Error('File read transaction was aborted.'));
      };
    });
  });
}

function deleteBlob(key) {
  const url = fileUrls.get(key);
  if (url) {
    URL.revokeObjectURL(url);
    fileUrls.delete(key);
  }
  return openFileDatabase().then((database) => {
    if (!database) return;
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(FILE_STORE_NAME, 'readwrite');
      transaction.objectStore(FILE_STORE_NAME).delete(key);
      transaction.oncomplete = () => {
        database.close();
        resolve();
      };
      transaction.onerror = () => {
        database.close();
        reject(transaction.error || new Error('Unable to remove an uploaded file.'));
      };
      transaction.onabort = () => {
        database.close();
        reject(transaction.error || new Error('File removal transaction was aborted.'));
      };
    });
  });
}

function fileAsDataUrl(file) {
  if (typeof FileReader !== 'undefined') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('Unable to read the uploaded file.'));
      reader.readAsDataURL(file);
    });
  }
  return file.arrayBuffer().then((buffer) => {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return `data:${file.type || 'application/octet-stream'};base64,${btoa(binary)}`;
  });
}

async function saveUploadedFile(file, storageKey, category) {
  const hasIndexedDb = await storeBlob(storageKey, file);
  return {
    name: file.name || 'Uploaded file',
    type: file.type || 'application/octet-stream',
    size: Number(file.size || 0),
    category,
    storageKey: hasIndexedDb ? storageKey : '',
    ...(!hasIndexedDb ? { dataUrl: await fileAsDataUrl(file) } : {}),
  };
}

async function hydrateFile(file) {
  if (!file || typeof file !== 'object') return file;
  const hydrated = { ...file };
  if (hydrated.storageKey) {
    try {
      const blob = await readBlob(hydrated.storageKey);
      if (blob) {
        let url = fileUrls.get(hydrated.storageKey);
        if (!url) {
          url = URL.createObjectURL(blob);
          fileUrls.set(hydrated.storageKey, url);
        }
        hydrated.url = url;
      } else if (String(hydrated.url || '').startsWith('blob:')) {
        hydrated.url = '';
      }
    } catch (error) {
      console.error('Unable to load an uploaded mock file.', error);
    }
  } else if (hydrated.dataUrl) {
    hydrated.url = hydrated.dataUrl;
  }
  return hydrated;
}

async function hydrateRecord(record, kind) {
  const hydrated = { ...record };
  const fields = kind === 'trending'
    ? ['designFile']
    : ['logoFile', 'altLogoFiles', 'brandGuidelinesFile', 'productImageFiles', 'referenceDesignFile'];
  for (const field of fields) {
    if (Array.isArray(hydrated[field])) {
      hydrated[field] = await Promise.all(hydrated[field].map(hydrateFile));
    } else if (hydrated[field]) {
      hydrated[field] = await hydrateFile(hydrated[field]);
    }
  }
  return hydrated;
}

async function readMultipart(requestBody) {
  if (!requestBody || typeof requestBody.entries !== 'function') {
    throw new Error('Expected multipart form data.');
  }
  const fields = {};
  const uploads = {};
  for (const [key, value] of requestBody.entries()) {
    if (typeof value === 'string') {
      fields[key] = value;
      continue;
    }
    if (!uploads[key]) uploads[key] = [];
    uploads[key].push(value);
  }
  for (const key of ['products', 'logoPlacements', 'altLogoFileNames', 'productImageFileNames']) {
    if (typeof fields[key] !== 'string') continue;
    try {
      fields[key] = JSON.parse(fields[key]);
    } catch (error) {
      throw new Error(`Invalid ${key} field: ${error.message}`, { cause: error });
    }
  }
  return { fields, uploads };
}

async function saveRequestUploads(record, uploads) {
  const configs = [
    ['logoFile', false, 'Logo'],
    ['altLogoFiles', true, 'Alternate logo'],
    ['brandGuidelinesFile', false, 'Brand guidelines'],
    ['productImageFiles', true, 'Product image'],
    ['referenceDesignFile', false, 'Reference design'],
  ];
  for (const [field, multiple, category] of configs) {
    const files = uploads[field] || [];
    const saved = [];
    for (let index = 0; index < files.length; index += 1) {
      const key = `design-request/${record._id}/${field}/${index}`;
      saved.push(await saveUploadedFile(files[index], key, category));
    }
    if (saved.length) record[field] = multiple ? saved : saved[0];
  }
  return record;
}

function findById(rows, id) {
  return rows.find((row) => [row._id, row.apiId, row.id, row.code, row.designRequestId, row.trendingDesignId]
    .some((value) => String(value || '') === id));
}

async function handleTrendingDesigns(url, method, body) {
  const rows = readRows(TRENDING_KEY);
  const parts = url.pathname.split('/').filter(Boolean);
  const id = parts[2] ? decodeURIComponent(parts[2]) : '';

  if (method === 'GET' && !id) {
    return jsonResponse(await Promise.all(rows.map((row) => hydrateRecord(row, 'trending'))));
  }
  if (method === 'GET' && id === 'next-code') {
    return jsonResponse({ code: nextCode(rows, 'id', 'LWTD', 2) });
  }
  if (method === 'GET' && id) {
    const row = findById(rows, id);
    return row ? jsonResponse(await hydrateRecord(row, 'trending')) : jsonResponse({ message: 'Trending design not found.' }, 404);
  }
  if (method === 'POST' && !id) {
    const { fields, uploads } = await readMultipart(body);
    const requestedCode = fields.id;
    const code = requestedCode && !rows.some((row) => row.id === requestedCode)
      ? requestedCode
      : nextCode(rows, 'id', 'LWTD', 2);
    const apiId = createId('trending');
    const file = uploads.designFile?.[0];
    const designFile = file ? await saveUploadedFile(file, `trending/${apiId}/designFile`, 'Design file') : null;
    const record = {
      _id: apiId,
      apiId,
      id: code,
      code,
      name: fields.name || '',
      products: Array.isArray(fields.products) ? fields.products : [],
      designFile,
      status: 'Active',
      updatedBy: fields.updatedBy || 'Admin',
      updatedAt: fields.updatedAt || new Date().toISOString(),
    };
    writeRows(TRENDING_KEY, [record, ...rows.filter((row) => row.id !== code)]);
    return jsonResponse(await hydrateRecord(record, 'trending'), 201);
  }
  if (method === 'PUT' && id) {
    const existing = findById(rows, id);
    if (!existing) return jsonResponse({ message: 'Trending design not found.' }, 404);
    const { fields, uploads } = await readMultipart(body);
    const file = uploads.designFile?.[0];
    let designFile = existing.designFile || null;
    if (fields.removeDesignFile === 'true') {
      if (designFile?.storageKey) await deleteBlob(designFile.storageKey);
      designFile = null;
    } else if (file) {
      if (designFile?.storageKey) await deleteBlob(designFile.storageKey);
      designFile = await saveUploadedFile(file, `trending/${existing.apiId || existing._id}/designFile`, 'Design file');
    }
    const updated = {
      ...existing,
      name: fields.name || '',
      products: Array.isArray(fields.products) ? fields.products : [],
      designFile,
      updatedBy: fields.updatedBy || existing.updatedBy,
      updatedAt: fields.updatedAt || new Date().toISOString(),
    };
    writeRows(TRENDING_KEY, rows.map((row) => row === existing ? updated : row));
    return jsonResponse(await hydrateRecord(updated, 'trending'));
  }
  return jsonResponse({ message: 'Not found' }, 404);
}

async function handleDesignRequests(url, method, body) {
  const rows = readRows(DESIGN_REQUESTS_KEY);
  const parts = url.pathname.split('/').filter(Boolean);
  const id = parts[2] ? decodeURIComponent(parts[2]) : '';

  if (method === 'GET' && !id) return jsonResponse(await Promise.all(rows.map((row) => hydrateRecord(row, 'request'))));
  if (method === 'GET' && id === 'next-id') {
    return jsonResponse({ designRequestId: nextCode(rows, 'designRequestId', 'Des', 3) });
  }
  if (method === 'POST' && !id) {
    const { fields, uploads } = await readMultipart(body);
    const recordId = createId('design-request');
    const requestedCode = fields.designRequestId;
    const designRequestId = requestedCode && !rows.some((row) => row.designRequestId === requestedCode)
      ? requestedCode
      : nextCode(rows, 'designRequestId', 'Des', 3);
    const record = await saveRequestUploads({
      ...fields,
      _id: recordId,
      id: recordId,
      designRequestId,
      status: fields.status || 'New',
      createdAt: fields.createdAt || new Date().toISOString(),
      comments: [],
    }, uploads);
    writeRows(DESIGN_REQUESTS_KEY, [record, ...rows]);
    return jsonResponse(await hydrateRecord(record, 'request'), 201);
  }
  if (method === 'GET' && id && parts[3] === 'comments') {
    const record = findById(rows, id);
    return record ? jsonResponse(record.comments || []) : jsonResponse({ message: 'Design request not found.' }, 404);
  }
  if (method === 'POST' && id && parts[3] === 'comments') {
    const record = findById(rows, id);
    if (!record) return jsonResponse({ message: 'Design request not found.' }, 404);
    let commentInput;
    try {
      commentInput = body ? JSON.parse(body) : {};
    } catch (error) {
      return jsonResponse({ message: `Invalid comment body: ${error.message}` }, 400);
    }
    const comment = {
      id: createId('comment'),
      author: 'User',
      text: String(commentInput.text || ''),
      createdAt: new Date().toISOString(),
    };
    const updated = { ...record, comments: [...(record.comments || []), comment] };
    writeRows(DESIGN_REQUESTS_KEY, rows.map((row) => row === record ? updated : row));
    return jsonResponse({ comment }, 201);
  }
  if (method === 'GET' && id) {
    const record = findById(rows, id);
    return record ? jsonResponse(await hydrateRecord(record, 'request')) : jsonResponse({ message: 'Design request not found.' }, 404);
  }
  return jsonResponse({ message: 'Not found' }, 404);
}

async function handleMockRequest(path, options = {}) {
  const url = new URL(path, window.location.origin);
  const method = String(options.method || 'GET').toUpperCase();
  const body = options.body;

  if (url.pathname === '/api/dashboard' && method === 'GET') {
    return jsonResponse(await fetchDashboardMock({
      from: url.searchParams.get('from') || '',
      to: url.searchParams.get('to') || '',
    }));
  }
  if (url.pathname.startsWith('/api/trending-designs')) return handleTrendingDesigns(url, method, body);
  if (url.pathname.startsWith('/api/design-requests')) return handleDesignRequests(url, method, body);
  if (url.pathname === '/api/distributors' && method === 'GET') return jsonResponse(MOCK_DISTRIBUTORS);
  if (url.pathname.startsWith('/api/distributors/') && url.pathname.endsWith('/department-pocs') && method === 'GET') {
    const distributorId = decodeURIComponent(url.pathname.split('/')[3] || '');
    const distributor = MOCK_DISTRIBUTORS.find((item) => item.id === distributorId);
    return jsonResponse(distributor?.pocs || []);
  }
  if (url.pathname === '/api/department-pocs' && method === 'GET') {
    const distributor = MOCK_DISTRIBUTORS.find((item) => item.id === url.searchParams.get('distributorId'));
    return jsonResponse(distributor?.pocs || []);
  }
  if (url.pathname === '/api/cs-executives' && method === 'GET') return jsonResponse(MOCK_CS_EXECUTIVES);
  if (url.pathname === '/api/products' && method === 'GET') return jsonResponse(MOCK_PRODUCTS);
  if (url.pathname === '/api/project-types' && method === 'GET') return jsonResponse(MOCK_PROJECT_TYPES);

  console.error(`Unhandled mock API request: ${method} ${url.pathname}`);
  return jsonResponse({ message: 'Mock API route not found.' }, 404);
}

export async function mockApiFetch(path, options) {
  try {
    return await handleMockRequest(path, options);
  } catch (error) {
    console.error(`Mock API request failed: ${options?.method || 'GET'} ${path}`, error);
    return jsonResponse({ message: error.message || 'Mock API request failed.' }, 500);
  }
}

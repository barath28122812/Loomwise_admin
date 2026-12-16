/**
 * Design requests data store / API.
 * Replace fetchDesignRequests() with a real API call when a backend is available.
 */

const STORAGE_KEY = 'loomwise-design-requests';

function readDesignRequests() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeDesignRequests(rows) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
}

export async function fetchDesignRequests() {
  await new Promise((resolve) => setTimeout(resolve, 150));
  return readDesignRequests();
}

export function getNextDesignRequestCode() {
  const rows = readDesignRequests();
  let maxNum = 300;
  for (const row of rows) {
    const match = String(row.designRequestId || '').match(/^Des(\d+)$/i);
    if (match) {
      const n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `Des${maxNum + 1}`;
}

export async function saveDesignRequest(request) {
  const rows = readDesignRequests();
  const now = new Date().toISOString();
  const record = {
    ...request,
    createdAt: request.createdAt || now,
    updatedAt: now,
  };
  rows.push(record);
  writeDesignRequests(rows);
  await new Promise((resolve) => setTimeout(resolve, 100));
  return record;
}

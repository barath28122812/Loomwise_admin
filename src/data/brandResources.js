import { createFileStore } from './fileStore';

export const BRAND_RESOURCES_STORAGE_KEY = 'loomwise-brand-resources';
export const BRAND_FILE_EXTENSIONS = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'png', 'jpg', 'jpeg'];
export const MAX_BRAND_FILE_BYTES = 10 * 1024 * 1024;

const files = createFileStore('loomwise-brand-resources-db', 'files', 'brf');

// Throws when the saved data is unreadable, so a save can never replace it with an almost empty list.
function readRows() {
  const raw = localStorage.getItem(BRAND_RESOURCES_STORAGE_KEY);
  if (!raw) return [];
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error('Saved brand resources could not be read');
  return parsed;
}

function writeRows(rows) {
  localStorage.setItem(BRAND_RESOURCES_STORAGE_KEY, JSON.stringify(rows));
}

export function loadBrandResources() {
  try {
    return readRows().filter((row) => row && typeof row === 'object');
  } catch {
    return [];
  }
}

function normalizeName(name) { return String(name || '').trim().replace(/\s+/g, ' ').toLowerCase(); }

export function isBrandResourceNameTaken(name, excludeId = null) {
  return loadBrandResources().some((row) => row.id !== excludeId && normalizeName(row.name) === normalizeName(name));
}

// Returns the address to save (with https:// added when missing), or '' when it is not a web address.
export function normalizeLink(value) {
  const text = String(value || '').trim();
  if (!text || /\s/.test(text)) return '';
  const hasPort = /^[^/:]+:\d+(?:[/?#]|$)/.test(text);
  if (!/^https?:\/\//i.test(text) && /^[a-z][a-z\d+.-]*:/i.test(text) && !hasPort) return '';
  const link = /^https?:\/\//i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(link);
    const validHost = url.hostname === 'localhost' || /^[^.]+(\.[^.]+)+$/.test(url.hostname);
    return validHost && !url.username && !url.password ? link : '';
  } catch {
    return '';
  }
}

export function getBrandFile(id) { return files.get(id); }

async function removeFile(id) {
  try {
    await files.remove(id);
  } catch (error) {
    console.warn('Unable to delete an unused brand resource file.', error);
  }
}

// Creates a record, or updates the one with `id`. `file` is a newly chosen File, if any.
export async function saveBrandResource({ id = null, name, type, link, file, status = 'Active', actor }) {
  const stored = type === 'FILE' && file ? await files.put(file) : null;
  try {
    const rows = readRows();
    const now = new Date().toISOString();
    const index = id ? rows.findIndex((row) => row?.id === id) : -1;
    if (id && index < 0) throw new Error('Brand resource not found');
    const previous = id ? rows[index] : null;
    const record = {
      ...previous,
      id: id || `br_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      name: name.trim(),
      type,
      link: type === 'LINK' ? link : '',
      fileName: type === 'FILE' ? (stored?.name || previous?.fileName || '') : '',
      fileId: type === 'FILE' ? (stored?.id || previous?.fileId || '') : '',
      status,
      updatedBy: actor,
      updatedAt: now,
      createdAt: previous ? previous.createdAt : now,
    };
    if (id) rows[index] = record;
    else rows.unshift(record);
    writeRows(rows);
    if (previous?.fileId && previous.fileId !== record.fileId) await removeFile(previous.fileId);
    return record;
  } catch (error) {
    if (stored) await removeFile(stored.id);
    throw error;
  }
}

export function setBrandResourceStatus(id, status, actor) {
  writeRows(readRows().map((row) => (row?.id === id
    ? { ...row, status, updatedBy: actor, updatedAt: new Date().toISOString() }
    : row)));
}

export async function deleteBrandResource(id) {
  const rows = readRows();
  const target = rows.find((row) => row?.id === id);
  writeRows(rows.filter((row) => row?.id !== id));
  if (target?.fileId) await removeFile(target.fileId);
}

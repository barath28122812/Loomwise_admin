/**
 * Vendors data store / API.
 * Replace fetchVendors() with a real API call when a backend is available.
 */

const STORAGE_KEY = 'loomwise-vendors';
const SEED_CLEARED_FLAG = 'loomwise-vendors-seed-cleared';

function clearLegacySampleVendorsOnce() {
  try {
    if (localStorage.getItem(SEED_CLEARED_FLAG) === '1') return;
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('vendors');
    localStorage.setItem(SEED_CLEARED_FLAG, '1');
  } catch {
    // Ignore storage access errors (private mode / restricted storage).
  }
}

function readVendors() {
  clearLegacySampleVendorsOnce();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeVendors(vendors) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(vendors));
}

export async function fetchVendors() {
  // Simulate a small network delay for realistic loading behavior.
  await new Promise((resolve) => setTimeout(resolve, 150));
  return readVendors();
}

export function getNextVendorId() {
  const vendors = readVendors();
  let maxNum = 40;
  for (const v of vendors) {
    const match = String(v.vendorId || '').match(/^VEN(\d+)$/i);
    if (match) {
      const n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `VEN${maxNum + 1}`;
}

export async function saveVendor(vendor) {
  const vendors = readVendors();
  const now = new Date().toISOString();
  const record = {
    ...vendor,
    createdAt: vendor.createdAt || now,
    updatedAt: now,
  };
  vendors.unshift(record);
  writeVendors(vendors);
  await new Promise((resolve) => setTimeout(resolve, 100));
  return record;
}

export function getVendorById(vendorId) {
  return readVendors().find((vendor) => String(vendor.vendorId) === String(vendorId)) || null;
}

export async function updateVendor(vendorId, changes) {
  const vendors = readVendors();
  const index = vendors.findIndex((vendor) => String(vendor.vendorId) === String(vendorId));
  if (index < 0) throw new Error(`Vendor ${vendorId} was not found.`);
  const record = {
    ...vendors[index],
    ...changes,
    vendorId: vendors[index].vendorId,
    onboardingDate: vendors[index].onboardingDate,
    createdAt: vendors[index].createdAt,
    updatedAt: new Date().toISOString(),
  };
  vendors[index] = record;
  writeVendors(vendors);
  await new Promise((resolve) => setTimeout(resolve, 100));
  return record;
}

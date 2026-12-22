export const BRAND_RESOURCES_STORAGE_KEY = 'loomwise-brand-resources';

export function loadBrandResources() {
  try {
    const raw = localStorage.getItem(BRAND_RESOURCES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBrandResources(rows) {
  localStorage.setItem(BRAND_RESOURCES_STORAGE_KEY, JSON.stringify(rows));
}

export function makeBrandResourceId() {
  return `br_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

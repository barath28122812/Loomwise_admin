export const SHIPMENTS_STORAGE_KEY = 'loomwise-shipments';

export function loadShipments() {
  try {
    const raw = localStorage.getItem(SHIPMENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveShipments(rows) {
  localStorage.setItem(SHIPMENTS_STORAGE_KEY, JSON.stringify(rows));
}

export function getNextShipmentId(rows) {
  let max = 0;
  for (const row of rows || []) {
    const m = String(row.shipmentId || '').match(/^SH(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `SH${max + 1}`;
}

export function formatDateMDY(iso) {
  if (!iso) return '-';
  const s = String(iso).trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[2]}/${m[3]}/${m[1]}`;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return '-';
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

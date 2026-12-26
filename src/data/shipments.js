export const SHIPMENTS_STORAGE_KEY = 'loomwise-shipments';

const SH397_SEED = {
  shipmentId: 'SH397',
  type: 'Inbound',
  status: 'Pending Review',
  vendor: 'Tiruppur exporter',
  poNo: 'PO/NO/383',
  drCode: 'DR583',
  fulfillment: '',
  client: 'Kylynn Melton',
  salesOrderNo: 'SPORD721',
  distributor: 'Meghan Lloyd',
  shippedOn: '2026-12-24',
  shipmentDate: '2026-12-24',
  expectedDeliveryDate: '2026-12-24',
  carrierName: 'DHL',
  inboundShipmentId: 'SH48',
  orderNo: 'PO/NO/383',
  address: { addressLine1: '', addressLine2: '', country: '', state: '', city: '', zipcode: '' },
  packing: { selectedIds: [], totalCartons: 0, totalItems: 0, totalCartonWeight: 0, totalNetProductWeight: 0, totalGrossWeight: 0, items: [] },
  images: [],
};

export function loadShipments() {
  try {
    const raw = localStorage.getItem(SHIPMENTS_STORAGE_KEY);
    if (!raw) {
      const seeded = [SH397_SEED];
      localStorage.setItem(SHIPMENTS_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    const rows = Array.isArray(parsed) ? parsed : [];
    const hasSh397 = rows.some((r) => String(r?.shipmentId || '').trim().toUpperCase() === 'SH397');
    if (!hasSh397) {
      const next = [...rows, SH397_SEED];
      localStorage.setItem(SHIPMENTS_STORAGE_KEY, JSON.stringify(next));
      return next;
    }
    return rows;
  } catch {
    return [SH397_SEED];
  }
}

export function saveShipments(rows) {
  localStorage.setItem(SHIPMENTS_STORAGE_KEY, JSON.stringify(rows));
}

export function getNextShipmentId(rows) {
  let max = 397;
  for (const row of rows || []) {
    const m = String(row.shipmentId || '').match(/^SH(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]));
  }
  if (max < 397) max = 397;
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

export function formatDateLong(iso) {
  if (!iso) return '—';
  const s = String(iso).trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  let d;
  if (m) d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  else d = new Date(s);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

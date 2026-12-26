export const ORDERS_STORAGE_KEY = 'loomwise-orders';

export const SEED_ORDERS = [
  {
    orderId: 'SPORD708',
    orderType: 'Internal',
    quoteReferenceNumber: 'SPQUOTE0902',
    distributor: 'bltiwd',
    clientName: 'Karleigh Pacheco',
    designRequest: 'Des299 (Karleigh Pacheco)',
    status: 'Pending Review',
    createdAt: '2026-12-15T11:41:00',
  },
  {
    orderId: 'SPORD707',
    orderType: 'Internal',
    quoteReferenceNumber: 'SPQUOTE0901',
    distributor: 'bltiwd',
    clientName: 'Quentin Rodriguez',
    designRequest: 'Des298 (Brianna Cantrell)',
    status: 'Draft',
    createdAt: '2026-12-14T10:05:00',
  },
];

function cloneOrder(o) {
  return { ...o };
}

export function loadOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return SEED_ORDERS.map(cloneOrder);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return SEED_ORDERS.map(cloneOrder);
    return parsed;
  } catch {
    return SEED_ORDERS.map(cloneOrder);
  }
}

export function saveOrders(rows) {
  localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(rows));
}

export async function createOrder(record) {
  // Give the saving state a moment to render before persisting.
  await new Promise((resolve) => setTimeout(resolve, 200));
  const rows = loadOrders();
  const saved = { ...record, orderId: getNextOrderId(rows) };
  saveOrders([saved, ...rows]);
  return saved;
}

export function getNextOrderId(rows) {
  let max = 700;
  for (const row of rows || []) {
    const m = String(row.orderId || '').match(/^SPORD(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]));
  }
  if (max < 708) max = 708;
  return `SPORD${String(max + 1)}`;
}

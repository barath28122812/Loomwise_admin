export const FREIGHT_INVOICES_STORAGE_KEY = 'loomwise-freight-invoices';
const FREIGHT_INVOICE_SEQUENCE_KEY = 'loomwise-freight-invoice-sequence';
const FREIGHT_DOCUMENT_DB = 'loomwise-freight-invoice-documents';
const FREIGHT_DOCUMENT_STORE = 'documents';

const SCREENSHOT_INVOICE = {
  invoiceFreightId: 'FREIGHT/INV/10',
  trackingNo: '123456789',
  invoiceRefNo: '1234567',
  invoiceDate: '2026-12-17',
  carrier: 'DHL',
  costType: 'Service Charge',
  invoiceAmount: 500,
  notes: '',
  documentName: 'quote-SPQUOTE0868.pdf',
  documentSizeLabel: '158 KB',
  document: null,
};

const SCREENSHOT_ASSOCIATED_SHIPMENTS = [
  { shipmentId: 'SH306', poNo: 'PO/NO/294', carrier: 'DHL', cartons: 2, amount: 77.5 },
  { shipmentId: 'SH337', poNo: 'PO/NO/309', carrier: 'DHL', cartons: 1, amount: 345 },
  { shipmentId: 'SH340', poNo: 'PO/NO/319', carrier: 'DHL', cartons: 1, amount: 38.75 },
  { shipmentId: 'SH355', poNo: 'PO/NO/328', carrier: 'DHL', cartons: 1, amount: 38.75 },
];

export function loadFreightInvoices() {
  const raw = localStorage.getItem(FREIGHT_INVOICES_STORAGE_KEY);
  if (raw === null) return [{ ...SCREENSHOT_INVOICE }];
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error('Stored freight invoices are not a list.');
  return parsed;
}

export function saveFreightInvoices(rows) {
  const previousSequence = Number(localStorage.getItem(FREIGHT_INVOICE_SEQUENCE_KEY)) || 0;
  const rowSequence = Math.max(0, ...(rows || []).map((row) => {
    const match = String(row.invoiceFreightId || '').match(/^FREIGHT\/INV\/(\d+)$/i);
    return match ? Number(match[1]) : 0;
  }));
  localStorage.setItem(FREIGHT_INVOICE_SEQUENCE_KEY, String(Math.max(previousSequence, rowSequence)));
  localStorage.setItem(FREIGHT_INVOICES_STORAGE_KEY, JSON.stringify(rows));
}

export function getNextFreightInvoiceId(rows) {
  const storedSequence = Number(localStorage.getItem(FREIGHT_INVOICE_SEQUENCE_KEY)) || 0;
  const rowSequence = Math.max(0, ...(rows || []).map((row) => {
    const match = String(row.invoiceFreightId || '').match(/^FREIGHT\/INV\/(\d+)$/i);
    return match ? Number(match[1]) : 0;
  }));
  return `FREIGHT/INV/${Math.max(storedSequence, rowSequence) + 1}`;
}

export function formatMoney(value) {
  if (value === null || value === undefined || value === '') return '—';
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDateMonDDYYYY(iso) {
  if (!iso) return '—';
  const s = String(iso).trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  let d;
  if (m) d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  else d = new Date(s);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

export function formatFileSize(size) {
  const bytes = Number(size);
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.round(bytes / 1024)} KB`;
}

function openDocumentDatabase() {
  if (!globalThis.indexedDB) throw new Error('This browser does not support persistent invoice document storage.');
  return new Promise((resolve, reject) => {
    const request = globalThis.indexedDB.open(FREIGHT_DOCUMENT_DB, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(FREIGHT_DOCUMENT_STORE)) {
        request.result.createObjectStore(FREIGHT_DOCUMENT_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Unable to open invoice document storage.'));
  });
}

export async function storeFreightInvoiceDocument(file) {
  const database = await openDocumentDatabase();
  const storageKey = `freight-invoice/${Date.now()}-${globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2)}`;
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(FREIGHT_DOCUMENT_STORE, 'readwrite');
    transaction.objectStore(FREIGHT_DOCUMENT_STORE).put(file, storageKey);
    transaction.oncomplete = () => {
      database.close();
      resolve({ name: file.name, type: file.type, size: file.size, storageKey });
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error('Unable to save the invoice reference document.'));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error || new Error('Invoice document storage was aborted.'));
    };
  });
}

export async function loadFreightInvoiceDocument(storageKey) {
  if (!storageKey) return null;
  const database = await openDocumentDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(FREIGHT_DOCUMENT_STORE, 'readonly');
    const request = transaction.objectStore(FREIGHT_DOCUMENT_STORE).get(storageKey);
    let document = null;
    request.onsuccess = () => { document = request.result || null; };
    transaction.oncomplete = () => {
      database.close();
      resolve(document);
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || request.error || new Error('Unable to read the invoice reference document.'));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error || new Error('Invoice document read was aborted.'));
    };
  });
}

export async function deleteFreightInvoiceDocument(storageKey) {
  if (!storageKey) return;
  const database = await openDocumentDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(FREIGHT_DOCUMENT_STORE, 'readwrite');
    transaction.objectStore(FREIGHT_DOCUMENT_STORE).delete(storageKey);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error('Unable to remove the previous invoice document.'));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error || new Error('Invoice document removal was aborted.'));
    };
  });
}

export function getFreightInvoiceById(invoiceFreightId, rows = loadFreightInvoices()) {
  return rows.find((row) => row.invoiceFreightId === invoiceFreightId) || null;
}

export function getAssociatedFreightShipments(invoice, shipments) {
  if (invoice?.invoiceFreightId === 'FREIGHT/INV/10') return SCREENSHOT_ASSOCIATED_SHIPMENTS;
  const trackingNo = String(invoice?.trackingNo || '').trim();
  if (!trackingNo) return [];
  return (shipments || [])
    .filter((shipment) => String(shipment.trackingNumber || shipment.details?.trackingNumber || '').trim() === trackingNo)
    .map((shipment) => ({
      shipmentId: shipment.shipmentId || '',
      poNo: shipment.poNo || shipment.orderNo || '',
      carrier: shipment.carrierName || shipment.details?.carrierName || '',
      cartons: shipment.packing?.totalCartons == null || shipment.packing.totalCartons === ''
        ? null
        : Number.isFinite(Number(shipment.packing.totalCartons)) ? Number(shipment.packing.totalCartons) : null,
      amount: null,
    }));
}

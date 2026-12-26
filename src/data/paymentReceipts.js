export const PAYMENT_RECEIPTS_STORAGE_KEY = 'loomwise-payment-receipts';
const PAYMENT_RECEIPT_SEQUENCE_KEY = 'loomwise-payment-receipt-sequence';
const PAYMENT_REFERENCE_DB = 'loomwise-payment-receipt-documents';
const PAYMENT_REFERENCE_STORE = 'documents';

const SCREENSHOT_RECEIPT = {
  paymentId: 'PYMT/2758',
  paymentType: 'ADVANCE',
  distributorName: 'Meghan Lloyd',
  distributorId: 'n3ixrl60xg@ruutukf.com',
  orderNo: 'SPORD721',
  paymentTerms: 'Pre-payment',
  advanceTotal: 28673.85,
  orderTotal: 28673.85,
  amountPaid: 28673.85,
  adjustmentAmount: 0,
  balance: 0,
  paymentSource: 'Stripe - card',
  paymentDate: '2026-12-24',
  paymentAgainst: '',
  invoiceTotal: 0,
  paymentReferenceName: '',
  comments: '',
  status: 'Paid',
};

function maxPaymentSequence(rows) {
  return (rows || []).reduce((max, row) => {
    const match = String(row.paymentId || '').match(/^PYMT\/(\d+)$/i);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
}

function storedPaymentSequence() {
  const value = Number(localStorage.getItem(PAYMENT_RECEIPT_SEQUENCE_KEY));
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

export function loadPaymentReceipts() {
  const raw = localStorage.getItem(PAYMENT_RECEIPTS_STORAGE_KEY);
  if (raw === null) return [{ ...SCREENSHOT_RECEIPT }];
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error('Stored payment receipts are not a list.');
  if (!parsed.some((receipt) => receipt.paymentId === SCREENSHOT_RECEIPT.paymentId)) {
    return [{ ...SCREENSHOT_RECEIPT }, ...parsed];
  }
  return parsed;
}

export function savePaymentReceipts(rows) {
  if (!Array.isArray(rows)) throw new TypeError('Payment receipts must be saved as a list.');
  localStorage.setItem(
    PAYMENT_RECEIPT_SEQUENCE_KEY,
    String(Math.max(storedPaymentSequence(), maxPaymentSequence(rows))),
  );
  localStorage.setItem(PAYMENT_RECEIPTS_STORAGE_KEY, JSON.stringify(rows));
}

export function reserveNextPaymentReceiptId(rows = loadPaymentReceipts()) {
  const next = Math.max(storedPaymentSequence(), maxPaymentSequence(rows)) + 1;
  localStorage.setItem(PAYMENT_RECEIPT_SEQUENCE_KEY, String(next));
  return `PYMT/${next}`;
}

export function getNextPaymentReceiptId(rows = loadPaymentReceipts()) {
  return `PYMT/${Math.max(storedPaymentSequence(), maxPaymentSequence(rows)) + 1}`;
}

export function formatMoney(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatReceiptAmount(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '-';
  return `$${n.toFixed(2)}`;
}

export function formatPaymentDate(value) {
  if (!value) return '-';
  const match = String(value).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return `${match[2]}/${match[3]}/${match[1]}`;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return `${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}/${date.getFullYear()}`;
}

function openPaymentReferenceDatabase() {
  if (!globalThis.indexedDB) throw new Error('This browser does not support persistent payment-reference storage.');
  return new Promise((resolve, reject) => {
    const request = globalThis.indexedDB.open(PAYMENT_REFERENCE_DB, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(PAYMENT_REFERENCE_STORE)) {
        request.result.createObjectStore(PAYMENT_REFERENCE_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Unable to open payment-reference storage.'));
  });
}

export async function storePaymentReference(file) {
  const database = await openPaymentReferenceDatabase();
  const storageKey = `payment-reference/${Date.now()}-${globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2)}`;
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(PAYMENT_REFERENCE_STORE, 'readwrite');
    transaction.objectStore(PAYMENT_REFERENCE_STORE).put(file, storageKey);
    transaction.oncomplete = () => {
      database.close();
      resolve({ name: file.name, type: file.type, size: file.size, storageKey });
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error('Unable to save the payment reference file.'));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error || new Error('Payment reference file storage was aborted.'));
    };
  });
}

export async function deletePaymentReference(storageKey) {
  if (!storageKey) return;
  const database = await openPaymentReferenceDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(PAYMENT_REFERENCE_STORE, 'readwrite');
    transaction.objectStore(PAYMENT_REFERENCE_STORE).delete(storageKey);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error('Unable to remove the payment reference file.'));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error || new Error('Payment reference file removal was aborted.'));
    };
  });
}

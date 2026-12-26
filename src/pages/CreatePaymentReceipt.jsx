import { useMemo, useRef, useState } from 'react';
import Dropdown from '../components/Dropdown';
import MultiSelectDropdown from '../components/MultiSelectDropdown';
import DatePicker from '../components/DatePicker';
import { QUOTE_DISTRIBUTORS } from '../data/quoteOptions';
import { loadOrders } from '../data/orders';
import { loadInvoices } from '../data/invoices';
import {
  deletePaymentReference,
  formatMoney,
  loadPaymentReceipts,
  reserveNextPaymentReceiptId,
  savePaymentReceipts,
  storePaymentReference,
} from '../data/paymentReceipts';
import './CreatePaymentReceipt.css';

const PAYMENT_SOURCES = ['Online Payment', 'Bank Transfer', 'Cheque'];
const MAX_REFERENCE_SIZE = 20 * 1024 * 1024;
const ACCEPTED_REFERENCE_EXTENSIONS = ['.docx', '.pdf', '.png', '.jpg', '.jpeg'];
const ACCEPTED_REFERENCE_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
]);

function toIso(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseAmount(raw) {
  const value = String(raw ?? '').trim().replace(/[$,\s]/g, '');
  if (!value || !/^\d+(\.\d{0,2})?$/.test(value)) return NaN;
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : NaN;
}

function formatAmountInput(raw) {
  const value = String(raw ?? '').replace(/[^0-9.]/g, '');
  const parts = value.split('.');
  if (parts.length === 1) return parts[0];
  return `${parts.shift()}.${parts.join('').slice(0, 2)}`;
}

function moneyFromOrder(order) {
  const values = [
    order?.orderTotal,
    order?.totalAmount,
    order?.total,
    order?.amount,
    order?.details?.orderTotal,
    order?.details?.totalAmount,
  ];
  for (const value of values) {
    if (value == null || String(value).trim() === '') continue;
    const amount = parseAmount(value);
    if (Number.isFinite(amount)) return amount;
  }
  return null;
}

function normalize(value) {
  return String(value || '').trim().toLowerCase();
}

function orderMatchesDistributor(order, distributor) {
  const distributorValues = new Set([
    distributor?.email,
    distributor?.name,
    distributor?.label,
  ].map(normalize).filter(Boolean));
  const savedValues = [
    order?.distributorId,
    order?.distributorEmail,
    order?.distributorName,
    order?.distributor,
    order?.details?.distributorId,
    order?.details?.distributorEmail,
    order?.details?.distributorName,
  ].map(normalize).filter(Boolean);
  return savedValues.some((value) => distributorValues.has(value));
}

function Spinner() {
  return <span className="cpr-spinner" aria-hidden="true" />;
}

export default function CreatePaymentReceipt({ onBack, onSaved }) {
  const fileRef = useRef(null);
  const savingRef = useRef(false);
  const [distributorId, setDistributorId] = useState('');
  const [orderNo, setOrderNo] = useState('');
  const [paymentAgainst, setPaymentAgainst] = useState([]);
  const [amountPaid, setAmountPaid] = useState('');
  const [adjustmentAmount, setAdjustmentAmount] = useState('0.00');
  const [paymentSource, setPaymentSource] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => toIso(new Date()));
  const [paymentReference, setPaymentReference] = useState(null);
  const [comments, setComments] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const orders = useMemo(() => loadOrders(), []);
  const invoices = useMemo(() => loadInvoices(), []);
  const distributorOptions = useMemo(
    () => QUOTE_DISTRIBUTORS.map((distributor) => ({
      value: distributor.email,
      label: distributor.label,
    })),
    [],
  );
  const selectedDistributor = QUOTE_DISTRIBUTORS.find((distributor) => distributor.email === distributorId);
  const distributorOrders = useMemo(
    () => selectedDistributor ? orders.filter((order) => orderMatchesDistributor(order, selectedDistributor)) : [],
    [orders, selectedDistributor],
  );
  const orderOptions = useMemo(() => {
    const seen = new Set();
    return distributorOrders
      .map((order) => String(order.orderId || order.orderNo || '').trim())
      .filter((value) => value && !seen.has(value) && seen.add(value))
      .map((value) => ({ value, label: value }));
  }, [distributorOrders]);
  const selectedOrder = distributorOrders.find((order) => String(order.orderId || order.orderNo || '').trim() === orderNo);
  const orderInvoices = useMemo(
    () => orderNo
      ? invoices.filter((invoice) => String(invoice.orderNo || invoice.orderId || '').trim() === orderNo)
      : [],
    [invoices, orderNo],
  );
  const invoiceOptions = useMemo(() => {
    const seen = new Set();
    return orderInvoices
      .map((invoice) => String(invoice.invoiceNo || invoice.invoiceId || '').trim())
      .filter((value) => value && !seen.has(value) && seen.add(value))
      .map((value) => ({ value, label: value }));
  }, [orderInvoices]);
  const invoiceTotal = useMemo(
    () => orderInvoices
      .filter((invoice) => paymentAgainst.includes(String(invoice.invoiceNo || invoice.invoiceId || '').trim()))
      .reduce((total, invoice) => total + (Number(invoice.totalAmount) || 0), 0),
    [orderInvoices, paymentAgainst],
  );
  const orderTotal = moneyFromOrder(selectedOrder);
  const amountPaidNumber = parseAmount(amountPaid);
  const adjustmentNumber = adjustmentAmount.trim() === '' ? 0 : parseAmount(adjustmentAmount);
  const balance = invoiceTotal
    - (Number.isFinite(amountPaidNumber) ? amountPaidNumber : 0)
    - (Number.isFinite(adjustmentNumber) ? adjustmentNumber : 0);

  const setFieldError = (key, message = '') => {
    setErrors((previous) => ({ ...previous, [key]: message }));
  };

  const onDistributorChange = (value) => {
    setDistributorId(value);
    setOrderNo('');
    setPaymentAgainst([]);
    setErrors((previous) => ({ ...previous, distributorId: '', orderNo: '', paymentAgainst: '' }));
  };

  const onOrderChange = (value) => {
    setOrderNo(value);
    setPaymentAgainst([]);
    setErrors((previous) => ({ ...previous, orderNo: '', paymentAgainst: '' }));
  };

  const onFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const name = String(file.name || '').toLowerCase();
    const acceptedExtension = ACCEPTED_REFERENCE_EXTENSIONS.some((extension) => name.endsWith(extension));
    if (!acceptedExtension && !ACCEPTED_REFERENCE_TYPES.has(file.type)) {
      setPaymentReference(null);
      setFieldError('paymentReference', 'Upload a DOCX, PDF, PNG, JPG, or JPEG file (max size 20 MB).');
      return;
    }
    if (file.size > MAX_REFERENCE_SIZE) {
      setPaymentReference(null);
      setFieldError('paymentReference', 'The payment reference file must be 20 MB or smaller.');
      return;
    }
    setPaymentReference(file);
    setFieldError('paymentReference');
    setSaveError('');
  };

  const validate = () => {
    const next = {};
    if (!distributorId) next.distributorId = 'Distributor Name is required.';
    if (!orderNo) next.orderNo = 'Order No is required.';
    if (paymentAgainst.length === 0) next.paymentAgainst = 'Payment Against is required.';
    if (!amountPaid.trim()) next.amountPaid = 'Amount Paid is required.';
    else if (!Number.isFinite(amountPaidNumber) || amountPaidNumber <= 0) next.amountPaid = 'Enter an amount greater than 0.';
    if (adjustmentAmount.trim() !== '' && (!Number.isFinite(adjustmentNumber) || adjustmentNumber < 0)) {
      next.adjustmentAmount = 'Enter a valid adjustment amount.';
    }
    if (!paymentSource) next.paymentSource = 'Payment Source is required.';
    if (!paymentDate) next.paymentDate = 'Payment Date is required.';
    if (!paymentReference) next.paymentReference = 'Payment Reference is required.';

    setErrors(next);
    const firstInvalidField = Object.keys(next)[0];
    if (firstInvalidField) {
      document.querySelector(`[data-pr-err="${firstInvalidField}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return !firstInvalidField;
  };

  const onCreate = async () => {
    if (savingRef.current || !validate()) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError('');
    let uploadedReference = null;
    try {
      const rows = loadPaymentReceipts();
      const paymentId = reserveNextPaymentReceiptId(rows);
      uploadedReference = await storePaymentReference(paymentReference);
      const record = {
        paymentId,
        paymentType: 'INVOICE',
        orderNo,
        paymentAgainst: paymentAgainst.join(', '),
        orderTotal,
        distributorName: selectedDistributor?.name || '',
        distributorId,
        paymentSource,
        status: 'Paid',
        amountPaid: Number(amountPaidNumber.toFixed(2)),
        adjustmentAmount: Number((Number.isFinite(adjustmentNumber) ? adjustmentNumber : 0).toFixed(2)),
        invoiceTotal: Number(invoiceTotal.toFixed(2)),
        balance: Number(balance.toFixed(2)),
        paymentDate,
        paymentReference: uploadedReference,
        paymentReferenceName: uploadedReference.name,
        comments: comments.trim(),
        createdAt: new Date().toISOString(),
      };
      savePaymentReceipts([record, ...rows]);
      try {
        sessionStorage.setItem('loomwise-payment-receipt-toast', 'created');
      } catch (error) {
        console.error('Unable to queue the payment receipt success message.', error);
      }
      onSaved();
    } catch (error) {
      if (uploadedReference?.storageKey) {
        try {
          await deletePaymentReference(uploadedReference.storageKey);
        } catch (cleanupError) {
          console.error('Unable to clean up an unsaved payment reference file.', cleanupError);
        }
      }
      setSaveError(error?.message || 'Unable to save the payment receipt. Please try again.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="cpr-page">
      <section className="cpr-header-card">
        <div className="cpr-breadcrumb">
          <button type="button" className="cpr-breadcrumb__link" onClick={onBack}>Payment Receipt Details</button>
          <span className="cpr-breadcrumb__sep">›</span>
          <span className="cpr-breadcrumb__current">New Payment Receipt</span>
        </div>
      </section>

      <section className="cpr-form-card">
        <div className="cpr-grid">
          <div className="cpr-field">
            <label className="cpr-label" htmlFor="cpr-payment-type">Payment Type<span className="cpr-req">*</span></label>
            <input id="cpr-payment-type" className="cpr-input cpr-input--readonly" value="Invoice" readOnly />
          </div>
          <div className="cpr-field" data-pr-err="distributorId">
            <label className="cpr-label" htmlFor="cpr-distributor">Distributor Name<span className="cpr-req">*</span></label>
            <Dropdown
              id="cpr-distributor"
              label="Distributor Name"
              options={distributorOptions}
              value={distributorId}
              placeholder="Select Distributor Name"
              onChange={onDistributorChange}
              className="cpr-dd"
              menuClassName="cpr-dropdown-menu"
              closeOnEscape
              searchable
              searchPlaceholder="Search distributor"
            />
            {errors.distributorId && <p className="cpr-error">{errors.distributorId}</p>}
          </div>
          <div className="cpr-field" data-pr-err="orderNo">
            <label className="cpr-label" htmlFor="cpr-order">Order No<span className="cpr-req">*</span></label>
            <Dropdown
              id="cpr-order"
              label="Order No"
              options={orderOptions}
              value={orderNo}
              placeholder="Select Order Number"
              onChange={onOrderChange}
              className="cpr-dd"
              menuClassName="cpr-dropdown-menu"
              closeOnEscape
              searchable
              searchPlaceholder="Search order number"
              disabled={!distributorId}
              emptyMessage="No orders found"
            />
            {errors.orderNo && <p className="cpr-error">{errors.orderNo}</p>}
          </div>
          <div className="cpr-field" data-pr-err="paymentAgainst">
            <label className="cpr-label" htmlFor="cpr-payment-against">Payment Against<span className="cpr-req">*</span></label>
            <MultiSelectDropdown
              id="cpr-payment-against"
              label="Payment Against"
              options={invoiceOptions}
              value={paymentAgainst}
              placeholder="Select Invoice IDs"
              onChange={(value) => {
                setPaymentAgainst(value);
                setFieldError('paymentAgainst');
              }}
              disabled={!orderNo}
              className="cpr-dd cpr-ms"
              menuClassName="cpr-dropdown-menu"
              closeOnEscape
              searchable
              searchPlaceholder="Search invoice IDs"
              emptyMessage="No invoices found"
            />
            {errors.paymentAgainst && <p className="cpr-error">{errors.paymentAgainst}</p>}
          </div>
          <div className="cpr-field">
            <label className="cpr-label" htmlFor="cpr-invoice-total">Invoice Total</label>
            <input id="cpr-invoice-total" className="cpr-input cpr-input--readonly" value={formatMoney(invoiceTotal)} readOnly />
          </div>
          <div className="cpr-field" data-pr-err="amountPaid">
            <label className="cpr-label" htmlFor="cpr-amount-paid">Amount Paid<span className="cpr-req">*</span></label>
            <input
              id="cpr-amount-paid"
              className={`cpr-input${errors.amountPaid ? ' cpr-input--err' : ''}`}
              placeholder="Enter Amount Paid"
              value={amountPaid}
              onChange={(event) => {
                setAmountPaid(formatAmountInput(event.target.value));
                setFieldError('amountPaid');
              }}
              inputMode="decimal"
            />
            {errors.amountPaid && <p className="cpr-error">{errors.amountPaid}</p>}
          </div>
          <div className="cpr-field" data-pr-err="adjustmentAmount">
            <label className="cpr-label" htmlFor="cpr-adjustment-amount">Adjustment Amount</label>
            <input
              id="cpr-adjustment-amount"
              className={`cpr-input${errors.adjustmentAmount ? ' cpr-input--err' : ''}`}
              placeholder="0.00"
              value={adjustmentAmount}
              onChange={(event) => {
                setAdjustmentAmount(formatAmountInput(event.target.value));
                setFieldError('adjustmentAmount');
              }}
              onBlur={() => {
                if (!adjustmentAmount.trim()) {
                  setAdjustmentAmount('0.00');
                  return;
                }
                const amount = parseAmount(adjustmentAmount);
                if (Number.isFinite(amount)) setAdjustmentAmount(amount.toFixed(2));
              }}
              inputMode="decimal"
            />
            {errors.adjustmentAmount && <p className="cpr-error">{errors.adjustmentAmount}</p>}
          </div>
          <div className="cpr-field">
            <label className="cpr-label" htmlFor="cpr-balance">Balance</label>
            <input id="cpr-balance" className="cpr-input cpr-input--readonly" value={formatMoney(balance)} readOnly />
          </div>
          <div className="cpr-field" data-pr-err="paymentSource">
            <label className="cpr-label" htmlFor="cpr-payment-source">Payment Source<span className="cpr-req">*</span></label>
            <Dropdown
              id="cpr-payment-source"
              label="Payment Source"
              options={PAYMENT_SOURCES.map((value) => ({ value, label: value }))}
              value={paymentSource}
              placeholder="Select Payment Source"
              onChange={(value) => {
                setPaymentSource(value);
                setFieldError('paymentSource');
              }}
              className="cpr-dd"
              menuClassName="cpr-dropdown-menu"
              closeOnEscape
              searchable
              searchPlaceholder="Search payment source"
            />
            {errors.paymentSource && <p className="cpr-error">{errors.paymentSource}</p>}
          </div>
          <div className="cpr-field" data-pr-err="paymentDate">
            <label className="cpr-label" htmlFor="cpr-payment-date">Payment Date<span className="cpr-req">*</span></label>
            <DatePicker
              id="cpr-payment-date"
              label="Payment Date"
              value={paymentDate}
              onChange={(value) => {
                setPaymentDate(value);
                setFieldError('paymentDate');
              }}
              className="cpr-dd"
              placeholder="MM/DD/YYYY"
            />
            {errors.paymentDate && <p className="cpr-error">{errors.paymentDate}</p>}
          </div>
          <div className="cpr-field" data-pr-err="paymentReference">
            <label className="cpr-label" htmlFor="cpr-payment-reference">Payment Reference<span className="cpr-req">*</span></label>
            <input
              id="cpr-payment-reference"
              ref={fileRef}
              type="file"
              accept=".docx,.pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="cpr-file-input"
              onChange={onFileChange}
            />
            <label htmlFor="cpr-payment-reference" className={`cpr-filebox${errors.paymentReference ? ' cpr-filebox--err' : ''}`}>
              <span className="cpr-filebox__left">
                <span className="cpr-filebox__icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
                </span>
                <span className={paymentReference ? 'cpr-filebox__name' : 'cpr-filebox__placeholder'}>{paymentReference?.name || 'Choose File'}</span>
              </span>
              <span className="cpr-filebox__upload" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
              </span>
            </label>
            <p className="cpr-hint">Upload 1 accepted DOCX, PDF, PNG, JPG, or JPEG file (max size - 20MB)</p>
            {errors.paymentReference && <p className="cpr-error">{errors.paymentReference}</p>}
          </div>
          <div className="cpr-field cpr-field--comments">
            <label className="cpr-label" htmlFor="cpr-comments">Comments</label>
            <textarea id="cpr-comments" className="cpr-textarea" placeholder="Enter Comments" value={comments} onChange={(event) => setComments(event.target.value)} />
          </div>
        </div>

        {saveError && <p className="cpr-save-error" role="alert">{saveError}</p>}
        <div className="cpr-form-footer">
          <button type="button" className="cpr-create-btn" onClick={onCreate} disabled={saving}>
            {saving ? <><Spinner />Creating...</> : 'Create'}
          </button>
        </div>
      </section>

    </div>
  );
}

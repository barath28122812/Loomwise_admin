import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Dropdown from '../components/Dropdown';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import { DISTRIBUTORS } from '../data/distributors';
import { loadOrders } from '../data/orders';
import { loadInvoices } from '../data/invoices';
import { loadPaymentReceipts, savePaymentReceipts, getNextPaymentReceiptId, formatMoney } from '../data/paymentReceipts';
import './CreatePaymentReceipt.css';

const PAYMENT_SOURCES = ['Online', 'Bank Transfer', 'Cheque', 'Cash'];
const ACCEPTED_EXT = ['.docx', '.pdf', '.png', '.jpg'];
const ACCEPTED_MIME = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
];

function toIso(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function parseAmount(raw) {
  const cleaned = String(raw ?? '').replace(/[^0-9.]/g, '');
  if (!cleaned) return NaN;
  const parts = cleaned.split('.');
  const normalized = parts.length > 1 ? parts[0] + '.' + parts.slice(1).join('') : parts[0];
  const n = Number(normalized);
  return Number.isFinite(n) ? n : NaN;
}
function formatAmountInput(raw) {
  const cleaned = String(raw ?? '').replace(/[^0-9.]/g, '');
  if (!cleaned) return '';
  const parts = cleaned.split('.');
  const intPart = parts[0];
  if (parts.length === 1) return intPart;
  return intPart + '.' + parts.slice(1).join('').slice(0, 2);
}
function normalizeMoneyTyping(raw) {
  const cleaned = String(raw ?? '').replace(/[^0-9.]/g, '');
  if (!cleaned) return '';
  const parts = cleaned.split('.');
  if (parts.length === 1) return parts[0];
  return parts[0] + '.' + parts.slice(1).join('').slice(0, 2);
}

function Chevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function MultiSelectDropdown({ id, label, options, value, placeholder, onChange, disabled, className = '' }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const selected = options.filter((o) => value.includes(o.value));
  const display = selected.length === 0 ? '' : selected.map((o) => o.label).join(', ');

  const updatePosition = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const desiredHeight = Math.min(320, 56 + Math.max(options.length, 1) * 48);
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openAbove = spaceBelow < desiredHeight && spaceAbove > spaceBelow;
    const available = openAbove ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(120, Math.min(320, available));
    setPosition({
      left: rect.left,
      top: openAbove ? Math.max(8, rect.top - maxHeight - 8) : rect.bottom + 8,
      width: rect.width,
      maxHeight,
    });
  };

  useEffect(() => {
    if (!open) return undefined;
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, options.length]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (triggerRef.current?.contains(event.target) || menuRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const toggle = (val) => {
    if (value.includes(val)) onChange(value.filter((v) => v !== val));
    else onChange([...value, val]);
  };

  const menu = open && position && (
    <div
      className="cpr-ms-menu"
      ref={menuRef}
      role="listbox"
      aria-label={label}
      aria-multiselectable="true"
      style={{ left: `${position.left}px`, top: `${position.top}px`, width: `${position.width}px`, maxHeight: `${position.maxHeight}px` }}
    >
      <div className="cpr-ms-menu__options">
        {options.length === 0 && <div className="cpr-ms-menu__empty">No invoices found</div>}
        {options.map((option) => {
          const checked = value.includes(option.value);
          return (
            <button
              type="button"
              key={option.value}
              role="option"
              aria-selected={checked}
              className={`cpr-ms-menu__option${checked ? ' cpr-ms-menu__option--selected' : ''}`}
              onClick={() => toggle(option.value)}
            >
              <span className={`cpr-ms-menu__check${checked ? ' cpr-ms-menu__check--on' : ''}`} aria-hidden="true">
                {checked && (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                )}
              </span>
              <span className="cpr-ms-menu__label">{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className={`lw-dropdown ${className}`}>
      <button
        type="button"
        id={id}
        ref={triggerRef}
        className={`lw-dropdown__trigger cpr-ms-trigger${open ? ' lw-dropdown__trigger--open' : ''}${disabled ? ' cpr-ms-trigger--disabled' : ''}`}
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => { if (!disabled) setOpen((p) => !p); }}
      >
        <span className={!display ? 'lw-dropdown__placeholder' : 'cpr-ms-trigger__value'} title={display || placeholder}>
          {display || placeholder}
        </span>
        <span className="lw-dropdown__chevron"><Chevron /></span>
      </button>
      {typeof document !== 'undefined' && menu ? createPortal(menu, document.body) : null}
    </div>
  );
}

export default function CreatePaymentReceipt({ onBack, onSaved }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const fileRef = useRef(null);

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

  const orders = useMemo(() => loadOrders(), []);
  const invoices = useMemo(() => loadInvoices(), []);

  const distributorOptions = useMemo(
    () => DISTRIBUTORS.map((d) => ({ value: d.id, label: d.label || `${d.name} (${d.id})`, name: d.name })),
    []
  );
  const selectedDistributor = DISTRIBUTORS.find((d) => d.id === distributorId);

  const distributorOrders = useMemo(() => {
    if (!distributorId) return [];
    const name = String(selectedDistributor?.name || '').toLowerCase();
    const id = String(distributorId).toLowerCase();
    const label = String(selectedDistributor?.label || '').toLowerCase();
    const filtered = orders.filter((o) => {
      const od = String(o.distributor || '').toLowerCase().trim();
      if (!od) return false;
      return od === name || od === id || od === label || (name && (od.includes(name) || name.includes(od))) || od === String(selectedDistributor?.label || '').toLowerCase();
    });
    return filtered.length > 0 ? filtered : orders;
  }, [orders, distributorId, selectedDistributor]);

  const orderOptions = useMemo(() => {
    const seen = new Set();
    return distributorOrders
      .map((o) => String(o.orderId || o.orderNo || '').trim())
      .filter((v) => v && !seen.has(v) && seen.add(v))
      .map((v) => ({ value: v, label: v }));
  }, [distributorOrders]);

  const orderInvoices = useMemo(() => {
    if (!orderNo) return [];
    return invoices.filter((inv) => String(inv.orderNo || inv.orderId || '').trim() === String(orderNo).trim());
  }, [invoices, orderNo]);

  const invoiceOptions = useMemo(() => {
    const seen = new Set();
    return orderInvoices
      .map((inv) => String(inv.invoiceNo || inv.invoiceId || '').trim())
      .filter((v) => v && !seen.has(v) && seen.add(v))
      .map((v) => ({ value: v, label: v }));
  }, [orderInvoices]);

  const invoiceTotal = useMemo(() => {
    return orderInvoices
      .filter((inv) => paymentAgainst.includes(String(inv.invoiceNo || inv.invoiceId || '').trim()))
      .reduce((sum, inv) => sum + (Number(inv.totalAmount) || 0), 0);
  }, [orderInvoices, paymentAgainst]);

  const amountPaidNum = parseAmount(amountPaid);
  const adjustmentNum = parseAmount(adjustmentAmount);
  const balance = (Number.isFinite(invoiceTotal) ? invoiceTotal : 0) - (Number.isFinite(amountPaidNum) ? amountPaidNum : 0) - (Number.isFinite(adjustmentNum) ? adjustmentNum : 0);

  useEffect(() => {
    // keep balance in sync by render; no-op
  }, [invoiceTotal, amountPaid, adjustmentAmount]);

  const setFieldError = (key, msg) => setErrors((p) => ({ ...p, [key]: msg }));

  const onDistributorChange = (v) => {
    setDistributorId(v);
    setOrderNo('');
    setPaymentAgainst([]);
    setErrors((p) => ({ ...p, distributorId: '', orderNo: '', paymentAgainst: '' }));
  };

  const onOrderChange = (v) => {
    setOrderNo(v);
    setPaymentAgainst([]);
    setErrors((p) => ({ ...p, orderNo: '', paymentAgainst: '' }));
  };

  const onPaymentAgainstChange = (vals) => {
    setPaymentAgainst(vals);
    setFieldError('paymentAgainst', '');
  };

  const onFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const name = String(file.name || '').toLowerCase();
    const extOk = ACCEPTED_EXT.some((ext) => name.endsWith(ext));
    const mimeOk = ACCEPTED_MIME.includes(file.type);
    if (!extOk && !mimeOk) {
      setFieldError('paymentReference', 'Upload 1 Accepted file format - docx, pdf, png, jpg (max size - 20MB)');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setFieldError('paymentReference', 'Upload 1 Accepted file format - docx, pdf, png, jpg (max size - 20MB)');
      return;
    }
    setPaymentReference(file);
    setFieldError('paymentReference', '');
  };

  const validate = () => {
    const next = {};
    if (!distributorId) next.distributorId = 'Distributor Name is required.';
    if (!orderNo) next.orderNo = 'Order No is required.';
    if (!paymentAgainst || paymentAgainst.length === 0) next.paymentAgainst = 'Payment Against is required.';
    if (!amountPaid.trim()) next.amountPaid = 'Amount Paid is required.';
    else if (!Number.isFinite(amountPaidNum) || amountPaidNum < 0) next.amountPaid = 'Enter a valid amount.';
    if (adjustmentAmount.trim() !== '' && (!Number.isFinite(adjustmentNum) || adjustmentNum < 0)) next.adjustmentAmount = 'Enter a valid amount.';
    if (!paymentSource) next.paymentSource = 'Payment Source is required.';
    if (!paymentDate) next.paymentDate = 'Payment Date is required.';
    if (!paymentReference) next.paymentReference = 'Payment Reference is required.';
    setErrors(next);
    const keys = Object.keys(next);
    if (keys.length > 0) {
      const el = document.querySelector('[data-pr-err="' + keys[0] + '"]');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return keys.length === 0;
  };

  const onCreate = () => {
    if (!validate()) return;
    const rows = loadPaymentReceipts();
    const paymentId = getNextPaymentReceiptId(rows);
    const record = {
      paymentId,
      paymentType: 'INVOICE',
      orderNo,
      paymentAgainst: paymentAgainst.join(', '),
      orderTotal: Number.isFinite(invoiceTotal) ? invoiceTotal : 0,
      distributorName: selectedDistributor?.name || selectedDistributor?.label || distributorId,
      distributorId,
      paymentSource,
      status: 'Paid',
      amountPaid: Number.isFinite(amountPaidNum) ? amountPaidNum : 0,
      adjustmentAmount: Number.isFinite(adjustmentNum) ? adjustmentNum : 0,
      balance: Number.isFinite(balance) ? balance : 0,
      paymentDate,
      paymentReferenceName: paymentReference?.name || '',
      comments: comments.trim(),
      createdAt: new Date().toISOString(),
    };
    savePaymentReceipts([record, ...rows]);
    try { sessionStorage.setItem('loomwise-payment-receipt-toast', 'created'); } catch { /* ignore */ }
    onSaved();
  };

  return (
    <div className="cpr-page">
      <section className="cpr-header-card">
        <div className="cpr-breadcrumb">
          <button type="button" className="cpr-breadcrumb__link" onClick={onBack}>Payment Receipt Details</button>
          <span className="cpr-breadcrumb__sep">&gt;</span>
          <span className="cpr-breadcrumb__current">New Payment Receipt</span>
        </div>
      </section>

      <section className="cpr-form-card">
        <div className="cpr-grid">
          <div className="cpr-field">
            <label className="cpr-label">Payment Type<span className="cpr-req">*</span></label>
            <input className="cpr-input cpr-input--readonly" value="Invoice" readOnly />
          </div>
          <div className="cpr-field" data-pr-err="distributorId">
            <label className="cpr-label">Distributor Name<span className="cpr-req">*</span></label>
            <Dropdown
              id="cpr-distributor"
              label="Distributor Name"
              options={distributorOptions}
              value={distributorId}
              placeholder="Select Distributor Name"
              onChange={onDistributorChange}
              className="cpr-dd"
              searchable={true}
              searchPlaceholder="Search distributor"
            />
            {errors.distributorId && <p className="cpr-error">{errors.distributorId}</p>}
          </div>
          <div className="cpr-field" data-pr-err="orderNo">
            <label className="cpr-label">Order No<span className="cpr-req">*</span></label>
            <div className={!distributorId ? 'cpr-disabled-wrap' : ''}>
              <Dropdown
                id="cpr-order"
                label="Order No"
                options={orderOptions}
                value={orderNo}
                placeholder="Select Order Number"
                onChange={onOrderChange}
                className="cpr-dd"
                disabled={!distributorId}
              />
            </div>
            {errors.orderNo && <p className="cpr-error">{errors.orderNo}</p>}
          </div>

          <div className="cpr-field" data-pr-err="paymentAgainst">
            <label className="cpr-label">Payment Against<span className="cpr-req">*</span></label>
            <div className={!orderNo ? 'cpr-disabled-wrap' : ''}>
              <MultiSelectDropdown
                id="cpr-payment-against"
                label="Payment Against"
                options={invoiceOptions}
                value={paymentAgainst}
                placeholder="Select Invoice IDs"
                onChange={onPaymentAgainstChange}
                disabled={!orderNo}
                className="cpr-dd"
              />
            </div>
            {errors.paymentAgainst && <p className="cpr-error">{errors.paymentAgainst}</p>}
          </div>
          <div className="cpr-field">
            <label className="cpr-label">Invoice Total</label>
            <input className="cpr-input cpr-input--readonly" value={formatMoney(invoiceTotal)} readOnly />
          </div>
          <div className="cpr-field" data-pr-err="amountPaid">
            <label className="cpr-label">Amount Paid<span className="cpr-req">*</span></label>
            <input
              className={`cpr-input${errors.amountPaid ? ' cpr-input--err' : ''}`}
              placeholder="Enter Amount Paid"
              value={amountPaid}
              onChange={(e) => { setAmountPaid(formatAmountInput(e.target.value)); setFieldError('amountPaid', ''); }}
              inputMode="decimal"
            />
            {errors.amountPaid && <p className="cpr-error">{errors.amountPaid}</p>}
          </div>

          <div className="cpr-field" data-pr-err="adjustmentAmount">
            <label className="cpr-label">Adjustment Amount</label>
            <input
              className={`cpr-input${errors.adjustmentAmount ? ' cpr-input--err' : ''}`}
              placeholder="0.00"
              value={adjustmentAmount}
              onChange={(e) => { setAdjustmentAmount(normalizeMoneyTyping(e.target.value)); setFieldError('adjustmentAmount', ''); }}
              onBlur={() => {
                if (adjustmentAmount.trim() === '') { setAdjustmentAmount('0.00'); return; }
                const n = parseAmount(adjustmentAmount);
                if (Number.isFinite(n)) setAdjustmentAmount(n.toFixed(2));
              }}
              inputMode="decimal"
            />
            {errors.adjustmentAmount && <p className="cpr-error">{errors.adjustmentAmount}</p>}
          </div>
          <div className="cpr-field">
            <label className="cpr-label">Balance</label>
            <input className="cpr-input cpr-input--readonly" value={formatMoney(Number.isFinite(balance) ? balance : 0)} readOnly />
          </div>
          <div className="cpr-field" data-pr-err="paymentSource">
            <label className="cpr-label">Payment Source<span className="cpr-req">*</span></label>
            <Dropdown
              id="cpr-payment-source"
              label="Payment Source"
              options={PAYMENT_SOURCES.map((v) => ({ value: v, label: v }))}
              value={paymentSource}
              placeholder="Select Payment Source"
              onChange={(v) => { setPaymentSource(v); setFieldError('paymentSource', ''); }}
              className="cpr-dd"
            />
            {errors.paymentSource && <p className="cpr-error">{errors.paymentSource}</p>}
          </div>

          <div className="cpr-field" data-pr-err="paymentDate">
            <label className="cpr-label">Payment Date<span className="cpr-req">*</span></label>
            <DatePicker
              id="cpr-payment-date"
              label="Payment Date"
              value={paymentDate}
              onChange={(v) => { setPaymentDate(v); setFieldError('paymentDate', ''); }}
              className="cpr-dd"
              placeholder="DD-MM-YYYY"
            />
            {errors.paymentDate && <p className="cpr-error">{errors.paymentDate}</p>}
          </div>
          <div className="cpr-field" data-pr-err="paymentReference">
            <label className="cpr-label">Payment Reference<span className="cpr-req">*</span></label>
            <input ref={fileRef} type="file" accept=".docx,.pdf,.png,.jpg,application/pdf,image/png,image/jpeg,application/vnd.openxmlformats-officedocument.wordprocessingml.document" style={{ display: 'none' }} onChange={onFileChange} />
            <div
              className={`cpr-filebox${errors.paymentReference ? ' cpr-filebox--err' : ''}`}
              onClick={() => fileRef.current?.click()}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileRef.current?.click(); } }}
              role="button"
              tabIndex={0}
            >
              <span className="cpr-filebox__left">
                <span className="cpr-filebox__icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                </span>
                <span className={paymentReference ? 'cpr-filebox__name' : 'cpr-filebox__placeholder'}>{paymentReference ? paymentReference.name : 'Choose File'}</span>
              </span>
              <span className="cpr-filebox__upload" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              </span>
            </div>
            <p className="cpr-hint">Upload 1 Accepted file format - docx, pdf, png, jpg (max size - 20MB)</p>
            {errors.paymentReference && <p className="cpr-error">{errors.paymentReference}</p>}
          </div>
          <div className="cpr-field cpr-field--comments">
            <label className="cpr-label">Comments</label>
            <textarea className="cpr-textarea" placeholder="Enter Comments" value={comments} onChange={(e) => setComments(e.target.value)} />
          </div>
        </div>

        <div className="cpr-form-footer">
          <button type="button" className="cpr-create-btn" onClick={onCreate}>Create</button>
        </div>
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

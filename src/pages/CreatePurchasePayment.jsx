import { useEffect, useMemo, useRef, useState } from 'react';
import Dropdown from '../components/Dropdown';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import { VENDOR_DROPDOWN_OPTIONS, getVendorById } from '../data/vendorOptions';
import { loadCommercialInvoices } from '../data/commercialInvoices';
import { loadPurchaseOrders } from '../data/purchaseOrders';
import { loadPurchasePayments, savePurchasePayments, getNextPurchasePaymentNo, formatMoney } from '../data/purchasePayments';
import './CreatePurchasePayment.css';

const PAYMENT_TYPES = ['Cash On Delivery', 'Card Payment'];
const ADJUSTMENT_TYPES = ['Discount', 'Write-off', 'Short Payment'];
const ACCEPTED = ['application/pdf', 'image/jpeg', 'image/jpg'];

function toIso(d) { const y=d.getFullYear(); const m=String(d.getMonth()+1).padStart(2,'0'); const day=String(d.getDate()).padStart(2,'0'); return `${y}-${m}-${day}`; }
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

export default function CreatePurchasePayment({ onBack, onSaved }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const fileRef = useRef(null);
  const savingRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [invoices, setInvoices] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);

  const [paymentNo] = useState(() => getNextPurchasePaymentNo(loadPurchasePayments()));
  const [vendorId, setVendorId] = useState('');
  const [invoiceId, setInvoiceId] = useState('');
  const [invoiceRef, setInvoiceRef] = useState('');
  const [invoiceAmount, setInvoiceAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => toIso(new Date()));
  const [paymentType, setPaymentType] = useState('');
  const [referenceTags, setReferenceTags] = useState([]);
  const [referenceInput, setReferenceInput] = useState('');
  const [paymentFile, setPaymentFile] = useState(null);
  const [amountReceived, setAmountReceived] = useState('');
  const [adjustmentType, setAdjustmentType] = useState('');
  const [adjustmentAmount, setAdjustmentAmount] = useState('');
  const [comments, setComments] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => { setInvoices(loadCommercialInvoices()); }, []);
  useEffect(() => { setPurchaseOrders(loadPurchaseOrders()); }, []);

  const vendorOptions = useMemo(() => VENDOR_DROPDOWN_OPTIONS, []);
  const selectedVendor = useMemo(() => getVendorById(vendorId), [vendorId]);

  const vendorInvoices = useMemo(() => {
    if (!vendorId) return [];
    const vName = String(selectedVendor?.name || '').toLowerCase();
    const vid = String(vendorId).toLowerCase();
    const matches = (inv) => {
      const invVendorId = String(inv.vendorId || inv.vendorID || '').toLowerCase();
      const invVendorName = String(inv.vendor || inv.vendorName || '').toLowerCase();
      if (invVendorId) return invVendorId === vid;
      if (invVendorName) return invVendorName === vName;
      return false;
    };
    const filtered = invoices.filter(matches);
    if (filtered.length > 0) return filtered;
    // Fallback: keep form usable when commercial invoices are not available.
    const poMatches = purchaseOrders.filter((po) => {
      const poVendorId = String(po.details?.vendorId || po.vendorId || '').toLowerCase();
      const poVendorName = String(po.vendor || '').toLowerCase();
      if (poVendorId) return poVendorId === vid;
      if (poVendorName) return poVendorName === vName;
      return false;
    });
    const poSource = poMatches.length > 0 ? poMatches : purchaseOrders;
    return poSource.map((po) => ({
      invoiceId: po.poNumber,
      poId: po.poNumber,
      poNumber: po.poNumber,
      invoiceReferenceNumber: po.details?.referenceNumber || po.referenceNumber || '',
      total: po.total ?? po.invoiceAmount ?? po.amount ?? '',
      clientName: po.clientName || selectedVendor?.name || '',
      vendor: po.vendor || selectedVendor?.name || '',
      vendorId: po.details?.vendorId || po.vendorId || vendorId,
    }));
  }, [invoices, vendorId, selectedVendor, purchaseOrders]);

  const invoiceOptions = useMemo(() => vendorInvoices.map((inv) => ({
    value: String(inv.invoiceId || inv.poId || inv.id || ''),
    label: String(inv.invoiceId || inv.poId || inv.id || ''),
  })).filter((o) => o.value), [vendorInvoices]);

  const invoiceAmountNum = parseAmount(invoiceAmount);
  const amountReceivedNum = parseAmount(amountReceived);
  const receivedLess = Number.isFinite(invoiceAmountNum) && invoiceAmountNum > 0 && Number.isFinite(amountReceivedNum) && amountReceivedNum < invoiceAmountNum;

  useEffect(() => {
    if (!receivedLess) {
      setAdjustmentType('');
      setAdjustmentAmount('');
      return;
    }
    const diff = invoiceAmountNum - amountReceivedNum;
    setAdjustmentAmount(Number.isFinite(diff) && diff >= 0 ? diff.toFixed(2) : '');
  }, [receivedLess, invoiceAmountNum, amountReceivedNum]);

  const setFieldError = (key, msg) => setErrors((p) => ({ ...p, [key]: msg }));

  const onVendorChange = (v) => {
    setVendorId(v);
    setInvoiceId(''); setInvoiceRef(''); setInvoiceAmount('');
    setAmountReceived(''); setAdjustmentType(''); setAdjustmentAmount('');
    setErrors((p) => ({ ...p, vendorId: '', invoiceId: '', amountReceived: '' }));
  };

  const onInvoiceChange = (id) => {
    setInvoiceId(id);
    const inv = vendorInvoices.find((x) => String(x.invoiceId || x.poId || x.id || '') === id);
    setInvoiceRef(inv?.invoiceReferenceNumber || inv?.referenceNumber || inv?.invoiceRef || '');
    const amt = inv?.total ?? inv?.invoiceAmount ?? inv?.amount ?? '';
    setInvoiceAmount(amt === '' || amt === null || amt === undefined ? '' : String(amt));
    setAmountReceived(''); setAdjustmentType(''); setAdjustmentAmount('');
    setErrors((p) => ({ ...p, invoiceId: '', amountReceived: '' }));
  };
  const addReferenceTags = (raw) => {
    const parts = String(raw || '').split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
    if (parts.length === 0) return;
    setReferenceTags((prev) => {
      const next = [...prev];
      for (const p of parts) { if (!next.includes(p)) next.push(p); }
      return next;
    });
    setReferenceInput('');
    setFieldError('referenceTags', '');
  };

  const onReferenceKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addReferenceTags(referenceInput);
    } else if (e.key === 'Backspace' && !referenceInput && referenceTags.length > 0) {
      setReferenceTags((prev) => prev.slice(0, -1));
    }
  };

  const removeTag = (tag) => setReferenceTags((prev) => prev.filter((t) => t !== tag));

  const onFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const name = file.name.toLowerCase();
    const okType = ACCEPTED.includes(file.type) || name.endsWith('.pdf') || name.endsWith('.jpg') || name.endsWith('.jpeg');
    if (!okType) { setFieldError('paymentFile', 'Accepted file format - pdf, JPG (max size - 2MB)'); return; }
    if (file.size > 2 * 1024 * 1024) { setFieldError('paymentFile', 'Accepted file format - pdf, JPG (max size - 2MB)'); return; }
    setPaymentFile(file);
    setFieldError('paymentFile', '');
  };

  const onAmountReceivedChange = (val) => {
    const cleaned = formatAmountInput(val);
    setAmountReceived(cleaned);
    setErrors((p) => ({ ...p, amountReceived: '', adjustmentType: '' }));
  };

  const validate = () => {
    const next = {};
    if (!vendorId) next.vendorId = 'Vendor is required.';
    if (!invoiceId) next.invoiceId = 'Invoice id is required.';
    if (!paymentDate) next.paymentDate = 'Payment Date is required.';
    if (!paymentType) next.paymentType = 'Payment Type is required.';
    const pendingRef = referenceInput.trim();
    const finalTags = pendingRef ? Array.from(new Set([...referenceTags, pendingRef])) : referenceTags;
    if (finalTags.length === 0) next.referenceTags = 'Reference Number is required.';
    if (!paymentFile) next.paymentFile = 'Payment References is required.';
    if (!amountReceived.trim()) next.amountReceived = 'Amount received is required.';
    else if (!Number.isFinite(amountReceivedNum) || amountReceivedNum <= 0) next.amountReceived = 'Amount received must be greater than 0.';
    else if (Number.isFinite(invoiceAmountNum) && invoiceAmountNum > 0 && amountReceivedNum > invoiceAmountNum) next.amountReceived = 'Amount received cannot be more than Invoice amount.';
    // Adjustment Type/Amount/Comments are optional and must not block Create.
    setErrors(next);
    if (pendingRef && !next.referenceTags) { setReferenceTags(finalTags); setReferenceInput(''); }
    const keys = Object.keys(next);
    if (keys.length > 0) {
      const el = document.querySelector('[data-err="' + keys[0] + '"]');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return { ok: keys.length === 0, finalTags };
  };

  const onCreate = async () => {
    if (savingRef.current) return;
    const { ok, finalTags } = validate();
    if (!ok) return;
    savingRef.current = true;
    setSaving(true);
    setSubmitError('');
    try {
      const rows = loadPurchasePayments();
      const inv = vendorInvoices.find((x) => String(x.invoiceId || x.poId || x.id || '') === invoiceId);
      const invAmt = Number.isFinite(invoiceAmountNum) ? invoiceAmountNum : 0;
      const recv = Number.isFinite(amountReceivedNum) ? amountReceivedNum : 0;
      const status = invAmt > 0 && recv >= invAmt ? 'Paid' : 'Confirmed';
      const resolvedPaymentNo = getNextPurchasePaymentNo(rows);
      const record = {
        paymentNo: resolvedPaymentNo,
        poNumber: inv?.poId || inv?.poNumber || inv?.salesOrderNo || '',
        clientName: selectedVendor?.name || '',
        invoiceAmount: invAmt,
        amountReceived: recv,
        paymentDate,
        status,
        details: {
          vendorId,
          vendorName: selectedVendor?.name || '',
          invoiceId,
          invoiceRef,
          paymentType,
          referenceNumbers: finalTags,
          paymentReferenceFileName: paymentFile?.name || '',
          adjustmentType: receivedLess ? adjustmentType : '',
          adjustmentAmount: receivedLess ? (Number.isFinite(invoiceAmountNum - amountReceivedNum) ? Number((invoiceAmountNum - amountReceivedNum).toFixed(2)) : 0) : '',
          comments,
        },
      };
      savePurchasePayments([record, ...rows]);
      try { sessionStorage.setItem('loomwise-purchase-payment-toast', 'created'); } catch { /* ignore */ }
      onSaved();
    } catch (error) {
      const message = error?.message || 'Unable to save the payment. Please try again.';
      setSubmitError(message);
      showToast({ type: 'error', message });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };
  return (
    <div className="cpp-page">
      <section className="cpp-header-card">
        <div className="cpp-breadcrumb">
          <button type="button" className="cpp-breadcrumb__link" onClick={onBack}>Purchase Payment</button>
          <span className="cpp-breadcrumb__sep">&gt;</span>
          <span className="cpp-breadcrumb__current">New Purchase Payment</span>
        </div>
      </section>

      <section className="cpp-form-card">
        <h2 className="cpp-section-title">Payment Details</h2>
        <div className="cpp-grid">
          <div className="cpp-field">
            <label className="cpp-label">Purchase Payment No<span className="cpp-req">*</span></label>
            <input className="cpp-input cpp-input--readonly" value={paymentNo} readOnly />
          </div>
          <div className="cpp-field" data-err="vendorId">
            <label className="cpp-label">Vendor<span className="cpp-req">*</span></label>
            <Dropdown id="cpp-vendor" label="Vendor" options={vendorOptions} value={vendorId} placeholder="Select Vendor" onChange={onVendorChange} className={`cpp-dd${errors.vendorId ? ' cpp-dd--err' : ''}`} searchable searchPlaceholder="Search Vendor" />
            {errors.vendorId && <p className="cpp-error">{errors.vendorId}</p>}
          </div>
          <div className="cpp-field" data-err="invoiceId">
            <label className="cpp-label">Invoice id<span className="cpp-req">*</span></label>
            <div className={!vendorId ? 'cpp-disabled-wrap' : ''}>
              <Dropdown id="cpp-invoice" label="Invoice id" options={invoiceOptions} value={invoiceId} placeholder={vendorId ? 'Select Invoice' : 'Select Vendor first'} onChange={onInvoiceChange} className={`cpp-dd${errors.invoiceId ? ' cpp-dd--err' : ''}`} disabled={!vendorId} searchable searchPlaceholder="Search Invoice" />
            </div>
            {errors.invoiceId && <p className="cpp-error">{errors.invoiceId}</p>}
          </div>

          <div className="cpp-field">
            <label className="cpp-label">Invoice Reference number</label>
            <input className="cpp-input cpp-input--readonly" placeholder="Invoice Reference number" value={invoiceRef} readOnly />
          </div>
          <div className="cpp-field">
            <label className="cpp-label">Invoice amount</label>
            <input className="cpp-input cpp-input--readonly" placeholder="Invoice amount" value={invoiceAmount !== '' ? formatMoney(invoiceAmount) : ''} readOnly />
          </div>
          <div className="cpp-field" data-err="paymentDate">
            <label className="cpp-label">Payment Date<span className="cpp-req">*</span></label>
            <DatePicker id="cpp-payment-date" label="Payment Date" value={paymentDate} onChange={(v) => { setPaymentDate(v); setFieldError('paymentDate', ''); }} className="cpp-dd" />
            {errors.paymentDate && <p className="cpp-error">{errors.paymentDate}</p>}
          </div>

          <div className="cpp-field" data-err="paymentType">
            <label className="cpp-label">Payment Type<span className="cpp-req">*</span></label>
            <Dropdown id="cpp-payment-type" label="Payment Type" options={PAYMENT_TYPES.map((v)=>({value:v,label:v}))} value={paymentType} placeholder="Select Payment Type" onChange={(v)=>{setPaymentType(v); setFieldError('paymentType','');}} className={`cpp-dd${errors.paymentType ? ' cpp-dd--err' : ''}`} />
            {errors.paymentType && <p className="cpp-error">{errors.paymentType}</p>}
          </div>
          <div className="cpp-field" data-err="referenceTags">
            <label className="cpp-label">Reference Number<span className="cpp-req">*</span></label>
            <div className={`cpp-tagbox${errors.referenceTags ? ' cpp-tagbox--err' : ''}`} onClick={() => document.getElementById('cpp-ref-input')?.focus()}>
              {referenceTags.map((tag) => (
                <span key={tag} className="cpp-tag">
                  <span className="cpp-tag__text">{tag}</span>
                  <button type="button" className="cpp-tag__remove" aria-label={`Remove ${tag}`} onClick={(e) => { e.stopPropagation(); removeTag(tag); }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </span>
              ))}
              <input
                id="cpp-ref-input"
                className="cpp-tagbox__input"
                placeholder={referenceTags.length === 0 ? 'Enter Reference Number and press Enter or comma' : ''}
                value={referenceInput}
                onChange={(e) => setReferenceInput(e.target.value)}
                onKeyDown={onReferenceKeyDown}
                onBlur={() => { if (referenceInput.trim()) addReferenceTags(referenceInput); }}
              />
            </div>
            {errors.referenceTags && <p className="cpp-error">{errors.referenceTags}</p>}
          </div>
          <div className="cpp-field" data-err="paymentFile">
            <label className="cpp-label">Payment References<span className="cpp-req">*</span></label>
            <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,application/pdf,image/jpeg" style={{ display: 'none' }} onChange={onFileChange} />
            <div className={`cpp-filebox${errors.paymentFile ? ' cpp-filebox--err' : ''}`} onClick={() => fileRef.current?.click()} onKeyDown={(e)=>{ if(e.key==='Enter'||e.key===' ') { e.preventDefault(); fileRef.current?.click(); } }} role="button" tabIndex={0}>
              <span className="cpp-filebox__left">
                <span className="cpp-filebox__icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                </span>
                <span className={paymentFile ? 'cpp-filebox__name' : 'cpp-filebox__placeholder'}>{paymentFile ? paymentFile.name : 'Choose File'}</span>
              </span>
              <span className="cpp-filebox__upload" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              </span>
            </div>
            <p className="cpp-hint">Accepted file format - pdf, JPG (max size - 2MB)</p>
            {errors.paymentFile && <p className="cpp-error">{errors.paymentFile}</p>}
          </div>

          <div className="cpp-field" data-err="amountReceived">
            <label className="cpp-label">Amount received<span className="cpp-req">*</span></label>
            <div className={`cpp-money${errors.amountReceived ? ' cpp-money--err' : ''}`}>
              <span className="cpp-money__prefix">$</span>
              <input className="cpp-money__input" placeholder="Enter Amount received" value={amountReceived} onChange={(e) => onAmountReceivedChange(e.target.value)} inputMode="decimal" />
            </div>
            {errors.amountReceived && <p className="cpp-error">{errors.amountReceived}</p>}
          </div>
          <div className="cpp-field" data-err="adjustmentType">
            <label className="cpp-label">Adjustment Type</label>
            <div className={!receivedLess ? 'cpp-disabled-wrap' : ''}>
              <Dropdown id="cpp-adj-type" label="Adjustment Type" options={ADJUSTMENT_TYPES.map((v)=>({value:v,label:v}))} value={adjustmentType} placeholder="Select Adjustment Type" onChange={(v)=>{setAdjustmentType(v); setFieldError('adjustmentType','');}} className="cpp-dd" disabled={!receivedLess} />
            </div>
            {errors.adjustmentType && <p className="cpp-error">{errors.adjustmentType}</p>}
          </div>
          <div className="cpp-field">
            <label className="cpp-label">Adjustment Amount</label>
            <input className="cpp-input cpp-input--readonly" placeholder="Adjustment Amount" value={adjustmentAmount !== '' ? formatMoney(adjustmentAmount) : ''} readOnly />
          </div>

          <div className="cpp-field cpp-field--comments">
            <label className="cpp-label">Comments</label>
            <textarea className="cpp-textarea" placeholder="Enter comments" value={comments} onChange={(e)=>setComments(e.target.value)} />
          </div>
        </div>

        <div className="cpp-form-footer">
          {submitError && <p className="cpp-error cpp-submit-error" role="alert">{submitError}</p>}
          <button type="button" className="cpp-create-btn" onClick={onCreate} disabled={saving} aria-busy={saving}>
            {saving ? <><span className="cpp-spinner" aria-hidden="true" />Creating...</> : 'Create'}
          </button>
        </div>
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

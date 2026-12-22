import { useMemo, useRef, useState } from 'react';
import Dropdown from '../components/Dropdown';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import { loadShipments, formatDateMDY } from '../data/shipments';
import { loadFreightInvoices, saveFreightInvoices, getNextFreightInvoiceId } from '../data/freightInvoices';
import './CreateFreightInvoice.css';

const CARRIERS = ['DHL', 'FedEx', 'UPS', 'Royal Mail', 'DPD', 'Other'];
const COST_TYPES = ['Customs charge', 'Freight charges', 'Service Charge'];

function parseAmount(raw) {
  const cleaned = String(raw ?? '').replace(/[^0-9.]/g, '');
  if (!cleaned) return '';
  const parts = cleaned.split('.');
  const intPart = parts[0];
  if (parts.length === 1) return intPart;
  return intPart + '.' + parts.slice(1).join('').slice(0, 2);
}

export default function CreateFreightInvoice({ onBack, onSaved }) {
  const { toast, hideToast } = useToast(2800);
  const fileRef = useRef(null);
  const [shipments] = useState(() => loadShipments());

  const [invoiceFreightId] = useState(() => getNextFreightInvoiceId(loadFreightInvoices()));
  const [trackingNo, setTrackingNo] = useState('');
  const [invoiceRefNo, setInvoiceRefNo] = useState('');
  const [invoiceDate, setInvoiceDate] = useState('');
  const [carrier, setCarrier] = useState('');
  const [costType, setCostType] = useState('');
  const [invoiceAmount, setInvoiceAmount] = useState('');
  const [docFile, setDocFile] = useState(null);
  const [notes, setNotes] = useState('');
  const [selectedShipmentIds, setSelectedShipmentIds] = useState(null);
  const [errors, setErrors] = useState({});

  const trackingOptions = useMemo(() => {
    const set = new Set();
    shipments.forEach((s) => {
      const t = String(s?.details?.trackingNumber || '').trim();
      if (t) set.add(t);
    });
    return Array.from(set).map((t) => ({ value: t, label: t }));
  }, [shipments]);

  const matchingShipments = useMemo(() => {
    if (!trackingNo || !carrier || !costType) return [];
    return shipments.filter((s) => {
      const t = String(s?.details?.trackingNumber || '').trim();
      const c = String(s?.details?.carrierName || '').trim();
      const trackMatch = t === trackingNo;
      const carrierMatch = c ? c === carrier : true; // if carrier not stored, match by tracking
      return trackMatch && carrierMatch;
    });
  }, [shipments, trackingNo, carrier, costType]);

  const isDirty = Boolean(trackingNo || invoiceRefNo || invoiceDate || carrier || costType || invoiceAmount || docFile || notes);
  const setErr = (k, v='') => setErrors((p) => ({ ...p, [k]: v }));

  const onFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const name = (file.name || '').toLowerCase();
    const okType = file.type === 'application/pdf' || file.type === 'image/jpeg' || name.endsWith('.pdf') || name.endsWith('.jpg') || name.endsWith('.jpeg');
    if (!okType) { setErr('docFile', 'Accepted file format - PDF, JPG, JPEG (max size - 5MB)'); return; }
    if (file.size > 5 * 1024 * 1024) { setErr('docFile', 'Accepted file format - PDF, JPG, JPEG (max size - 5MB)'); return; }
    setDocFile(file);
    setErr('docFile');
  };

  const toggleShipment = (id) => {
    setSelectedShipmentIds((prev) => {
      const selected = prev || matchingShipments.map((shipment) => shipment.shipmentId);
      return selected.includes(id) ? selected.filter((shipmentId) => shipmentId !== id) : [...selected, id];
    });
  };

  const onCancel = () => {
    if (isDirty && !window.confirm('Discard changes?')) return;
    onBack();
  };

  const validate = () => {
    const next = {};
    if (!trackingNo) next.trackingNo = 'Tracking Number / Reference Number is required.';
    if (!invoiceRefNo.trim()) next.invoiceRefNo = 'Invoice Reference Number is required.';
    if (!invoiceDate) next.invoiceDate = 'Invoice Date is required.';
    if (!carrier) next.carrier = 'Carrier is required.';
    if (!costType) next.costType = 'Cost Type is required.';
    if (!invoiceAmount.trim()) next.invoiceAmount = 'Invoice Amount is required.';
    else if (!Number.isFinite(Number(invoiceAmount)) || Number(invoiceAmount) < 0) next.invoiceAmount = 'Enter a valid amount.';
    if (!docFile) next.docFile = 'Invoice Reference Document is required.';
    setErrors(next);
    const keys = Object.keys(next);
    if (keys.length > 0) {
      const el = document.querySelector('[data-fi-err="' + keys[0] + '"]');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return keys.length === 0;
  };

  const onSave = () => {
    if (!validate()) return;
    const rows = loadFreightInvoices();
    const record = {
      invoiceFreightId,
      trackingNo,
      carrier,
      costType,
      invoiceRefNo: invoiceRefNo.trim(),
      invoiceDate,
      invoiceAmount: Number(Number(invoiceAmount).toFixed(2)),
      notes,
      documentName: docFile?.name || '',
      associatedShipmentIds: selectedShipmentIds,
      createdAt: new Date().toISOString(),
    };
    saveFreightInvoices([record, ...rows]);
    try { sessionStorage.setItem('loomwise-freight-invoice-toast', 'created'); } catch { /* ignore */ }
    onSaved();
  };
  const showAssociated = Boolean(trackingNo && carrier && costType);

  return (
    <div className="cfi-page">
      <section className="cfi-header-card">
        <div className="cfi-breadcrumb">
          <button type="button" className="cfi-breadcrumb__link" onClick={onBack}>Invoices-Freight</button>
          <span className="cfi-breadcrumb__sep">&gt;</span>
          <span className="cfi-breadcrumb__current">New Invoice-Freight</span>
        </div>
      </section>

      <section className="cfi-form-card">
        <h2 className="cfi-section-title">Invoice Details</h2>
        <div className="cfi-grid">
          <div className="cfi-field">
            <label className="cfi-label">Invoice-Freight ID</label>
            <input className="cfi-input cfi-input--readonly" value={invoiceFreightId} readOnly />
          </div>
          <div className="cfi-field" data-fi-err="trackingNo">
            <label className="cfi-label">Tracking Number / Reference Number<span className="cfi-req">*</span></label>
            <Dropdown id="cfi-tracking" label="Tracking Number / Reference Number" options={trackingOptions} value={trackingNo} placeholder="Select Tracking Number" onChange={(v)=>{setTrackingNo(v); setSelectedShipmentIds(null); setErr('trackingNo');}} className="cfi-dd" searchable searchPlaceholder="Search tracking number" />
            {errors.trackingNo && <p className="cfi-error">{errors.trackingNo}</p>}
          </div>
          <div className="cfi-field" data-fi-err="invoiceRefNo">
            <label className="cfi-label">Invoice Reference Number<span className="cfi-req">*</span></label>
            <input className={`cfi-input${errors.invoiceRefNo ? ' cfi-input--err' : ''}`} placeholder="Enter Invoice Reference Number" value={invoiceRefNo} onChange={(e)=>{setInvoiceRefNo(e.target.value); setErr('invoiceRefNo');}} />
            {errors.invoiceRefNo && <p className="cfi-error">{errors.invoiceRefNo}</p>}
          </div>

          <div className="cfi-field" data-fi-err="invoiceDate">
            <label className="cfi-label">Invoice Date<span className="cfi-req">*</span></label>
            <DatePicker id="cfi-date" label="Invoice Date" value={invoiceDate} onChange={(v)=>{setInvoiceDate(v); setErr('invoiceDate');}} placeholder="Select Invoice Date" className="cfi-dd" />
            {errors.invoiceDate && <p className="cfi-error">{errors.invoiceDate}</p>}
          </div>
          <div className="cfi-field" data-fi-err="carrier">
            <label className="cfi-label">Carrier<span className="cfi-req">*</span></label>
            <Dropdown id="cfi-carrier" label="Carrier" options={CARRIERS.map((c)=>({value:c,label:c}))} value={carrier} placeholder="Select Carrier" onChange={(v)=>{setCarrier(v); setSelectedShipmentIds(null); setErr('carrier');}} className="cfi-dd" />
            {errors.carrier && <p className="cfi-error">{errors.carrier}</p>}
          </div>
          <div className="cfi-field" data-fi-err="costType">
            <label className="cfi-label">Cost Type<span className="cfi-req">*</span></label>
            <Dropdown id="cfi-cost" label="Cost Type" options={COST_TYPES.map((c)=>({value:c,label:c}))} value={costType} placeholder="Select Cost Type" onChange={(v)=>{setCostType(v); setSelectedShipmentIds(null); setErr('costType');}} className="cfi-dd" />
            {errors.costType && <p className="cfi-error">{errors.costType}</p>}
          </div>

          <div className="cfi-field" data-fi-err="invoiceAmount">
            <label className="cfi-label">Invoice Amount<span className="cfi-req">*</span></label>
            <div className={`cfi-money${errors.invoiceAmount ? ' cfi-money--err' : ''}`}>
              <span className="cfi-money__prefix">$</span>
              <input className="cfi-money__input" placeholder="0.00" value={invoiceAmount} onChange={(e)=>{setInvoiceAmount(parseAmount(e.target.value)); setErr('invoiceAmount');}} inputMode="decimal" />
            </div>
            {errors.invoiceAmount && <p className="cfi-error">{errors.invoiceAmount}</p>}
          </div>
          <div className="cfi-field" data-fi-err="docFile">
            <label className="cfi-label">Invoice Reference Document<span className="cfi-req">*</span></label>
            <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,application/pdf,image/jpeg" style={{ display: 'none' }} onChange={onFileChange} />
            <div className={`cfi-filebox${errors.docFile ? ' cfi-filebox--err' : ''}`} onClick={() => fileRef.current?.click()} onKeyDown={(e)=>{ if(e.key==='Enter'||e.key===' ') { e.preventDefault(); fileRef.current?.click(); } }} role="button" tabIndex={0}>
              <span className="cfi-filebox__left">
                <span className="cfi-filebox__icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                </span>
                <span className={docFile ? 'cfi-filebox__name' : 'cfi-filebox__placeholder'}>{docFile ? docFile.name : 'Choose File'}</span>
              </span>
              <span className="cfi-filebox__upload" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              </span>
            </div>
            <p className="cfi-hint">Accepted file format - PDF, JPG, JPEG (max size - 5MB)</p>
            {errors.docFile && <p className="cfi-error">{errors.docFile}</p>}
          </div>
          <div className="cfi-field">
            <label className="cfi-label">Notes</label>
            <textarea className="cfi-textarea" placeholder="Enter notes" value={notes} onChange={(e)=>setNotes(e.target.value)} />
          </div>
        </div>
      </section>

      <section className="cfi-form-card cfi-form-card--assoc">
        <h2 className="cfi-section-title">Associated Shipments</h2>
        {!showAssociated ? (
          <div className="cfi-assoc-empty">
            <p className="cfi-assoc-empty__text">Enter a tracking number and select a carrier and cost type to load shipments.</p>
          </div>
        ) : (
          <div className="cfi-assoc-table-wrap">
            <table className="cfi-assoc-table">
              <thead>
                <tr>
                  <th className="cfi-assoc-check-col"></th>
                  <th>Shipment Id</th>
                  <th>PO No</th>
                  <th>Client</th>
                  <th>Shipped On</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {matchingShipments.length === 0 ? (
                  <tr><td colSpan={6} className="cfi-assoc-none">No matching shipments found.</td></tr>
                ) : matchingShipments.map((s) => {
                  const checked = selectedShipmentIds === null || selectedShipmentIds.includes(s.shipmentId);
                  return (
                    <tr key={s.shipmentId}>
                      <td className="cfi-assoc-check-col">
                        <button type="button" className={`cfi-check ${checked ? 'cfi-check--checked' : ''}`} aria-label={`Select ${s.shipmentId}`} aria-pressed={checked} onClick={() => toggleShipment(s.shipmentId)}>
                          {checked && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>}
                        </button>
                      </td>
                      <td>{s.shipmentId || '-'}</td>
                      <td>{s.poNo || '-'}</td>
                      <td>{s.client || '-'}</td>
                      <td>{formatDateMDY(s.shippedOn)}</td>
                      <td>{s.status || '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="cfi-footer">
        <button type="button" className="cfi-save-btn" onClick={onSave}>Save</button>
        <button type="button" className="cfi-cancel-btn" onClick={onCancel}>Cancel</button>
      </div>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

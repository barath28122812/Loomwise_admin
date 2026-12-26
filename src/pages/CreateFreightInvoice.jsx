import { useMemo, useRef, useState } from 'react';
import Dropdown from '../components/Dropdown';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import { loadShipments, formatDateMDY } from '../data/shipments';
import {
  deleteFreightInvoiceDocument,
  getNextFreightInvoiceId,
  loadFreightInvoices,
  saveFreightInvoices,
  storeFreightInvoiceDocument,
} from '../data/freightInvoices';
import {
  CARRIER_OPTIONS,
  COST_TYPE_OPTIONS,
  optionValueForLabel,
  optionWithLegacyValue,
  TRACKING_NUMBER_OPTIONS,
} from '../data/freightInvoiceOptions';
import './CreateFreightInvoice.css';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_MIME_TYPES = new Set(['application/pdf', 'image/jpeg']);

function documentFromRecord(record) {
  if (record?.document) return record.document;
  if (!record?.documentName) return null;
  return {
    name: record.documentName,
    size: record.documentSize || 0,
    storageKey: '',
  };
}

function isAcceptedDocument(file) {
  const extensionAllowed = /\.(pdf|jpe?g)$/i.test(file.name || '');
  const mimeAllowed = !file.type || ACCEPTED_MIME_TYPES.has(file.type);
  return extensionAllowed && mimeAllowed;
}

function formatFieldValue(options, value) {
  return options.find((option) => option.value === value)?.label || '';
}

function Spinner() {
  return <span className="cfi-spinner" aria-hidden="true" />;
}

export default function CreateFreightInvoice({ onBack, onSaved, mode = 'create', record = null }) {
  const isEdit = mode === 'edit';
  const { toast, hideToast } = useToast(2800);
  const fileRef = useRef(null);
  const [shipments] = useState(() => loadShipments());
  const [invoiceFreightId] = useState(() => record?.invoiceFreightId || getNextFreightInvoiceId(loadFreightInvoices()));
  const [trackingOptions] = useState(() => optionWithLegacyValue(TRACKING_NUMBER_OPTIONS, record?.trackingNo, 'tracking-number'));
  const [carrierOptions] = useState(() => optionWithLegacyValue(CARRIER_OPTIONS, record?.carrier, 'carrier'));
  const [costTypeOptions] = useState(() => optionWithLegacyValue(COST_TYPE_OPTIONS, record?.costType, 'cost-type'));
  const [trackingValue, setTrackingValue] = useState(() => optionValueForLabel(trackingOptions, record?.trackingNo));
  const [invoiceRefNo, setInvoiceRefNo] = useState(record?.invoiceRefNo || '');
  const [invoiceDate, setInvoiceDate] = useState(record?.invoiceDate || '');
  const [carrierValue, setCarrierValue] = useState(() => optionValueForLabel(carrierOptions, record?.carrier));
  const [costTypeValue, setCostTypeValue] = useState(() => optionValueForLabel(costTypeOptions, record?.costType));
  const [invoiceAmount, setInvoiceAmount] = useState(record?.invoiceAmount == null ? '' : String(record.invoiceAmount));
  const [docFile, setDocFile] = useState(null);
  const [existingDocument] = useState(() => documentFromRecord(record));
  const [notes, setNotes] = useState(record?.notes || '');
  const [selectedShipmentIds, setSelectedShipmentIds] = useState(record?.associatedShipmentIds ?? null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const trackingNo = formatFieldValue(trackingOptions, trackingValue);
  const carrier = formatFieldValue(carrierOptions, carrierValue);
  const costType = formatFieldValue(costTypeOptions, costTypeValue);
  const matchingShipments = useMemo(() => {
    if (!trackingNo || !carrier) return [];
    return shipments.filter((shipment) => {
      const currentTracking = String(shipment?.trackingNumber || shipment?.details?.trackingNumber || '').trim();
      const currentCarrier = String(shipment?.carrierName || shipment?.details?.carrierName || '').trim();
      return currentTracking === trackingNo && (!currentCarrier || currentCarrier === carrier);
    });
  }, [shipments, trackingNo, carrier]);

  const isDirty = Boolean(trackingValue || invoiceRefNo || invoiceDate || carrierValue || costTypeValue || invoiceAmount || docFile || notes);
  const setFieldError = (key, message = '') => setErrors((previous) => ({ ...previous, [key]: message }));

  const onFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!isAcceptedDocument(file)) {
      setFieldError('docFile', 'Only PDF, JPG, and JPEG files are accepted.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setFieldError('docFile', 'The document must be 5 MB or smaller.');
      return;
    }
    setDocFile(file);
    setFieldError('docFile');
    setSaveError('');
  };

  const toggleShipment = (id) => {
    setSelectedShipmentIds((previous) => {
      const selected = previous || matchingShipments.map((shipment) => shipment.shipmentId);
      return selected.includes(id) ? selected.filter((shipmentId) => shipmentId !== id) : [...selected, id];
    });
  };

  const onCancel = () => {
    if (isDirty && !window.confirm('Discard changes?')) return;
    onBack();
  };

  const validate = () => {
    const next = {};
    if (!trackingValue) next.trackingNo = 'Tracking Number / Reference Number is required.';
    if (!invoiceRefNo.trim()) next.invoiceRefNo = 'Invoice Reference Number is required.';
    if (!invoiceDate) next.invoiceDate = 'Invoice Date is required.';
    if (!carrierValue) next.carrier = 'Carrier is required.';
    if (!costTypeValue) next.costType = 'Cost Type is required.';
    if (!invoiceAmount.trim()) next.invoiceAmount = 'Invoice Amount is required.';
    else if (!Number.isFinite(Number(invoiceAmount)) || Number(invoiceAmount) <= 0) next.invoiceAmount = 'Enter an amount greater than 0.';
    if (!docFile && !existingDocument) next.docFile = 'Invoice Reference Document is required.';
    else if (errors.docFile) next.docFile = errors.docFile;

    setErrors(next);
    const firstInvalidField = Object.keys(next)[0];
    if (firstInvalidField) {
      const field = document.querySelector(`[data-fi-err="${firstInvalidField}"]`);
      field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const input = field?.querySelector('input, textarea, button');
      if (input && typeof input.focus === 'function') input.focus({ preventScroll: true });
    }
    return Object.keys(next).length === 0;
  };

  const onSave = async () => {
    if (saving || !validate()) return;
    setSaving(true);
    setSaveError('');
    let uploadedDocument = null;
    try {
      const rows = loadFreightInvoices();
      const existingIndex = rows.findIndex((row) => row.invoiceFreightId === invoiceFreightId);
      if (isEdit && existingIndex < 0) throw new Error('This freight invoice no longer exists. Return to the list and try again.');
      if (!isEdit && getNextFreightInvoiceId(rows) !== invoiceFreightId) {
        throw new Error('The next Invoice-Freight ID changed. Return to the list and create the invoice again.');
      }

      if (docFile) uploadedDocument = await storeFreightInvoiceDocument(docFile);
      const previousDocument = isEdit ? documentFromRecord(rows[existingIndex]) : null;
      const document = uploadedDocument || existingDocument;
      const savedRecord = {
        ...(isEdit ? rows[existingIndex] : {}),
        invoiceFreightId,
        trackingNo,
        carrier,
        costType,
        invoiceRefNo: invoiceRefNo.trim(),
        invoiceDate,
        invoiceAmount: Number(Number(invoiceAmount).toFixed(2)),
        notes: notes.trim(),
        document,
        documentName: document?.name || '',
        documentSize: document?.size || 0,
        associatedShipmentIds: selectedShipmentIds,
        ...(isEdit ? { updatedAt: new Date().toISOString() } : { createdAt: new Date().toISOString() }),
      };
      const nextRows = isEdit
        ? rows.map((row, index) => (index === existingIndex ? savedRecord : row))
        : [savedRecord, ...rows];
      saveFreightInvoices(nextRows);

      if (uploadedDocument && previousDocument?.storageKey) {
        try {
          await deleteFreightInvoiceDocument(previousDocument.storageKey);
        } catch (error) {
          console.error('Unable to remove the replaced invoice document.', error);
        }
      }
      onSaved(isEdit ? 'updated' : 'created');
    } catch (error) {
      if (uploadedDocument?.storageKey) {
        try {
          await deleteFreightInvoiceDocument(uploadedDocument.storageKey);
        } catch (cleanupError) {
          console.error('Unable to clean up an unsaved invoice document.', cleanupError);
        }
      }
      setSaveError(error.message || 'Unable to save the freight invoice. Your entered values have been kept.');
    } finally {
      setSaving(false);
    }
  };

  const selectedDocument = docFile || existingDocument;
  const showAssociated = Boolean(trackingNo && carrier);

  return (
    <div className="cfi-page">
      <section className="cfi-header-card">
        <div className="cfi-breadcrumb">
          <button type="button" className="cfi-breadcrumb__link" onClick={onBack}>Invoices-Freight</button>
          <span className="cfi-breadcrumb__sep">&gt;</span>
          <span className="cfi-breadcrumb__current">{isEdit ? invoiceFreightId : 'New Invoice-Freight'}</span>
        </div>
      </section>

      <section className="cfi-form-card">
        <h2 className="cfi-section-title">Invoice Details</h2>
        <div className="cfi-grid">
          <div className="cfi-field">
            <label className="cfi-label" htmlFor="cfi-invoice-id">Invoice-Freight ID</label>
            <input id="cfi-invoice-id" className="cfi-input cfi-input--readonly" value={invoiceFreightId} readOnly />
          </div>
          <div className="cfi-field" data-fi-err="trackingNo">
            <label className="cfi-label" htmlFor="cfi-tracking">Tracking Number / Reference Number<span className="cfi-req">*</span></label>
            <Dropdown id="cfi-tracking" label="Tracking Number / Reference Number" options={trackingOptions} value={trackingValue} placeholder="Select Tracking Number" onChange={(value) => { setTrackingValue(value); setSelectedShipmentIds(null); setFieldError('trackingNo'); }} className={`cfi-dd${errors.trackingNo ? ' cfi-dd--err' : ''}`} searchable searchPlaceholder="Search tracking number" />
            {errors.trackingNo && <p className="cfi-error">{errors.trackingNo}</p>}
          </div>
          <div className="cfi-field" data-fi-err="invoiceRefNo">
            <label className="cfi-label" htmlFor="cfi-invoice-ref">Invoice Reference Number<span className="cfi-req">*</span></label>
            <input id="cfi-invoice-ref" className={`cfi-input${errors.invoiceRefNo ? ' cfi-input--err' : ''}`} placeholder="Enter Invoice Reference Number" value={invoiceRefNo} onChange={(event) => { setInvoiceRefNo(event.target.value); setFieldError('invoiceRefNo'); }} />
            {errors.invoiceRefNo && <p className="cfi-error">{errors.invoiceRefNo}</p>}
          </div>

          <div className="cfi-field" data-fi-err="invoiceDate">
            <label className="cfi-label" htmlFor="cfi-date">Invoice Date<span className="cfi-req">*</span></label>
            <DatePicker id="cfi-date" label="Invoice Date" value={invoiceDate} onChange={(value) => { setInvoiceDate(value); setFieldError('invoiceDate'); }} placeholder="Select Invoice Date" className={`cfi-dd${errors.invoiceDate ? ' cfi-dd--err' : ''}`} />
            {errors.invoiceDate && <p className="cfi-error">{errors.invoiceDate}</p>}
          </div>
          <div className="cfi-field" data-fi-err="carrier">
            <label className="cfi-label" htmlFor="cfi-carrier">Carrier<span className="cfi-req">*</span></label>
            <Dropdown id="cfi-carrier" label="Carrier" options={carrierOptions} value={carrierValue} placeholder="Select Carrier" onChange={(value) => { setCarrierValue(value); setSelectedShipmentIds(null); setFieldError('carrier'); }} className={`cfi-dd${errors.carrier ? ' cfi-dd--err' : ''}`} searchable searchPlaceholder="Search carrier" />
            {errors.carrier && <p className="cfi-error">{errors.carrier}</p>}
          </div>
          <div className="cfi-field" data-fi-err="costType">
            <label className="cfi-label" htmlFor="cfi-cost">Cost Type<span className="cfi-req">*</span></label>
            <Dropdown id="cfi-cost" label="Cost Type" options={costTypeOptions} value={costTypeValue} placeholder="Select Cost Type" onChange={(value) => { setCostTypeValue(value); setSelectedShipmentIds(null); setFieldError('costType'); }} className={`cfi-dd${errors.costType ? ' cfi-dd--err' : ''}`} searchable searchPlaceholder="Search cost type" />
            {errors.costType && <p className="cfi-error">{errors.costType}</p>}
          </div>

          <div className="cfi-field" data-fi-err="invoiceAmount">
            <label className="cfi-label" htmlFor="cfi-amount">Invoice Amount<span className="cfi-req">*</span></label>
            <div className={`cfi-money${errors.invoiceAmount ? ' cfi-money--err' : ''}`}>
              <span className="cfi-money__prefix">$</span>
              <input id="cfi-amount" className="cfi-money__input" placeholder="0.00" value={invoiceAmount} onChange={(event) => { setInvoiceAmount(event.target.value); setFieldError('invoiceAmount'); }} inputMode="decimal" />
            </div>
            {errors.invoiceAmount && <p className="cfi-error">{errors.invoiceAmount}</p>}
          </div>
          <div className="cfi-field" data-fi-err="docFile">
            <label className="cfi-label" htmlFor="cfi-document">Invoice Reference Document<span className="cfi-req">*</span></label>
            <input id="cfi-document" ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,application/pdf,image/jpeg" className="cfi-file-input" onChange={onFileChange} />
            <label htmlFor="cfi-document" className={`cfi-filebox${errors.docFile ? ' cfi-filebox--err' : ''}`}>
              <span className="cfi-filebox__left">
                <span className="cfi-filebox__icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
                </span>
                <span className={selectedDocument ? 'cfi-filebox__name' : 'cfi-filebox__placeholder'}>{selectedDocument?.name || 'Choose File'}</span>
              </span>
              <span className="cfi-filebox__upload" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
              </span>
            </label>
            <p className="cfi-hint">Accepted file format - PDF, JPG, JPEG (max size - 5MB)</p>
            {errors.docFile && <p className="cfi-error">{errors.docFile}</p>}
            {isEdit && existingDocument?.name && <p className="cfi-hint">Choose a file only if you want to replace the existing document.</p>}
          </div>
          <div className="cfi-field">
            <label className="cfi-label" htmlFor="cfi-notes">Notes</label>
            <textarea id="cfi-notes" className="cfi-textarea" placeholder="Enter notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
          </div>
        </div>
      </section>

      <section className="cfi-form-card cfi-form-card--assoc">
        <h2 className="cfi-section-title">Associated Shipments</h2>
        {!showAssociated ? (
          <div className="cfi-assoc-empty">
            <p className="cfi-assoc-empty__text">Select a tracking number and carrier to load matching shipments.</p>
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
                ) : matchingShipments.map((shipment) => {
                  const checked = selectedShipmentIds === null || selectedShipmentIds.includes(shipment.shipmentId);
                  return (
                    <tr key={shipment.shipmentId}>
                      <td className="cfi-assoc-check-col">
                        <button type="button" className={`cfi-check ${checked ? 'cfi-check--checked' : ''}`} aria-label={`Select ${shipment.shipmentId}`} aria-pressed={checked} onClick={() => toggleShipment(shipment.shipmentId)}>
                          {checked && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>}
                        </button>
                      </td>
                      <td>{shipment.shipmentId || '—'}</td>
                      <td>{shipment.poNo || '—'}</td>
                      <td>{shipment.client || '—'}</td>
                      <td>{formatDateMDY(shipment.shippedOn)}</td>
                      <td>{shipment.status || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {saveError && <p className="cfi-save-error" role="alert">{saveError}</p>}
      <div className="cfi-footer">
        <button type="button" className="cfi-save-btn" onClick={onSave} disabled={saving}>
          {saving && <Spinner />}{saving ? 'Saving...' : 'Save'}
        </button>
        <button type="button" className="cfi-cancel-btn" onClick={onCancel} disabled={saving}>Cancel</button>
      </div>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

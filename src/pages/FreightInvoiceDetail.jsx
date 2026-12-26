import { useEffect, useMemo, useState } from 'react';
import { loadShipments } from '../data/shipments';
import {
  formatFileSize,
  formatMoney,
  getAssociatedFreightShipments,
  loadFreightInvoiceDocument,
  loadFreightInvoices,
} from '../data/freightInvoices';
import './FreightInvoiceDetail.css';

function display(value) {
  return value == null || String(value).trim() === '' ? '—' : String(value);
}

function EyeIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>;
}

function DownloadIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>;
}

function DocumentIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><path d="M8 13h8M8 17h8" /></svg>;
}

function FileActions({ document, url, onError }) {
  if (!document?.name) return <span className="fid-no-document">—</span>;
  const unavailable = !url;
  const fileSize = document.size
    ? formatFileSize(document.size)
    : document.sizeLabel || '—';

  return (
    <div className="fid-document">
      <span className="fid-document__icon"><DocumentIcon /></span>
      <span className="fid-document__meta">
        <strong title={document.name}>{document.name}</strong>
        <small>{fileSize}</small>
      </span>
      {unavailable ? (
        <button type="button" className="fid-document__action" aria-label="Open invoice reference document" title="Original file is not available in the local replica" disabled>
          <EyeIcon />
        </button>
      ) : (
        <a className="fid-document__action" aria-label="Open invoice reference document" title="Open document" href={url} target="_blank" rel="noopener noreferrer">
          <EyeIcon />
        </a>
      )}
      <a className={`fid-document__action${unavailable ? ' fid-document__action--disabled' : ''}`} aria-label="Download invoice reference document" title={unavailable ? 'Original file is not available in the local replica' : 'Download document'} href={url || undefined} download={document.name} aria-disabled={unavailable || undefined} onClick={(event) => {
        if (unavailable) {
          event.preventDefault();
          onError('The original document file is not included in this local replica.');
        }
      }}>
        <DownloadIcon />
      </a>
    </div>
  );
}

export default function FreightInvoiceDetail({ invoiceFreightId, onBack }) {
  const [record] = useState(() => loadFreightInvoices().find((row) => row.invoiceFreightId === invoiceFreightId) || null);
  const [documentUrl, setDocumentUrl] = useState('');
  const [documentError, setDocumentError] = useState(() => record?.documentName && !record?.document?.storageKey
    ? 'The original document file is not included in this local replica.'
    : '');
  const [shipments] = useState(() => loadShipments());
  const associatedShipments = useMemo(() => getAssociatedFreightShipments(record, shipments), [record, shipments]);

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    const storageKey = record?.document?.storageKey;
    if (!storageKey) return undefined;
    loadFreightInvoiceDocument(storageKey).then((blob) => {
      if (!active) return;
      if (!blob) {
        setDocumentError('The saved document file could not be found in local storage.');
        return;
      }
      objectUrl = URL.createObjectURL(blob);
      setDocumentUrl(objectUrl);
    }).catch((error) => {
      if (active) setDocumentError(error.message || 'Unable to load the invoice reference document.');
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [record?.document?.storageKey]);

  if (!record) {
    return (
      <div className="fid-page">
        <section className="fid-header-card">
          <div className="fid-breadcrumb">
            <button type="button" className="fid-breadcrumb__link" onClick={onBack}>Invoices-Freight</button>
            <span className="fid-breadcrumb__sep">&gt;</span>
            <span className="fid-breadcrumb__current">{display(invoiceFreightId)}</span>
          </div>
        </section>
        <section className="fid-card"><p className="fid-empty">Freight invoice not found.</p></section>
        <div className="fid-footer">
          <button type="button" className="fid-back" onClick={onBack}>Back</button>
        </div>
      </div>
    );
  }

  const document = record.document || (record.documentName
    ? { name: record.documentName, size: record.documentSize, sizeLabel: record.documentSizeLabel }
    : null);
  const cartons = associatedShipments.map((shipment) => shipment.cartons);
  const amounts = associatedShipments.map((shipment) => shipment.amount);
  const totalCartons = cartons.length && cartons.every(Number.isFinite)
    ? cartons.reduce((total, count) => total + count, 0)
    : null;
  const totalAmount = amounts.length && amounts.every(Number.isFinite)
    ? amounts.reduce((total, amount) => total + amount, 0)
    : null;

  return (
    <div className="fid-page">
      <section className="fid-header-card">
        <div className="fid-breadcrumb">
          <button type="button" className="fid-breadcrumb__link" onClick={onBack}>Invoices-Freight</button>
          <span className="fid-breadcrumb__sep">&gt;</span>
          <span className="fid-breadcrumb__current">{record.invoiceFreightId}</span>
        </div>
      </section>

      <section className="fid-card">
        <h2 className="fid-section-title">Invoice Details</h2>
        <div className="fid-grid">
          <Field label="Invoice-Freight ID" value={record.invoiceFreightId} />
          <Field label="Tracking Number / Reference Number" value={record.trackingNo} />
          <Field label="Invoice Reference Number" value={record.invoiceRefNo} />
          <Field label="Invoice Date" value={record.invoiceDate ? new Date(`${String(record.invoiceDate).slice(0, 10)}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }) : ''} />
          <Field label="Carrier" value={record.carrier} />
          <Field label="Cost Type" value={record.costType} />
          <Field label="Invoice Amount" value={record.invoiceAmount == null || record.invoiceAmount === '' ? '' : formatMoney(record.invoiceAmount)} />
          <div className="fid-field">
            <p className="fid-label">Invoice Reference Document</p>
            <FileActions document={document} url={documentUrl} onError={setDocumentError} />
            {documentError && <p className="fid-document-error" role="status">{documentError}</p>}
          </div>
          <Field label="Notes" value={record.notes} />
        </div>
      </section>

      <section className="fid-card">
        <h2 className="fid-section-title">Associated Shipments</h2>
        <div className="fid-table-wrap">
          <table className="fid-table">
            <thead>
              <tr>
                <th>Shipment ID</th>
                <th>PO No.</th>
                <th>Carrier</th>
                <th>No. of Cartons</th>
                <th className="fid-table__amount">Amount</th>
              </tr>
            </thead>
            <tbody>
              {associatedShipments.length === 0 ? (
                <tr><td colSpan={5} className="fid-table__empty">No associated shipments</td></tr>
              ) : associatedShipments.map((shipment) => (
                <tr key={shipment.shipmentId}>
                  <td>{display(shipment.shipmentId)}</td>
                  <td>{display(shipment.poNo)}</td>
                  <td>{display(shipment.carrier)}</td>
                  <td>{shipment.cartons == null ? '—' : shipment.cartons}</td>
                  <td className="fid-table__amount">{shipment.amount == null ? '—' : formatMoney(shipment.amount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={3}>Total</td>
                <td>{totalCartons == null ? '—' : totalCartons}</td>
                <td className="fid-table__amount">{totalAmount == null ? '—' : formatMoney(totalAmount)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <div className="fid-footer">
        <button type="button" className="fid-back" onClick={onBack}>Back</button>
      </div>
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div className="fid-field">
      <p className="fid-label">{label}</p>
      <div className="fid-value">{display(value)}</div>
    </div>
  );
}

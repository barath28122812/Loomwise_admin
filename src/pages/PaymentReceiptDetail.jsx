import { useState } from 'react';
import { formatPaymentDate, formatReceiptAmount, loadPaymentReceipts } from '../data/paymentReceipts';
import './PaymentReceiptDetail.css';

function display(value) {
  return value == null || String(value).trim() === '' ? '-' : String(value);
}

function ReadonlyField({ label, value }) {
  return (
    <div className="prd-field">
      <p className="prd-label">{label}</p>
      <div className="prd-value">{display(value)}</div>
    </div>
  );
}

export default function PaymentReceiptDetail({ paymentId, onBack }) {
  const [record] = useState(() => loadPaymentReceipts().find((receipt) => receipt.paymentId === paymentId) || null);

  if (!record) {
    return (
      <div className="prd-page">
        <section className="prd-header-card">
          <button type="button" className="prd-breadcrumb-link" onClick={onBack}>Payment Receipt Details</button>
          <span className="prd-breadcrumb-separator">›</span>
          <h1 className="prd-title">View Payment Receipt</h1>
        </section>
        <section className="prd-card">
          <p className="prd-not-found">Payment receipt not found</p>
          <button type="button" className="prd-back-link" onClick={onBack}>Back to Payment Receipt</button>
        </section>
      </div>
    );
  }

  const status = record.status || 'Paid';
  const statusClass = String(status).toLowerCase() === 'paid'
    ? 'prd-status--paid'
    : String(status).toLowerCase() === 'pending'
      ? 'prd-status--pending'
      : String(status).toLowerCase() === 'cancelled'
        ? 'prd-status--cancelled'
        : 'prd-status--other';
  const isAdvance = String(record.paymentType || '').toUpperCase() === 'ADVANCE';
  const referenceName = record.paymentReference?.name || record.paymentReferenceName;
  const invoiceFields = [
    { label: 'Payment Type', value: String(record.paymentType || 'INVOICE').toUpperCase() },
    { label: 'Distributor Name', value: record.distributorName },
    { label: 'Order No', value: record.orderNo },
    { label: 'Payment Against', value: record.paymentAgainst },
    { label: 'Invoice Total', value: formatReceiptAmount(record.invoiceTotal) },
    { label: 'Amount Paid', value: formatReceiptAmount(record.amountPaid) },
    { label: 'Adjustment Amount', value: formatReceiptAmount(record.adjustmentAmount ?? 0) },
    { label: 'Balance', value: formatReceiptAmount(record.balance) },
    { label: 'Payment Source', value: record.paymentSource },
    { label: 'Payment Date', value: formatPaymentDate(record.paymentDate) },
    { label: 'Payment Reference', value: referenceName },
    { label: 'Comments', value: record.comments },
  ];
  const advanceFields = [
    { label: 'Payment Type', value: 'ADVANCE' },
    { label: 'Distributor Name', value: record.distributorName },
    { label: 'Order No', value: record.orderNo },
    { label: 'Payment Terms', value: record.paymentTerms },
    { label: 'Advance Total', value: formatReceiptAmount(record.advanceTotal) },
    { label: 'Amount Paid', value: formatReceiptAmount(record.amountPaid) },
    { label: 'Payment Source', value: record.paymentSource },
    { label: 'Payment Date', value: formatPaymentDate(record.paymentDate) },
  ];

  return (
    <div className="prd-page">
      <section className="prd-header-card">
        <div className="prd-heading">
          <div className="prd-breadcrumb">
            <button type="button" className="prd-breadcrumb-link" onClick={onBack}>Payment Receipt Details</button>
            <span className="prd-breadcrumb-separator">›</span>
            <h1 className="prd-title">View Payment Receipt ({record.paymentId})</h1>
          </div>
          <span className={`prd-status ${statusClass}`}>{String(status).toUpperCase()}</span>
        </div>
      </section>

      <section className="prd-card" aria-label="Payment receipt details">
        <div className="prd-grid">
          {(isAdvance ? advanceFields : invoiceFields).map((field) => (
            <ReadonlyField key={field.label} label={field.label} value={field.value} />
          ))}
        </div>
      </section>

      <div className="prd-footer">
        <button type="button" className="prd-back" onClick={onBack}>Back</button>
      </div>
    </div>
  );
}

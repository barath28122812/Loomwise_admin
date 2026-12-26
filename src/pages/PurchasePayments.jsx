import { useEffect, useMemo, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import Dropdown from '../components/Dropdown';
import Toast, { useToast } from '../components/Toast';
import { loadPurchasePayments, savePurchasePayments, formatMoney } from '../data/purchasePayments';
import '../components/FilterModal.css';
import './PurchasePayments.css';

const STATUS_OPTIONS = ['Paid', 'Confirmed'];

function StatusPill({ value }) {
  const v = String(value || '');
  const cls = v === 'Paid' ? 'pp-status--green' : v === 'Confirmed' ? 'pp-status--blue' : 'pp-status--grey';
  return <span className={`pp-status ${cls}`}>{v || '-'}</span>;
}

export default function PurchasePayments({ onCreate }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows, setRows] = useState(() => loadPurchasePayments());
  const [showFilter, setShowFilter] = useState(false);
  const [draftStatus, setDraftStatus] = useState('');
  const [appliedStatus, setAppliedStatus] = useState('');

  useEffect(() => { savePurchasePayments(rows); }, [rows]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('loomwise-purchase-payment-toast') === 'created') {
        sessionStorage.removeItem('loomwise-purchase-payment-toast');
        showToast({ type: 'success', message: 'Payment created successfully' });
      }
    } catch {
      // ignore
    }
  }, [showToast]);

  const refresh = () => { setRows(loadPurchasePayments()); showToast({ type: 'success', message: 'Payments refreshed' }); };
  const filtered = useMemo(() => rows.filter((r) => !appliedStatus || r.status === appliedStatus), [rows, appliedStatus]);
  const filterActive = Boolean(appliedStatus);

  const openFilter = () => { setDraftStatus(appliedStatus); setShowFilter(true); };
  const applyFilter = () => { setAppliedStatus(draftStatus); setShowFilter(false); };
  const resetFilter = () => { setDraftStatus(''); setAppliedStatus(''); setShowFilter(false); };

  const onDelete = (row) => {
    if (!window.confirm(`Delete payment ${row.paymentNo}?`)) return;
    setRows((prev) => prev.filter((r) => r.paymentNo !== row.paymentNo));
    showToast({ type: 'success', message: 'Payment deleted' });
  };

    const columns = useMemo(() => [
    { key: 'paymentNo', label: 'Payment No', width: 140, render: (row) => row.paymentNo || '—' },
    { key: 'poNumber', label: 'PO Number', width: 150, render: (row) => row.poNumber || '—' },
    { key: 'clientName', label: 'Client Name', width: 220, render: (row) => <span className="pp-ellipsis" title={row.clientName || '—'}>{row.clientName || '—'}</span> },
    {
      key: 'invoiceAmount',
      label: 'Invoice amount',
      width: 160,
      render: (row) => (row.invoiceAmount === '' || row.invoiceAmount === null || row.invoiceAmount === undefined ? '—' : formatMoney(row.invoiceAmount)),
      getSortValue: (row) => Number(row.invoiceAmount) || 0,
    },
    {
      key: 'amountReceived',
      label: 'Amount received',
      width: 160,
      render: (row) => (row.amountReceived === '' || row.amountReceived === null || row.amountReceived === undefined ? '—' : formatMoney(row.amountReceived)),
      getSortValue: (row) => Number(row.amountReceived) || 0,
    },
    { key: 'paymentDate', label: 'Payment Date', width: 150, render: (row) => row.paymentDate || '—' },
    { key: 'status', label: 'Status', width: 140, render: (row) => <StatusPill value={row.status} /> },
  ], []);

  return (
    <div className="pp-page">
      <section className="pp-header-card">
        <div className="pp-header-left">
          <h1 className="pp-title">Purchase Payment</h1>
          <span className="pp-count">{rows.length} Records</span>
        </div>
        <div className="pp-header-right">
          <button type="button" className="pp-refresh" aria-label="Refresh" title="Refresh" onClick={refresh}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" /><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          <button type="button" className="pp-primary-btn" onClick={onCreate}><span aria-hidden="true">+</span><span>New Payment</span></button>
        </div>
      </section>

      <RecordsTable
        className="pp-table"
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.paymentNo}
        searchPlaceholder="Search"
        searchAriaLabel="Search purchase payments"
        emptyMessage="No payments found"
        emptyContent={(
          <div className="pp-empty">
            <span className="pp-empty__icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
            </span>
            <span className="pp-empty__text">No payments found</span>
          </div>
        )}
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={filterActive}
        pageSizeOptions={[10, 20, 50]}
        defaultPageSize={10}
        defaultSortKey="paymentNo"
        defaultSortDir="desc"
        getRowActions={(row) => [
          { label: 'View', onClick: () => showToast({ type: 'warning', message: 'View is coming soon' }) },
          { label: 'Edit', onClick: () => showToast({ type: 'warning', message: 'Edit is coming soon' }) },
          { label: 'Delete', danger: true, onClick: onDelete },
        ]}
        minWidth={1180}
      />

      {showFilter && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Filter" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowFilter(false); }}>
          <div className="cf-modal pp-filter-modal" style={{ width: 'min(770px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="cf-modal__body" style={{ maxHeight: 'none' }}>
              <div className="pp-filter-field">
                <label className="cf-label">Status</label>
                <Dropdown id="pp-filter-status" label="Status" options={STATUS_OPTIONS.map((s)=>({value:s,label:s}))} value={draftStatus} placeholder="Select Status" onChange={setDraftStatus} className="pp-status-dd" menuClassName="pp-status-dd-menu" />
              </div>
            </div>
            <div className="cf-modal__footer pp-filter-footer">
              <button type="button" className="cf-btn cf-btn--outline pp-filter-btn" onClick={resetFilter}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid pp-filter-btn" onClick={applyFilter}>Apply</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

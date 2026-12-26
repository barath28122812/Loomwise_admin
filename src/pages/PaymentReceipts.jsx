import { useEffect, useMemo, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import Dropdown from '../components/Dropdown';
import Toast, { useToast } from '../components/Toast';
import { loadPaymentReceipts, savePaymentReceipts, formatMoney } from '../data/paymentReceipts';
import '../components/FilterModal.css';
import './PaymentReceipts.css';

const STATUS_OPTIONS = ['Paid', 'Pending', 'Cancelled'];

function ViewIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>;
}

function display(value) {
  return value == null || String(value).trim() === '' ? '-' : String(value);
}

export default function PaymentReceipts({ onCreate, onView }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows, setRows] = useState(() => loadPaymentReceipts());
  const [showFilter, setShowFilter] = useState(false);
  const [draftStatus, setDraftStatus] = useState('');
  const [appliedStatus, setAppliedStatus] = useState('');

  useEffect(() => { savePaymentReceipts(rows); }, [rows]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('loomwise-payment-receipt-toast') === 'created') {
        sessionStorage.removeItem('loomwise-payment-receipt-toast');
        showToast({ type: 'success', message: 'Payment receipt created successfully' });
      }
    } catch (error) {
      console.error('Unable to read the payment receipt success message.', error);
    }
  }, [showToast]);

  const refresh = () => { setRows(loadPaymentReceipts()); showToast({ type: 'success', message: 'Payment receipts refreshed' }); };
  const filtered = useMemo(() => rows.filter((r) => !appliedStatus || r.status === appliedStatus), [rows, appliedStatus]);
  const filterActive = Boolean(appliedStatus);

  const openFilter = () => { setDraftStatus(appliedStatus); setShowFilter(true); };
  const applyFilter = () => { setAppliedStatus(draftStatus); setShowFilter(false); };
  const resetFilter = () => { setDraftStatus(''); setAppliedStatus(''); setShowFilter(false); };

  const columns = useMemo(() => [
    { key: 'paymentId', label: 'Payment Id', width: 150, render: (row) => display(row.paymentId) },
    { key: 'paymentType', label: 'Payment Type', width: 150, render: (row) => <span className="rt-cell-text" title={display(row.paymentType).toUpperCase()}>{display(row.paymentType).toUpperCase()}</span> },
    { key: 'orderNo', label: 'Order No', width: 150, render: (row) => display(row.orderNo) },
    { key: 'paymentAgainst', label: 'Payment Against', width: 200, render: (row) => <span className="rt-cell-text" title={display(row.paymentAgainst)}>{display(row.paymentAgainst)}</span> },
    { key: 'orderTotal', label: 'Order Total', width: 150, render: (row) => row.orderTotal == null || String(row.orderTotal).trim() === '' ? '-' : formatMoney(row.orderTotal), getSortValue: (row) => Number(row.orderTotal) || 0 },
    { key: 'distributorName', label: 'Distributor Name', width: 240, render: (row) => <span className="rt-cell-text" title={display(row.distributorName)}>{display(row.distributorName)}</span> },
    { key: 'paymentSource', label: 'Payment Source', width: 170, render: (row) => <span className="rt-cell-text" title={display(row.paymentSource)}>{display(row.paymentSource)}</span> },
  ], []);

  return (
    <div className="pr-page">
      <section className="pr-header-card">
        <div className="pr-header-left">
          <h1 className="pr-title">Payment Receipt</h1>
          <span className="pr-count">{filtered.length} Records</span>
        </div>
        <div className="pr-header-right">
          <button type="button" className="pr-refresh" aria-label="Refresh" title="Refresh" onClick={refresh}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" /><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          <button type="button" className="pr-primary-btn" onClick={onCreate}><span aria-hidden="true">+</span><span>New Payment Receipt</span></button>
        </div>
      </section>

      <RecordsTable
        className="pr-table"
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.paymentId}
        searchPlaceholder="Search..."
        searchAriaLabel="Search payment receipts"
        emptyMessage="No payment receipts found"
        emptyContent={(
          <div className="pr-empty">
            <span className="pr-empty__icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
                <line x1="16" y1="8" x2="8" y2="8" />
                <line x1="16" y1="12" x2="8" y2="12" />
              </svg>
            </span>
            <span className="pr-empty__text">No payment receipts found</span>
          </div>
        )}
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={filterActive}
        pageSizeOptions={[10, 20, 50]}
        defaultPageSize={10}
        defaultSortKey="paymentId"
        defaultSortDir="desc"
        getRowActions={(row) => [
          { label: 'View', icon: <ViewIcon />, onClick: () => onView(row) },
        ]}
        portalRowActions
        minWidth={1280}
      />

      {showFilter && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Filter" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowFilter(false); }}>
          <div className="cf-modal pr-filter-modal" style={{ width: 'min(770px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="cf-modal__body" style={{ maxHeight: 'none' }}>
              <div className="pr-filter-field">
                <label className="cf-label">Status</label>
                <Dropdown id="pr-filter-status" label="Status" options={STATUS_OPTIONS.map((s) => ({ value: s, label: s }))} value={draftStatus} placeholder="Select Status" onChange={setDraftStatus} className="pr-status-dd" menuClassName="pr-status-dd-menu" />
              </div>
            </div>
            <div className="cf-modal__footer pr-filter-footer">
              <button type="button" className="cf-btn cf-btn--outline pr-filter-btn" onClick={resetFilter}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid pr-filter-btn" onClick={applyFilter}>Apply</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

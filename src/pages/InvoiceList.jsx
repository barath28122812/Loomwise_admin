import { useEffect, useMemo, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import Dropdown from '../components/Dropdown';
import Toast, { useToast } from '../components/Toast';
import { loadInvoices, saveInvoices, formatMoney } from '../data/invoices';
import '../components/FilterModal.css';
import './InvoiceList.css';

const STATUS_OPTIONS = [
  'Draft',
  'Pending Review',
  'Sent',
  'Partially Paid',
  'Paid',
  'Overdue',
  'Cancelled',
  'Unpaid',
  'Partially Paid Overdue',
  'paid late',
];

function StatusPill({ value }) {
  const v = String(value || '');
  const cls =
    v === 'Draft' ? 'il-status--grey'
      : v === 'Pending Review' ? 'il-status--amber'
        : v === 'Sent' ? 'il-status--blue'
          : v === 'Partially Paid' ? 'il-status--light-orange'
            : v === 'Paid' ? 'il-status--green'
              : v === 'Overdue' ? 'il-status--red'
                : v === 'Cancelled' ? 'il-status--cancelled'
                  : v === 'Unpaid' ? 'il-status--amber'
                    : v === 'Partially Paid Overdue' ? 'il-status--red-orange'
                      : v === 'paid late' ? 'il-status--purple'
                        : 'il-status--grey';
  return <span className={`il-status ${cls}`}>{v || '-'}</span>;
}

function Ellipsis({ value }) {
  const text = value || '-';
  return <span className="il-ellipsis" title={text}>{text}</span>;
}

export default function InvoiceList({ onNewInvoice }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows, setRows] = useState([]);
  const [loadError, setLoadError] = useState('');

  const load = (showSuccess = false) => {
    try {
      const data = loadInvoices();
      if (!Array.isArray(data)) throw new Error('Invalid invoices data');
      setRows(data);
      setLoadError('');
      if (showSuccess) showToast({ type: 'success', message: 'Invoices refreshed' });
    } catch {
      setRows([]);
      setLoadError('Failed to load invoices');
      showToast({ type: 'error', message: 'Failed to load invoices', actionLabel: 'Retry', onAction: () => { hideToast(); load(true); } });
    }
  };

  useEffect(() => { load(false); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!loadError) {
      try { saveInvoices(rows); } catch { /* ignore */ }
    }
  }, [rows, loadError]);

  const [showFilter, setShowFilter] = useState(false);
  const [draftStatus, setDraftStatus] = useState('');
  const [appliedStatus, setAppliedStatus] = useState('');

  const filtered = useMemo(() => {
    return rows.filter((row) => !appliedStatus || row.status === appliedStatus);
  }, [rows, appliedStatus]);

  const filterActive = Boolean(appliedStatus);

  const openFilter = () => { setDraftStatus(appliedStatus); setShowFilter(true); };
  const applyFilter = () => { setAppliedStatus(draftStatus); setShowFilter(false); };
  const resetFilter = () => { setDraftStatus(''); setAppliedStatus(''); setShowFilter(false); };

  const onDelete = (row) => {
    if (!window.confirm(`Delete invoice ${row.invoiceNo}?`)) return;
    setRows((prev) => prev.filter((r) => r.invoiceNo !== row.invoiceNo));
    showToast({ type: 'success', message: 'Invoice deleted' });
  };

  const columns = useMemo(() => [
    { key: 'invoiceNo', label: 'Invoice No', width: 130 },
    { key: 'orderNo', label: 'Order No', width: 130 },
    { key: 'distributor', label: 'Distributor', width: 220, render: (row) => <Ellipsis value={row.distributor} /> },
    { key: 'paymentTerm', label: 'Payment Term', width: 150 },
    { key: 'designRequestId', label: 'Design Request Id', width: 240, render: (row) => <Ellipsis value={row.designRequestId} /> },
    { key: 'clientName', label: 'Client Name', width: 180, render: (row) => <Ellipsis value={row.clientName} /> },
    { key: 'totalAmount', label: 'Total Amount', width: 150, render: (row) => formatMoney(row.totalAmount), getSortValue: (row) => Number(row.totalAmount) || 0 },
    { key: 'status', label: 'Status', width: 190, render: (row) => <StatusPill value={row.status} /> },
  ], []);

  return (
    <div className="il-page">
      <section className="il-header-card">
        <div className="il-header-left">
          <h1 className="il-title">Invoice</h1>
          <span className="il-count">{rows.length} Records</span>
        </div>
        <div className="il-header-right">
          <button type="button" className="il-refresh" aria-label="Refresh" title="Refresh" onClick={() => load(true)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" /><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          <button type="button" className="il-primary-btn" onClick={onNewInvoice}>
            <span aria-hidden="true">+</span><span>New Invoice</span>
          </button>
        </div>
      </section>

      {loadError ? (
        <section className="il-error-card">
          <p className="il-error-text">Failed to load invoices.</p>
          <button type="button" className="il-retry" onClick={() => load(true)}>Retry</button>
        </section>
      ) : (
        <RecordsTable
          className="il-table"
          columns={columns}
          rows={filtered}
          rowKey={(row) => row.invoiceNo}
          searchPlaceholder="Search..."
          searchAriaLabel="Search invoices"
          emptyMessage="No invoices found"
          showFilter={true}
          onFilterClick={openFilter}
          filterActive={filterActive}
          pageSizeOptions={[10, 20, 50]}
          defaultPageSize={10}
          defaultSortKey="invoiceNo"
          defaultSortDir="desc"
          getRowActions={(row) => [
            { label: 'View', onClick: () => showToast({ type: 'warning', message: 'View is coming soon' }) },
            { label: 'Edit', onClick: () => showToast({ type: 'warning', message: 'Edit is coming soon' }) },
            { label: 'Download PDF', onClick: () => showToast({ type: 'warning', message: 'Download PDF is coming soon' }) },
            { label: 'Delete', danger: true, onClick: onDelete },
          ]}
          minWidth={1400}
        />
      )}

      {showFilter && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Filter" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowFilter(false); }}>
          <div className="cf-modal il-filter-modal" style={{ width: 'min(770px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <div className="cf-modal__body" style={{ maxHeight: 'none' }}>
              <div className="il-filter-field">
                <label className="cf-label">Status</label>
                <Dropdown
                  id="il-filter-status"
                  label="Status"
                  options={STATUS_OPTIONS.map((s) => ({ value: s, label: s }))}
                  value={draftStatus}
                  placeholder="Select Status"
                  onChange={setDraftStatus}
                  className="il-status-dd"
                  menuClassName="il-status-dd-menu"
                />
              </div>
            </div>
            <div className="cf-modal__footer il-filter-footer">
              <button type="button" className="cf-btn cf-btn--outline il-filter-btn" onClick={resetFilter}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid il-filter-btn" onClick={applyFilter}>Apply</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

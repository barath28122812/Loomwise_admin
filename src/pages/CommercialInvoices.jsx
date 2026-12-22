import { useMemo, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import Dropdown from '../components/Dropdown';
import Toast, { useToast } from '../components/Toast';
import { loadCommercialInvoices, formatMoney } from '../data/commercialInvoices';
import '../components/FilterModal.css';
import './CommercialInvoices.css';

const STATUS_OPTIONS = ['Pending Payment', 'Paid', 'Partially Paid', 'Open', 'Overdue', 'Pending Review'];

function StatusPill({ value }) {
  const v = String(value || '');
  const cls =
    v === 'Pending Payment' ? 'ci2-status--amber'
      : v === 'Paid' ? 'ci2-status--green'
        : v === 'Partially Paid' ? 'ci2-status--light-orange'
          : v === 'Open' ? 'ci2-status--blue'
            : v === 'Overdue' ? 'ci2-status--red'
              : v === 'Pending Review' ? 'ci2-status--purple'
                : 'ci2-status--grey';
  return <span className={`ci2-status ${cls}`}>{v || '-'}</span>;
}

function Ellipsis({ value }) {
  const text = value || '-';
  return <span className="ci2-ellipsis" title={text}>{text}</span>;
}

export default function CommercialInvoices() {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows, setRows] = useState(() => loadCommercialInvoices());

  const [showFilter, setShowFilter] = useState(false);
  const [draftStatus, setDraftStatus] = useState('');
  const [appliedStatus, setAppliedStatus] = useState('');

  const refresh = () => {
    setRows(loadCommercialInvoices());
    showToast({ type: 'success', message: 'Commercial invoices refreshed' });
  };

  const filtered = useMemo(() => rows.filter((row) => !appliedStatus || row.status === appliedStatus), [rows, appliedStatus]);
  const filterActive = Boolean(appliedStatus);

  const openFilter = () => { setDraftStatus(appliedStatus); setShowFilter(true); };
  const applyFilter = () => { setAppliedStatus(draftStatus); setShowFilter(false); };
  const resetFilter = () => { setDraftStatus(''); setAppliedStatus(''); setShowFilter(false); };

  const columns = useMemo(() => [
    { key: 'poId', label: 'PO ID', width: 130 },
    { key: 'vendor', label: 'Vendor', width: 180, render: (row) => <Ellipsis value={row.vendor} /> },
    { key: 'orderNumber', label: 'Order Number', width: 150 },
    { key: 'distributor', label: 'Distributor', width: 240, render: (row) => <Ellipsis value={row.distributor} /> },
    { key: 'designRequestCode', label: 'Design request code', width: 240, render: (row) => <Ellipsis value={row.designRequestCode} /> },
    { key: 'total', label: 'Total', width: 140, render: (row) => <span className="ci2-total">{formatMoney(row.total)}</span>, getSortValue: (row) => Number(row.total) || 0 },
    { key: 'status', label: 'Status', width: 180, render: (row) => <StatusPill value={row.status} /> },
  ], []);

  return (
    <div className="ci2-page">
      <section className="ci2-header-card">
        <div className="ci2-header-left">
          <h1 className="ci2-title">Commercial Invoices</h1>
          <span className="ci2-count">{rows.length} Records</span>
        </div>
        <div className="ci2-header-right">
          <button type="button" className="ci2-refresh" aria-label="Refresh" title="Refresh" onClick={refresh}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" /><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
        </div>
      </section>

      <RecordsTable
        className="ci2-table"
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.poId}
        searchPlaceholder="Search Commercial Invoices..."
        searchAriaLabel="Search commercial invoices"
        searchKeys={['poId', 'vendor', 'orderNumber', 'distributor', 'designRequestCode']}
        emptyMessage="No commercial invoices found"
        emptyContent={(
          <div className="ci2-empty">
            <span className="ci2-empty__icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="9" y1="13" x2="15" y2="13" />
                <line x1="9" y1="17" x2="15" y2="17" />
              </svg>
            </span>
            <span className="ci2-empty__text">No commercial invoices found</span>
          </div>
        )}
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={filterActive}
        pageSizeOptions={[10, 20, 50]}
        defaultPageSize={10}
        defaultSortKey="poId"
        defaultSortDir="desc"
        getRowActions={(row) => [
          { label: 'View', onClick: () => showToast({ type: 'warning', message: 'View is coming soon' }) },
          { label: 'Download PDF', onClick: () => showToast({ type: 'warning', message: 'Download PDF is coming soon' }) },
          { label: 'Mark as Paid', onClick: () => { setRows((prev) => prev.map((r) => r.poId === row.poId ? { ...r, status: 'Paid' } : r)); showToast({ type: 'success', message: 'Marked as paid' }); } },
        ]}
        minWidth={1260}
      />

      {showFilter && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Filter" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowFilter(false); }}>
          <div className="cf-modal ci2-filter-modal" style={{ width: 'min(770px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <div className="cf-modal__body" style={{ maxHeight: 'none' }}>
              <div className="ci2-filter-field">
                <label className="cf-label">Status</label>
                <Dropdown
                  id="ci2-filter-status"
                  label="Status"
                  options={STATUS_OPTIONS.map((s) => ({ value: s, label: s }))}
                  value={draftStatus}
                  placeholder="Select Status"
                  onChange={setDraftStatus}
                  className="ci2-status-dd"
                  menuClassName="ci2-status-dd-menu"
                />
              </div>
            </div>
            <div className="cf-modal__footer ci2-filter-footer">
              <button type="button" className="cf-btn cf-btn--outline ci2-filter-btn" onClick={resetFilter}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid ci2-filter-btn" onClick={applyFilter}>Apply</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

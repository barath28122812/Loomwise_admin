import { useEffect, useMemo, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import DatePicker from '../components/DatePicker';
import Dropdown from '../components/Dropdown';
import Toast, { useToast } from '../components/Toast';
import { loadOrders, saveOrders } from '../data/orders';
import '../components/FilterModal.css';
import './OrderList.css';

const STATUS_OPTIONS = [
  'Draft',
  'Pending Acceptance',
  'Pending Approval',
  'Pending Review',
  'Awaiting Payment',
  'Order Initiated',
  'Order Processed',
  'Ordered',
  'In Production',
  'Production Completed',
  'Packed',
  'Partially Shipped',
  'Shipped',
  'Delivered',
  'Partially Invoiced',
  'Invoiced',
  'Paid',
  'Hold',
  'Closed',
];

const ACTION_REQUIRED = new Set(['Draft', 'Pending Acceptance', 'Pending Approval', 'Pending Review', 'Awaiting Payment', 'Hold']);
const DASH = '\u2014';

function displayValue(value) {
  return value == null || String(value).trim() === '' ? DASH : value;
}

function TextCell({ value }) {
  const text = displayValue(value);
  return <span className="ol-ellipsis" title={String(text)}>{text}</span>;
}

function StatusPill({ value }) {
  const v = String(value || '');
  const cls =
    ['Draft', 'Hold', 'Closed'].includes(v) ? 'ol-status--grey'
      : ['Pending Acceptance', 'Pending Approval', 'Pending Review', 'Awaiting Payment'].includes(v) ? 'ol-status--amber'
        : ['In Production', 'Packed', 'Production Completed', 'Order Initiated', 'Order Processed', 'Ordered'].includes(v) ? 'ol-status--orange'
          : ['Shipped', 'Delivered', 'Partially Shipped'].includes(v) ? 'ol-status--blue'
            : ['Paid', 'Invoiced', 'Partially Invoiced'].includes(v) ? 'ol-status--green'
              : 'ol-status--grey';
  return <span className={`ol-status ${cls}`}>{v || '-'}</span>;
}

function parseDateOnly(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function OrderList({ onNewOrder }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows, setRows] = useState(() => loadOrders());

  const [showFilter, setShowFilter] = useState(false);
  const [draftFrom, setDraftFrom] = useState('');
  const [draftTo, setDraftTo] = useState('');
  const [draftStatus, setDraftStatus] = useState('');
  const [draftActionRequired, setDraftActionRequired] = useState(false);
  const [appliedFrom, setAppliedFrom] = useState('');
  const [appliedTo, setAppliedTo] = useState('');
  const [appliedStatus, setAppliedStatus] = useState('');
  const [appliedActionRequired, setAppliedActionRequired] = useState(false);
  const [dateError, setDateError] = useState('');

  useEffect(() => { saveOrders(rows); }, [rows]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('loomwise-order-toast') === 'created') {
        sessionStorage.removeItem('loomwise-order-toast');
        showToast({ type: 'success', message: 'Order created successfully' });
      }
    } catch { /* ignore */ }
  }, [showToast]);

  const refresh = () => {
    setRows(loadOrders());
    showToast({ type: 'success', message: 'Orders refreshed' });
  };

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      const created = parseDateOnly(row.createdAt);
      if (appliedFrom && (!created || created < appliedFrom)) return false;
      if (appliedTo && (!created || created > appliedTo)) return false;
      if (appliedStatus && row.status !== appliedStatus) return false;
      if (appliedActionRequired && !ACTION_REQUIRED.has(row.status)) return false;
      return true;
    });
  }, [rows, appliedFrom, appliedTo, appliedStatus, appliedActionRequired]);

  const filterActive = Boolean(appliedFrom || appliedTo || appliedStatus || appliedActionRequired);

  const openFilter = () => {
    setDraftFrom(appliedFrom);
    setDraftTo(appliedTo);
    setDraftStatus(appliedStatus);
    setDraftActionRequired(appliedActionRequired);
    setDateError('');
    setShowFilter(true);
  };

  const applyFilter = () => {
    if (draftFrom && draftTo && draftTo < draftFrom) {
      setDateError('To date cannot be before From date.');
      return;
    }
    setAppliedFrom(draftFrom);
    setAppliedTo(draftTo);
    setAppliedStatus(draftStatus);
    setAppliedActionRequired(draftActionRequired);
    setShowFilter(false);
  };

  const resetFilter = () => {
    setDraftFrom(''); setDraftTo(''); setDraftStatus(''); setDraftActionRequired(false); setDateError('');
    setAppliedFrom(''); setAppliedTo(''); setAppliedStatus(''); setAppliedActionRequired(false);
    setShowFilter(false);
  };

  const onDelete = (row) => {
    if (!window.confirm(`Delete order ${row.orderId}?`)) return;
    setRows((prev) => prev.filter((r) => r.orderId !== row.orderId));
    showToast({ type: 'success', message: 'Order deleted' });
  };

  const columns = useMemo(() => [
    { key: 'orderId', label: 'Order ID', width: 140 },
    { key: 'orderType', label: 'Order Type', width: 130, render: (row) => <TextCell value={row.orderType} /> },
    { key: 'quoteReferenceNumber', label: 'Quote Reference Number', width: 220, render: (row) => <TextCell value={row.quoteReferenceNumber} /> },
    { key: 'distributor', label: 'Distributor', width: 170, render: (row) => <TextCell value={row.distributor} /> },
    { key: 'clientName', label: 'Client Name', width: 190, sortable: false, render: (row) => <TextCell value={row.clientName} /> },
    { key: 'designRequest', label: 'Design Request Id', width: 260, sortable: false, render: (row) => <TextCell value={row.designRequest || row.designRequestId} /> },
    { key: 'status', label: 'Status', width: 180, sortable: false, render: (row) => <StatusPill value={row.status} /> },
  ], []);

  return (
    <div className="ol-page">
      <section className="ol-header-card">
        <div className="ol-header-left">
          <h1 className="ol-title">Orders</h1>
          <span className="ol-count">{rows.length} Records</span>
        </div>
        <div className="ol-header-right">
          <button type="button" className="ol-refresh" aria-label="Refresh" title="Refresh" onClick={refresh}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" /><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          <button type="button" className="ol-primary-btn" onClick={onNewOrder}>
            <span aria-hidden="true">+</span><span>New Order</span>
          </button>
        </div>
      </section>

      <RecordsTable
        className="ol-table"
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.orderId}
        searchPlaceholder="Search"
        searchAriaLabel="Search orders"
        emptyMessage="No orders found"
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={filterActive}
        pageSizeOptions={[10, 20, 50]}
        defaultPageSize={10}
        defaultSortKey="orderId"
        defaultSortDir="desc"
        getRowActions={(row) => [
          { label: 'View', onClick: () => showToast({ type: 'warning', message: 'View is coming soon' }) },
          { label: 'Edit', onClick: () => showToast({ type: 'warning', message: 'Edit is coming soon' }) },
          { label: 'Delete', danger: true, onClick: onDelete },
        ]}
        minWidth={1260}
      />

      {showFilter && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Filter" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowFilter(false); }}>
          <div className="cf-modal ol-filter-modal" style={{ width: 'min(770px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <div className="cf-modal__body" style={{ maxHeight: 'none' }}>
              <div className="ol-filter-grid">
                <div className="ol-filter-field">
                  <label className="cf-label">From</label>
                  <DatePicker id="ol-filter-from" label="From" value={draftFrom} onChange={(v) => { setDraftFrom(v); setDateError(''); }} placeholder="dd/mm/yy" />
                </div>
                <div className="ol-filter-field">
                  <label className="cf-label">To</label>
                  <DatePicker id="ol-filter-to" label="To" value={draftTo} onChange={(v) => { setDraftTo(v); setDateError(''); }} minDate={draftFrom || ''} placeholder="dd/mm/yy" />
                </div>
              </div>
              {dateError && <p className="ol-date-error">{dateError}</p>}

              <div className="ol-filter-field ol-filter-field--status">
                <label className="cf-label">Status</label>
                <div className="ol-status-dd-wrap">
                  <Dropdown
                    id="ol-filter-status"
                    label="Status"
                    options={STATUS_OPTIONS.map((s) => ({ value: s, label: s }))}
                    value={draftStatus}
                    placeholder="Select Status"
                    onChange={setDraftStatus}
                    className="ol-status-dd"
                    menuClassName="ol-status-dd-menu"
                  />
                </div>
              </div>

              <div className="ol-filter-divider" />
              <div className="ol-action-row">
                <span className="ol-action-row__label">Is Action Required</span>
                <button type="button" className={`ol-toggle ${draftActionRequired ? 'ol-toggle--on' : ''}`} aria-pressed={draftActionRequired} aria-label="Is Action Required" onClick={() => setDraftActionRequired((v) => !v)}>
                  <span className="ol-toggle__knob" />
                </button>
              </div>
            </div>
            <div className="cf-modal__footer ol-filter-footer">
              <button type="button" className="cf-btn cf-btn--outline ol-filter-btn" onClick={resetFilter}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid ol-filter-btn" onClick={applyFilter}>Apply</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

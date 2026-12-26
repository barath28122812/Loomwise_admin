import { useEffect, useMemo, useRef, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import Dropdown from '../components/Dropdown';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import { loadShipments, saveShipments, formatDateMDY } from '../data/shipments';
import '../components/FilterModal.css';
import './Shipments.css';

const TYPE_OPTIONS = ['All Shipments', 'Inbound', 'Outbound', 'Direct'];
const STATUS_OPTIONS = ['Shipped', 'Revision Requested', 'Delivered', 'Pending Review', 'In Transit', 'Out for Delivery'];

function typeFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const t = (params.get('type') || '').toLowerCase();
  if (t === 'inbound') return 'Inbound';
  if (t === 'outbound') return 'Outbound';
  if (t === 'direct') return 'Direct';
  return 'All Shipments';
}
function setTypeInUrl(type) {
  const url = new URL(window.location.href);
  if (!type || type === 'All Shipments') url.searchParams.delete('type');
  else url.searchParams.set('type', type.toLowerCase());
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
}

function StatusPill({ value }) {
  const v = String(value || '');
  const cls = {
    'Shipped': 'sh-status--blue',
    'Revision Requested': 'sh-status--orange',
    'Delivered': 'sh-status--green',
    'Pending Review': 'sh-status--amber',
    'In Transit': 'sh-status--purple',
    'Out for Delivery': 'sh-status--teal',
  }[v] || 'sh-status--grey';
  return <span className={`sh-status ${cls}`}>{v || '—'}</span>;
}
function Ellipsis({ value }) {
  const text = value == null || String(value).trim() === '' ? '—' : String(value);
  return <span className="sh-ellipsis" title={text}>{text}</span>;
}
function parseDateOnly(iso) {
  if (!iso) return '';
  const s = String(iso).trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return '';
  const y=d.getFullYear(); const mo=String(d.getMonth()+1).padStart(2,'0'); const da=String(d.getDate()).padStart(2,'0');
  return `${y}-${mo}-${da}`;
}

const EyeIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

export default function Shipments({ onCreate, onView }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows, setRows] = useState(() => loadShipments());
  const [typeFilter, setTypeFilter] = useState(() => typeFromUrl());
  const [typeOpen, setTypeOpen] = useState(false);
  const typeRef = useRef(null);

  const [showFilter, setShowFilter] = useState(false);
  const [draftFrom, setDraftFrom] = useState('');
  const [draftTo, setDraftTo] = useState('');
  const [draftStatus, setDraftStatus] = useState('');
  const [appliedFrom, setAppliedFrom] = useState('');
  const [appliedTo, setAppliedTo] = useState('');
  const [appliedStatus, setAppliedStatus] = useState('');
  const [dateError, setDateError] = useState('');

  useEffect(() => { saveShipments(rows); }, [rows]);
  useEffect(() => {
    const sync = () => setTypeFilter(typeFromUrl());
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  useEffect(() => {
    if (!typeOpen) return undefined;
    const onDown = (e) => { if (typeRef.current && !typeRef.current.contains(e.target)) setTypeOpen(false); };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [typeOpen]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('loomwise-shipment-toast') === 'created') {
        sessionStorage.removeItem('loomwise-shipment-toast');
        showToast({ type: 'success', message: 'Shipment created successfully' });
      }
    } catch { /* ignore */ }
  }, [showToast]);

  const refresh = () => { setRows(loadShipments()); showToast({ type: 'success', message: 'Shipments refreshed' }); };

  const filtered = useMemo(() => rows.filter((row) => {
    if (typeFilter !== 'All Shipments' && String(row.type || '').toUpperCase() !== typeFilter.toUpperCase()) return false;
    const shipped = parseDateOnly(row.shippedOn);
    if (appliedFrom && (!shipped || shipped < appliedFrom)) return false;
    if (appliedTo && (!shipped || shipped > appliedTo)) return false;
    if (appliedStatus && row.status !== appliedStatus) return false;
    return true;
  }), [rows, typeFilter, appliedFrom, appliedTo, appliedStatus]);

  const filterActive = Boolean(appliedFrom || appliedTo || appliedStatus);

  const chooseType = (t) => { setTypeFilter(t); setTypeInUrl(t); setTypeOpen(false); };

  const openFilter = () => { setDraftFrom(appliedFrom); setDraftTo(appliedTo); setDraftStatus(appliedStatus); setDateError(''); setShowFilter(true); };
  const applyFilter = () => {
    if (draftFrom && draftTo && draftTo < draftFrom) { setDateError('Shipped To cannot be before Shipped From.'); return; }
    setAppliedFrom(draftFrom); setAppliedTo(draftTo); setAppliedStatus(draftStatus); setShowFilter(false);
  };
  const resetFilter = () => { setDraftFrom(''); setDraftTo(''); setDraftStatus(''); setDateError(''); setAppliedFrom(''); setAppliedTo(''); setAppliedStatus(''); setShowFilter(false); };

  const onDelete = (row) => {
    if (!window.confirm(`Delete shipment ${row.shipmentId}?`)) return;
    setRows((prev) => prev.filter((r) => r.shipmentId !== row.shipmentId));
    showToast({ type: 'success', message: 'Shipment deleted' });
  };

  const columns = useMemo(() => [
    { key: 'shipmentId', label: 'Shipment Id', width: 140, render: (row) => <Ellipsis value={row.shipmentId} /> },
    { key: 'vendor', label: 'Vendor', width: 180, render: (row) => <Ellipsis value={row.vendor} /> },
    { key: 'poNo', label: 'PO No', width: 130, render: (row) => <Ellipsis value={row.poNo} /> },
    { key: 'drCode', label: 'DR Code', width: 130, render: (row) => <Ellipsis value={row.drCode} /> },
    { key: 'type', label: 'Type', width: 120, render: (row) => <span className="sh-upper">{row.type ? String(row.type).toUpperCase() : '—'}</span> },
    { key: 'fulfillment', label: 'Fulfillment', width: 130, sortable: false, render: (row) => <span className="sh-upper">{row.fulfillment ? String(row.fulfillment).toUpperCase() : '—'}</span> },
    { key: 'client', label: 'Client', width: 180, sortable: false, render: (row) => <Ellipsis value={row.client} /> },
    { key: 'shippedOn', label: 'Shipped On', width: 140, sortable: false, render: (row) => row.shippedOn ? formatDateMDY(row.shippedOn) : '—', getSortValue: (row) => parseDateOnly(row.shippedOn) || '' },
    { key: 'status', label: 'Status', width: 170, sortable: false, render: (row) => <StatusPill value={row.status} /> },
  ], []);
  return (
    <div className="sh-page">
      <section className="sh-header-card">
        <div className="sh-header-left">
          <h1 className="sh-title">Shipment</h1>
          <span className="sh-count">{filtered.length} Records</span>
          <div className="sh-type-wrap" ref={typeRef}>
            <button type="button" className={`sh-type-btn ${typeOpen ? 'sh-type-btn--open' : ''}`} aria-haspopup="listbox" aria-expanded={typeOpen} onClick={() => setTypeOpen((v) => !v)}>
              <span>{typeFilter}</span>
              <svg className={`sh-type-caret ${typeOpen ? 'sh-type-caret--open' : ''}`} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
            {typeOpen && (
              <div className="sh-type-menu" role="listbox" aria-label="Shipment type">
                {TYPE_OPTIONS.map((opt) => (
                  <button key={opt} type="button" role="option" aria-selected={typeFilter === opt} className={`sh-type-option ${typeFilter === opt ? 'sh-type-option--selected' : ''}`} onClick={() => chooseType(opt)}>
                    <span className="sh-type-option__label">{opt}</span>
                    {typeFilter === opt && (
                      <svg className="sh-type-option__tick" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="sh-header-right">
          <button type="button" className="sh-refresh" aria-label="Refresh" title="Refresh" onClick={refresh}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" /><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          <button type="button" className="sh-primary-btn" onClick={onCreate}>New Outbound Shipment</button>
        </div>
      </section>

      <RecordsTable
        className="sh-table"
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.shipmentId}
        searchPlaceholder="Search"
        searchAriaLabel="Search shipments"
        emptyMessage="No shipments found"
        emptyContent={(
          <div className="sh-empty">
            <span className="sh-empty__icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 4v4h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
            </span>
            <span className="sh-empty__text">No shipments found</span>
          </div>
        )}
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={filterActive}
        pageSizeOptions={[10, 20, 50]}
        defaultPageSize={10}
        defaultSortKey="shipmentId"
        defaultSortDir="desc"
        portalRowActions={true}
        getRowActions={(row) => [
          { label: 'View', icon: <EyeIcon />, onClick: () => onView && onView(row) },
          { label: 'Edit', onClick: () => showToast({ type: 'warning', message: 'Edit is coming soon' }) },
          { label: 'Delete', danger: true, onClick: onDelete },
        ]}
        minWidth={1320}
      />

      {showFilter && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Filter" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowFilter(false); }}>
          <div className="cf-modal sh-filter-modal" style={{ width: 'min(770px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="cf-modal__body" style={{ maxHeight: 'none' }}>
              <div className="sh-filter-grid">
                <div className="sh-filter-field">
                  <label className="cf-label">Shipped From</label>
                  <DatePicker id="sh-filter-from" label="Shipped From" value={draftFrom} onChange={(v) => { setDraftFrom(v); setDateError(''); }} placeholder="dd/mm/yy" />
                </div>
                <div className="sh-filter-field">
                  <label className="cf-label">Shipped To</label>
                  <DatePicker id="sh-filter-to" label="Shipped To" value={draftTo} onChange={(v) => { setDraftTo(v); setDateError(''); }} minDate={draftFrom || ''} placeholder="dd/mm/yy" />
                </div>
              </div>
              {dateError && <p className="sh-date-error">{dateError}</p>}
              <div className="sh-filter-grid sh-filter-grid--status">
                <div className="sh-filter-field">
                  <label className="cf-label">Status</label>
                  <Dropdown id="sh-filter-status" label="Status" options={STATUS_OPTIONS.map((s)=>({value:s,label:s}))} value={draftStatus} placeholder="Select Status" onChange={setDraftStatus} className="sh-status-dd" menuClassName="sh-status-dd-menu" />
                </div>
                <div />
              </div>
            </div>
            <div className="cf-modal__footer sh-filter-footer">
              <button type="button" className="cf-btn cf-btn--outline sh-filter-btn" onClick={resetFilter}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid sh-filter-btn" onClick={applyFilter}>Apply</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

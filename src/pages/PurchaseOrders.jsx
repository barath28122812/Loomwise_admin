import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import RecordsTable from '../components/RecordsTable';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import { loadPurchaseOrders, savePurchaseOrders, formatPoCreatedAt } from '../data/purchaseOrders';
import '../components/FilterModal.css';
import './PurchaseOrders.css';

const STATUS_OPTIONS = [
  'Draft',
  'Order Initiated',
  'Yet to Accept',
  'In Production',
  'Packed',
  'Partially Packed',
  'Shipped',
  'Delivered',
  'Closed',
  'Cancelled',
  'Production Completed',
  'Partially Shipped',
  'Partially Invoiced',
  'Invoiced',
];
const DASH = '\u2014';

function parseDateOnly(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function StatusPill({ value }) {
  const v = String(value || '');
  return <span className={`po-status po-status--${v.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>{v || DASH}</span>;
}

function TextCell({ value }) {
  const text = value == null || String(value).trim() === '' ? DASH : value;
  return <span className="po-ellipsis" title={String(text)}>{text}</span>;
}

function CreatedByCell({ row }) {
  const createdAt = formatPoCreatedAt(row.createdAt);
  const text = `${row.createdBy || DASH} • ${createdAt === '-' ? DASH : createdAt}`;
  return <span className="po-ellipsis" title={text}>{text}</span>;
}

function StatusMultiSelect({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [pos, setPos] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const updatePos = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = rect.width;
    const desired = 340;
    const below = window.innerHeight - rect.bottom - 12;
    const above = rect.top - 12;
    const openAbove = below < desired && above > below;
    const maxHeight = Math.max(180, Math.min(desired, openAbove ? above : below));
    setPos({ left: rect.left, width, top: openAbove ? Math.max(8, rect.top - maxHeight - 8) : rect.bottom + 8, maxHeight });
  };

  useLayoutEffect(() => {
    if (!open) return undefined;
    updatePos();
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    return () => { window.removeEventListener('resize', updatePos); window.removeEventListener('scroll', updatePos, true); };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  const visible = STATUS_OPTIONS.filter((s) => s.toLowerCase().includes(search.trim().toLowerCase()));
  const toggle = (s) => onChange(value.includes(s) ? value.filter((x) => x !== s) : [...value, s]);

  return (
    <div className="po-ms">
      <button ref={triggerRef} type="button" className={`po-ms__trigger ${open ? 'po-ms__trigger--open' : ''}`} onClick={() => setOpen((v) => !v)}>
        <span className="po-ms__value">
          {value.length === 0 ? <span className="po-ms__placeholder">Select Status</span> : (
            <span className="po-ms__chips">
              {value.slice(0, 2).map((s) => <span key={s} className="po-ms__chip">{s}</span>)}
              {value.length > 2 && <span className="po-ms__chip po-ms__chip--more">+{value.length - 2}</span>}
            </span>
          )}
        </span>
        <span className={`po-ms__chevron ${open ? 'po-ms__chevron--open' : ''}`} aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
        </span>
      </button>
      {open && pos && createPortal(
        <div ref={menuRef} className="po-ms__menu" style={{ position: 'fixed', left: pos.left, top: pos.top, width: pos.width, maxHeight: pos.maxHeight, zIndex: 5000 }}>
          <div className="po-ms__search-wrap">
            <input className="po-ms__search" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button type="button" className="po-ms__clear" onClick={() => onChange([])}>Clear all</button>
          <div className="po-ms__options">
            {visible.map((s) => {
              const checked = value.includes(s);
              return (
                <label key={s} className="po-ms__option">
                  <input type="checkbox" checked={checked} onChange={() => toggle(s)} />
                  <span className={`po-ms__box ${checked ? 'po-ms__box--checked' : ''}`} aria-hidden="true">
                    {checked && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
                  </span>
                  <span className="po-ms__label">{s}</span>
                </label>
              );
            })}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
export default function PurchaseOrders({ onCreate }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows, setRows] = useState(() => loadPurchaseOrders());

  const [showFilter, setShowFilter] = useState(false);
  const [draftFrom, setDraftFrom] = useState('');
  const [draftTo, setDraftTo] = useState('');
  const [draftStatuses, setDraftStatuses] = useState([]);
  const [appliedFrom, setAppliedFrom] = useState('');
  const [appliedTo, setAppliedTo] = useState('');
  const [appliedStatuses, setAppliedStatuses] = useState([]);
  const [dateError, setDateError] = useState('');

  useEffect(() => { savePurchaseOrders(rows); }, [rows]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const createdPo = params.get('created');
    if (!createdPo || !rows.some((row) => row.poNumber === createdPo)) return;
    showToast({ type: 'success', message: `Purchase order ${createdPo} created successfully` });
    params.delete('created');
    const query = params.toString();
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
  }, [rows, showToast]);

  const refresh = () => {
    setRows(loadPurchaseOrders());
    showToast({ type: 'success', message: 'Purchase orders refreshed' });
  };

  const filtered = useMemo(() => rows.filter((row) => {
    const created = parseDateOnly(row.createdAt);
    if (appliedFrom && (!created || created < appliedFrom)) return false;
    if (appliedTo && (!created || created > appliedTo)) return false;
    if (appliedStatuses.length > 0 && !appliedStatuses.includes(row.status)) return false;
    return true;
  }), [rows, appliedFrom, appliedTo, appliedStatuses]);

  const filterActive = Boolean(appliedFrom || appliedTo || appliedStatuses.length > 0);

  const openFilter = () => {
    setDraftFrom(appliedFrom); setDraftTo(appliedTo); setDraftStatuses([...appliedStatuses]); setDateError(''); setShowFilter(true);
  };
  const applyFilter = () => {
    if (draftFrom && draftTo && draftTo < draftFrom) { setDateError('To date cannot be before From date.'); return; }
    setAppliedFrom(draftFrom); setAppliedTo(draftTo); setAppliedStatuses([...draftStatuses]); setShowFilter(false);
  };
  const resetFilter = () => {
    setDraftFrom(''); setDraftTo(''); setDraftStatuses([]); setDateError('');
    setAppliedFrom(''); setAppliedTo(''); setAppliedStatuses([]); setShowFilter(false);
  };

  const onDelete = (row) => {
    if (!window.confirm(`Delete purchase order ${row.poNumber}?`)) return;
    setRows((prev) => prev.filter((r) => r.poNumber !== row.poNumber));
    showToast({ type: 'success', message: 'Purchase order deleted' });
  };

  const columns = useMemo(() => [
    { key: 'poNumber', label: 'PO Number', width: 150, render: (row) => <TextCell value={row.poNumber} /> },
    { key: 'salesOrderNo', label: 'Sales Order No', width: 160, render: (row) => <TextCell value={row.salesOrderNo} /> },
    { key: 'vendor', label: 'Vendor', width: 180, render: (row) => <TextCell value={row.vendor} /> },
    { key: 'clientName', label: 'Client Name', width: 180, render: (row) => <TextCell value={row.clientName} /> },
    { key: 'distributor', label: 'Distributor', width: 180, render: (row) => <TextCell value={row.distributor} /> },
    { key: 'createdBy', label: 'Created By', width: 260, render: (row) => <CreatedByCell row={row} />, getSortValue: (row) => row.createdAt || '' },
    { key: 'status', label: 'Status', width: 160, render: (row) => <StatusPill value={row.status} /> },
  ], []);

  return (
    <div className="po-page">
      <section className="po-header-card">
        <div className="po-header-left">
          <h1 className="po-title">Purchase Orders</h1>
          <span className="po-count">{rows.length} Records</span>
        </div>
        <div className="po-header-right">
          <button type="button" className="po-refresh" aria-label="Refresh" title="Refresh" onClick={refresh}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" /><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          <button type="button" className="po-primary-btn" onClick={onCreate}>
            <span aria-hidden="true">+</span><span>Create Purchase Order</span>
          </button>
        </div>
      </section>

      <RecordsTable
        className="po-table"
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.poNumber}
        searchPlaceholder="Search"
        searchAriaLabel="Search purchase orders"
        emptyMessage="No purchase orders found"
        emptyContent={(
          <div className="po-empty">
            <span className="po-empty__icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>
              </svg>
            </span>
            <span className="po-empty__text">No purchase orders found</span>
          </div>
        )}
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={filterActive}
        pageSizeOptions={[10, 20, 50]}
        defaultPageSize={10}
        defaultSortKey="createdBy"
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
          <div className="cf-modal po-filter-modal" style={{ width: 'min(770px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="cf-modal__body" style={{ maxHeight: 'none' }}>
              <div className="po-filter-grid">
                <div className="po-filter-field">
                  <label className="cf-label">From</label>
                  <DatePicker id="po-filter-from" label="From" value={draftFrom} onChange={(v) => { setDraftFrom(v); setDateError(''); }} placeholder="dd/mm/yy" />
                </div>
                <div className="po-filter-field">
                  <label className="cf-label">To</label>
                  <DatePicker id="po-filter-to" label="To" value={draftTo} onChange={(v) => { setDraftTo(v); setDateError(''); }} minDate={draftFrom || ''} placeholder="dd/mm/yy" />
                </div>
              </div>
              {dateError && <p className="po-date-error">{dateError}</p>}

              <div className="po-filter-field po-filter-field--status">
                <label className="cf-label">Status</label>
                <StatusMultiSelect value={draftStatuses} onChange={setDraftStatuses} />
              </div>
            </div>
            <div className="cf-modal__footer po-filter-footer">
              <button type="button" className="cf-btn cf-btn--outline po-filter-btn" onClick={resetFilter}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid po-filter-btn" onClick={applyFilter}>Apply</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

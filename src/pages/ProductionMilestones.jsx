import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import RecordsTable from '../components/RecordsTable';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import { loadProductionMilestones, formatDateMDY } from '../data/productionMilestones';
import '../components/FilterModal.css';
import './ProductionMilestones.css';

const STATUS_OPTIONS = ['Pending', 'In Progress', 'Completed'];

function parseMDY(isoOrMdy) {
  if (!isoOrMdy) return null;
  const s = String(isoOrMdy).trim();
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  const mdy = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (mdy) return new Date(Number(mdy[3]), Number(mdy[1]) - 1, Number(mdy[2]));
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function toDateOnly(d) { if (!d) return ''; const y=d.getFullYear(); const m=String(d.getMonth()+1).padStart(2,'0'); const day=String(d.getDate()).padStart(2,'0'); return `${y}-${m}-${day}`; }
function isActionRequired(row) {
  if (row.status === 'Completed') return false;
  if (row.status === 'Pending') return true;
  const dd = parseMDY(row.deliveryDate);
  if (!dd) return false;
  const today = new Date(); today.setHours(0,0,0,0);
  return dd < today;
}

function StatusPill({ value }) {
  const v = String(value || '');
  const cls = v === 'Completed' ? 'pm-status--green' : v === 'In Progress' ? 'pm-status--orange' : 'pm-status--amber';
  return <span className={`pm-status ${cls}`}>{v || '-'}</span>;
}

function Ellipsis({ value }) {
  const text = value || '-';
  return <span className="pm-ellipsis" title={text}>{text}</span>;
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
    const desired = 320;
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
    <div className="pm-ms">
      <button ref={triggerRef} type="button" className={`pm-ms__trigger ${open ? 'pm-ms__trigger--open' : ''}`} onClick={() => setOpen((v) => !v)}>
        <span className="pm-ms__value">
          {value.length === 0 ? <span className="pm-ms__placeholder">Select Status</span> : (
            <span className="pm-ms__chips">
              {value.map((s) => <span key={s} className="pm-ms__chip">{s}</span>)}
            </span>
          )}
        </span>
        <span className={`pm-ms__chevron ${open ? 'pm-ms__chevron--open' : ''}`} aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
        </span>
      </button>
      {open && pos && createPortal(
        <div ref={menuRef} className="pm-ms__menu" style={{ position: 'fixed', left: pos.left, top: pos.top, width: pos.width, maxHeight: pos.maxHeight, zIndex: 5000 }}>
          <div className="pm-ms__search-wrap">
            <input className="pm-ms__search" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button type="button" className="pm-ms__clear" onClick={() => onChange([])}>Clear all</button>
          <div className="pm-ms__options">
            {visible.map((s) => {
              const checked = value.includes(s);
              return (
                <label key={s} className="pm-ms__option">
                  <input type="checkbox" checked={checked} onChange={() => toggle(s)} />
                  <span className={`pm-ms__box ${checked ? 'pm-ms__box--checked' : ''}`} aria-hidden="true">
                    {checked && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
                  </span>
                  <span className="pm-ms__label">{s}</span>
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
export default function ProductionMilestones() {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows, setRows] = useState(() => loadProductionMilestones());
  const [showFilter, setShowFilter] = useState(false);
  const [draftFrom, setDraftFrom] = useState('');
  const [draftTo, setDraftTo] = useState('');
  const [draftStatuses, setDraftStatuses] = useState([]);
  const [draftActionRequired, setDraftActionRequired] = useState(false);
  const [appliedFrom, setAppliedFrom] = useState('');
  const [appliedTo, setAppliedTo] = useState('');
  const [appliedStatuses, setAppliedStatuses] = useState([]);
  const [appliedActionRequired, setAppliedActionRequired] = useState(false);
  const [dateError, setDateError] = useState('');

  const refresh = () => { setRows(loadProductionMilestones()); showToast({ type: 'success', message: 'Production milestones refreshed' }); };

  const filtered = useMemo(() => rows.filter((row) => {
    const ordered = toDateOnly(parseMDY(row.orderedOn));
    if (appliedFrom && (!ordered || ordered < appliedFrom)) return false;
    if (appliedTo && (!ordered || ordered > appliedTo)) return false;
    if (appliedStatuses.length > 0 && !appliedStatuses.includes(row.status)) return false;
    if (appliedActionRequired && !isActionRequired(row)) return false;
    return true;
  }), [rows, appliedFrom, appliedTo, appliedStatuses, appliedActionRequired]);

  const filterActive = Boolean(appliedFrom || appliedTo || appliedStatuses.length > 0 || appliedActionRequired);

  const openFilter = () => {
    setDraftFrom(appliedFrom); setDraftTo(appliedTo); setDraftStatuses([...appliedStatuses]); setDraftActionRequired(appliedActionRequired); setDateError(''); setShowFilter(true);
  };
  const applyFilter = () => {
    if (draftFrom && draftTo && draftTo < draftFrom) { setDateError('To date cannot be before From date.'); return; }
    setAppliedFrom(draftFrom); setAppliedTo(draftTo); setAppliedStatuses([...draftStatuses]); setAppliedActionRequired(draftActionRequired); setShowFilter(false);
  };
  const resetFilter = () => {
    setDraftFrom(''); setDraftTo(''); setDraftStatuses([]); setDraftActionRequired(false); setDateError('');
    setAppliedFrom(''); setAppliedTo(''); setAppliedStatuses([]); setAppliedActionRequired(false); setShowFilter(false);
  };

  const columns = useMemo(() => [
    { key: 'ppId', label: 'PP ID', width: 130, render: (row) => <Ellipsis value={row.ppId} /> },
    { key: 'orderNo', label: 'Order No', width: 140, render: (row) => <Ellipsis value={row.orderNo} /> },
    { key: 'designRequestId', label: 'Design Request Id', width: 180, render: (row) => <Ellipsis value={row.designRequestId} /> },
    { key: 'clientName', label: 'Client Name', width: 200, sortable: false, render: (row) => <Ellipsis value={row.clientName} /> },
    { key: 'orderedOn', label: 'Ordered On', width: 140, render: (row) => formatDateMDY(row.orderedOn), getSortValue: (row) => toDateOnly(parseMDY(row.orderedOn)) || '' },
    { key: 'deliveryDate', label: 'Delivery Date', width: 140, render: (row) => formatDateMDY(row.deliveryDate), getSortValue: (row) => toDateOnly(parseMDY(row.deliveryDate)) || '' },
    { key: 'createdBy', label: 'Created By', width: 160, render: (row) => <Ellipsis value={row.createdBy} /> },
    { key: 'status', label: 'Status', width: 140, render: (row) => <StatusPill value={row.status} /> },
  ], []);

  return (
    <div className="pm-page">
      <section className="pm-header-card">
        <div className="pm-header-left">
          <h1 className="pm-title">Production Milestone</h1>
          <span className="pm-count">{rows.length} Records</span>
        </div>
        <div className="pm-header-right">
          <button type="button" className="pm-refresh" aria-label="Refresh" title="Refresh" onClick={refresh}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" /><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
        </div>
      </section>

      <RecordsTable
        className="pm-table"
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.ppId}
        searchPlaceholder="Search"
        searchAriaLabel="Search production milestones"
        searchKeys={['ppId', 'orderNo', 'designRequestId', 'clientName']}
        emptyMessage="No production milestones found"
        emptyContent={(
          <div className="pm-empty">
            <span className="pm-empty__icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>
            </span>
            <span className="pm-empty__text">No production milestones found</span>
          </div>
        )}
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={filterActive}
        pageSizeOptions={[10, 20, 50]}
        defaultPageSize={10}
        defaultSortKey="orderedOn"
        defaultSortDir="desc"
        getRowActions={() => [
          { label: 'View', onClick: () => showToast({ type: 'warning', message: 'View is coming soon' }) },
          { label: 'Update Milestone', onClick: () => showToast({ type: 'warning', message: 'Update Milestone is coming soon' }) },
        ]}
        minWidth={1260}
      />

      {showFilter && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Filter" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowFilter(false); }}>
          <div className="cf-modal pm-filter-modal" style={{ width: 'min(770px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="cf-modal__body" style={{ maxHeight: 'none' }}>
              <div className="pm-filter-grid">
                <div className="pm-filter-field">
                  <label className="cf-label">From</label>
                  <DatePicker id="pm-filter-from" label="From" value={draftFrom} onChange={(v) => { setDraftFrom(v); setDateError(''); }} placeholder="dd/mm/yy" />
                </div>
                <div className="pm-filter-field">
                  <label className="cf-label">To</label>
                  <DatePicker id="pm-filter-to" label="To" value={draftTo} onChange={(v) => { setDraftTo(v); setDateError(''); }} minDate={draftFrom || ''} placeholder="dd/mm/yy" />
                </div>
              </div>
              {dateError && <p className="pm-date-error">{dateError}</p>}

              <div className="pm-filter-field pm-filter-field--status">
                <label className="cf-label">Status</label>
                <StatusMultiSelect value={draftStatuses} onChange={setDraftStatuses} />
              </div>

              <div className="pm-filter-divider" />
              <div className="pm-action-row">
                <span className="pm-action-label">Is Action Required</span>
                <button type="button" className={`pm-toggle ${draftActionRequired ? 'pm-toggle--on' : ''}`} aria-pressed={draftActionRequired} aria-label="Is Action Required" onClick={() => setDraftActionRequired((v) => !v)}>
                  <span className="pm-toggle__thumb" />
                </button>
              </div>
            </div>
            <div className="cf-modal__footer pm-filter-footer">
              <button type="button" className="cf-btn cf-btn--outline pm-filter-btn" onClick={resetFilter}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid pm-filter-btn" onClick={applyFilter}>Apply</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

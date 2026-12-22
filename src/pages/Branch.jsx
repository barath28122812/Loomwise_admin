import { useEffect, useMemo, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import Dropdown from '../components/Dropdown';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import { loadBranches, saveBranches } from '../data/branches';
import '../components/FilterModal.css';
import './Branch.css';

const STATUS_OPTIONS = ['Active', 'Inactive'];

function formatUpdatedBy(name, iso) {
  const safeName = name || '-';
  if (!iso) return safeName;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return safeName;
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yyyy = d.getFullYear();
  let hours = d.getHours();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  const hh = String(hours).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const sec = String(d.getSeconds()).padStart(2, '0');
  return `${safeName} • ${mm}/${dd}/${yyyy} ${hh}:${min}:${sec} ${ampm}`;
}

function toDateOnly(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function StatusPill({ value }) {
  const v = String(value || '');
  const cls = v === 'Active' ? 'branch-status--active' : 'branch-status--inactive';
  return <span className={`branch-status ${cls}`}>{v || '-'}</span>;
}

export default function Branch({ onCreate }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows, setRows] = useState(() => loadBranches());
  const [showFilter, setShowFilter] = useState(false);
  const [draftFrom, setDraftFrom] = useState('');
  const [draftTo, setDraftTo] = useState('');
  const [draftStatus, setDraftStatus] = useState('');
  const [applied, setApplied] = useState({ from: '', to: '', status: '' });

  useEffect(() => { saveBranches(rows); }, [rows]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('loomwise-branch-toast') === 'created') {
        sessionStorage.removeItem('loomwise-branch-toast');
        showToast({ type: 'success', message: 'Branch created successfully' });
      }
    } catch { /* ignore */ }
  }, [showToast]);

  const refresh = () => { setRows(loadBranches()); showToast({ type: 'success', message: 'Branches refreshed' }); };

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (applied.status && r.status !== applied.status) return false;
      const date = toDateOnly(r.updatedAt);
      if (applied.from && (!date || date < applied.from)) return false;
      if (applied.to && (!date || date > applied.to)) return false;
      return true;
    });
  }, [rows, applied]);

  const filterActive = Boolean(applied.from || applied.to || applied.status);

  const openFilter = () => {
    setDraftFrom(applied.from);
    setDraftTo(applied.to);
    setDraftStatus(applied.status);
    setShowFilter(true);
  };

  const applyFilter = () => {
    let from = draftFrom;
    let to = draftTo;
    if (from && to && to < from) to = from;
    setApplied({ from, to, status: draftStatus });
    setShowFilter(false);
  };

  const resetFilter = () => {
    setDraftFrom(''); setDraftTo(''); setDraftStatus('');
    setApplied({ from: '', to: '', status: '' });
    setShowFilter(false);
  };

  const toggleStatus = (row) => {
    setRows((prev) => prev.map((r) => r.branchCode === row.branchCode ? { ...r, status: r.status === 'Active' ? 'Inactive' : 'Active' } : r));
    showToast({ type: 'success', message: `Branch ${row.status === 'Active' ? 'deactivated' : 'activated'}` });
  };

  const columns = useMemo(() => [
    { key: 'branchName', label: 'Branch Name', width: 260, render: (row) => <span className="rt-cell-text" title={row.branchName || '-'}>{row.branchName || '-'}</span> },
    { key: 'branchCode', label: 'Branch Code', width: 160, render: (row) => <span className="rt-cell-text" title={row.branchCode || '-'}>{row.branchCode || '-'}</span> },
    { key: 'updatedBy', label: 'Updated By', width: 340, render: (row) => <span className="branch-updated" title={formatUpdatedBy(row.updatedBy, row.updatedAt)}>{formatUpdatedBy(row.updatedBy, row.updatedAt)}</span>, getSortValue: (row) => row.updatedAt || '' },
    { key: 'status', label: 'Status', width: 140, render: (row) => <StatusPill value={row.status} /> },
  ], []);

  return (
    <div className="branch-page">
      <section className="branch-header-card">
        <div className="branch-header-left">
          <h1 className="branch-title">Branch</h1>
          <span className="branch-count">{filtered.length} Records</span>
        </div>
        <div className="branch-header-right">
          <button type="button" className="branch-refresh" aria-label="Refresh" title="Refresh" onClick={refresh}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" /><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          <button type="button" className="branch-primary-btn" onClick={onCreate}><span aria-hidden="true">+</span><span>New Branch</span></button>
        </div>
      </section>

      <RecordsTable
        className="branch-table"
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.branchCode}
        searchPlaceholder="Search"
        searchAriaLabel="Search branches"
        emptyMessage="No branches found"
        emptyContent={(
          <div className="branch-empty">
            <span className="branch-empty__icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>
            </span>
            <span className="branch-empty__text">No branches found</span>
          </div>
        )}
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={filterActive}
        pageSizeOptions={[10, 20, 50]}
        defaultPageSize={10}
        defaultSortKey="branchName"
        defaultSortDir="asc"
        getRowActions={(row) => [
          { label: 'View', onClick: () => showToast({ type: 'warning', message: 'View is coming soon' }) },
          { label: 'Edit', onClick: () => showToast({ type: 'warning', message: 'Edit is coming soon' }) },
          { label: row.status === 'Active' ? 'Deactivate' : 'Activate', onClick: toggleStatus },
        ]}
        minWidth={980}
      />

      {showFilter && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Filter" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowFilter(false); }}>
          <div className="cf-modal branch-filter-modal" style={{ width: 'min(820px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="cf-modal__body branch-filter-body">
              <div className="branch-filter-grid">
                <div className="branch-filter-field">
                  <label className="cf-label">From</label>
                  <DatePicker id="branch-filter-from" label="From" value={draftFrom} onChange={(v) => { setDraftFrom(v); if (draftTo && v && draftTo < v) setDraftTo(v); }} className="branch-filter-date" placeholder="dd/mm/yy" />
                </div>
                <div className="branch-filter-field">
                  <label className="cf-label">To</label>
                  <DatePicker id="branch-filter-to" label="To" value={draftTo} minDate={draftFrom || ''} onChange={setDraftTo} className="branch-filter-date" placeholder="dd/mm/yy" />
                </div>
                <div className="branch-filter-field">
                  <label className="cf-label">Status</label>
                  <Dropdown id="branch-filter-status" label="Status" options={STATUS_OPTIONS.map((s) => ({ value: s, label: s }))} value={draftStatus} placeholder="Select Status" onChange={setDraftStatus} className="branch-status-dd" menuClassName="branch-status-dd-menu" />
                </div>
              </div>
            </div>
            <div className="cf-modal__footer branch-filter-footer">
              <button type="button" className="cf-btn cf-btn--outline branch-filter-btn" onClick={resetFilter}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid branch-filter-btn" onClick={applyFilter}>Apply</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

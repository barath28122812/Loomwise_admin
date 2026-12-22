import { useEffect, useMemo, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import Dropdown from '../components/Dropdown';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import { loadBanks, saveBanks } from '../data/banks';
import '../components/FilterModal.css';
import './Bank.css';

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
  const cls = v === 'Active' ? 'bank-status--active' : 'bank-status--inactive';
  return <span className={`bank-status ${cls}`}>{v || '-'}</span>;
}

export default function Bank({ onCreate }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows, setRows] = useState(() => loadBanks());
  const [showFilter, setShowFilter] = useState(false);
  const [draftFrom, setDraftFrom] = useState('');
  const [draftTo, setDraftTo] = useState('');
  const [draftStatus, setDraftStatus] = useState('');
  const [applied, setApplied] = useState({ from: '', to: '', status: '' });

  useEffect(() => { saveBanks(rows); }, [rows]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('loomwise-bank-toast') === 'created') {
        sessionStorage.removeItem('loomwise-bank-toast');
        showToast({ type: 'success', message: 'Bank created successfully' });
      }
    } catch { /* ignore */ }
  }, [showToast]);

  const refresh = () => { setRows(loadBanks()); showToast({ type: 'success', message: 'Banks refreshed' }); };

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
    setRows((prev) => prev.map((r) => r.bankId === row.bankId ? { ...r, status: r.status === 'Active' ? 'Inactive' : 'Active' } : r));
    showToast({ type: 'success', message: `Bank ${row.status === 'Active' ? 'deactivated' : 'activated'}` });
  };

  const columns = useMemo(() => [
    { key: 'bankName', label: 'Bank Name', width: 260, render: (row) => <span className="rt-cell-text" title={row.bankName || '-'}>{row.bankName || '-'}</span> },
    { key: 'bankId', label: 'Bank ID', width: 140, render: (row) => <span className="rt-cell-text" title={row.bankId || '-'}>{row.bankId || '-'}</span> },
    { key: 'updatedBy', label: 'Updated By', width: 340, render: (row) => <span className="bank-updated" title={formatUpdatedBy(row.updatedBy, row.updatedAt)}>{formatUpdatedBy(row.updatedBy, row.updatedAt)}</span>, getSortValue: (row) => row.updatedAt || '' },
    { key: 'status', label: 'Status', width: 140, render: (row) => <StatusPill value={row.status} /> },
  ], []);

  return (
    <div className="bank-page">
      <section className="bank-header-card">
        <div className="bank-header-left">
          <h1 className="bank-title">Bank</h1>
          <span className="bank-count">{filtered.length} Records</span>
        </div>
        <div className="bank-header-right">
          <button type="button" className="bank-refresh" aria-label="Refresh" title="Refresh" onClick={refresh}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" /><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          <button type="button" className="bank-primary-btn" onClick={onCreate}><span aria-hidden="true">+</span><span>New Bank</span></button>
        </div>
      </section>

      <RecordsTable
        className="bank-table"
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.bankId}
        searchPlaceholder="Search"
        searchAriaLabel="Search banks"
        emptyMessage="No banks found"
        emptyContent={(
          <div className="bank-empty">
            <span className="bank-empty__icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 22h18"/><path d="M6 18V11"/><path d="M10 18V11"/><path d="M14 18V11"/><path d="M18 18V11"/><path d="M2 9l10-7 10 7H2z"/></svg>
            </span>
            <span className="bank-empty__text">No banks found</span>
          </div>
        )}
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={filterActive}
        pageSizeOptions={[10, 20, 50]}
        defaultPageSize={10}
        defaultSortKey="bankName"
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
          <div className="cf-modal bank-filter-modal" style={{ width: 'min(820px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="cf-modal__body bank-filter-body">
              <div className="bank-filter-grid">
                <div className="bank-filter-field">
                  <label className="cf-label">From</label>
                  <DatePicker id="bank-filter-from" label="From" value={draftFrom} onChange={(v) => { setDraftFrom(v); if (draftTo && v && draftTo < v) setDraftTo(v); }} className="bank-filter-date" placeholder="dd/mm/yy" />
                </div>
                <div className="bank-filter-field">
                  <label className="cf-label">To</label>
                  <DatePicker id="bank-filter-to" label="To" value={draftTo} minDate={draftFrom || ''} onChange={setDraftTo} className="bank-filter-date" placeholder="dd/mm/yy" />
                </div>
                <div className="bank-filter-field">
                  <label className="cf-label">Status</label>
                  <Dropdown id="bank-filter-status" label="Status" options={STATUS_OPTIONS.map((s) => ({ value: s, label: s }))} value={draftStatus} placeholder="Select Status" onChange={setDraftStatus} className="bank-status-dd" menuClassName="bank-status-dd-menu" />
                </div>
              </div>
            </div>
            <div className="cf-modal__footer bank-filter-footer">
              <button type="button" className="cf-btn cf-btn--outline bank-filter-btn" onClick={resetFilter}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid bank-filter-btn" onClick={applyFilter}>Apply</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

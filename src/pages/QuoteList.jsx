import { useEffect, useMemo, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import { loadQuotes, saveQuotes, formatQuoteCreatedAt } from '../data/quotes';
import '../components/FilterModal.css';
import './QuoteList.css';

const STATUS_OPTIONS = [
  'Pending Review',
  'Revision Requested',
  'Quote Approved',
  'Converted to Order',
  'Revised Quote',
  'Quote Expired',
];

function StatusPill({ value }) {
  const v = String(value || '');
  const cls =
    v === 'Pending Review' ? 'ql-status--pending'
      : v === 'Revision Requested' ? 'ql-status--revision'
        : v === 'Quote Approved' ? 'ql-status--approved'
          : v === 'Converted to Order' ? 'ql-status--converted'
            : v === 'Revised Quote' ? 'ql-status--revised'
              : 'ql-status--expired';
  return <span className={`ql-status ${cls}`}>{v || '-'}</span>;
}

function CreatedByCell({ row }) {
  const text = `${row.createdBy || '-'} • ${formatQuoteCreatedAt(row.createdAt)}`;
  return <span className="ql-ellipsis" title={text}>{text}</span>;
}

function DesignRequestCell({ row }) {
  const text = row.designRequest || '\u2014';
  return <span className="ql-ellipsis" title={text}>{text}</span>;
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

export default function QuoteList({ onNewQuote }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows, setRows] = useState(() => loadQuotes());

  // filter
  const [showFilter, setShowFilter] = useState(false);
  const [draftFrom, setDraftFrom] = useState('');
  const [draftTo, setDraftTo] = useState('');
  const [draftStatuses, setDraftStatuses] = useState([]);
  const [draftActionRequired, setDraftActionRequired] = useState(false);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [statusSearch, setStatusSearch] = useState('');

  const [appliedFrom, setAppliedFrom] = useState('');
  const [appliedTo, setAppliedTo] = useState('');
  const [appliedStatuses, setAppliedStatuses] = useState([]);
  const [appliedActionRequired, setAppliedActionRequired] = useState(false);
  const [dateError, setDateError] = useState('');

  useEffect(() => { saveQuotes(rows); }, [rows]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('loomwise-quote-toast') === 'created') {
        sessionStorage.removeItem('loomwise-quote-toast');
        showToast({ type: 'success', message: 'Quote created successfully' });
      }
    } catch { /* ignore */ }
  }, [showToast]);

  const refresh = () => {
    setRows(loadQuotes());
    showToast({ type: 'success', message: 'Quotes refreshed' });
  };

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      const created = parseDateOnly(row.createdAt);
      if (appliedFrom && (!created || created < appliedFrom)) return false;
      if (appliedTo && (!created || created > appliedTo)) return false;
      if (appliedStatuses.length > 0 && !appliedStatuses.includes(row.status)) return false;
      if (appliedActionRequired) {
        const ok = row.status === 'Pending Review' || row.status === 'Revision Requested';
        if (!ok) return false;
      }
      return true;
    });
  }, [rows, appliedFrom, appliedTo, appliedStatuses, appliedActionRequired]);

  const filterActive = Boolean(appliedFrom || appliedTo || appliedStatuses.length > 0 || appliedActionRequired);

  const openFilter = () => {
    setDraftFrom(appliedFrom);
    setDraftTo(appliedTo);
    setDraftStatuses([...appliedStatuses]);
    setDraftActionRequired(appliedActionRequired);
    setStatusSearch('');
    setStatusMenuOpen(false);
    setDateError('');
    setShowFilter(true);
  };

  const toggleDraftStatus = (status) => {
    setDraftStatuses((prev) => prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]);
  };

  const applyFilter = () => {
    if (draftFrom && draftTo && draftTo < draftFrom) {
      setDateError('To date cannot be before From date.');
      return;
    }
    setAppliedFrom(draftFrom);
    setAppliedTo(draftTo);
    setAppliedStatuses([...draftStatuses]);
    setAppliedActionRequired(draftActionRequired);
    setShowFilter(false);
  };

  const resetFilter = () => {
    setDraftFrom(''); setDraftTo(''); setDraftStatuses([]); setDraftActionRequired(false); setStatusSearch(''); setDateError('');
    setAppliedFrom(''); setAppliedTo(''); setAppliedStatuses([]); setAppliedActionRequired(false);
    setShowFilter(false);
  };

  const onDelete = (row) => {
    if (!window.confirm(`Delete quote ${row.quoteNo}?`)) return;
    setRows((prev) => prev.filter((r) => !(r.quoteNo === row.quoteNo && r.versionNo === row.versionNo)));
    showToast({ type: 'success', message: 'Quote deleted' });
  };

  const columns = useMemo(() => [
    { key: 'quoteNo', label: 'Quote No', width: 180 },
    { key: 'versionNo', label: 'Version No', width: 140 },
    { key: 'quoteType', label: 'Quote Type', width: 150 },
    { key: 'quoteSource', label: 'Quote Source', width: 220 },
    { key: 'createdBy', label: 'Created By', width: 260, render: (row) => <CreatedByCell row={row} />, getSearchValue: (row) => `${row.createdBy} ${formatQuoteCreatedAt(row.createdAt)}`, getSortValue: (row) => `${row.createdAt || ''}|${row.quoteNo || ''}` },
    { key: 'designRequest', label: 'Design Request', width: 260, render: (row) => <DesignRequestCell row={row} /> },
    { key: 'status', label: 'Status', width: 180, render: (row) => <StatusPill value={row.status} /> },
  ], []);

  const visibleStatusOptions = STATUS_OPTIONS.filter((s) => s.toLowerCase().includes(statusSearch.trim().toLowerCase()));
  return (
    <div className="ql-page">
      <section className="ql-header-card">
        <div className="ql-header-left">
          <h1 className="ql-title">Quote</h1>
          <span className="ql-count">{rows.length} Records</span>
        </div>
        <div className="ql-header-right">
          <button type="button" className="ql-refresh" aria-label="Refresh" title="Refresh" onClick={refresh}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" /><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          <button type="button" className="ql-primary-btn" onClick={onNewQuote}>
            <span aria-hidden="true">+</span><span>New Quote</span>
          </button>
        </div>
      </section>

      <RecordsTable
        className="ql-table"
        columns={columns}
        rows={filtered}
        rowKey={(row) => `${row.quoteNo}-${row.versionNo}`}
        searchPlaceholder="Search..."
        searchAriaLabel="Search quotes"
        emptyMessage="No quotes found"
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={filterActive}
        pageSizeOptions={[10, 20, 50]}
        defaultPageSize={10}
        defaultSortKey="createdBy"
        defaultSortDir="desc"
        expandable={true}
        renderExpandedRow={(row) => {
          const versions = Array.isArray(row.versions) ? row.versions : [];
          return (
            <div className="ql-versions">
              <div className="ql-versions__title">Version history</div>
              {versions.length === 0 ? <div className="ql-versions__empty">No previous versions</div> : (
                <div className="ql-versions__list">
                  {versions.map((v) => (
                    <div key={`${row.quoteNo}-${v.versionNo}`} className="ql-version-row">
                      <span className="ql-version-row__ver">{v.versionNo}</span>
                      <span className="ql-version-row__date">{formatQuoteCreatedAt(v.createdAt)}</span>
                      <StatusPill value={v.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        }}
        getRowActions={(row) => [
          { label: 'View', onClick: () => showToast({ type: 'warning', message: 'View is coming soon' }) },
          { label: 'Edit', onClick: () => showToast({ type: 'warning', message: 'Edit is coming soon' }) },
          { label: 'Revise', onClick: () => showToast({ type: 'warning', message: 'Revise is coming soon' }) },
          { label: 'Delete', danger: true, onClick: onDelete },
        ]}
        minWidth={1260}
      />

      {showFilter && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Filter" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowFilter(false); }}>
          <div className="cf-modal ql-filter-modal" style={{ width: 'min(770px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <div className="cf-modal__body" style={{ maxHeight: 'none' }}>
              <div className="ql-filter-subhead">Date Range</div>
                            <div className="ql-filter-grid">
                <div className="ql-filter-field">
                  <label className="cf-label">From</label>
                  <DatePicker id="ql-filter-from" label="From" value={draftFrom} onChange={(v) => { setDraftFrom(v); setDateError(''); }} placeholder="dd/mm/yy" />
                </div>
                <div className="ql-filter-field">
                  <label className="cf-label">To</label>
                  <DatePicker id="ql-filter-to" label="To" value={draftTo} onChange={(v) => { setDraftTo(v); setDateError(''); }} minDate={draftFrom || ''} placeholder="dd/mm/yy" />
                </div>
              </div>
              {dateError && <p className="ql-date-error">{dateError}</p>}

              <div className="ql-filter-field ql-filter-field--status">
                <label className="cf-label">Status</label>
                <div className="ql-ms">
                  <button type="button" className={`ql-ms__trigger ${statusMenuOpen ? 'ql-ms__trigger--open' : ''}`} onClick={() => setStatusMenuOpen((v) => !v)}>
                    <span className="ql-ms__value">
                      {draftStatuses.length === 0 ? (
                        <span className="ql-ms__placeholder">Select Status</span>
                      ) : (
                        <span className="ql-ms__chips">
                          {draftStatuses.slice(0, 2).map((s) => <span key={s} className="ql-ms__chip">{s}</span>)}
                          {draftStatuses.length > 2 && <span className="ql-ms__chip ql-ms__chip--more">+{draftStatuses.length - 2}</span>}
                        </span>
                      )}
                    </span>
                    <span className={`ql-ms__chevron ${statusMenuOpen ? 'ql-ms__chevron--open' : ''}`} aria-hidden="true">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                    </span>
                  </button>
                  {statusMenuOpen && (
                    <div className="ql-ms__menu">
                      <div className="ql-ms__search-wrap">
                        <input className="ql-ms__search" placeholder="Search..." value={statusSearch} onChange={(e) => setStatusSearch(e.target.value)} />
                      </div>
                      <button type="button" className="ql-ms__clear" onClick={() => setDraftStatuses([])}>Clear all</button>
                      <div className="ql-ms__options">
                        {visibleStatusOptions.map((s) => {
                          const checked = draftStatuses.includes(s);
                          return (
                            <label key={s} className="ql-ms__option">
                              <input type="checkbox" checked={checked} onChange={() => toggleDraftStatus(s)} />
                              <span className={`ql-ms__box ${checked ? 'ql-ms__box--checked' : ''}`} aria-hidden="true">
                                {checked && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
                              </span>
                              <span className="ql-ms__label">{s}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="ql-filter-divider" />
              <div className="ql-action-row">
                <span className="ql-action-row__label">Is Action Required</span>
                <button type="button" className={`ql-toggle ${draftActionRequired ? 'ql-toggle--on' : ''}`} aria-pressed={draftActionRequired} aria-label="Is Action Required" onClick={() => setDraftActionRequired((v) => !v)}>
                  <span className="ql-toggle__knob" />
                </button>
              </div>
            </div>
            <div className="cf-modal__footer" style={{ gap: '16px' }}>
              <button type="button" className="cf-btn cf-btn--solid ql-filter-btn" onClick={applyFilter}>Apply</button>
              <button type="button" className="cf-btn cf-btn--outline ql-filter-btn" onClick={resetFilter}>Reset</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { fetchLeads } from '../data/leadsStore';
import RecordsTable from '../components/RecordsTable';
import FilterModal from '../components/FilterModal';
import Toast, { useToast } from '../components/Toast';
import './Leads.css';

const EMPTY_FILTERS = {
  status: '',
  submittedOnFrom: '',
  submittedOnTo: '',
  updatedOnFrom: '',
  updatedOnTo: '',
};

const DATE_FIELDS = [
  { key: 'submittedOnFrom', id: 'leads-submitted-from', label: 'Submitted on - From', type: 'from', range: 'submittedOn' },
  { key: 'submittedOnTo', id: 'leads-submitted-to', label: 'Submitted on - To', type: 'to', range: 'submittedOn' },
  { key: 'updatedOnFrom', id: 'leads-updated-from', label: 'Updated on - From', type: 'from', range: 'updatedOn' },
  { key: 'updatedOnTo', id: 'leads-updated-to', label: 'Updated on - To', type: 'to', range: 'updatedOn' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'Select Status' },
  { value: 'Completed', label: 'Completed' },
  { value: 'new status - test', label: 'new status - test' },
  { value: 'Inprogress Prod', label: 'Inprogress Prod' },
  { value: 'Final', label: 'Final' },
  { value: 'final - 1', label: 'final - 1' },
  { value: 'final -3', label: 'final -3' },
  { value: 'final -10', label: 'final -10' },
  { value: 'final - 5', label: 'final - 5' },
  { value: 'final -9', label: 'final -9' },
  { value: 'final -19', label: 'final -19' },
  { value: 'Inprogress', label: 'Inprogress' },
  { value: 'new', label: 'new' },
];

const EXPORT_FIELDS = [
  { label: 'Reference ID', value: (row) => row.referenceId },
  { label: 'Role', value: (row) => row.role },
  { label: 'First Name', value: (row) => row.firstName },
  { label: 'Last Name', value: (row) => row.lastName },
  { label: 'Email', value: (row) => row.email },
  { label: 'Client/ Brand Name', value: (row) => row.clientBrandName },
  { label: 'Reference URL', value: (row) => row.referenceUrl },
  { label: 'Submitted On', value: getSubmittedOn },
  { label: 'Updated On', value: getUpdatedOn },
];

function getSubmittedOn(row) {
  return row.submittedOn || row.submittedAt || row.submitted_on || row.createdAt || row.createdOn || '';
}

function getUpdatedOn(row) {
  return row.updatedOn || row.updatedAt || row.updated_on || '';
}

function dateOnly(value) {
  if (!value) return '';
  const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isWithinRange(value, from, to) {
  const date = dateOnly(value);
  return Boolean(date && (!from || date >= from) && (!to || date <= to));
}

function isDateRangeActive(from, to) {
  return Boolean(from || to);
}

function ChevronIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function StatusCheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function LeadsStatusDropdown({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const selected = STATUS_OPTIONS.find((option) => option.value === value) || STATUS_OPTIONS[0];

  const updatePosition = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const availableHeight = window.innerHeight - rect.bottom - 16;
    setPosition({
      left: rect.left,
      top: rect.bottom + 8,
      width: rect.width,
      maxHeight: Math.max(120, Math.min(360, availableHeight)),
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return undefined;
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (triggerRef.current?.contains(event.target) || menuRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }
    if (event.key === 'ArrowDown' && !open) {
      event.preventDefault();
      setOpen(true);
    }
  };

  const selectOption = (option) => {
    onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const menu = open && position && typeof document !== 'undefined' && createPortal(
    <div
      id="leads-status-listbox"
      className="leads-status-menu"
      ref={menuRef}
      role="listbox"
      aria-label="Status"
      style={{
        left: `${position.left}px`,
        top: `${position.top}px`,
        width: `${position.width}px`,
        maxHeight: `${position.maxHeight}px`,
      }}
      onKeyDown={handleKeyDown}
    >
      {STATUS_OPTIONS.map((option) => {
        const isSelected = option.value === value;
        return (
          <button
            type="button"
            role="option"
            aria-selected={isSelected}
            key={option.value || 'default'}
            className={`leads-status-menu__option${isSelected ? ' leads-status-menu__option--selected' : ''}`}
            onClick={() => selectOption(option)}
          >
            <span className="leads-status-menu__radio" aria-hidden="true">
              {isSelected && <StatusCheckIcon />}
            </span>
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>,
    document.body,
  );

  return (
    <div className="leads-status-dropdown">
      <button
        type="button"
        id="leads-status"
        ref={triggerRef}
        className={`cf-input leads-status-trigger${open ? ' leads-status-trigger--open' : ''}${!value ? ' leads-status-trigger--placeholder' : ''}`}
        aria-haspopup="listbox"
        aria-controls="leads-status-listbox"
        aria-expanded={open}
        onClick={() => setOpen((previous) => !previous)}
        onKeyDown={handleKeyDown}
      >
        <span>{selected.label}</span>
        <span className="cf-select-chevron leads-status-chevron"><ChevronIcon /></span>
      </button>
      {menu}
    </div>
  );
}

function CalendarIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

const COLUMNS = [
  { key: 'referenceId', label: 'Reference ID', width: 150 },
  { key: 'role', label: 'Role', width: 140 },
  { key: 'firstName', label: 'First Name', width: 140 },
  { key: 'lastName', label: 'Last Name', width: 140 },
  { key: 'email', label: 'Email', width: 260 },
  { key: 'clientBrandName', label: 'Client/ Brand Name', width: 200 },
  {
    key: 'referenceUrl',
    label: 'Reference URL',
    width: 280,
    render: (row) => (
      <a className="rt-link" href={row.referenceUrl} target="_blank" rel="noopener noreferrer" title={row.referenceUrl}>
        {row.referenceUrl}
      </a>
    ),
  },
];

export default function Leads() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFilter, setShowFilter] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [draftFilters, setDraftFilters] = useState(EMPTY_FILTERS);
  const [dateErrors, setDateErrors] = useState({});
  const [pageResetKey, setPageResetKey] = useState(0);
  const [exporting, setExporting] = useState(false);
  const { toast, showToast, hideToast } = useToast();

  const filteredLeads = useMemo(() => leads.filter((lead) => {
    if (appliedFilters.status) {
      const status = lead.status || lead.leadStatus || lead.lead_status || '';
      if (String(status).toLowerCase() !== appliedFilters.status.toLowerCase()) return false;
    }

    if (isDateRangeActive(appliedFilters.submittedOnFrom, appliedFilters.submittedOnTo)
      && !isWithinRange(getSubmittedOn(lead), appliedFilters.submittedOnFrom, appliedFilters.submittedOnTo)) {
      return false;
    }

    if (isDateRangeActive(appliedFilters.updatedOnFrom, appliedFilters.updatedOnTo)
      && !isWithinRange(getUpdatedOn(lead), appliedFilters.updatedOnFrom, appliedFilters.updatedOnTo)) {
      return false;
    }

    return true;
  }), [leads, appliedFilters]);

  const loadLeads = async () => {
    setLoading(true);
    try {
      const data = await fetchLeads();
      setLeads(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeads();
  }, []);

  const handleDelete = (row) => {
    setLeads((prev) => prev.filter((r) => r.referenceId !== row.referenceId));
  };

  const handleView = (row) => {
    window.alert(`Lead: ${row.firstName} ${row.lastName} (${row.referenceId})`);
  };

  const openFilter = () => {
    setDraftFilters({ ...appliedFilters });
    setDateErrors({});
    setShowFilter(true);
  };

  const setDraftFilter = (key, value) => {
    setDraftFilters((previous) => ({ ...previous, [key]: value }));
    const range = key.startsWith('submittedOn') ? 'submittedOn' : key.startsWith('updatedOn') ? 'updatedOn' : '';
    if (range) {
      setDateErrors((previous) => {
        const next = { ...previous };
        delete next[`${range}To`];
        return next;
      });
    }
  };

  const applyFilters = () => {
    const nextErrors = {};
    if (draftFilters.submittedOnFrom && draftFilters.submittedOnTo
      && draftFilters.submittedOnTo < draftFilters.submittedOnFrom) {
      nextErrors.submittedOnTo = 'To date cannot be before From date';
    }
    if (draftFilters.updatedOnFrom && draftFilters.updatedOnTo
      && draftFilters.updatedOnTo < draftFilters.updatedOnFrom) {
      nextErrors.updatedOnTo = 'To date cannot be before From date';
    }
    setDateErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setAppliedFilters({ ...draftFilters });
    setPageResetKey((key) => key + 1);
    setShowFilter(false);
  };

  const resetFilters = () => {
    setDraftFilters({ ...EMPTY_FILTERS });
    setAppliedFilters({ ...EMPTY_FILTERS });
    setDateErrors({});
    setPageResetKey((key) => key + 1);
    setShowFilter(false);
  };

  const exportLeads = async (rows) => {
    if (!rows.length) {
      showToast({ type: 'warning', message: 'No records to export' });
      return;
    }

    setExporting(true);
    await new Promise((resolve) => window.setTimeout(resolve, 0));
    let downloadUrl;
    let link;
    try {
      const escapeCsv = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
      const csv = `\uFEFF${[
        EXPORT_FIELDS.map((field) => escapeCsv(field.label)).join(','),
        ...rows.map((row) => EXPORT_FIELDS.map((field) => escapeCsv(field.value(row))).join(',')),
      ].join('\r\n')}`;
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      downloadUrl = URL.createObjectURL(blob);
      link = document.createElement('a');
      const now = new Date();
      const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      link.href = downloadUrl;
      link.download = `leads_${date}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast({ type: 'success', message: `Exported ${rows.length} records to CSV` });
    } catch {
      link?.remove();
      showToast({ type: 'error', message: 'Export failed. Please try again.' });
    } finally {
      if (downloadUrl) window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 0);
      setExporting(false);
    }
  };

  const activeFilters = Object.values(appliedFilters).some(Boolean);

  return (
    <div className="leads-page">
      <section className="leads-header-card">
        <div className="leads-header-card__left">
          <h1 className="leads-header-card__title">Leads</h1>
          <span className="leads-header-card__badge">{filteredLeads.length} Records</span>
        </div>
        <div className="leads-header-card__right">
          <button
            type="button"
            className="leads-refresh-btn"
            aria-label="Refresh leads"
            onClick={loadLeads}
            title="Refresh"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" />
              <path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
        </div>
      </section>

      <RecordsTable
        columns={COLUMNS}
        rows={filteredLeads}
        rowKey="referenceId"
        loading={loading}
        searchPlaceholder="Search"
        searchAriaLabel="Search leads"
        emptyMessage="No leads yet"
        loadingMessage="Loading leads..."
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={activeFilters}
        showExport={true}
        onExport={exportLeads}
        exporting={exporting}
        pageResetKey={pageResetKey}
        getRowActions={(row) => [
          { label: 'View', onClick: handleView },
          { label: 'Delete', danger: true, onClick: handleDelete },
        ]}
      />

      {showFilter && (
        <FilterModal
          onClose={() => setShowFilter(false)}
          onReset={resetFilters}
          onApply={applyFilters}
          width={840}
          bodyMaxHeight={400}
          footerAlign="center"
          footerGap={24}
          className="leads-filter-modal"
        >
          <div className="cf-grid">
            <div className="cf-field leads-filter-status">
              <label className="cf-label" htmlFor="leads-status">Status</label>
              <LeadsStatusDropdown
                value={draftFilters.status}
                onChange={(status) => setDraftFilter('status', status)}
              />
            </div>

            {DATE_FIELDS.map((field) => {
              const error = dateErrors[`${field.range}To`];
              return (
                <div className="cf-field" key={field.key}>
                  <label className="cf-label" htmlFor={field.id}>{field.label}</label>
                  <div className="cf-date-wrap">
                    <span className="cf-date-icon"><CalendarIcon /></span>
                    <input
                      id={field.id}
                      type="date"
                      className={`cf-input cf-input--date${draftFilters[field.key] ? '' : ' cf-input--empty-date'}`}
                      value={draftFilters[field.key]}
                      min={field.type === 'to' ? draftFilters[`${field.range}From`] || undefined : undefined}
                      onChange={(event) => setDraftFilter(field.key, event.target.value)}
                      aria-describedby={field.type === 'to' && error ? `${field.id}-error` : undefined}
                    />
                    {!draftFilters[field.key] && <span className="cf-date-placeholder">Select date</span>}
                    <span className="cf-select-chevron leads-filter-date-chevron"><ChevronIcon /></span>
                  </div>
                  {field.type === 'to' && error && <span className="cf-error" id={`${field.id}-error`}>{error}</span>}
                </div>
              );
            })}
          </div>
        </FilterModal>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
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
              <div className="cf-select-wrap">
                <select
                  id="leads-status"
                  className="cf-input cf-select"
                  value={draftFilters.status}
                  onChange={(event) => setDraftFilter('status', event.target.value)}
                >
                  <option value="">Select Status</option>
                  {['New', 'Contacted', 'Qualified', 'Converted', 'Lost'].map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
                <span className="cf-select-chevron"><ChevronIcon /></span>
              </div>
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

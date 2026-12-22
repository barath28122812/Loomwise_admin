import { useCallback, useEffect, useMemo, useState } from 'react';
import FilterModal from '../components/FilterModal';
import RecordsTable from '../components/RecordsTable';
import { fetchDesignRequestsFromApi } from '../data/designRequestsStore';
import './DesignRequests.css';

const COLUMNS = [
  {
    key: 'designRequestId',
    label: 'Design Request Id',
    width: 180,
    render: (row) => <strong className="dr-request-id" title={row.designRequestId || '-'}>{row.designRequestId || '-'}</strong>,
  },
  { key: 'contactId', label: 'Contact Id', width: 140 },
  { key: 'brandName', label: 'Brand Name', width: 180 },
  { key: 'distributorName', label: 'Distributor Name', width: 200 },
  { key: 'requestedBy', label: 'Requested by', width: 180 },
  {
    key: 'assignedTo',
    label: 'Assigned CS Executive',
    width: 200,
    getSearchValue: (row) => `${row.assignedTo || ''} ${row.assignedCsExecutiveEmail || ''}`,
  },
  {
    key: 'primaryContact',
    label: 'Primary Contact',
    width: 200,
    getSearchValue: (row) => row.primaryContact || row.contactDepartmentPoc || '',
    render: (row) => {
      const value = row.primaryContact || row.contactDepartmentPoc || '';
      return <span className="rt-cell-text" title={value}>{value || '-'}</span>;
    },
  },
];

function DetailField({ label, value }) {
  return (
    <div className="dr-detail__field">
      <span className="dr-detail__label">{label}</span>
      <span className="dr-detail__value">{value || '-'}</span>
    </div>
  );
}

export default function DesignRequests({ onNewDesignRequest, onViewRequest }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [draftStatus, setDraftStatus] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const loadRows = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchDesignRequestsFromApi();
      setRows(data);
    } catch (error) {
      console.error('Unable to load design requests.', error);
      setRows([]);
      setLoadError("Couldn't load data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchDesignRequestsFromApi()
      .then((data) => {
        if (active) setRows(data);
      })
      .catch((error) => {
        console.error('Unable to load design requests.', error);
        if (active) {
          setRows([]);
          setLoadError("Couldn't load data.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const statuses = useMemo(
    () => [...new Set(rows.map((row) => row.status).filter(Boolean))].sort(),
    [rows],
  );
  const visibleRows = useMemo(
    () => statusFilter ? rows.filter((row) => row.status === statusFilter) : rows,
    [rows, statusFilter],
  );

  const openView = (row) => {
    const id = row._id || row.id || row.designRequestId;
    if (id) onViewRequest?.(id);
  };

  return (
    <div className="design-request-page">
      <section className="dr-header-card">
        <div className="dr-header-card__left">
          <h1 className="dr-header-card__title">Design Request</h1>
          <span className="dr-header-card__badge">{rows.length} Records</span>
        </div>
        <div className="dr-header-card__right">
          <button type="button" className="dr-refresh-btn" aria-label="Refresh design requests" onClick={loadRows} title="Refresh" disabled={loading}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" />
              <path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          <button type="button" className="dr-btn dr-btn--primary" onClick={onNewDesignRequest}>
            <span aria-hidden="true">+</span> New Design Request
          </button>
        </div>
      </section>

      <RecordsTable
        className="dr-table"
        columns={COLUMNS}
        rows={visibleRows}
        rowKey={(row) => row._id || row.id || row.designRequestId}
        loading={loading}
        searchPlaceholder="Search"
        searchAriaLabel="Search design requests"
        emptyMessage="No design requests yet"
        emptyContent={loadError ? (
          <div className="dr-load-error" role="status">
            <span>No design requests yet. {loadError}</span>
            <button type="button" onClick={loadRows} disabled={loading}>Retry</button>
          </div>
        ) : null}
        loadingMessage="Loading design requests..."
        showFilter
        onFilterClick={() => {
          setDraftStatus(statusFilter);
          setShowFilter(true);
        }}
        filterActive={Boolean(statusFilter)}
        showExport={false}
        defaultSortKey="designRequestId"
        defaultSortDir="desc"
        expandable
        portalRowActions
        minWidth={1320}
        renderExpandedRow={(row) => (
          <div className="dr-detail">
            <DetailField label="Design Request Id" value={row.designRequestId} />
            <DetailField label="Contact Id" value={row.contactId} />
            <DetailField label="Brand Name" value={row.brandName} />
            <DetailField label="Distributor Name" value={row.distributorName} />
            <DetailField label="Requested by" value={row.requestedBy} />
            <DetailField label="Assigned CS Executive" value={row.assignedTo} />
            <DetailField label="Primary Contact" value={row.primaryContact || row.contactDepartmentPoc} />
            <DetailField label="Status" value={row.status} />
            <DetailField label="Requested On" value={row.requestedOn} />
            <DetailField label="Official Website" value={row.officialWebsiteLink} />
            <DetailField label="Industry" value={row.industry} />
            <DetailField label="Project Type" value={row.projectTypes} />
          </div>
        )}
        getRowActions={() => [
          { label: '👁 View', onClick: openView },
        ]}
      />

      {showFilter && (
        <FilterModal
          title="Filter Design Requests"
          onClose={() => setShowFilter(false)}
          onReset={() => setDraftStatus('')}
          onApply={() => {
            setStatusFilter(draftStatus);
            setShowFilter(false);
          }}
          width={480}
          bodyMaxHeight={220}
        >
          <label className="dr-filter-field">
            <span>Status</span>
            <select value={draftStatus} onChange={(event) => setDraftStatus(event.target.value)}>
              <option value="">All statuses</option>
              {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </label>
        </FilterModal>
      )}
    </div>
  );
}

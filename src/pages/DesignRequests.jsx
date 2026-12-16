import { useEffect, useState } from 'react';
import { fetchDesignRequests } from '../data/designRequestsStore';
import RecordsTable from '../components/RecordsTable';
import './DesignRequests.css';

const COLUMNS = [
  { key: 'designRequestId', label: 'Design Request Id', width: 180 },
  { key: 'contactId', label: 'Contact Id', width: 140 },
  { key: 'brandName', label: 'Brand Name', width: 180 },
  { key: 'distributorName', label: 'Distributor Name', width: 200 },
  { key: 'requestedBy', label: 'Requested by', width: 180 },
  { key: 'assignedTo', label: 'Assigned To', width: 180 },
  { key: 'status', label: 'Status', width: 140 },
  { key: 'createdAt', label: 'Created At', width: 180 },
];

function DetailField({ label, value }) {
  return (
    <div className="dr-detail__field">
      <span className="dr-detail__label">{label}</span>
      <span className="dr-detail__value">{value || '-'}</span>
    </div>
  );
}

export default function DesignRequests({ onNewDesignRequest }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadRows = async () => {
    setLoading(true);
    try {
      const data = await fetchDesignRequests();
      setRows(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRows();
  }, []);

  const handleDelete = (row) => {
    setRows((prev) => prev.filter((r) => r.designRequestId !== row.designRequestId));
  };

  const handleView = (row) => {
    window.alert(`Design Request: ${row.designRequestId || ''}`);
  };

  const handleEdit = (row) => {
    window.alert(`Edit Design Request: ${row.designRequestId || ''}`);
  };

  return (
    <div className="design-request-page">
      <section className="dr-header-card">
        <div className="dr-header-card__left">
          <h1 className="dr-header-card__title">Design Request</h1>
          <span className="dr-header-card__badge">{rows.length} Records</span>
        </div>
        <div className="dr-header-card__right">
          <button type="button" className="dr-refresh-btn" aria-label="Refresh design requests" onClick={loadRows} title="Refresh">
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
        rows={rows}
        rowKey="designRequestId"
        loading={loading}
        searchPlaceholder="Search"
        searchAriaLabel="Search design requests"
        emptyMessage="No design requests yet"
        loadingMessage="Loading design requests..."
        showFilter={true}
        showExport={false}
        defaultSortKey="designRequestId"
        defaultSortDir="desc"
        expandable={true}
        renderExpandedRow={(row) => (
          <div className="dr-detail">
            <DetailField label="Design Request Id" value={row.designRequestId} />
            <DetailField label="Contact Id" value={row.contactId} />
            <DetailField label="Brand Name" value={row.brandName} />
            <DetailField label="Distributor Name" value={row.distributorName} />
            <DetailField label="Requested by" value={row.requestedBy} />
            <DetailField label="Assigned To" value={row.assignedTo} />
            <DetailField label="Status" value={row.status} />
            <DetailField label="Created At" value={row.createdAt} />
          </div>
        )}
        getRowActions={(row) => [
          { label: 'View', onClick: handleView },
          { label: 'Edit', onClick: handleEdit },
          { label: 'Delete', danger: true, onClick: handleDelete },
        ]}
      />
    </div>
  );
}

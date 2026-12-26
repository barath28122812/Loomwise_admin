import { useEffect, useMemo, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import Dropdown from '../components/Dropdown';
import Toast, { useToast } from '../components/Toast';
import { formatRoleUpdatedBy, loadRoles, saveRoles } from '../data/roles';
import '../components/FilterModal.css';
import './Roles.css';

const STATUS_OPTIONS = ['Active', 'Inactive'];

function StatusPill({ value }) {
  const v = String(value || '');
  const cls = v === 'Active' ? 'roles-status--active' : 'roles-status--inactive';
  return <span className={`roles-status ${cls}`}>{v || '-'}</span>;
}

export default function Roles({ onCreate, onView, onEdit }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows, setRows] = useState(() => loadRoles());
  const [showFilter, setShowFilter] = useState(false);
  const [draftStatus, setDraftStatus] = useState('');
  const [appliedStatus, setAppliedStatus] = useState('');

  useEffect(() => { saveRoles(rows); }, [rows]);

  useEffect(() => {
    try {
      const flag = sessionStorage.getItem('loomwise-role-toast');
      if (flag === 'created' || flag === 'updated') {
        sessionStorage.removeItem('loomwise-role-toast');
        showToast({ type: 'success', message: flag === 'created' ? 'Role created successfully' : 'Role updated successfully' });
      }
    } catch { /* ignore */ }
  }, [showToast]);

  const refresh = () => { setRows(loadRoles()); showToast({ type: 'success', message: 'Roles refreshed' }); };
  const filtered = useMemo(() => rows.filter((r) => !appliedStatus || r.status === appliedStatus), [rows, appliedStatus]);
  const filterActive = Boolean(appliedStatus);

  const openFilter = () => { setDraftStatus(appliedStatus); setShowFilter(true); };
  const applyFilter = () => { setAppliedStatus(draftStatus); setShowFilter(false); };
  const resetFilter = () => { setDraftStatus(''); setAppliedStatus(''); setShowFilter(false); };

  const columns = useMemo(() => [
    { key: 'name', label: 'Role', width: 260, render: (row) => <span className="rt-cell-text" title={row.name || '-'}>{row.name || '-'}</span> },
    {
      key: 'updatedBy',
      label: 'Updated By',
      width: 360,
      render: (row) => <span className="roles-updated" title={formatRoleUpdatedBy(row.updatedBy, row.updatedAt)}>{formatRoleUpdatedBy(row.updatedBy, row.updatedAt)}</span>,
      getSortValue: (row) => row.updatedAt || '',
    },
    { key: 'status', label: 'Status', width: 160, render: (row) => <StatusPill value={row.status} /> },
  ], []);

  return (
    <div className="roles-page">
      <section className="roles-header-card">
        <div className="roles-header-left">
          <h1 className="roles-title">Roles</h1>
          <span className="roles-count">{filtered.length} Records</span>
        </div>
        <div className="roles-header-right">
          <button type="button" className="roles-refresh" aria-label="Refresh" title="Refresh" onClick={refresh}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" /><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          <button type="button" className="roles-primary-btn" onClick={onCreate}><span aria-hidden="true">+</span><span>New Role</span></button>
        </div>
      </section>

      <RecordsTable
        className="roles-table"
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.id || row.name}
        searchPlaceholder="Search roles"
        searchAriaLabel="Search roles"
        emptyMessage="No roles found"
        emptyContent={(
          <div className="roles-empty">
            <span className="roles-empty__icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2l7 4v5c0 5-3 8-7 9-4-1-7-4-7-9V6l7-4z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
            </span>
            <span className="roles-empty__text">No roles found</span>
          </div>
        )}
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={filterActive}
        pageSizeOptions={[10, 20, 50]}
        defaultPageSize={10}
        defaultSortKey="name"
        defaultSortDir="asc"
        portalRowActions={true}
        getRowActions={(row) => [
          { label: 'View', onClick: () => onView && onView(row) },
          { label: 'Edit', onClick: () => onEdit && onEdit(row) },
        ]}
        minWidth={900}
      />

      {showFilter && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Filter" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowFilter(false); }}>
          <div className="cf-modal roles-filter-modal" style={{ width: 'min(770px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="cf-modal__body" style={{ maxHeight: 'none' }}>
              <div className="roles-filter-field">
                <label className="cf-label">Status</label>
                <Dropdown id="roles-filter-status" label="Status" options={STATUS_OPTIONS.map((s) => ({ value: s, label: s }))} value={draftStatus} placeholder="Select Status" onChange={setDraftStatus} className="roles-status-dd" menuClassName="roles-status-dd-menu" />
              </div>
            </div>
            <div className="cf-modal__footer roles-filter-footer">
              <button type="button" className="cf-btn cf-btn--outline roles-filter-btn" onClick={resetFilter}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid roles-filter-btn" onClick={applyFilter}>Apply</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

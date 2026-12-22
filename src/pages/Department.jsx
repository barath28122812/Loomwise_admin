import { useEffect, useMemo, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import Dropdown from '../components/Dropdown';
import Toast, { useToast } from '../components/Toast';
import { loadDepartments, saveDepartments } from '../data/departments';
import { loadUsers } from '../data/users';
import '../components/FilterModal.css';
import './Department.css';

const STATUS_OPTIONS = ['Active', 'Inactive'];

function formatBy(name, iso) {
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

function StatusPill({ value }) {
  const v = String(value || '');
  const cls = v === 'Active' ? 'dept-status--active' : 'dept-status--inactive';
  return <span className={`dept-status ${cls}`}>{v || '-'}</span>;
}

export default function Department() {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows, setRows] = useState(() => loadDepartments());
  const [showFilter, setShowFilter] = useState(false);
  const [draftStatus, setDraftStatus] = useState('');
  const [appliedStatus, setAppliedStatus] = useState('');

  useEffect(() => { saveDepartments(rows); }, [rows]);

  const userCounts = useMemo(() => {
    const users = loadUsers();
    const map = {};
    for (const u of users) {
      const dept = String(u.department || '').trim();
      if (!dept) continue;
      map[dept] = (map[dept] || 0) + 1;
    }
    return map;
  }, [rows]); // recompute when page renders; users change outside this page is fine on refresh

  const filtered = useMemo(() => rows.filter((r) => !appliedStatus || r.status === appliedStatus), [rows, appliedStatus]);
  const filterActive = Boolean(appliedStatus);

  const openFilter = () => { setDraftStatus(appliedStatus); setShowFilter(true); };
  const applyFilter = () => { setAppliedStatus(draftStatus); setShowFilter(false); };
  const resetFilter = () => { setDraftStatus(''); setAppliedStatus(''); setShowFilter(false); };

  const toggleStatus = (row) => {
    setRows((prev) => prev.map((r) => r.id === row.id ? { ...r, status: r.status === 'Active' ? 'Inactive' : 'Active', updatedAt: new Date().toISOString(), updatedBy: 'Admin' } : r));
    showToast({ type: 'success', message: `Department ${row.status === 'Active' ? 'deactivated' : 'activated'}` });
  };

  const columns = useMemo(() => [
    { key: 'name', label: 'Department', width: 220, render: (row) => <span className="rt-cell-text" title={row.name || '-'}>{row.name || '-'}</span> },
    { key: 'assignedEmployees', label: 'Assigned Employees', width: 190, render: (row) => { const n = userCounts[row.name] || 0; return <span className="rt-cell-text" title={String(n)}>{n}</span>; }, getSortValue: (row) => userCounts[row.name] || 0 },
    { key: 'createdBy', label: 'Created By', width: 300, render: (row) => <span className="dept-by" title={formatBy(row.createdBy, row.createdAt)}>{formatBy(row.createdBy, row.createdAt)}</span>, getSortValue: (row) => row.createdAt || '' },
    { key: 'updatedBy', label: 'Updated By', width: 300, sortable: false, render: (row) => <span className="dept-by" title={formatBy(row.updatedBy, row.updatedAt)}>{formatBy(row.updatedBy, row.updatedAt)}</span> },
    { key: 'status', label: 'Status', width: 140, render: (row) => <StatusPill value={row.status} /> },
  ], [userCounts]);

  return (
    <div className="dept-page">
      <section className="dept-header-card">
        <div className="dept-header-left">
          <h1 className="dept-title">Department</h1>
          <span className="dept-count">{filtered.length} Records</span>
        </div>
      </section>

      <RecordsTable
        className="dept-table"
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.id}
        searchPlaceholder="Search departments"
        searchAriaLabel="Search departments"
        emptyMessage="No departments found"
        emptyContent={(
          <div className="dept-empty">
            <span className="dept-empty__icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18"/><path d="M9 8h1"/><path d="M9 12h1"/><path d="M9 16h1"/><path d="M14 8h1"/><path d="M14 12h1"/><path d="M14 16h1"/><path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"/></svg>
            </span>
            <span className="dept-empty__text">No departments found</span>
          </div>
        )}
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={filterActive}
        pageSizeOptions={[5, 10, 20, 50]}
        defaultPageSize={5}
        defaultSortKey="name"
        defaultSortDir="asc"
        getRowActions={(row) => [
          { label: 'View', onClick: () => showToast({ type: 'warning', message: 'View is coming soon' }) },
          { label: 'Edit', onClick: () => showToast({ type: 'warning', message: 'Edit is coming soon' }) },
          { label: row.status === 'Active' ? 'Deactivate' : 'Activate', onClick: toggleStatus },
        ]}
        minWidth={1100}
      />

      {showFilter && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Filter" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowFilter(false); }}>
          <div className="cf-modal dept-filter-modal" style={{ width: 'min(770px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="cf-modal__body" style={{ maxHeight: 'none' }}>
              <div className="dept-filter-field">
                <label className="cf-label">Status</label>
                <Dropdown id="dept-filter-status" label="Status" options={STATUS_OPTIONS.map((s) => ({ value: s, label: s }))} value={draftStatus} placeholder="Select Status" onChange={setDraftStatus} className="dept-status-dd" menuClassName="dept-status-dd-menu" />
              </div>
            </div>
            <div className="cf-modal__footer dept-filter-footer">
              <button type="button" className="cf-btn cf-btn--outline dept-filter-btn" onClick={resetFilter}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid dept-filter-btn" onClick={applyFilter}>Apply</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

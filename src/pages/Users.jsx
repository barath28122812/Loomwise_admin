import { useEffect, useMemo, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import Dropdown from '../components/Dropdown';
import MultiSelectDropdown from '../components/MultiSelectDropdown';
import Toast, { useToast } from '../components/Toast';
import { loadUsers, saveUsers } from '../data/users';
import '../components/FilterModal.css';
import './Users.css';

const ROLE_OPTIONS = ['QA Admin', 'new1', 'new', 'vendor cs', 'designer 1', 'Purchase', 'Designer', 'Sales', 'Finance', 'Client Success', 'Admin'];
const DEPARTMENT_OPTIONS = ['Sales'];
const STATUS_OPTIONS = ['Active', 'Inactive'];

export default function Users({ onCreate }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows, setRows] = useState(() => loadUsers());
  const [showFilter, setShowFilter] = useState(false);

  const [draftRoles, setDraftRoles] = useState([]);
  const [draftStatus, setDraftStatus] = useState('');
  const [draftDepartments, setDraftDepartments] = useState([]);
  const [applied, setApplied] = useState({ roles: [], status: '', departments: [] });

  useEffect(() => { saveUsers(rows); }, [rows]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('loomwise-user-toast') === 'created') {
        sessionStorage.removeItem('loomwise-user-toast');
        showToast({ type: 'success', message: 'User created successfully' });
      }
    } catch { /* ignore */ }
  }, [showToast]);

  const refresh = () => { setRows(loadUsers()); showToast({ type: 'success', message: 'Users refreshed' }); };

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (applied.roles.length > 0 && !applied.roles.includes(r.role)) return false;
      if (applied.status && r.status !== applied.status) return false;
      if (applied.departments.length > 0 && !applied.departments.includes(r.department)) return false;
      return true;
    });
  }, [rows, applied]);

  const filterActive = applied.roles.length > 0 || Boolean(applied.status) || applied.departments.length > 0;

  const openFilter = () => {
    setDraftRoles(applied.roles);
    setDraftStatus(applied.status);
    setDraftDepartments(applied.departments);
    setShowFilter(true);
  };
  const applyFilter = () => {
    setApplied({ roles: draftRoles, status: draftStatus, departments: draftDepartments });
    setShowFilter(false);
  };
  const resetFilter = () => {
    setDraftRoles([]); setDraftStatus(''); setDraftDepartments([]);
    setApplied({ roles: [], status: '', departments: [] });
    setShowFilter(false);
  };

  const toggleStatus = (row) => {
    setRows((prev) => prev.map((r) => r.userId === row.userId ? { ...r, status: r.status === 'Active' ? 'Inactive' : 'Active', updatedBy: 'Admin' } : r));
    showToast({ type: 'success', message: `User ${row.status === 'Active' ? 'deactivated' : 'activated'}` });
  };

  const columns = useMemo(() => [
    { key: 'userId', label: 'User ID', width: 120 },
    { key: 'firstName', label: 'First Name', width: 150, render: (row) => <span className="rt-cell-text" title={row.firstName || '-'}>{row.firstName || '-'}</span> },
    { key: 'lastName', label: 'Last Name', width: 150, render: (row) => <span className="rt-cell-text" title={row.lastName || '-'}>{row.lastName || '-'}</span> },
    { key: 'email', label: 'Email', width: 240, render: (row) => <span className="rt-cell-text" title={row.email || '-'}>{row.email || '-'}</span> },
    { key: 'role', label: 'Role', width: 160, render: (row) => <span className="rt-cell-text" title={row.role || '-'}>{row.role || '-'}</span> },
    { key: 'department', label: 'Department', width: 160, render: (row) => <span className="rt-cell-text" title={row.department || '-'}>{row.department || '-'}</span> },
    { key: 'branch', label: 'Branch', width: 160, render: (row) => <span className="rt-cell-text" title={row.branch || '-'}>{row.branch || '-'}</span> },
    { key: 'timezone', label: 'Timezone', width: 180, render: (row) => <span className="rt-cell-text" title={row.timezone || '-'}>{row.timezone || '-'}</span> },
    { key: 'updatedBy', label: 'Updated By', width: 150, render: (row) => <span className="rt-cell-text" title={row.updatedBy || '-'}>{row.updatedBy || '-'}</span> },
  ], []);

  return (
    <div className="users-page">
      <section className="users-header-card">
        <div className="users-header-left">
          <h1 className="users-title">Users</h1>
          <span className="users-count">{filtered.length} Records</span>
        </div>
        <div className="users-header-right">
          <button type="button" className="users-refresh" aria-label="Refresh" title="Refresh" onClick={refresh}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" /><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          <button type="button" className="users-primary-btn" onClick={onCreate}><span aria-hidden="true">+</span><span>New User</span></button>
        </div>
      </section>

      <RecordsTable
        className="users-table"
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.userId}
        searchPlaceholder="Search"
        searchAriaLabel="Search users"
        emptyMessage="No users found"
        emptyContent={(
          <div className="users-empty">
            <span className="users-empty__icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </span>
            <span className="users-empty__text">No users found</span>
          </div>
        )}
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={filterActive}
        pageSizeOptions={[10, 20, 50]}
        defaultPageSize={10}
        defaultSortKey="userId"
        defaultSortDir="desc"
        getRowActions={(row) => [
          { label: 'View', onClick: () => showToast({ type: 'warning', message: 'View is coming soon' }) },
          { label: 'Edit', onClick: () => showToast({ type: 'warning', message: 'Edit is coming soon' }) },
          { label: row.status === 'Active' ? 'Deactivate' : 'Activate', onClick: toggleStatus },
        ]}
        minWidth={1400}
      />

      {showFilter && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Filter" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowFilter(false); }}>
          <div className="cf-modal users-filter-modal" style={{ width: 'min(820px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="cf-modal__body users-filter-body">
              <div className="users-filter-grid">
                <div className="users-filter-field">
                  <label className="cf-label">Roles</label>
                  <MultiSelectDropdown
                    id="users-filter-roles"
                    label="Roles"
                    options={ROLE_OPTIONS.map((v) => ({ value: v, label: v }))}
                    value={draftRoles}
                    placeholder="Select Roles"
                    onChange={setDraftRoles}
                    searchable={true}
                    searchPlaceholder="Search..."
                  />
                </div>
                <div className="users-filter-field">
                  <label className="cf-label">Status</label>
                  <Dropdown
                    id="users-filter-status"
                    label="Status"
                    options={STATUS_OPTIONS.map((v) => ({ value: v, label: v }))}
                    value={draftStatus}
                    placeholder="Select Status"
                    onChange={setDraftStatus}
                    className="users-status-dd"
                    menuClassName="users-status-dd-menu"
                  />
                </div>
                <div className="users-filter-field">
                  <label className="cf-label">Department</label>
                  <MultiSelectDropdown
                    id="users-filter-dept"
                    label="Department"
                    options={DEPARTMENT_OPTIONS.map((v) => ({ value: v, label: v }))}
                    value={draftDepartments}
                    placeholder="Select Department"
                    onChange={setDraftDepartments}
                    searchable={true}
                    searchPlaceholder="Search..."
                  />
                </div>
              </div>
            </div>
            <div className="cf-modal__footer users-filter-footer">
              <button type="button" className="cf-btn cf-btn--outline users-filter-btn" onClick={resetFilter}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid users-filter-btn" onClick={applyFilter}>Apply</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import Dropdown from '../components/Dropdown';
import MultiSelectDropdown from '../components/MultiSelectDropdown';
import Toast, { useToast } from '../components/Toast';
import { USER_DEPARTMENT_OPTIONS, getUserRoleOptions } from '../data/userOptions';
import { getUserNumber, loadUsers } from '../data/users';
import '../components/FilterModal.css';
import '../components/UserControls.css';
import './Users.css';

const STATUS_OPTIONS = ['Active', 'Inactive'];
const TOAST_KEY = 'loomwise-user-toast';
const SAVED_MESSAGES = { created: 'User created successfully', updated: 'User updated successfully' };

const iconProps = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };
const VIEW_ICON = <svg {...iconProps}><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" /><circle cx="12" cy="12" r="3" /></svg>;
const EDIT_ICON = <svg {...iconProps}><path d="M17 3a2.83 2.83 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z" /></svg>;

function readSavedMessage() {
  try {
    return SAVED_MESSAGES[sessionStorage.getItem(TOAST_KEY)] || '';
  } catch {
    return '';
  }
}

export default function Users({ onCreate, onView, onEdit }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows, setRows] = useState(() => loadUsers());
  const [savedMessage] = useState(readSavedMessage);
  const [showFilter, setShowFilter] = useState(false);

  const [draftRoles, setDraftRoles] = useState([]);
  const [draftStatus, setDraftStatus] = useState('');
  const [draftDepartments, setDraftDepartments] = useState([]);
  const [applied, setApplied] = useState({ roles: [], status: '', departments: [] });

  useEffect(() => {
    if (!savedMessage) return;
    sessionStorage.removeItem(TOAST_KEY);
    showToast({ type: 'success', message: savedMessage });
  }, [savedMessage, showToast]);

  const refresh = () => { setRows(loadUsers()); showToast({ type: 'success', message: 'Users refreshed' }); };

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (applied.roles.length > 0 && !applied.roles.includes(r.role)) return false;
      if (applied.status && r.status !== applied.status) return false;
      if (applied.departments.length > 0 && !r.departments.some((name) => applied.departments.includes(name))) return false;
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

  const columns = useMemo(() => [
    { key: 'userId', label: 'User ID', width: 120, getSortValue: (row) => getUserNumber(row.userId) },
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
        portalRowActions
        closeRowMenuOnScroll
        rowMenuClassName="users-row-menu"
        getRowActions={() => [
          { label: 'View', icon: VIEW_ICON, onClick: onView },
          { label: 'Edit', icon: EDIT_ICON, onClick: onEdit },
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
                    className="user-select"
                    menuClassName="user-menu"
                    options={roleOptions}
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
                    className="users-status-dd user-select"
                    menuClassName="users-status-dd-menu"
                  />
                </div>
                <div className="users-filter-field">
                  <label className="cf-label">Department</label>
                  <MultiSelectDropdown
                    id="users-filter-dept"
                    label="Department"
                    className="user-select"
                    menuClassName="user-menu"
                    options={USER_DEPARTMENT_OPTIONS}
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


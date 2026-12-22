import { useEffect, useMemo, useRef, useState } from 'react';
import Toast, { useToast } from '../components/Toast';
import { useAuth } from '../auth/AuthContext.jsx';
import { loadRoles, saveRoles } from '../data/roles';
import './CreateRole.css';

const MODULES = [
  'Contacts',
  'Access History',
  'Purchase',
  'Settings',
  'Estimate Quote',
  'Setup',
  'Leads',
  'Payment Receipt',
  'Dashboard',
  'Shipment',
  'Products',
  'Design',
  'Vendors',
  'Invoices-Freight',
  'Sales',
  'Catalog',
];

const PERMS = ['View', 'Create', 'Edit', 'Delete'];

function emptyPerms() {
  return { View: false, Create: false, Edit: false, Delete: false };
}

function ModuleCheckbox({ checked, indeterminate, onChange, label }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = !!indeterminate;
  }, [indeterminate]);
  return (
    <label className="crole-check" aria-label={label}>
      <input ref={ref} type="checkbox" checked={checked} onChange={onChange} />
      <span className={`crole-check__box${checked ? ' crole-check__box--checked' : ''}${indeterminate ? ' crole-check__box--indeterminate' : ''}`} aria-hidden="true">
        {checked && !indeterminate && (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
        )}
        {indeterminate && <span className="crole-check__dash" />}
      </span>
    </label>
  );
}

function PermCheckbox({ checked, onChange, label }) {
  return (
    <label className="crole-perm">
      <span className="crole-check crole-check--perm" aria-label={label}>
        <input type="checkbox" checked={checked} onChange={onChange} />
        <span className={`crole-check__box${checked ? ' crole-check__box--checked' : ''}`} aria-hidden="true">
          {checked && (
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
          )}
        </span>
      </span>
      <span className="crole-perm__label">{label}</span>
    </label>
  );
}

export default function CreateRole({ onBack, onSaved }) {
  const { user } = useAuth() || {};
  const { toast, showToast, hideToast } = useToast(2800);
  const [roleName, setRoleName] = useState('');
  const [expanded, setExpanded] = useState({});
  const [perms, setPerms] = useState(() => {
    const init = {};
    MODULES.forEach((m) => { init[m] = emptyPerms(); });
    return init;
  });
  const [nameError, setNameError] = useState('');

  const anyPermissionTicked = useMemo(() => {
    return MODULES.some((m) => PERMS.some((p) => perms[m]?.[p]));
  }, [perms]);

  const canCreate = roleName.trim().length > 0 && anyPermissionTicked;

  const moduleState = (moduleName) => {
    const p = perms[moduleName] || emptyPerms();
    const count = PERMS.filter((k) => p[k]).length;
    return { all: count === PERMS.length, some: count > 0 && count < PERMS.length, count };
  };

  const toggleModule = (moduleName) => {
    const st = moduleState(moduleName);
    const nextVal = !st.all;
    setPerms((prev) => ({
      ...prev,
      [moduleName]: { View: nextVal, Create: nextVal, Edit: nextVal, Delete: nextVal },
    }));
  };

  const togglePerm = (moduleName, perm) => {
    setPerms((prev) => ({
      ...prev,
      [moduleName]: { ...(prev[moduleName] || emptyPerms()), [perm]: !prev[moduleName]?.[perm] },
    }));
  };

  const toggleExpand = (moduleName) => {
    setExpanded((prev) => ({ ...prev, [moduleName]: !prev[moduleName] }));
  };

  const onCreate = () => {
    const trimmed = roleName.trim();
    if (!trimmed || !anyPermissionTicked) return;
    const rows = loadRoles();
    const exists = rows.some((r) => String(r.name || '').trim().toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      setNameError('Role name already exists.');
      return;
    }
    const now = new Date().toISOString();
    const record = {
      id: `ROLE-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: trimmed,
      status: 'Active',
      updatedBy: user?.email || 'Admin',
      updatedAt: now,
      permissions: perms,
    };
    saveRoles([record, ...rows]);
    try { sessionStorage.setItem('loomwise-role-toast', 'created'); } catch { /* ignore */ }
    onSaved();
  };

  return (
    <div className="crole-page">
      <section className="crole-header-card">
        <div className="crole-breadcrumb">
          <button type="button" className="crole-breadcrumb__link" onClick={onBack}>Roles</button>
          <span className="crole-breadcrumb__sep" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 6 15 12 9 18" /></svg>
          </span>
          <span className="crole-breadcrumb__current">New Role</span>
        </div>
      </section>

      <section className="crole-card">
        <h2 className="crole-section-title">Role details</h2>
        <div className="crole-field crole-field--half">
          <label className="crole-label" htmlFor="crole-name">Role Name<span className="crole-req">*</span></label>
          <input
            id="crole-name"
            className={`crole-input${nameError ? ' crole-input--err' : ''}`}
            placeholder="Enter Role Name"
            value={roleName}
            onChange={(e) => { setRoleName(e.target.value); setNameError(''); }}
          />
          {nameError && <p className="crole-error">{nameError}</p>}
        </div>
      </section>

      <section className="crole-card">
        <h2 className="crole-section-title">Access &amp; permissions</h2>
        <div className="crole-modules">
          {MODULES.map((moduleName) => {
            const st = moduleState(moduleName);
            const isOpen = !!expanded[moduleName];
            return (
              <div key={moduleName} className={`crole-module${isOpen ? ' crole-module--open' : ''}`}>
                <div className="crole-module__row" onClick={() => toggleExpand(moduleName)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleExpand(moduleName); } }}>
                  <div className="crole-module__left" onClick={(e) => e.stopPropagation()}>
                    <ModuleCheckbox
                      checked={st.all}
                      indeterminate={st.some}
                      onChange={() => toggleModule(moduleName)}
                      label={`${moduleName} permissions`}
                    />
                    <span className="crole-module__name">{moduleName}</span>
                  </div>
                  <button type="button" className="crole-module__chevron" aria-label={isOpen ? `Collapse ${moduleName}` : `Expand ${moduleName}`} onClick={(e) => { e.stopPropagation(); toggleExpand(moduleName); }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points={isOpen ? '18 15 12 9 6 15' : '6 9 12 15 18 9'} />
                    </svg>
                  </button>
                </div>
                {isOpen && (
                  <div className="crole-module__perms">
                    {PERMS.map((perm) => (
                      <PermCheckbox
                        key={perm}
                        checked={!!perms[moduleName]?.[perm]}
                        onChange={() => togglePerm(moduleName, perm)}
                        label={perm}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="crole-footer">
          <button type="button" className={`crole-create-btn${!canCreate ? ' crole-create-btn--disabled' : ''}`} onClick={onCreate} disabled={!canCreate}>Create</button>
          <button type="button" className="crole-cancel-btn" onClick={onBack}>Cancel</button>
        </div>
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

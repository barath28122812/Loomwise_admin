import { useMemo, useRef, useState } from 'react';
import Toast, { useToast } from '../components/Toast';
import RoleAccessEditor from '../components/RoleAccessEditor';
import { useAuth } from '../auth/AuthContext.jsx';
import { isRoleNameTaken, loadRoles, normalizeRoleName, saveRoles } from '../data/roles';
import { hasAnyGranted } from '../data/rolePermissions';
import './RoleForm.css';

function scrollToFirstError(nameErr, permErr) {
  const id = nameErr ? 'role-name' : permErr ? 'role-perms-section' : null;
  if (!id) return;
  const el = document.getElementById(id);
  if (el && typeof el.scrollIntoView === 'function') {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

export default function CreateRole({ onBack, onSaved }) {
  const { user } = useAuth() || {};
  const { toast, showToast, hideToast } = useToast(2800);
  const [roleName, setRoleName] = useState('');
  const [grants, setGrants] = useState({});
  const [nameError, setNameError] = useState('');
  const [permError, setPermError] = useState('');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const canSubmit = useMemo(() => !saving, [saving]);

  const onCreate = () => {
    if (savingRef.current) return;
    const trimmed = normalizeRoleName(roleName);
    const nextNameError = !trimmed ? 'Role name is required.' : (isRoleNameTaken(trimmed) ? 'Role name already exists.' : '');
    const nextPermError = hasAnyGranted(grants) ? '' : 'Select at least one permission.';
    setNameError(nextNameError);
    setPermError(nextPermError);
    if (nextNameError || nextPermError) {
      scrollToFirstError(nextNameError, nextPermError);
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      const rows = loadRoles();
      const exists = rows.some((r) => String(r.name || '').trim().toLowerCase() === trimmed.toLowerCase());
      if (exists) {
        setNameError('Role name already exists.');
        setSaving(false);
        savingRef.current = false;
        scrollToFirstError('Role name already exists.', '');
        return;
      }
      const now = new Date().toISOString();
      const record = {
        id: `ROLE-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: trimmed,
        status: 'Active',
        updatedBy: user?.email || user?.name || 'Admin',
        updatedAt: now,
        grants,
      };
      saveRoles([record, ...rows]);
      try { sessionStorage.setItem('loomwise-role-toast', 'created'); } catch { /* ignore */ }
      onSaved();
    } catch (err) {
      console.error(err);
      showToast({ type: 'error', message: 'Could not save role. Please try again.' });
      setSaving(false);
      savingRef.current = false;
    }
  };

  return (
    <div className="rform-page">
      <section className="rform-header-card">
        <div className="rform-breadcrumb">
          <button type="button" className="rform-breadcrumb__link" onClick={onBack}>Roles</button>
          <span className="rform-breadcrumb__sep" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 6 15 12 9 18" /></svg>
          </span>
          <span className="rform-breadcrumb__current">New Role</span>
        </div>
      </section>

      <section className="rform-card">
        <h2 className="rform-section-title">Role details</h2>
        <div className="rform-field rform-field--half">
          <label className="rform-label" htmlFor="role-name">Role Name<span className="rform-req">*</span></label>
          <input
            id="role-name"
            className={`rform-input${nameError ? ' rform-input--err' : ''}`}
            placeholder="Enter Role Name"
            value={roleName}
            onChange={(e) => { setRoleName(e.target.value); if (nameError) setNameError(''); }}
          />
          {nameError && <p className="rform-error">{nameError}</p>}
        </div>
      </section>

      <section className="rform-card" id="role-perms-section">
        <h2 className="rform-section-title">Access &amp; permissions</h2>
        {permError && <p className="rform-error rform-error--section">{permError}</p>}
        <RoleAccessEditor grants={grants} onChange={(next) => { setGrants(next); if (permError) setPermError(''); }} />

        <div className="rform-footer">
          <button type="button" className="rform-primary-btn" onClick={onCreate} disabled={!canSubmit}>
            {saving ? 'Creating...' : 'Create'}
          </button>
          <button type="button" className="rform-cancel-btn" onClick={onBack} disabled={saving}>Cancel</button>
        </div>
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

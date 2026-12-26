import { useMemo, useRef, useState } from 'react';
import Toast, { useToast } from '../components/Toast';
import RoleAccessEditor from '../components/RoleAccessEditor';
import { useAuth } from '../auth/AuthContext.jsx';
import { getRoleById, isRoleNameTaken, loadRoles, normalizeRoleName, saveRoles } from '../data/roles';
import { hasAnyGranted } from '../data/rolePermissions';
import { loadUsers, USERS_STORAGE_KEY } from '../data/users';
import './RoleForm.css';

function scrollToFirstError(nameErr, permErr) {
  const id = nameErr ? 'role-name' : permErr ? 'role-perms-section' : null;
  if (!id) return;
  const el = document.getElementById(id);
  if (el && typeof el.scrollIntoView === 'function') {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function renameRoleInUsers(oldName, newName) {
  const oldKey = String(oldName || '').trim().toLowerCase();
  const nextName = String(newName || '').trim();
  if (!oldKey || !nextName || oldKey === nextName.toLowerCase()) return;
  try {
    const users = loadUsers();
    let changed = false;
    const next = users.map((u) => {
      if (String(u.role || '').trim().toLowerCase() === oldKey) {
        changed = true;
        return { ...u, role: nextName };
      }
      return u;
    });
    if (changed) localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Best-effort; role itself is already saved.
  }
}

export default function EditRole({ roleId, onBack, onSaved }) {
  const { user } = useAuth() || {};
  const { toast, showToast, hideToast } = useToast(2800);
  const role = useMemo(() => getRoleById(roleId), [roleId]);
  const [roleName, setRoleName] = useState(() => role?.name || '');
  const [status, setStatus] = useState(() => role?.status || 'Active');
  const [grants, setGrants] = useState(() => role?.grants || {});
  const [nameError, setNameError] = useState('');
  const [permError, setPermError] = useState('');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  if (!role) {
    return (
      <div className="rform-page">
        <section className="rform-header-card">
          <div className="rform-breadcrumb">
            <button type="button" className="rform-breadcrumb__link" onClick={onBack}>Roles</button>
            <span className="rform-breadcrumb__sep" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 6 15 12 9 18" /></svg>
            </span>
            <span className="rform-breadcrumb__current">Edit Role</span>
          </div>
        </section>
        <section className="rform-card">
          <div className="rform-notfound">
            <h2 className="rform-section-title" style={{ marginBottom: 8 }}>Role not found</h2>
            <p className="rform-muted">The role you are looking for does not exist or was removed.</p>
            <div><button type="button" className="rform-cancel-btn" onClick={onBack}>Back to Roles</button></div>
          </div>
        </section>
      </div>
    );
  }

  const onUpdate = () => {
    if (savingRef.current) return;
    const trimmed = normalizeRoleName(roleName);
    const nextNameError = !trimmed
      ? 'Role name is required.'
      : (isRoleNameTaken(trimmed, role.id) ? 'Role name already exists.' : '');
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
      const exists = rows.some((r) => String(r.name || '').trim().toLowerCase() === trimmed.toLowerCase() && r.id !== role.id);
      if (exists) {
        setNameError('Role name already exists.');
        setSaving(false);
        savingRef.current = false;
        scrollToFirstError('Role name already exists.', '');
        return;
      }
      const now = new Date().toISOString();
      const updated = {
        ...role,
        name: trimmed,
        status: status === 'Inactive' ? 'Inactive' : 'Active',
        updatedBy: user?.email || user?.name || 'Admin',
        updatedAt: now,
        grants,
      };
      const next = rows.map((r) => (r.id === role.id ? { ...r, ...updated } : r));
      saveRoles(next);
      renameRoleInUsers(role.name, trimmed);
      try { sessionStorage.setItem('loomwise-role-toast', 'updated'); } catch { /* ignore */ }
      onSaved();
    } catch (err) {
      console.error(err);
      showToast({ type: 'error', message: 'Could not update role. Please try again.' });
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
          <span className="rform-breadcrumb__current">Edit Role</span>
        </div>
      </section>

      <section className="rform-card">
        <h2 className="rform-section-title">Role details</h2>
        <div className="rform-top-grid">
          <div className="rform-field">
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
          <div className="rform-field">
            <label className="rform-label">Status<span className="rform-req">*</span></label>
            <div className="rform-radios" role="radiogroup" aria-label="Status">
              <label className="rform-radio">
                <input type="radio" name="role-status" value="Active" checked={status === 'Active'} onChange={() => setStatus('Active')} />
                <span className="rform-radio__dot" aria-hidden="true" />
                <span>Active</span>
              </label>
              <label className="rform-radio">
                <input type="radio" name="role-status" value="Inactive" checked={status === 'Inactive'} onChange={() => setStatus('Inactive')} />
                <span className="rform-radio__dot" aria-hidden="true" />
                <span>Inactive</span>
              </label>
            </div>
          </div>
        </div>
      </section>

      <section className="rform-card" id="role-perms-section">
        <h2 className="rform-section-title">Access &amp; permissions</h2>
        {permError && <p className="rform-error rform-error--section">{permError}</p>}
        <RoleAccessEditor grants={grants} onChange={(next) => { setGrants(next); if (permError) setPermError(''); }} />

        <div className="rform-footer">
          <button type="button" className="rform-primary-btn" onClick={onUpdate} disabled={saving}>
            {saving ? 'Updating...' : 'Update'}
          </button>
          <button type="button" className="rform-cancel-btn" onClick={onBack} disabled={saving}>Cancel</button>
        </div>
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

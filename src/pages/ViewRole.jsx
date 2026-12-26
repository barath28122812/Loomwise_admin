import { useMemo, useState } from 'react';
import { getRoleById } from '../data/roles';
import { ROLE_PERMISSION_MODULES, getGrantedForScreen, getModuleState, getModuleSubState, orderPerms, screenKey } from '../data/rolePermissions';
import './RoleForm.css';
import './RoleView.css';

function Chevron({ open }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points={open ? '18 15 12 9 6 15' : '6 9 12 15 18 9'} />
    </svg>
  );
}

export default function ViewRole({ roleId, onBack }) {
  const role = useMemo(() => getRoleById(roleId), [roleId]);
  const [openModules, setOpenModules] = useState({});
  const [openSubs, setOpenSubs] = useState({});

  if (!role) {
    return (
      <div className="rform-page">
        <section className="rform-header-card">
          <div className="rform-breadcrumb">
            <button type="button" className="rform-breadcrumb__link" onClick={onBack}>Roles</button>
            <span className="rform-breadcrumb__sep" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 6 15 12 9 18" /></svg>
            </span>
            <span className="rform-breadcrumb__current">View Role</span>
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

  const grants = role.grants || {};
  const visibleModules = ROLE_PERMISSION_MODULES.filter((m) => getModuleState(grants, m) !== 'none');

  const toggleModule = (name) => setOpenModules((p) => ({ ...p, [name]: !p[name] }));
  const toggleSub = (key) => setOpenSubs((p) => ({ ...p, [key]: !p[key] }));

  return (
    <div className="rform-page">
      <section className="rform-header-card">
        <div className="rform-breadcrumb">
          <button type="button" className="rform-breadcrumb__link" onClick={onBack}>Roles</button>
          <span className="rform-breadcrumb__sep" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 6 15 12 9 18" /></svg>
          </span>
          <span className="rform-breadcrumb__current">View Role</span>
        </div>
      </section>

      <section className="rform-card">
        <h2 className="rform-section-title">Role details</h2>
        <div className="rform-top-grid">
          <div className="rform-field">
            <label className="rform-label">Role Name</label>
            <div className="rform-view-value">{role.name || '-'}</div>
          </div>
          <div className="rform-field">
            <label className="rform-label">Status</label>
            <div className="rform-radios" aria-label="Status">
              <label className="rform-radio">
                <input type="radio" name="role-status-view" checked={role.status === 'Active'} readOnly disabled />
                <span className="rform-radio__dot" aria-hidden="true" />
                <span>Active</span>
              </label>
              <label className="rform-radio">
                <input type="radio" name="role-status-view" checked={role.status === 'Inactive'} readOnly disabled />
                <span className="rform-radio__dot" aria-hidden="true" />
                <span>Inactive</span>
              </label>
            </div>
          </div>
        </div>
      </section>

      <section className="rform-card">
        <h2 className="rform-section-title">Permissions</h2>
        {visibleModules.length === 0 ? (
          <p className="rform-muted">No permissions granted.</p>
        ) : (
          <div className="rview">
            {visibleModules.map((module) => {
              const modOpen = !!openModules[module.name];
              const visibleSubs = module.submodules.filter((sm) => getModuleSubState(grants, module, sm) !== 'none');
              return (
                <div key={module.name} className={`rview-module${modOpen ? ' rview-module--open' : ''}`}>
                  <button type="button" className="rview-module__row" onClick={() => toggleModule(module.name)} aria-expanded={modOpen}>
                    <span className="rview-module__name">{module.name}</span>
                    <span className="rview-chevron"><Chevron open={modOpen} /></span>
                  </button>
                  {modOpen && (
                    <div className="rview-module__body">
                      {visibleSubs.map((sub) => {
                        const subKey = `${module.name}::${sub.name}`;
                        const subOpen = !!openSubs[subKey];
                        const grantedUnion = [];
                        const seen = new Set();
                        sub.screens.forEach((sc) => {
                          getGrantedForScreen(grants, screenKey(module.name, sub.name, sc.name)).forEach((p) => {
                            if (!seen.has(p)) { seen.add(p); grantedUnion.push(p); }
                          });
                        });
                        const subPill = orderPerms(grantedUnion).join(', ');
                        const visibleScreens = sub.screens.filter((sc) => getGrantedForScreen(grants, screenKey(module.name, sub.name, sc.name)).length > 0);
                        return (
                          <div key={subKey} className="rview-sub">
                            <button type="button" className="rview-sub__row" onClick={() => toggleSub(subKey)} aria-expanded={subOpen}>
                              <span className="rview-sub__name">{sub.name}</span>
                              <span className="rview-sub__right">
                                {subPill && <span className="rview-pill">{subPill}</span>}
                                <span className="rview-chevron"><Chevron open={subOpen} /></span>
                              </span>
                            </button>
                            {subOpen && (
                              <div className="rview-screens">
                                {visibleScreens.map((sc) => {
                                  const g = orderPerms(getGrantedForScreen(grants, screenKey(module.name, sub.name, sc.name)));
                                  return (
                                    <div key={sc.name} className="rview-screen">
                                      <span className="rview-screen__name">{sc.name}</span>
                                      <span className="rview-screen__perms">{g.join(', ')}</span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ROLE_PERMISSION_MODULES,
  getGrantedForScreen,
  getModuleState,
  getModuleSubState,
  isScreenFullyGranted,
  orderPerms,
  screenKey,
  setScreenGrants,
  toggleModuleAll,
  toggleScreenAll,
  toggleSubmoduleAll,
} from '../data/rolePermissions';
import './RoleAccessEditor.css';

function CheckBox({ checked, indeterminate, onChange, label, disabled = false }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = !!indeterminate;
  }, [indeterminate]);
  return (
    <label className={`rperm-check${disabled ? ' rperm-check--disabled' : ''}`} aria-label={label} onClick={(e) => e.stopPropagation()}>
      <input
        ref={ref}
        type="checkbox"
        checked={!!checked}
        disabled={disabled}
        onChange={(e) => { e.stopPropagation(); onChange(e.target.checked); }}
      />
      <span className={`rperm-check__box${checked ? ' rperm-check__box--checked' : ''}${indeterminate ? ' rperm-check__box--indeterminate' : ''}`} aria-hidden="true">
        {checked && !indeterminate && (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
        )}
        {indeterminate && <span className="rperm-check__dash" />}
      </span>
    </label>
  );
}

function Chevron({ open }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points={open ? '18 15 12 9 6 15' : '6 9 12 15 18 9'} />
    </svg>
  );
}

function PermPopover({ anchorRect, available, granted, onApply, onCancel }) {
  const [draft, setDraft] = useState(() => new Set(granted || []));
  const ref = useRef(null);

  useEffect(() => { setDraft(new Set(granted || [])); }, [granted, available]);

  useEffect(() => {
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onCancel();
    };
    const onKey = (e) => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [onCancel]);

  const style = useMemo(() => {
    if (!anchorRect) return {};
    const top = Math.min(anchorRect.bottom + 8, window.innerHeight - 260);
    const left = Math.min(Math.max(8, anchorRect.left - 120), window.innerWidth - 280);
    return { position: 'fixed', top, left, zIndex: 1200 };
  }, [anchorRect]);

  const toggle = (perm) => {
    setDraft((prev) => {
      const next = new Set(prev);
      if (next.has(perm)) next.delete(perm); else next.add(perm);
      return next;
    });
  };

  return (
    <div className="rperm-popover" ref={ref} style={style} role="dialog" aria-label="Edit permissions">
      <div className="rperm-popover__title">Edit Permissions</div>
      <div className="rperm-popover__list">
        {available.map((perm) => (
          <label key={perm} className="rperm-popover__item">
            <span className="rperm-check" aria-label={perm}>
              <input type="checkbox" checked={draft.has(perm)} onChange={() => toggle(perm)} />
              <span className={`rperm-check__box${draft.has(perm) ? ' rperm-check__box--checked' : ''}`} aria-hidden="true">
                {draft.has(perm) && (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                )}
              </span>
            </span>
            <span className="rperm-popover__label">{perm}</span>
          </label>
        ))}
      </div>
      <div className="rperm-popover__footer">
        <button type="button" className="rperm-popover__btn rperm-popover__btn--ghost" onClick={onCancel}>Cancel</button>
        <button type="button" className="rperm-popover__btn rperm-popover__btn--primary" onClick={() => onApply(orderPerms(Array.from(draft)))}>Apply</button>
      </div>
    </div>
  );
}

export default function RoleAccessEditor({ grants, onChange, readOnly = false }) {
  const [openModules, setOpenModules] = useState({});
  const [openSubs, setOpenSubs] = useState({});
  const [editor, setEditor] = useState(null); // { key, available, granted, anchorRect }

  const toggleModuleOpen = (name) => setOpenModules((p) => ({ ...p, [name]: !p[name] }));
  const toggleSubOpen = (name) => setOpenSubs((p) => ({ ...p, [name]: !p[name] }));

  const openEditor = (e, key, available, granted) => {
    if (readOnly) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setEditor({ key, available, granted, anchorRect: rect });
  };

  const applyEditor = (perms) => {
    if (!editor) return;
    onChange(setScreenGrants(grants, editor.key, editor.available, perms));
    setEditor(null);
  };

  return (
    <div className="rperm">
      {ROLE_PERMISSION_MODULES.map((module) => {
        const modState = getModuleState(grants, module);
        const modOpen = !!openModules[module.name];
        return (
          <div key={module.name} className={`rperm-module${modOpen ? ' rperm-module--open' : ''}`}>
            <div
              className="rperm-module__row"
              role="button"
              tabIndex={0}
              onClick={() => toggleModuleOpen(module.name)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleModuleOpen(module.name); } }}
            >
              <div className="rperm-module__left">
                <CheckBox
                  checked={modState === 'all'}
                  indeterminate={modState === 'some'}
                  disabled={readOnly}
                  label={`${module.name} permissions`}
                  onChange={() => { if (!readOnly) onChange(toggleModuleAll(grants, module)); }}
                />
                <span className="rperm-module__name">{module.name}</span>
              </div>
              <button
                type="button"
                className="rperm-chevron-btn"
                aria-label={modOpen ? `Collapse ${module.name}` : `Expand ${module.name}`}
                onClick={(e) => { e.stopPropagation(); toggleModuleOpen(module.name); }}
              >
                <Chevron open={modOpen} />
              </button>
            </div>

            {modOpen && (
              <div className="rperm-module__body">
                {module.submodules.map((sub) => {
                  const subState = getModuleSubState(grants, module, sub);
                  const subKey = `${module.name}::${sub.name}`;
                  const subOpen = !!openSubs[subKey];
                  return (
                    <div key={subKey} className={`rperm-sub${subOpen ? ' rperm-sub--open' : ''}`}>
                      <div
                        className="rperm-sub__row"
                        role="button"
                        tabIndex={0}
                        onClick={() => toggleSubOpen(subKey)}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleSubOpen(subKey); } }}
                      >
                        <div className="rperm-sub__left">
                          <CheckBox
                            checked={subState === 'all'}
                            indeterminate={subState === 'some'}
                            disabled={readOnly}
                            label={`${sub.name} permissions`}
                            onChange={() => { if (!readOnly) onChange(toggleSubmoduleAll(grants, module, sub)); }}
                          />
                          <span className="rperm-sub__name">{sub.name}</span>
                        </div>
                        <button
                          type="button"
                          className="rperm-chevron-btn"
                          aria-label={subOpen ? `Collapse ${sub.name}` : `Expand ${sub.name}`}
                          onClick={(e) => { e.stopPropagation(); toggleSubOpen(subKey); }}
                        >
                          <Chevron open={subOpen} />
                        </button>
                      </div>

                      {subOpen && (
                        <div className="rperm-table-wrap">
                          <table className="rperm-table">
                            <thead>
                              <tr>
                                <th className="rperm-th rperm-th--check"></th>
                                <th className="rperm-th">Screens</th>
                                <th className="rperm-th">Available Permissions</th>
                                <th className="rperm-th">Granted Permissions</th>
                                <th className="rperm-th rperm-th--edit"></th>
                              </tr>
                            </thead>
                            <tbody>
                              {sub.screens.map((sc) => {
                                const key = screenKey(module.name, sub.name, sc.name);
                                const granted = getGrantedForScreen(grants, key);
                                const full = isScreenFullyGranted(grants, key, sc.perms);
                                const partial = !full && granted.length > 0;
                                return (
                                  <tr key={key} className="rperm-tr">
                                    <td className="rperm-td rperm-td--check">
                                      <CheckBox
                                        checked={full}
                                        indeterminate={partial}
                                        disabled={readOnly}
                                        label={`${sc.name} permissions`}
                                        onChange={() => { if (!readOnly) onChange(toggleScreenAll(grants, module, sub, sc)); }}
                                      />
                                    </td>
                                    <td className="rperm-td rperm-td--name">{sc.name}</td>
                                    <td className="rperm-td rperm-td--perms">{sc.perms.join(', ')}</td>
                                    <td className="rperm-td rperm-td--perms">{granted.length ? orderPerms(granted).join(', ') : <span className="rperm-muted">-</span>}</td>
                                    <td className="rperm-td rperm-td--edit">
                                      {!readOnly && (
                                        <button
                                          type="button"
                                          className="rperm-edit-btn"
                                          aria-label={`Edit ${sc.name} permissions`}
                                          title="Edit permissions"
                                          onClick={(e) => openEditor(e, key, sc.perms, granted)}
                                        >
                                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                            <path d="M12 20h9" />
                                            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
                                          </svg>
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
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

      {editor && !readOnly && (
        <PermPopover
          anchorRect={editor.anchorRect}
          available={editor.available}
          granted={editor.granted}
          onApply={applyEditor}
          onCancel={() => setEditor(null)}
        />
      )}
    </div>
  );
}

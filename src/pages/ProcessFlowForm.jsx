import { useEffect, useMemo, useRef, useState } from 'react';
import Toast, { useToast } from '../components/Toast';
import { useAuth } from '../auth/AuthContext.jsx';
import {
  cloneSteps,
  formatAuditBy,
  getNextProcessId,
  getNextStepId,
  getProcessFlowById,
  isProcessNameTaken,
  loadApprovalWorkflowOptions,
  loadProcessFlows,
  normalizeSteps,
  saveProcessFlows,
} from '../data/processFlows';
import './ProcessFlowForm.css';

const STEP_COLS = [
  { key: 'stepId', label: 'Step Id' },
  { key: 'position', label: 'Position' },
  { key: 'stepName', label: 'Step Name' },
  { key: 'approvalFlow', label: 'Approval Flow' },
  { key: 'stepDescription', label: 'Step Description' },
  { key: 'createdBy', label: 'Created By' },
];

function nextPos(steps) {
  const max = (steps || []).reduce((m, s) => Math.max(m, Number(s.position) || 0), 0);
  return max + 1;
}
function normName(v) { return String(v || '').trim().replace(/\s+/g, ' '); }

function StatusBadge({ status }) {
  const active = status !== 'Inactive';
  return <span className={`pff-status ${active ? 'pff-status--active' : 'pff-status--inactive'}`}>{active ? 'Active' : 'Inactive'}</span>;
}

function StepModal({ title, initial, approvalOptions, onCancel, onSave }) {
  const [stepName, setStepName] = useState(initial.stepName || '');
  const [position, setPosition] = useState(String(initial.position ?? ''));
  const [approvalFlow, setApprovalFlow] = useState(initial.approvalFlow || '');
  const [stepDescription, setStepDescription] = useState(initial.stepDescription || '');
  const [err, setErr] = useState({});

  const submit = () => {
    const next = {};
    const name = normName(stepName);
    const pos = Number(position);
    if (!name) next.stepName = 'Step Name is required.';
    if (!Number.isFinite(pos) || pos < 1) next.position = 'Position is required.';
    setErr(next);
    if (Object.keys(next).length) return;
    onSave({ stepName: name, position: Math.floor(pos), approvalFlow: normName(approvalFlow), stepDescription: String(stepDescription || '').trim() });
  };

  return (
    <div className="cf-overlay" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="cf-modal pff-step-modal">
        <div className="cf-modal__header">
          <h2 className="cf-modal__title">{title}</h2>
          <button type="button" className="cf-modal__close" aria-label="Close" onClick={onCancel}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>
        <div className="cf-modal__body pff-step-modal__body">
          <div className="pff-step-grid">
            <div className="cpf-field">
              <label className="cpf-label">Step Id</label>
              <input className="cpf-input cpf-input--readonly" value={initial.stepId} readOnly />
            </div>
            <div className="cpf-field">
              <label className="cpf-label" htmlFor="pff-step-pos">Position<span className="cpf-req">*</span></label>
              <input id="pff-step-pos" type="number" min="1" className={`cpf-input${err.position ? ' cpf-input--err' : ''}`} value={position} onChange={(e) => { setPosition(e.target.value); setErr((p) => ({ ...p, position: '' })); }} />
              {err.position && <p className="cpf-error">{err.position}</p>}
            </div>
            <div className="cpf-field">
              <label className="cpf-label" htmlFor="pff-step-name">Step Name<span className="cpf-req">*</span></label>
              <input id="pff-step-name" className={`cpf-input${err.stepName ? ' cpf-input--err' : ''}`} placeholder="Enter Step Name" value={stepName} onChange={(e) => { setStepName(e.target.value); setErr((p) => ({ ...p, stepName: '' })); }} />
              {err.stepName && <p className="cpf-error">{err.stepName}</p>}
            </div>
            <div className="cpf-field">
              <label className="cpf-label" htmlFor="pff-step-approval">Approval Flow</label>
              <select id="pff-step-approval" className="cpf-input pff-select" value={approvalFlow} onChange={(e) => setApprovalFlow(e.target.value)}>
                <option value="">Select Approval Flow</option>
                {approvalOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div className="cpf-field pff-step-grid__full">
              <label className="cpf-label" htmlFor="pff-step-desc">Step Description</label>
              <textarea id="pff-step-desc" className="cpf-input pff-textarea" placeholder="Enter Step Description" value={stepDescription} onChange={(e) => setStepDescription(e.target.value)} rows={3} />
            </div>
          </div>
        </div>
        <div className="cf-modal__footer pff-step-modal__footer">
          <button type="button" className="pf-btn pf-btn--primary" onClick={submit}>Save</button>
          <button type="button" className="pf-btn pf-btn--outline" onClick={onCancel}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

export default function ProcessFlowForm({ mode, processId, onBack, onSaved, onOpenEdit }) {
  const { user } = useAuth() || {};
  const { toast, showToast, hideToast } = useToast(2800);
  const actor = user?.email || user?.name || 'Admin';
  const original = useMemo(() => getProcessFlowById(processId), [processId]);
  const isView = mode === 'view';
  const isEdit = mode === 'edit';
  const isClone = mode === 'clone';
  const [name, setName] = useState(() => original?.processName || '');
  const [status, setStatus] = useState(() => original?.status || 'Active');
  const [steps, setSteps] = useState(() => normalizeSteps(original?.steps || []));
  const [nameError, setNameError] = useState('');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [stepModal, setStepModal] = useState(null);
  const [openMenuStepId, setOpenMenuStepId] = useState(null);
  const [filterPos, setFilterPos] = useState('');
  const [draftFilterPos, setDraftFilterPos] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [showCols, setShowCols] = useState(false);
  const [visibleCols, setVisibleCols] = useState(() => STEP_COLS.map((c) => c.key));
  const menuRef = useRef(null);
  const colsRef = useRef(null);
  const approvalOptions = useMemo(() => loadApprovalWorkflowOptions(), []);
  const cloneId = useMemo(() => getNextProcessId(loadProcessFlows()), []);

  useEffect(() => {
    const onDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpenMenuStepId(null);
      if (colsRef.current && !colsRef.current.contains(e.target)) setShowCols(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') { setOpenMenuStepId(null); setShowCols(false); setShowFilter(false); setStepModal(null); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, []);

  useEffect(() => {
    try {
      const flag = sessionStorage.getItem('loomwise-process-flow-toast');
      if (flag === 'cloned') { sessionStorage.removeItem('loomwise-process-flow-toast'); showToast({ type: 'success', message: 'Process flow cloned successfully' }); }
      else if (flag === 'updated') { sessionStorage.removeItem('loomwise-process-flow-toast'); showToast({ type: 'success', message: 'Process flow updated successfully' }); }
    } catch { /* ignore */ }
  }, [showToast]);

  if (!original) {
    return (
      <div className="pf-page">
        <section className="cpf-header-card">
          <div className="cpf-breadcrumb">
            <button type="button" className="cpf-breadcrumb__link" onClick={onBack}>Process Flow</button>
            <span className="cpf-breadcrumb__sep">&gt;</span>
            <span className="cpf-breadcrumb__current">{isView ? 'View' : isClone ? 'Clone' : 'Edit'} Process Flow</span>
          </div>
        </section>
        <section className="cpf-form-card">
          <h2 className="cpf-section-title">Process flow not found</h2>
          <p className="pff-muted">The process flow you are looking for does not exist or was removed.</p>
          <div style={{ marginTop: 16 }}><button type="button" className="pf-btn pf-btn--outline" onClick={onBack}>Back to Process Flow</button></div>
        </section>
      </div>
    );
  }

  const displayId = isClone ? cloneId : original.processId;
  const title = isView ? `View ${original.processId}` : isEdit ? `Edit ${original.processId}` : `Clone ${displayId}`;
  const displayedSteps = useMemo(() => {
    const q = String(filterPos || '').trim();
    const list = normalizeSteps(steps);
    if (!q) return list;
    return list.filter((s) => String(s.position) === q || String(s.stepName || '').toLowerCase().includes(q.toLowerCase()));
  }, [steps, filterPos]);

  const persistSteps = (nextSteps) => {
    const normalized = normalizeSteps(nextSteps);
    setSteps(normalized);
    if (isEdit) {
      const rows = loadProcessFlows();
      const now = new Date().toISOString();
      const next = rows.map((r) => r.processId === original.processId ? { ...r, steps: normalized, noOfSteps: normalized.length, updatedBy: actor, updatedAt: now } : r);
      saveProcessFlows(next);
    }
    return normalized;
  };

  const openCreateStep = () => {
    if (isClone) return;
    setStepModal({ mode: 'create', step: { stepId: getNextStepId(steps), position: nextPos(steps), stepName: '', approvalFlow: '', stepDescription: '' } });
  };
  const openEditStep = (step) => { setOpenMenuStepId(null); setStepModal({ mode: 'edit', step }); };

  const saveStep = (payload) => {
    const now = new Date().toISOString();
    if (stepModal?.mode === 'edit') {
      let next = steps.map((s) => s.stepId === stepModal.step.stepId ? { ...s, ...payload, updatedBy: actor, updatedAt: now } : s);
      // if edited position collides with another, shift others at/after target down
      const target = payload.position;
      const others = next.filter((s) => s.stepId !== stepModal.step.stepId);
      if (others.some((s) => s.position === target)) {
        next = next.map((s) => {
          if (s.stepId === stepModal.step.stepId) return s;
          return s.position >= target ? { ...s, position: s.position + 1 } : s;
        });
      }
      persistSteps(next);
      showToast({ type: 'success', message: 'Step updated successfully' });
    } else {
      const newStep = { stepId: stepModal.step.stepId, ...payload, createdBy: actor, createdAt: now, updatedBy: actor, updatedAt: now };
      let next = [...steps];
      const target = payload.position;
      if (next.some((s) => s.position === target)) {
        next = next.map((s) => (s.position >= target ? { ...s, position: s.position + 1 } : s));
      }
      next.push(newStep);
      persistSteps(next);
      showToast({ type: 'success', message: 'Step added successfully' });
    }
    setStepModal(null);
  };

  const deleteStep = (step) => {
    setOpenMenuStepId(null);
    if (!window.confirm(`Delete step "${step.stepName || step.stepId}"? This cannot be undone.`)) return;
    persistSteps(steps.filter((s) => s.stepId !== step.stepId));
    showToast({ type: 'success', message: 'Step deleted successfully' });
  };

  const onUpdate = () => {
    if (savingRef.current) return;
    const trimmed = normName(name);
    if (!trimmed) { setNameError('Process Name is required.'); return; }
    if (isProcessNameTaken(trimmed, original.processId)) { setNameError('Process name already exists.'); return; }
    savingRef.current = true; setSaving(true);
    const rows = loadProcessFlows();
    const now = new Date().toISOString();
    const next = rows.map((r) => r.processId === original.processId ? { ...r, processName: trimmed, status: status === 'Inactive' ? 'Inactive' : 'Active', updatedBy: actor, updatedAt: now, steps: normalizeSteps(steps), noOfSteps: normalizeSteps(steps).length } : r);
    saveProcessFlows(next);
    try { sessionStorage.setItem('loomwise-process-flow-toast', 'updated'); } catch {}
    onSaved();
  };

  const onSaveAndEdit = () => {
    if (savingRef.current) return;
    const trimmed = normName(name);
    if (!trimmed) { setNameError('Process Name is required.'); return; }
    const rows = loadProcessFlows();
    if (rows.some((r) => normName(r.processName).toLowerCase() === trimmed.toLowerCase())) { setNameError('Process name already exists.'); return; }
    savingRef.current = true; setSaving(true);
    const now = new Date().toISOString();
    const newId = getNextProcessId(rows);
    const copiedSteps = cloneSteps(original.steps || [], actor, now);
    const record = { processId: newId, processName: trimmed, status: original.status === 'Inactive' ? 'Inactive' : 'Active', createdBy: actor, createdAt: now, updatedBy: actor, updatedAt: now, steps: copiedSteps, noOfSteps: copiedSteps.length };
    saveProcessFlows([record, ...rows]);
    try { sessionStorage.setItem('loomwise-process-flow-toast', 'cloned'); } catch {}
    onOpenEdit(newId);
  };

  const visibleStepCols = STEP_COLS.filter((c) => visibleCols.includes(c.key));
  const toggleCol = (key) => setVisibleCols((prev) => prev.includes(key) ? (prev.length === 1 ? prev : prev.filter((k) => k !== key)) : [...prev, key]);

  return (
    <div className="pf-page">
      <section className="cpf-header-card pff-header-card">
        <div className="cpf-breadcrumb">
          <button type="button" className="cpf-breadcrumb__link" onClick={onBack}>Process Flow</button>
          <span className="cpf-breadcrumb__sep">&gt;</span>
          <span className="cpf-breadcrumb__current">{title}</span>
        </div>
        <StatusBadge status={isClone ? (original.status || 'Active') : (isEdit ? status : original.status)} />
      </section>

      <section className="cpf-form-card">
        <div className="pff-section-head">
          <h2 className="cpf-section-title" style={{ marginBottom: 0 }}>Process Information</h2>
          {isClone && <button type="button" className="pf-btn pf-btn--primary" onClick={onSaveAndEdit} disabled={saving}>{saving ? 'Saving...' : 'Save and Edit'}</button>}
        </div>
        <div className={`pff-info-grid ${isEdit ? 'pff-info-grid--edit' : ''}`}>
          <div className="cpf-field">
            <label className="cpf-label" htmlFor="pff-id">Process Id<span className="cpf-req">*</span></label>
            <input id="pff-id" className="cpf-input cpf-input--readonly" value={displayId} readOnly />
          </div>
          <div className="cpf-field">
            <label className="cpf-label" htmlFor="pff-name">Process Name{!isView && <span className="cpf-req">*</span>}</label>
            {isView ? (
              <input id="pff-name" className="cpf-input cpf-input--readonly" value={original.processName || ''} readOnly />
            ) : (
              <>
                <input id="pff-name" className={`cpf-input${nameError ? ' cpf-input--err' : ''}`} placeholder="Enter Process Name" value={name} onChange={(e) => { setName(e.target.value); setNameError(''); }} />
                {nameError && <p className="cpf-error">{nameError}</p>}
              </>
            )}
          </div>
          {isEdit && (
            <div className="cpf-field">
              <label className="cpf-label">Status<span className="cpf-req">*</span></label>
              <div className="pff-radios" role="radiogroup" aria-label="Status">
                <label className="pff-radio"><input type="radio" name="pf-status" checked={status === 'Active'} onChange={() => setStatus('Active')} /><span className="pff-radio__dot" aria-hidden="true" /><span>Active</span></label>
                <label className="pff-radio"><input type="radio" name="pf-status" checked={status === 'Inactive'} onChange={() => setStatus('Inactive')} /><span className="pff-radio__dot" aria-hidden="true" /><span>Inactive</span></label>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="cpf-form-card">
        <div className="pff-section-head">
          <h2 className="cpf-section-title" style={{ marginBottom: 0 }}>Steps</h2>
          <div className="pff-section-actions">
            {(isEdit || isClone) && (
              <button type="button" className={`pf-btn pf-btn--primary pff-new-step-btn${isClone ? ' is-disabled' : ''}`} onClick={openCreateStep} disabled={isClone} title={isClone ? 'Save the clone before adding steps' : 'New Step'}>
                <span aria-hidden="true">+</span><span>New Step</span>
              </button>
            )}
          </div>
        </div>

        <div className="pff-steps-toolbar">
          <div />
          <div className="pff-steps-toolbar__right">
            <button type="button" className={`rt-pill-btn${filterPos ? ' rt-pill-btn--active' : ''}`} onClick={() => { setDraftFilterPos(filterPos); setShowFilter(true); }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="4" y1="5" x2="20" y2="5" /><line x1="7" y1="12" x2="17" y2="12" /><line x1="10" y1="19" x2="14" y2="19" /></svg>
              <span>Filter</span>
              {filterPos ? <span className="rt-pill-btn__dot" aria-hidden="true" /> : null}
            </button>
          </div>
        </div>

        <div className="pff-table-wrap">
          <table className="pff-table">
            <thead>
              <tr>
                {visibleStepCols.map((c) => <th key={c.key} className="pff-th">{c.label}</th>)}
                <th className="pff-th pff-th--actions">
                  <div className="pff-cols" ref={colsRef}>
                    <button type="button" className="rt-colvis-btn" aria-label="Show or hide columns" onClick={() => setShowCols((v) => !v)}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="7" height="16" rx="1" /><rect x="14" y="4" width="7" height="16" rx="1" /></svg>
                    </button>
                    {showCols && (
                      <div className="rt-colvis-menu" role="menu">
                        {STEP_COLS.map((c) => (
                          <label key={c.key} className="rt-colvis-menu__item">
                            <input type="checkbox" checked={visibleCols.includes(c.key)} onChange={() => toggleCol(c.key)} />
                            <span>{c.label}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {displayedSteps.length === 0 ? (
                <tr><td className="pff-td pff-empty" colSpan={visibleStepCols.length + 1}>No steps added yet</td></tr>
              ) : displayedSteps.map((s) => (
                <tr key={s.stepId} className="pff-tr">
                  {visibleStepCols.map((c) => {
                    let val = s[c.key] ?? '-';
                    if (c.key === 'createdBy') val = formatAuditBy(s.createdBy, s.createdAt);
                    if (c.key === 'approvalFlow') val = s.approvalFlow || '-';
                    if (c.key === 'stepDescription') val = s.stepDescription || '-';
                    if (c.key === 'position') val = s.position;
                    return <td key={c.key} className="pff-td">{String(val ?? '-')}</td>;
                  })}
                  <td className="pff-td pff-td--actions">
                    {isEdit ? (
                      <div className="pff-row-actions" ref={openMenuStepId === s.stepId ? menuRef : null}>
                        <button type="button" className="rt-row-menu-btn" aria-label="Row actions" onClick={() => setOpenMenuStepId((p) => p === s.stepId ? null : s.stepId)}>
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
                        </button>
                        {openMenuStepId === s.stepId && (
                          <div className="rt-row-menu pff-row-menu" role="menu">
                            <button type="button" className="rt-row-menu__item" onClick={() => openEditStep(s)}>Edit</button>
                            <button type="button" className="rt-row-menu__item rt-row-menu__item--danger" onClick={() => deleteStep(s)}>Delete</button>
                          </div>
                        )}
                      </div>
                    ) : <span className="pff-muted">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {isEdit && (
          <div className="cpf-actions">
            <button type="button" className="cpf-save-btn" onClick={onUpdate} disabled={saving}>{saving ? 'Updating...' : 'Update'}</button>
            <button type="button" className="cpf-cancel-btn" onClick={onBack} disabled={saving}>Cancel</button>
          </div>
        )}
        {isView && (
          <div className="cpf-actions">
            <button type="button" className="cpf-cancel-btn" onClick={onBack}>Back</button>
          </div>
        )}
      </section>

      {showFilter && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Filter" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowFilter(false); }}>
          <div className="cf-modal pf-filter-modal" style={{ width: 'min(520px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="cf-modal__body" style={{ maxHeight: 'none' }}>
              <div className="pf-filter-field">
                <label className="cf-label">Search / Position</label>
                <input className="cpf-input" placeholder="Position or step name" value={draftFilterPos} onChange={(e) => setDraftFilterPos(e.target.value)} />
              </div>
            </div>
            <div className="cf-modal__footer pf-filter-footer">
              <button type="button" className="cf-btn cf-btn--outline pf-filter-btn" onClick={() => { setDraftFilterPos(''); setFilterPos(''); setShowFilter(false); }}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid pf-filter-btn" onClick={() => { setFilterPos(draftFilterPos); setShowFilter(false); }}>Apply</button>
            </div>
          </div>
        </div>
      )}

      {stepModal && (
        <StepModal
          title={stepModal.mode === 'edit' ? 'Edit Step' : 'New Step'}
          initial={stepModal.step}
          approvalOptions={approvalOptions}
          onCancel={() => setStepModal(null)}
          onSave={saveStep}
        />
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

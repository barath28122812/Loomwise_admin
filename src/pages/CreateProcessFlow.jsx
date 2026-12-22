import { useState } from 'react';
import Toast, { useToast } from '../components/Toast';
import { useAuth } from '../auth/AuthContext.jsx';
import { loadProcessFlows, saveProcessFlows, getNextProcessId } from '../data/processFlows';
import './CreateProcessFlow.css';

export default function CreateProcessFlow({ onBack, onSaved }) {
  const { user } = useAuth() || {};
  const { toast, showToast, hideToast } = useToast(2800);
  const [processId] = useState(() => getNextProcessId(loadProcessFlows()));
  const [processName, setProcessName] = useState('');
  const [nameError, setNameError] = useState('');

  const onSave = () => {
    const trimmed = processName.trim();
    if (!trimmed) {
      setNameError('Process Name is required.');
      return;
    }
    const rows = loadProcessFlows();
    const exists = rows.some((r) => String(r.processName || '').trim().toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      setNameError('Process Name already exists.');
      return;
    }
    const now = new Date().toISOString();
    const actor = user?.email || 'Admin';
    const record = {
      processId,
      processName: trimmed,
      noOfSteps: 0,
      status: 'Active',
      createdBy: actor,
      createdAt: now,
      updatedBy: actor,
      updatedAt: now,
    };
    saveProcessFlows([record, ...rows]);
    try { sessionStorage.setItem('loomwise-process-flow-toast', 'created'); } catch { /* ignore */ }
    onSaved();
  };

  return (
    <div className="cpf-page">
      <section className="cpf-header-card">
        <div className="cpf-breadcrumb">
          <button type="button" className="cpf-breadcrumb__link" onClick={onBack}>Process Flow</button>
          <span className="cpf-breadcrumb__sep">&gt;</span>
          <span className="cpf-breadcrumb__current">New Process Flow</span>
        </div>
      </section>

      <section className="cpf-form-card">
        <h2 className="cpf-section-title">Process Information</h2>
        <div className="cpf-grid">
          <div className="cpf-field">
            <label className="cpf-label" htmlFor="cpf-id">Process Id<span className="cpf-req">*</span></label>
            <input id="cpf-id" className="cpf-input cpf-input--readonly" value={processId} readOnly />
          </div>
          <div className="cpf-field">
            <label className="cpf-label" htmlFor="cpf-name">Process Name<span className="cpf-req">*</span></label>
            <input
              id="cpf-name"
              className={`cpf-input${nameError ? ' cpf-input--err' : ''}`}
              placeholder="Enter Process Name"
              value={processName}
              onChange={(e) => { setProcessName(e.target.value); setNameError(''); }}
            />
            {nameError && <p className="cpf-error">{nameError}</p>}
          </div>
        </div>

        <div className="cpf-actions">
          <button type="button" className="cpf-save-btn" onClick={onSave}>Save</button>
          <button type="button" className="cpf-cancel-btn" onClick={onBack}>Cancel</button>
        </div>
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

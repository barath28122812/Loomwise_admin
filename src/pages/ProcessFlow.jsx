import { useEffect, useMemo, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import Dropdown from '../components/Dropdown';
import Toast, { useToast } from '../components/Toast';
import { formatAuditBy, loadProcessFlows, saveProcessFlows } from '../data/processFlows';
import '../components/FilterModal.css';
import './ProcessFlow.css';

const STATUS_OPTIONS = ['Active', 'Inactive'];

function Icon({ name }) {
  const common = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: '1.8', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (name === 'view') return <svg {...common}><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" /><circle cx="12" cy="12" r="3" /></svg>;
  if (name === 'edit') return <svg {...common}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" /></svg>;
  if (name === 'clone') return <svg {...common}><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>;
  return null;
}

export default function ProcessFlow({ onCreate, onView, onEdit, onClone }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows, setRows] = useState(() => loadProcessFlows());
  const [showFilter, setShowFilter] = useState(false);
  const [draftStatus, setDraftStatus] = useState('');
  const [appliedStatus, setAppliedStatus] = useState('');

  useEffect(() => { saveProcessFlows(rows); }, [rows]);

  useEffect(() => {
    try {
      const flag = sessionStorage.getItem('loomwise-process-flow-toast');
      if (flag) {
        sessionStorage.removeItem('loomwise-process-flow-toast');
        const msg = flag === 'created' ? 'Process flow created successfully'
          : flag === 'updated' ? 'Process flow updated successfully'
          : flag === 'cloned' ? 'Process flow cloned successfully'
          : '';
        if (msg) showToast({ type: 'success', message: msg });
      }
    } catch { /* ignore */ }
  }, [showToast]);

  const refresh = () => { setRows(loadProcessFlows()); showToast({ type: 'success', message: 'Process flows refreshed' }); };
  const filtered = useMemo(() => rows.filter((r) => !appliedStatus || r.status === appliedStatus), [rows, appliedStatus]);
  const filterActive = Boolean(appliedStatus);

  const openFilter = () => { setDraftStatus(appliedStatus); setShowFilter(true); };
  const applyFilter = () => { setAppliedStatus(draftStatus); setShowFilter(false); };
  const resetFilter = () => { setDraftStatus(''); setAppliedStatus(''); setShowFilter(false); };

  const columns = useMemo(() => [
    { key: 'processId', label: 'Process Id', width: 140, render: (row) => <span className="rt-cell-text" title={row.processId || '-'}>{row.processId || '-'}</span> },
    { key: 'processName', label: 'Process Name', width: 260, render: (row) => <span className="rt-cell-text" title={row.processName || '-'}>{row.processName || '-'}</span> },
    { key: 'noOfSteps', label: 'No of Steps', width: 140, render: (row) => <span className="rt-cell-text">{Array.isArray(row.steps) ? row.steps.length : (Number(row.noOfSteps) || 0)}</span>, getSortValue: (row) => Array.isArray(row.steps) ? row.steps.length : (Number(row.noOfSteps) || 0) },
    { key: 'createdBy', label: 'Created By', width: 300, render: (row) => <span className="pf-by" title={formatAuditBy(row.createdBy, row.createdAt)}>{formatAuditBy(row.createdBy, row.createdAt)}</span>, getSortValue: (row) => row.createdAt || '' },
    { key: 'updatedBy', label: 'Updated By', width: 300, render: (row) => <span className="pf-by" title={formatAuditBy(row.updatedBy, row.updatedAt)}>{formatAuditBy(row.updatedBy, row.updatedAt)}</span>, getSortValue: (row) => row.updatedAt || '' },
  ], []);

  return (
    <div className="pf-page">
      <section className="pf-header-card">
        <div className="pf-header-left">
          <h1 className="pf-title">Process Flow</h1>
          <span className="pf-count">{filtered.length} Records</span>
        </div>
        <div className="pf-header-right">
          <button type="button" className="pf-refresh" aria-label="Refresh" title="Refresh" onClick={refresh}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" /><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          <button type="button" className="pf-primary-btn" onClick={onCreate}><span aria-hidden="true">+</span><span>New Process Flow</span></button>
        </div>
      </section>

      <RecordsTable
        className="pf-table"
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.processId}
        searchPlaceholder="Search"
        searchAriaLabel="Search process flows"
        emptyMessage="No process flows found"
        emptyContent={(
          <div className="pf-empty">
            <span className="pf-empty__icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>
            </span>
            <span className="pf-empty__text">No process flows found</span>
          </div>
        )}
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={filterActive}
        pageSizeOptions={[10, 20, 50]}
        defaultPageSize={10}
        defaultSortKey="processId"
        defaultSortDir="asc"
        portalRowActions={true}
        getRowActions={(row) => [
          { label: 'View', icon: <Icon name="view" />, onClick: () => onView && onView(row) },
          { label: 'Edit', icon: <Icon name="edit" />, onClick: () => onEdit && onEdit(row) },
          { label: 'Clone', icon: <Icon name="clone" />, onClick: () => onClone && onClone(row) },
        ]}
        minWidth={1100}
      />

      {showFilter && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Filter" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowFilter(false); }}>
          <div className="cf-modal pf-filter-modal" style={{ width: 'min(770px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="cf-modal__body" style={{ maxHeight: 'none' }}>
              <div className="pf-filter-field">
                <label className="cf-label">Status</label>
                <Dropdown id="pf-filter-status" label="Status" options={STATUS_OPTIONS.map((s) => ({ value: s, label: s }))} value={draftStatus} placeholder="Select Status" onChange={setDraftStatus} className="pf-status-dd" menuClassName="pf-status-dd-menu" />
              </div>
            </div>
            <div className="cf-modal__footer pf-filter-footer">
              <button type="button" className="cf-btn cf-btn--outline pf-filter-btn" onClick={resetFilter}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid pf-filter-btn" onClick={applyFilter}>Apply</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

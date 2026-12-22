import { useEffect, useMemo, useRef, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import Dropdown from '../components/Dropdown';
import Toast, { useToast } from '../components/Toast';
import { useAuth } from '../auth/AuthContext.jsx';
import { loadBrandResources, saveBrandResources, makeBrandResourceId } from '../data/brandResources';
import '../components/FilterModal.css';
import './DataSetup.css';

const MENU = [
  { id: 'distributor-dashboard', label: 'Distributor Dashboard', children: [{ id: 'brand_resources', label: 'Brand Resources' }] },
  { id: 'catalog', label: 'Catalog', children: [] },
  { id: 'product', label: 'Product', children: [] },
  { id: 'contact', label: 'Contact', children: [] },
  { id: 'leads', label: 'Leads', children: [] },
  { id: 'vendor-onboarding', label: 'Vendor Onboarding', children: [] },
  { id: 'account', label: 'Account', children: [] },
  { id: 'quote', label: 'Quote', children: [] },
  { id: 'purchase-payment', label: 'Purchase Payment', children: [] },
  { id: 'purchase-invoice', label: 'Purchase Invoice', children: [] },
  { id: 'orders', label: 'Orders', children: [] },
  { id: 'shipment', label: 'Shipment', children: [] },
  { id: 'invoices-freight', label: 'Invoices-Freight', children: [] },
  { id: 'onboarding', label: 'Onboarding', children: [] },
  { id: 'packing-list', label: 'Packing List', children: [] },
  { id: 'purchase-bills', label: 'Purchase Bills', children: [] },
  { id: 'sequence', label: 'Sequence', children: [] },
];

const STATUS_OPTIONS = ['Active', 'Inactive'];

function formatUpdatedBy(name, iso) {
  const safeName = name || '-';
  if (!iso) return safeName;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return safeName;
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const sec = String(d.getSeconds()).padStart(2, '0');
  return `${safeName} • ${mm}/${dd}/${yyyy} ${hh}:${min}:${sec}`;
}

function isValidUrl(v) {
  try { const u = new URL(v); return u.protocol === 'http:' || u.protocol === 'https:'; } catch { return false; }
}

function StatusPill({ value }) {
  const v = String(value || '');
  const cls = v === 'Active' ? 'ds-status--active' : 'ds-status--inactive';
  return <span className={`ds-status ${cls}`}>{v || '-'}</span>;
}

function getTabFromUrl() {
  const p = new URLSearchParams(window.location.search);
  return p.get('tab') || 'brand_resources';
}

export default function DataSetup() {
  const { user } = useAuth() || {};
  const { toast, showToast, hideToast } = useToast(2800);
  const [activeTab, setActiveTab] = useState(() => getTabFromUrl());
  const [openGroups, setOpenGroups] = useState(() => ({ 'distributor-dashboard': true }));

  // Brand resources state
  const [rows, setRows] = useState(() => loadBrandResources());
  const [showFilter, setShowFilter] = useState(false);
  const [draftStatus, setDraftStatus] = useState('');
  const [appliedStatus, setAppliedStatus] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [resourceType, setResourceType] = useState('link'); // link | file
  const [resourceName, setResourceName] = useState('');
  const [resourceLink, setResourceLink] = useState('');
  const [resourceFile, setResourceFile] = useState(null);
  const [addErrors, setAddErrors] = useState({});
  const fileRef = useRef(null);

  useEffect(() => { saveBrandResources(rows); }, [rows]);

  useEffect(() => {
    const onPop = () => setActiveTab(getTabFromUrl());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    // ensure the group containing active tab is open
    for (const g of MENU) {
      if (g.children.some((c) => c.id === activeTab)) {
        setOpenGroups((p) => ({ ...p, [g.id]: true }));
        break;
      }
    }
  }, [activeTab]);

  const selectTab = (tabId) => {
    setActiveTab(tabId);
    const url = `${window.location.pathname}?tab=${encodeURIComponent(tabId)}`;
    window.history.pushState({}, '', url);
  };

  const toggleGroup = (id) => {
    setOpenGroups((p) => ({ ...p, [id]: !p[id] }));
  };

  const filtered = useMemo(() => rows.filter((r) => !appliedStatus || r.status === appliedStatus), [rows, appliedStatus]);
  const filterActive = Boolean(appliedStatus);

  const openFilter = () => { setDraftStatus(appliedStatus); setShowFilter(true); };
  const applyFilter = () => { setAppliedStatus(draftStatus); setShowFilter(false); };
  const resetFilter = () => { setDraftStatus(''); setAppliedStatus(''); setShowFilter(false); };

  const refresh = () => { setRows(loadBrandResources()); showToast({ type: 'success', message: 'Brand resources refreshed' }); };

  const openAdd = () => {
    setResourceType('link');
    setResourceName('');
    setResourceLink('');
    setResourceFile(null);
    setAddErrors({});
    setShowAdd(true);
  };

  const onPickFile = (file) => {
    if (!file) return;
    const ok = /\.(docx|pdf)$/i.test(file.name);
    if (!ok) { setAddErrors((p) => ({ ...p, resourceFile: 'Accepted file format - docx, pdf (max size - 15MB)' })); return; }
    if (file.size > 15 * 1024 * 1024) { setAddErrors((p) => ({ ...p, resourceFile: 'File size must be 15MB or less.' })); return; }
    setResourceFile(file);
    setAddErrors((p) => ({ ...p, resourceFile: '' }));
  };

  const onSave = () => {
    const next = {};
    if (!resourceName.trim()) next.resourceName = 'Resource Name is required.';
    if (resourceType === 'link') {
      if (!resourceLink.trim()) next.resourceLink = 'Resource Link is required.';
      else if (!isValidUrl(resourceLink.trim())) next.resourceLink = 'Enter a valid URL.';
    } else {
      if (!resourceFile) next.resourceFile = 'File is required.';
    }
    setAddErrors(next);
    if (Object.keys(next).length > 0) return;
    const now = new Date().toISOString();
    const record = {
      id: makeBrandResourceId(),
      name: resourceName.trim(),
      type: resourceType === 'link' ? 'LINK' : 'FILE',
      link: resourceType === 'link' ? resourceLink.trim() : '',
      fileName: resourceType === 'file' ? (resourceFile?.name || '') : '',
      status: 'Active',
      updatedBy: user?.email || 'Admin',
      updatedAt: now,
      createdAt: now,
    };
    setRows((prev) => [record, ...prev]);
    setShowAdd(false);
    showToast({ type: 'success', message: 'Brand resource added successfully' });
  };

  const toggleStatus = (row) => {
    setRows((prev) => prev.map((r) => r.id === row.id ? { ...r, status: r.status === 'Active' ? 'Inactive' : 'Active', updatedAt: new Date().toISOString(), updatedBy: user?.email || 'Admin' } : r));
    showToast({ type: 'success', message: `Brand resource ${row.status === 'Active' ? 'deactivated' : 'activated'}` });
  };
  const deleteRow = (row) => {
    const ok = window.confirm(`Delete "${row.name}"? This cannot be undone.`);
    if (!ok) return;
    setRows((prev) => prev.filter((r) => r.id !== row.id));
    showToast({ type: 'success', message: 'Brand resource deleted' });
  };

  const columns = useMemo(() => [
    { key: 'name', label: 'Resource Name', width: 260, render: (row) => <span className="rt-cell-text" title={row.name || '-'}>{row.name || '-'}</span> },
    { key: 'type', label: 'File Type', width: 140, render: (row) => <span className="rt-cell-text" title={row.type || '-'}>{row.type || '-'}</span> },
    { key: 'updatedBy', label: 'Updated By', width: 300, render: (row) => <span className="ds-updated" title={formatUpdatedBy(row.updatedBy, row.updatedAt)}>{formatUpdatedBy(row.updatedBy, row.updatedAt)}</span>, getSortValue: (row) => row.updatedAt || '' },
    { key: 'status', label: 'Status', width: 140, render: (row) => <StatusPill value={row.status} /> },
  ], []);

  const activeGroupId = useMemo(() => {
    for (const g of MENU) {
      if (g.id === activeTab || g.children.some((c) => c.id === activeTab)) return g.id;
    }
    return 'distributor-dashboard';
  }, [activeTab]);

  const selectGroup = (g) => {
    if (g.children.length > 0) {
      setOpenGroups((p) => ({ ...p, [g.id]: !p[g.id] }));
    } else {
      setOpenGroups((p) => ({ ...p, [g.id]: !p[g.id] }));
      setActiveTab(g.id);
      const url = `${window.location.pathname}?tab=${encodeURIComponent(g.id)}`;
      window.history.pushState({}, '', url);
    }
  };

  const brandCountLabel = String(filtered.length).padStart(2, '0');

  return (
    <div className="ds-page">
      <section className="ds-header-card">
        <h1 className="ds-title">Data Setup</h1>
      </section>

      <div className="ds-layout">
        <aside className="ds-menu" aria-label="Data setup categories">
          {MENU.map((g) => {
            const isOpen = !!openGroups[g.id];
            const isGroupActive = activeGroupId === g.id;
            return (
              <div key={g.id} className={`ds-menu__group${isGroupActive ? ' ds-menu__group--active' : ''}`}>
                <button type="button" className={`ds-menu__group-btn${isGroupActive ? ' ds-menu__group-btn--active' : ''}`} onClick={() => selectGroup(g)} aria-expanded={isOpen}>
                  <span className="ds-menu__group-label">{g.label}</span>
                  <span className={`ds-menu__chev${isOpen ? ' ds-menu__chev--open' : ''}`} aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                  </span>
                </button>
                {isOpen && g.children.length > 0 && (
                  <div className="ds-menu__sub">
                    {g.children.map((c) => (
                      <button key={c.id} type="button" className={`ds-menu__subitem${activeTab === c.id ? ' ds-menu__subitem--active' : ''}`} onClick={() => selectTab(c.id)}>
                        {c.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </aside>

        <div className="ds-content">
          {activeTab === 'brand_resources' ? (
            <div className="ds-brand">
              <section className="ds-card ds-brand__header">
                <div className="ds-brand__header-left">
                  <h2 className="ds-brand__title">Brand Resources</h2>
                  <span className="ds-count">{brandCountLabel} Records</span>
                </div>
                <div className="ds-brand__header-right">
                  <button type="button" className="ds-refresh" aria-label="Refresh" title="Refresh" onClick={refresh}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
                      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" /><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
                    </svg>
                  </button>
                  <button type="button" className="ds-primary-btn" onClick={openAdd}><span aria-hidden="true">+</span><span>New Brand Resource</span></button>
                </div>
              </section>

              <RecordsTable
                className="ds-table"
                columns={columns}
                rows={filtered}
                rowKey={(row) => row.id}
                searchPlaceholder="Search"
                searchAriaLabel="Search brand resources"
                emptyMessage="No brand resources found"
                emptyContent={(
                  <div className="ds-empty">
                    <span className="ds-empty__icon" aria-hidden="true">
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                    </span>
                    <span className="ds-empty__text">No brand resources found</span>
                  </div>
                )}
                showFilter={true}
                onFilterClick={openFilter}
                filterActive={filterActive}
                pageSizeOptions={[10, 20, 50]}
                defaultPageSize={10}
                defaultSortKey="name"
                defaultSortDir="asc"
                getRowActions={(row) => [
                  { label: 'View', onClick: () => { if (row.type === 'LINK' && row.link) window.open(row.link, '_blank', 'noopener,noreferrer'); else showToast({ type: 'warning', message: 'File preview is not available' }); } },
                  { label: 'Edit', onClick: () => showToast({ type: 'warning', message: 'Edit is coming soon' }) },
                  { label: row.status === 'Active' ? 'Deactivate' : 'Activate', onClick: toggleStatus },
                  { label: 'Delete', danger: true, onClick: deleteRow },
                ]}
                minWidth={900}
              />
            </div>
          ) : (
            <section className="ds-card ds-coming-soon">
              <h2 className="ds-coming-soon__title">{(() => { for (const g of MENU) { if (g.id === activeTab) return g.label; const c = g.children.find((x) => x.id === activeTab); if (c) return c.label; } return 'Data Setup'; })()}</h2>
              <p className="ds-coming-soon__text">Coming soon</p>
            </section>
          )}
        </div>
      </div>

      {showAdd && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Add Brand Resources" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowAdd(false); }}>
          <div className="cf-modal ds-add-modal" style={{ width: 'min(760px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title ds-add-modal__title">Add Brand Resources</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowAdd(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="cf-modal__body" style={{ maxHeight: 'none' }}>
              <div className="ds-radio-row">
                <label className="ds-radio">
                  <input type="radio" name="br-type" value="link" checked={resourceType === 'link'} onChange={() => { setResourceType('link'); setAddErrors((p) => ({ ...p, resourceFile: '' })); }} />
                  <span className={`ds-radio__dot${resourceType === 'link' ? ' ds-radio__dot--checked' : ''}`} aria-hidden="true" />
                  <span className="ds-radio__label">Link</span>
                </label>
                <label className="ds-radio">
                  <input type="radio" name="br-type" value="file" checked={resourceType === 'file'} onChange={() => { setResourceType('file'); setAddErrors((p) => ({ ...p, resourceLink: '' })); }} />
                  <span className={`ds-radio__dot${resourceType === 'file' ? ' ds-radio__dot--checked' : ''}`} aria-hidden="true" />
                  <span className="ds-radio__label">File</span>
                </label>
              </div>

              <div className="ds-field">
                <label className="ds-label">Resource Name<span className="ds-req">*</span></label>
                <input className={`ds-input${addErrors.resourceName ? ' ds-input--err' : ''}`} placeholder="Loomwise Flipbook" value={resourceName} onChange={(e) => { setResourceName(e.target.value); setAddErrors((p) => ({ ...p, resourceName: '' })); }} />
                {addErrors.resourceName && <p className="ds-error">{addErrors.resourceName}</p>}
              </div>

              {resourceType === 'link' ? (
                <div className="ds-field">
                  <label className="ds-label">Resource Link<span className="ds-req">*</span></label>
                  <input className={`ds-input${addErrors.resourceLink ? ' ds-input--err' : ''}`} placeholder="Enter resource link" value={resourceLink} onChange={(e) => { setResourceLink(e.target.value); setAddErrors((p) => ({ ...p, resourceLink: '' })); }} />
                  {addErrors.resourceLink && <p className="ds-error">{addErrors.resourceLink}</p>}
                </div>
              ) : (
                <div className="ds-field">
                  <label className="ds-label">File Upload<span className="ds-req">*</span></label>
                  <div className={`ds-filebox${addErrors.resourceFile ? ' ds-filebox--err' : ''}`}>
                    <span className="ds-filebox__name">{resourceFile ? resourceFile.name : 'Choose File'}</span>
                    <div className="ds-filebox__actions">
                      <button type="button" className="ds-filebox__iconbtn" aria-label="Choose file" onClick={() => fileRef.current?.click()}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                      </button>
                      <button type="button" className="ds-filebox__iconbtn" aria-label="Upload file" onClick={() => fileRef.current?.click()}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                      </button>
                    </div>
                    <input ref={fileRef} type="file" accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="ds-filebox__input" onChange={(e) => { onPickFile(e.target.files?.[0]); e.target.value = ''; }} />
                  </div>
                  <p className="ds-helper">Accepted file format - docx, pdf (max size - 15MB)</p>
                  {addErrors.resourceFile && <p className="ds-error">{addErrors.resourceFile}</p>}
                </div>
              )}
            </div>
            <div className="cf-modal__footer ds-add-modal__footer">
              <button type="button" className="cf-btn cf-btn--solid" onClick={onSave}>Save</button>
              <button type="button" className="cf-btn cf-btn--outline" onClick={() => setShowAdd(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {showFilter && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Filter" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowFilter(false); }}>
          <div className="cf-modal ds-filter-modal" style={{ width: 'min(770px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="cf-modal__body" style={{ maxHeight: 'none' }}>
              <div className="ds-filter-field">
                <label className="cf-label">Status</label>
                <Dropdown id="ds-filter-status" label="Status" options={STATUS_OPTIONS.map((s) => ({ value: s, label: s }))} value={draftStatus} placeholder="Select Status" onChange={setDraftStatus} className="ds-status-dd" menuClassName="ds-status-dd-menu" />
              </div>
            </div>
            <div className="cf-modal__footer ds-filter-footer">
              <button type="button" className="cf-btn cf-btn--outline ds-filter-btn" onClick={resetFilter}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid ds-filter-btn" onClick={applyFilter}>Apply</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

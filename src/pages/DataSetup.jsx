import { useEffect, useMemo, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import Dropdown from '../components/Dropdown';
import Toast, { useToast } from '../components/Toast';
import { useAuth } from '../auth/AuthContext.jsx';
import BrandResourceModal from '../components/BrandResourceModal';
import { deleteBrandResource, getBrandFile, loadBrandResources, normalizeLink, setBrandResourceStatus } from '../data/brandResources';
import { downloadBlob } from '../data/fileStore';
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
const COLUMN_SETTINGS = {
  storageKey: 'loomwise-brand-resources-columns',
  alwaysVisibleKeys: ['name'],
  defaultVisibleKeys: ['type', 'resource', 'updatedBy', 'status'],
  optionalColumnCount: 4,
};

function formatUpdatedBy(name, iso) {
  const safeName = name || '-';
  if (!iso) return safeName;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return safeName;
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours() % 12 || 12).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const sec = String(d.getSeconds()).padStart(2, '0');
  return `${safeName} • ${mm}/${dd}/${yyyy} ${hh}:${min}:${sec} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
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
  const [modal, setModal] = useState(null); // { mode: 'add' | 'view' | 'edit', record }
  const [tableKey, setTableKey] = useState(0);
  const actor = user?.email || 'Admin';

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

  const onSaved = (result) => {
    setModal(null);
    setRows(loadBrandResources());
    if (result === 'added') {
      // Start the list again without search, filter or sorting, so the new record is the first row.
      setAppliedStatus('');
      setTableKey((key) => key + 1);
    }
    showToast({ type: 'success', message: `Brand resource ${result} successfully` });
  };

  const downloadFile = async (row) => {
    try {
      const saved = await getBrandFile(row.fileId);
      if (saved?.blob) downloadBlob(saved.blob, row.fileName || saved.name);
      else showToast({ type: 'warning', message: 'This file is not stored in this browser. Use Edit to upload it again.' });
    } catch {
      showToast({ type: 'error', message: 'Could not download the file.' });
    }
  };

  const toggleStatus = (row) => {
    try {
      setBrandResourceStatus(row.id, row.status === 'Active' ? 'Inactive' : 'Active', actor);
      setRows(loadBrandResources());
      showToast({ type: 'success', message: `Brand resource ${row.status === 'Active' ? 'deactivated' : 'activated'}` });
    } catch {
      showToast({ type: 'error', message: 'Could not change the status. Please try again.' });
    }
  };
  const deleteRow = async (row) => {
    const ok = window.confirm(`Delete "${row.name}"? This cannot be undone.`);
    if (!ok) return;
    try {
      await deleteBrandResource(row.id);
      setRows(loadBrandResources());
      showToast({ type: 'success', message: 'Brand resource deleted' });
    } catch {
      showToast({ type: 'error', message: 'Could not delete the brand resource. Please try again.' });
    }
  };

  const renderResource = (row) => {
    if (row.type === 'FILE' && row.fileName) {
      return <button type="button" className="rt-link ds-file-link" title={`Download ${row.fileName}`} onClick={() => downloadFile(row)}>{row.fileName}</button>;
    }
    const href = normalizeLink(row.link);
    if (href) return <a className="rt-link" href={href} title={row.link} target="_blank" rel="noopener noreferrer">{row.link}</a>;
    return <span className="rt-cell-text">{row.link || '-'}</span>;
  };

  const columns = [
    { key: 'name', label: 'Resource Name', width: 260, render: (row) => <span className="rt-cell-text" title={row.name || '-'}>{row.name || '-'}</span> },
    { key: 'type', label: 'File Type', width: 140, render: (row) => <span className="rt-cell-text" title={row.type || '-'}>{row.type || '-'}</span> },
    { key: 'resource', label: 'Resource', width: 240, render: renderResource, getSearchValue: (row) => row.link || row.fileName, getSortValue: (row) => row.link || row.fileName || '' },
    { key: 'updatedBy', label: 'Updated By', width: 300, render: (row) => <span className="ds-updated" title={formatUpdatedBy(row.updatedBy, row.updatedAt)}>{formatUpdatedBy(row.updatedBy, row.updatedAt)}</span>, getSearchValue: (row) => formatUpdatedBy(row.updatedBy, row.updatedAt), getSortValue: (row) => row.updatedAt || '' },
    { key: 'status', label: 'Status', width: 140, render: (row) => <StatusPill value={row.status} /> },
  ];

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
                  <button type="button" className="ds-primary-btn" onClick={() => setModal({ mode: 'add' })}><span aria-hidden="true">+</span><span>New Brand Resource</span></button>
                </div>
              </section>

              <RecordsTable
                key={tableKey}
                className="ds-table"
                columns={columns}
                rows={filtered}
                rowKey={(row) => row.id}
                searchPlaceholder="Search"
                searchAriaLabel="Search brand resources"
                emptyMessage={rows.length ? 'No brand resources found' : 'No brand resources yet'}
                emptyContent={(
                  <div className="ds-empty">
                    <span className="ds-empty__icon" aria-hidden="true">
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                    </span>
                    <span className="ds-empty__text">{rows.length ? 'No brand resources found' : 'No brand resources yet'}</span>
                  </div>
                )}
                showFilter={true}
                onFilterClick={openFilter}
                filterActive={filterActive}
                pageSizeOptions={[10, 20, 50]}
                defaultPageSize={10}
                pageResetKey={appliedStatus}
                columnSettings={COLUMN_SETTINGS}
                portalRowActions={true}
                closeRowMenuOnScroll={true}
                rowMenuHeight={190}
                getRowActions={(row) => [
                  { label: 'View', onClick: () => setModal({ mode: 'view', record: row }) },
                  { label: 'Edit', onClick: () => setModal({ mode: 'edit', record: row }) },
                  { label: row.status === 'Active' ? 'Deactivate' : 'Activate', onClick: toggleStatus },
                  { label: 'Delete', danger: true, onClick: deleteRow },
                ]}
                minWidth={1120}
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

      {modal && (
        <BrandResourceModal
          mode={modal.mode}
          record={modal.record}
          actor={actor}
          onClose={() => setModal(null)}
          onSaved={onSaved}
          onDownload={downloadFile}
        />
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

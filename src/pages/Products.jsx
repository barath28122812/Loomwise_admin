import { useEffect, useMemo, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import Dropdown from '../components/Dropdown';
import MultiSelectDropdown from '../components/MultiSelectDropdown';
import Toast, { useToast } from '../components/Toast';
import { loadProducts, saveProducts } from '../data/products';
import '../components/FilterModal.css';
import './Products.css';

const CATEGORY_OPTIONS = ['Test', '1/4 Zipper', 'Polo', 'Hoodie', 'Others'];
const STATUS_OPTIONS = ['Active', 'Inactive'];

function StatusPill({ value }) {
  const v = String(value || 'Active');
  const cls = v === 'Active' ? 'prod-status--active' : 'prod-status--inactive';
  return <span className={`prod-status ${cls}`}>{v}</span>;
}

export default function Products({ onCreate }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows, setRows] = useState(() => loadProducts());
  const [showFilter, setShowFilter] = useState(false);
  const [draftCategories, setDraftCategories] = useState([]);
  const [draftStatus, setDraftStatus] = useState('');
  const [applied, setApplied] = useState({ categories: [], status: '' });

  useEffect(() => { saveProducts(rows); }, [rows]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('loomwise-product-toast') === 'created') {
        sessionStorage.removeItem('loomwise-product-toast');
        showToast({ type: 'success', message: 'Product created successfully' });
      }
    } catch { /* ignore */ }
  }, [showToast]);

  const refresh = () => { setRows(loadProducts()); showToast({ type: 'success', message: 'Products refreshed' }); };

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (applied.status && r.status !== applied.status) return false;
      if (applied.categories.length > 0 && !applied.categories.includes(r.category)) return false;
      return true;
    });
  }, [rows, applied]);

  const filterActive = applied.categories.length > 0 || Boolean(applied.status);

  const openFilter = () => {
    setDraftCategories(applied.categories);
    setDraftStatus(applied.status);
    setShowFilter(true);
  };

  const applyFilter = () => {
    setApplied({ categories: draftCategories, status: draftStatus });
    setShowFilter(false);
  };

  const resetFilter = () => {
    setDraftCategories([]);
    setDraftStatus('');
    setApplied({ categories: [], status: '' });
    setShowFilter(false);
  };

  const toggleStatus = (row) => {
    setRows((prev) => prev.map((r) => r.productId === row.productId ? { ...r, status: r.status === 'Active' ? 'Inactive' : 'Active' } : r));
    showToast({ type: 'success', message: `Product ${row.status === 'Active' ? 'deactivated' : 'activated'}` });
  };

  const columns = useMemo(() => [
    { key: 'productId', label: 'Product Code', width: 150, render: (row) => <span className="rt-cell-text" title={row.productId || '-'}>{row.productId || '-'}</span> },
    { key: 'styleId', label: 'Style Id', width: 140, render: (row) => <span className="rt-cell-text" title={row.styleId || '-'}>{row.styleId || '-'}</span> },
    { key: 'productName', label: 'Product Name', width: 220, render: (row) => <span className="rt-cell-text" title={row.productName || '-'}>{row.productName || '-'}</span> },
    { key: 'position', label: 'Position', width: 120, sortable: false, render: (row) => <span className="rt-cell-text" title={row.position ?? '-'}>{row.position ?? '-'}</span> },
    { key: 'catalogOrder', label: 'Catalog Order', width: 150, render: (row) => <span className="rt-cell-text" title={row.catalogOrder ?? '-'}>{row.catalogOrder ?? '-'}</span> },
    { key: 'category', label: 'Category', width: 150, render: (row) => <span className="rt-cell-text" title={row.category || '-'}>{row.category || '-'}</span> },
    { key: 'fitType', label: 'Fit Type', width: 140, sortable: false, render: (row) => <span className="rt-cell-text" title={row.fitType || '-'}>{row.fitType || '-'}</span> },
  ], []);

  return (
    <div className="prod-page">
      <section className="prod-header-card">
        <div className="prod-header-left">
          <h1 className="prod-title">Products</h1>
          <span className="prod-count">{filtered.length} Records</span>
        </div>
        <div className="prod-header-right">
          <button type="button" className="prod-refresh" aria-label="Refresh" title="Refresh" onClick={refresh}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" /><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          <button type="button" className="prod-primary-btn" onClick={onCreate}><span aria-hidden="true">+</span><span>New Product</span></button>
        </div>
      </section>

      <RecordsTable
        className="prod-table"
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.productId}
        searchPlaceholder="Search"
        searchAriaLabel="Search products"
        emptyMessage="No products found"
        emptyContent={(
          <div className="prod-empty">
            <span className="prod-empty__icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23Z"/></svg>
            </span>
            <span className="prod-empty__text">No products found</span>
          </div>
        )}
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={filterActive}
        pageSizeOptions={[10, 20, 50]}
        defaultPageSize={10}
        defaultSortKey="productId"
        defaultSortDir="asc"
        getRowActions={(row) => [
          { label: 'View', onClick: () => showToast({ type: 'warning', message: 'View is coming soon' }) },
          { label: 'Edit', onClick: () => showToast({ type: 'warning', message: 'Edit is coming soon' }) },
          { label: row.status === 'Active' ? 'Deactivate' : 'Activate', onClick: toggleStatus },
        ]}
        minWidth={1100}
      />

      {showFilter && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Filter" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowFilter(false); }}>
          <div className="cf-modal prod-filter-modal" style={{ width: 'min(860px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="cf-modal__body prod-filter-body">
              <div className="prod-filter-grid">
                <div className="prod-filter-field">
                  <label className="cf-label">Category</label>
                  <MultiSelectDropdown
                    id="prod-filter-category"
                    label="Category"
                    options={CATEGORY_OPTIONS.map((c) => ({ value: c, label: c }))}
                    value={draftCategories}
                    placeholder="Select Category"
                    onChange={setDraftCategories}
                    searchable={true}
                    searchPlaceholder="Search..."
                  />
                </div>
                <div className="prod-filter-field">
                  <label className="cf-label">Status</label>
                  <Dropdown id="prod-filter-status" label="Status" options={STATUS_OPTIONS.map((s) => ({ value: s, label: s }))} value={draftStatus} placeholder="Select Status" onChange={setDraftStatus} className="prod-status-dd" menuClassName="prod-status-dd-menu" />
                </div>
              </div>
            </div>
            <div className="cf-modal__footer prod-filter-footer">
              <button type="button" className="cf-btn cf-btn--outline prod-filter-btn" onClick={resetFilter}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid prod-filter-btn" onClick={applyFilter}>Apply</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

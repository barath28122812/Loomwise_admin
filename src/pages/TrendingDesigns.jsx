import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import RecordsTable from '../components/RecordsTable';
import FilterModal from '../components/FilterModal';
import Dropdown from '../components/Dropdown';
import Toast, { useToast } from '../components/Toast';
import { useAuth } from '../auth/AuthContext.jsx';
import {
  saveTrendingDesigns,
  getNextTrendingDesignId,
  formatTrendingUpdatedAt,
  fetchTrendingDesignsFromApi,
  fetchNextTrendingDesignCode,
  createTrendingDesign,
  updateTrendingDesign,
  normalizeTrendingDesign,
} from '../data/trendingDesigns';
import { fetchProductTypes } from '../data/designRequestOptions';
import './TrendingDesigns.css';

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const STATUS_OPTIONS = [
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' },
];
const ACCEPTED_EXTENSIONS = ['.docx', '.pdf', '.png', '.jpg', '.svg'];
const ACCEPTED_MIME = [
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/svg+xml',
];
const MAX_FILE_BYTES = 20 * 1024 * 1024;

function fileExtension(name) {
  const idx = String(name || '').lastIndexOf('.');
  return idx >= 0 ? String(name).slice(idx).toLowerCase() : '';
}

function isAcceptedFile(file) {
  const ext = fileExtension(file?.name);
  if (ACCEPTED_EXTENSIONS.includes(ext)) return true;
  const type = String(file?.type || '').toLowerCase();
  return ACCEPTED_MIME.includes(type);
}

function displayUser(user) {
  if (!user) return 'Admin';
  const source = user.name || user.email || 'Admin';
  if (source.includes('@')) {
    const base = source.split('@')[0] || 'Admin';
    return base
      .replace(/[._-]+/g, ' ')
      .split(' ')
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }
  return source;
}

function ProductsCell({ products, rowId }) {
  const [tooltipPosition, setTooltipPosition] = useState(null);
  const buttonRef = useRef(null);
  const closeTimerRef = useRef(null);
  const count = Array.isArray(products) ? products.length : 0;
  const tooltipId = `td-products-tooltip-${rowId}`;
  const openTooltip = () => {
    window.clearTimeout(closeTimerRef.current);
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    setTooltipPosition({
      top: rect.bottom + 160 < window.innerHeight ? rect.bottom + 8 : Math.max(8, rect.top - 160),
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 288)),
    });
  };
  const delayCloseTooltip = () => {
    window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => setTooltipPosition(null), 120);
  };

  useEffect(() => () => window.clearTimeout(closeTimerRef.current), []);

  return (
    <>
      <span className="td-products">
      <span className="td-products__count">{count}</span>
      <button
        ref={buttonRef}
        type="button"
        className="td-products__info"
        aria-label={`Applicable products: ${(products || []).join(', ')}`}
        aria-describedby={tooltipPosition ? tooltipId : undefined}
        onMouseEnter={openTooltip}
        onMouseLeave={delayCloseTooltip}
        onFocus={openTooltip}
        onBlur={delayCloseTooltip}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.8" />
          <path d="M12 10.5v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="12" cy="7.75" r="0.9" fill="currentColor" />
        </svg>
      </button>
      </span>
      {tooltipPosition && createPortal(
        <span
          id={tooltipId}
          className="td-products__tooltip td-products__tooltip--portal"
          role="tooltip"
          style={tooltipPosition}
          onMouseEnter={() => window.clearTimeout(closeTimerRef.current)}
          onMouseLeave={delayCloseTooltip}
        >
          <span className="td-products__tooltip-title">Applicable Products</span>
          {(products || []).length ? (
            <span className="td-products__tooltip-list">
              {(products || []).map((p) => (
                <span key={p} className="td-products__tooltip-item">{p}</span>
              ))}
            </span>
          ) : (
            <span className="td-products__tooltip-empty">No products</span>
          )}
        </span>,
        document.body,
      )}
    </>
  );
}

function UpdatedByCell({ name, updatedAt }) {
  const text = `${name || '-'} • ${formatTrendingUpdatedAt(updatedAt) || '-'}`;
  return (
    <span className="td-updated-by" title={text}>
      {text}
    </span>
  );
}

function PreviewLink({ row, onPreview }) {
  return (
    <button type="button" className="td-preview-link" onClick={() => onPreview(row)} aria-label="Preview design file" title="Preview">
      Preview
    </button>
  );
}

function isImageFile(name) {
  return /\.(png|jpe?g|svg)$/i.test(String(name || ''));
}

function fileUrl(file) {
  return file?.url || file?.fileUrl || file?.downloadUrl || file?.dataUrl || '';
}

export default function TrendingDesigns() {
  const { user } = useAuth();
  const { toast, showToast, hideToast } = useToast(3000);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [productOptions, setProductOptions] = useState([]);
  const [nextDesignCode, setNextDesignCode] = useState('');
  // Filter
  const [showFilter, setShowFilter] = useState(false);
  const [appliedStatus, setAppliedStatus] = useState('');
  const [draftStatus, setDraftStatus] = useState('');

  // New/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [viewingRow, setViewingRow] = useState(null);
  const [formName, setFormName] = useState('');
  const [formProducts, setFormProducts] = useState([]);
  const [formFile, setFormFile] = useState(null);
  const [removeCurrentFile, setRemoveCurrentFile] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [productMenuOpen, setProductMenuOpen] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);
  const productWrapRef = useRef(null);

  // Preview
  const [previewRow, setPreviewRow] = useState(null);

  useEffect(() => {
    let active = true;
    fetchTrendingDesignsFromApi()
      .then((designs) => {
        if (active) {
          setRows(designs);
          setLoadError('');
        }
      })
      .catch((error) => {
        console.error('Unable to load trending designs.', error);
        if (active) {
          setRows([]);
          setLoadError("Couldn't load data.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    fetchProductTypes().then((products) => {
      if (active) setProductOptions(products);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!productMenuOpen) return undefined;
    const onDown = (e) => {
      if (productWrapRef.current && !productWrapRef.current.contains(e.target)) setProductMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [productMenuOpen]);

  useEffect(() => {
    if (!productMenuOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setProductMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [productMenuOpen]);

  useEffect(() => {
    if (!formFile?.previewUrl?.startsWith('blob:')) return undefined;
    return () => URL.revokeObjectURL(formFile.previewUrl);
  }, [formFile]);

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      if (appliedStatus && row.status !== appliedStatus) return false;
      return true;
    });
  }, [rows, appliedStatus]);

  const refresh = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const designs = await fetchTrendingDesignsFromApi();
      setRows(designs);
      setLoadError('');
      showToast({ type: 'success', message: 'Trending designs refreshed' });
    } catch (error) {
      console.error('Unable to refresh trending designs.', error);
      setRows([]);
      setLoadError("Couldn't load data.");
    } finally {
      setLoading(false);
    }
  };

  const openNewModal = async () => {
    setEditingRow(null);
    setViewingRow(null);
    setFormName('');
    setFormProducts([]);
    setFormFile(null);
    setRemoveCurrentFile(false);
    setFormErrors({});
    setProductMenuOpen(false);
    setProductSearch('');
    setNextDesignCode(getNextTrendingDesignId(rows));
    setModalOpen(true);
    try {
      setNextDesignCode(await fetchNextTrendingDesignCode());
    } catch (error) {
      console.error('Unable to load the next trending design code.', error);
    }
  };

  const openEditModal = (row) => {
    const design = normalizeTrendingDesign(row);
    setViewingRow(null);
    setEditingRow(design);
    setFormName(design.name || '');
    setFormProducts([...design.products]);
    setFormFile(design.designFile ? { ...design.designFile, existing: true } : null);
    setRemoveCurrentFile(false);
    setFormErrors({});
    setProductMenuOpen(false);
    setProductSearch('');
    setModalOpen(true);
  };

  const openViewModal = (row) => {
    const design = normalizeTrendingDesign(row);
    setEditingRow(null);
    setViewingRow(design);
    setFormName(design.name || '');
    setFormProducts([...design.products]);
    setFormFile(design.designFile ? { ...design.designFile, existing: true } : null);
    setRemoveCurrentFile(false);
    setFormErrors({});
    setProductMenuOpen(false);
    setProductSearch('');
    setModalOpen(true);
  };

  const switchToEdit = () => {
    if (!viewingRow) return;
    setEditingRow(viewingRow);
    setViewingRow(null);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingRow(null);
    setViewingRow(null);
    setFormName('');
    setFormProducts([]);
    setFormFile(null);
    setRemoveCurrentFile(false);
    setFormErrors({});
    setProductMenuOpen(false);
    setProductSearch('');
    setDragActive(false);
  };

  const hasFormChanges = () => {
    if (editingRow) {
      const origProducts = Array.isArray(editingRow.products) ? editingRow.products : [];
      const sameProducts = origProducts.length === formProducts.length && origProducts.every((p, i) => p === formProducts[i]);
      const originalFile = fileUrl(editingRow.designFile);
      const currentFile = formFile?.file ? `${formFile.name}:${formFile.file.size}` : fileUrl(formFile);
      const sameFile = !removeCurrentFile && (originalFile || '') === (currentFile || '');
      return formName !== (editingRow.name || '') || !sameProducts || !sameFile;
    }
    return Boolean(formName.trim() || formProducts.length || formFile);
  };

  const requestCloseModal = () => {
    if (viewingRow) {
      closeModal();
      return;
    }
    if (hasFormChanges()) {
      const ok = window.confirm('Discard changes?');
      if (!ok) return;
    }
    closeModal();
  };

  const handleFilePick = (file) => {
    if (!file) return;
    if (!isAcceptedFile(file)) {
      setFormErrors((prev) => ({ ...prev, file: 'Accepted formats: docx, pdf, png, jpg, svg.' }));
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFormErrors((prev) => ({ ...prev, file: 'File size must be 20MB or less.' }));
      return;
    }
    const previewUrl = String(file.type || '').startsWith('image/') || isImageFile(file.name)
      ? URL.createObjectURL(file)
      : '';
    setFormFile({ name: file.name, file, previewUrl });
    setRemoveCurrentFile(false);
    setFormErrors((prev) => ({ ...prev, file: '' }));
  };

  const onFileInputChange = (e) => {
    const file = e.target.files?.[0];
    handleFilePick(file);
    e.target.value = '';
  };

  const onDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    handleFilePick(file);
  };

  const toggleProduct = (product) => {
    setFormProducts((prev) => (prev.includes(product) ? prev.filter((p) => p !== product) : [...prev, product]));
    setFormErrors((prev) => ({ ...prev, products: '' }));
  };

  const removeProduct = (product) => {
    setFormProducts((prev) => prev.filter((p) => p !== product));
  };

  const validateForm = () => {
    const next = {};
    if (!formName.trim()) next.name = 'Trending Design Name is required.';
    if (formProducts.length === 0) next.products = 'Select at least one product type.';
    if (!formFile?.name && !editingRow) next.file = 'Design file is required.';
    setFormErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (viewingRow || !validateForm()) return;
    const now = new Date().toISOString();
    const actor = displayUser(user);
    const record = {
      ...(editingRow || {}),
      id: editingRow?.id || nextDesignCode || getNextTrendingDesignId(rows),
      apiId: editingRow?.apiId,
      name: formName.trim(),
      products: [...formProducts],
      designFile: formFile ? {
        name: formFile.name,
        url: fileUrl(formFile),
        dataUrl: formFile.dataUrl || '',
      } : null,
      status: editingRow?.status || 'Active',
      updatedBy: actor,
      updatedAt: now,
    };

    setSubmitting(true);
    try {
      const saved = editingRow
        ? await updateTrendingDesign(record, formFile?.file || null, removeCurrentFile)
        : await createTrendingDesign(record, formFile.file);
      const nextRows = editingRow
        ? rows.map((row) => row.id === editingRow.id ? saved : row)
        : [saved, ...rows];
      setRows(nextRows);
      setLoadError('');
      saveTrendingDesigns(nextRows);
      closeModal();
      showToast({ type: 'success', message: editingRow ? 'Trending design updated successfully' : 'Trending design created successfully' });
    } catch (error) {
      console.error('Unable to save trending design.', error);
      showToast({ type: 'error', message: "Couldn't save trending design." });
    } finally {
      setSubmitting(false);
    }
  };

  const openPreview = useCallback((row) => {
    const file = row?.designFile;
    const url = fileUrl(file);
    if (!url) {
      showToast({ type: 'error', message: 'No uploaded design file is available to preview.' });
      return;
    }
    if (!isImageFile(file?.name)) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    setPreviewRow({ ...row, previewUrl: url });
  }, [showToast]);

  const columns = useMemo(
    () => [
      {
        key: 'id',
        label: 'Trending Design Id',
        width: 200,
        render: (row) => <span className="td-id">{row.id}</span>,
        getSearchValue: (row) => row.id,
      },
      {
        key: 'name',
        label: 'Trending Design Name',
        width: 260,
        render: (row) => <span className="td-name" title={row.name}>{row.name}</span>,
        getSearchValue: (row) => row.name,
      },
      {
        key: 'products',
        label: 'Applicable Products',
        width: 200,
        sortable: false,
        searchable: false,
        render: (row) => <ProductsCell products={row.products} rowId={row.id} />,
        getExportValue: (row) => (Array.isArray(row.products) ? row.products.join(', ') : ''),
      },
      {
        key: 'designFile',
        label: 'Design File',
        width: 160,
        sortable: false,
        searchable: false,
        render: (row) => <PreviewLink row={row} onPreview={openPreview} />,
        getExportValue: (row) => row.designFile?.name || '',
      },
      {
        key: 'updatedBy',
        label: 'Updated By',
        width: 260,
        searchable: false,
        render: (row) => <UpdatedByCell name={row.updatedBy} updatedAt={row.updatedAt} />,
        getSortValue: (row) => row.updatedAt || '',
        getExportValue: (row) => `${row.updatedBy || ''} • ${formatTrendingUpdatedAt(row.updatedAt)}`,
      },
    ],
    [openPreview]
  );

  const rowActions = () => [
    { label: '👁 View', onClick: openViewModal },
    { label: '✏️ Edit', onClick: openEditModal },
  ];

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (productMenuOpen) { setProductMenuOpen(false); return; }
      if (previewRow) { setPreviewRow(null); return; }
      if (modalOpen) { requestCloseModal(); return; }
      if (showFilter) { setShowFilter(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const activeFilterCount = appliedStatus ? 1 : 0;
  const viewMode = Boolean(viewingRow);
  const columnSettings = useMemo(() => ({
    storageKey: 'trending-designs-visible-columns',
    defaultVisibleKeys: ['id', 'name', 'products', 'designFile', 'updatedBy'],
    alwaysVisibleKeys: [],
    optionalColumnCount: 5,
    title: 'Customize Columns',
  }), []);

  return (
    <div className="td-page">
      {loadError && (
        <p className="td-api-error" role="status">
          {loadError} <button type="button" onClick={refresh} disabled={loading}>Retry</button>
        </p>
      )}
      <section className="td-header-card">
        <div className="td-header-card__left">
          <h1 className="td-title">Trending Designs</h1>
          <span className="td-count-badge">{String(rows.length).padStart(2, '0')} Records</span>
        </div>
        <div className="td-header-card__right">
          <button type="button" className="td-icon-btn" aria-label="Refresh" title="Refresh" onClick={refresh}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" />
              <path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          <button type="button" className="td-primary-btn" onClick={openNewModal}>
            <span className="td-primary-btn__plus" aria-hidden="true">+</span>
            <span>New Design</span>
          </button>
        </div>
      </section>

      <div className="td-table-area">
        <RecordsTable
          className="td-records"
          columns={columns}
          rows={filteredRows}
          rowKey="id"
          loading={loading}
          searchPlaceholder="Search"
          searchAriaLabel="Search trending designs"
          emptyMessage={
            <span className="td-empty-state">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="9" y1="13" x2="15" y2="13" />
                <line x1="9" y1="17" x2="13" y2="17" />
              </svg>
              <span>No trending designs found</span>
            </span>
          }
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          defaultPageSize={10}
          showFilter={true}
          onFilterClick={() => { setDraftStatus(appliedStatus); setShowFilter(true); }}
          filterActive={activeFilterCount > 0}
          getRowActions={rowActions}
          portalRowActions
          columnSettings={columnSettings}
          minWidth={1240}
          defaultSortKey="id"
          defaultSortDir="asc"
        />
      </div>
      {showFilter && (
        <FilterModal
          title="Filter"
          onClose={() => setShowFilter(false)}
          onReset={() => {
            setAppliedStatus('');
            setDraftStatus('');
            setShowFilter(false);
          }}
          onApply={() => {
            setAppliedStatus(draftStatus);
            setShowFilter(false);
          }}
          width={770}
          bodyMaxHeight={260}
          footerGap={24}
          className="td-filter-modal"
        >
          <div className="td-filter-body">
            <label className="cf-label" htmlFor="td-status-filter">Status</label>
            <Dropdown
              id="td-status-filter"
              label="Status"
              options={STATUS_OPTIONS}
              value={draftStatus}
              placeholder="Select Status"
              onChange={setDraftStatus}
            />
          </div>
        </FilterModal>
      )}

      {modalOpen && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label={viewMode ? 'View Trending Design' : editingRow ? 'Edit Trending Design' : 'New Trending Design'} onMouseDown={(e) => { if (e.target === e.currentTarget) requestCloseModal(); }}>
          <div className="cf-modal td-modal" style={{ width: 'min(670px, 100%)' }}>
            <div className="td-modal__header">
              <h2 className="td-modal__title">{viewMode ? 'View Trending Design' : editingRow ? 'Edit Trending Design' : 'New Trending Design'}</h2>
              <button type="button" className="td-modal__close" aria-label="Close dialog" onClick={requestCloseModal}>×</button>
            </div>
            <form className="td-modal__form" onSubmit={handleSubmit}>
              <div className="td-modal__body">
                <div className="td-field">
                  <label className="td-label" htmlFor="td-code">Trending Design {viewMode ? 'ID' : 'Code'}</label>
                  <input id="td-code" className="td-input td-input--readonly" value={editingRow || viewingRow ? (editingRow || viewingRow).id : nextDesignCode || getNextTrendingDesignId(rows)} readOnly tabIndex={-1} />
                </div>

                <div className="td-field">
                  <label className="td-label" htmlFor="td-name">Trending Design Name {!viewMode && <span className="td-required">*</span>}</label>
                  <input
                    id="td-name"
                    className={`td-input${viewMode ? ' td-input--readonly' : ''}${formErrors.name ? ' td-input--error' : ''}`}
                    placeholder="Enter Trending Design Name"
                    value={formName}
                    onChange={(e) => { setFormName(e.target.value); if (formErrors.name) setFormErrors((p) => ({ ...p, name: '' })); }}
                    readOnly={viewMode}
                  />
                  {formErrors.name && <span className="td-error">{formErrors.name}</span>}
                </div>

                <div className="td-field" ref={productWrapRef}>
                  <label className="td-label">Applicable Product Types {!viewMode && <span className="td-required">*</span>}</label>
                  {viewMode ? (
                    <div className="td-readonly-products">
                      {formProducts.map((product) => <span key={product} className="td-chip">{product}</span>)}
                      {!formProducts.length && <span className="td-readonly-products__empty">No products selected</span>}
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        className={`td-multi-trigger${productMenuOpen ? ' td-multi-trigger--open' : ''}${formErrors.products ? ' td-input--error' : ''}`}
                        onClick={() => setProductMenuOpen((v) => !v)}
                        aria-haspopup="listbox"
                        aria-expanded={productMenuOpen}
                      >
                        <span className={formProducts.length ? 'td-multi-trigger__value' : 'td-multi-trigger__placeholder'}>
                          {formProducts.length ? `${formProducts.length} selected` : 'Select Products'}
                        </span>
                        <span className="td-multi-trigger__chevron" aria-hidden="true">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
                        </span>
                      </button>
                      {productMenuOpen && (
                        <div className="td-multi-menu" role="listbox" aria-multiselectable="true">
                          <div className="td-multi-search-wrap">
                            <input
                              className="td-multi-search"
                              type="search"
                              placeholder="Search products..."
                              aria-label="Search product types"
                              value={productSearch}
                              onChange={(event) => setProductSearch(event.target.value)}
                              autoFocus
                            />
                          </div>
                          {productOptions.filter((product) => product.toLowerCase().includes(productSearch.trim().toLowerCase())).map((product) => {
                            const checked = formProducts.includes(product);
                            return (
                              <label key={product} className={`td-multi-option${checked ? ' td-multi-option--checked' : ''}`}>
                                <input type="checkbox" checked={checked} onChange={() => toggleProduct(product)} />
                                <span className="td-multi-option__box" aria-hidden="true">
                                  {checked && (
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                      <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                  )}
                                </span>
                                <span className="td-multi-option__label">{product}</span>
                              </label>
                            );
                          })}
                          {!productOptions.some((product) => product.toLowerCase().includes(productSearch.trim().toLowerCase())) && (
                            <p className="td-multi-empty">No options</p>
                          )}
                        </div>
                      )}
                    </>
                  )}
                  {!viewMode && formProducts.length > 0 && (
                    <div className="td-chips">
                      {formProducts.map((product) => (
                        <span key={product} className="td-chip">
                          <span className="td-chip__label">{product}</span>
                          {!viewMode && (
                            <button type="button" className="td-chip__remove" aria-label={`Remove ${product}`} onClick={() => removeProduct(product)}>
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                              </svg>
                            </button>
                          )}
                        </span>
                      ))}
                    </div>
                  )}
                  {formErrors.products && <span className="td-error">{formErrors.products}</span>}
                </div>

                <div className="td-field">
                  <label className="td-label">
                    {viewMode ? 'Design Document' : 'Upload Design'}
                    {!viewMode && !editingRow && <span className="td-required">*</span>}
                    {!viewMode && editingRow && <span className="td-label__optional"> (Optional)</span>}
                  </label>
                  {viewMode ? (
                    formFile ? (
                      <div className="td-view-file">
                        {isImageFile(formFile.name) && fileUrl(formFile) && (
                          <a href={fileUrl(formFile)} target="_blank" rel="noreferrer" className="td-view-file__preview-link">
                            <img className="td-view-file__preview" src={fileUrl(formFile)} alt={formFile.name} />
                          </a>
                        )}
                        <div className="td-view-file__meta">
                          <span className="td-upload__name" title={formFile.name}>{formFile.name}</span>
                          {fileUrl(formFile) && (
                            <a className="td-preview-modal__download" href={fileUrl(formFile)} download={formFile.name} target="_blank" rel="noreferrer">Download</a>
                          )}
                        </div>
                      </div>
                    ) : <div className="td-readonly-products__empty">No design file uploaded.</div>
                  ) : (
                    <>
                      <div
                        className={`td-upload${dragActive ? ' td-upload--drag' : ''}${formErrors.file ? ' td-input--error' : ''}`}
                        onDragEnter={(e) => { e.preventDefault(); e.stopPropagation(); setDragActive(true); }}
                        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setDragActive(true); }}
                        onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setDragActive(false); }}
                        onDrop={onDrop}
                      >
                        <div className="td-upload__left">
                          {formFile?.previewUrl ? (
                            <img className="td-upload__thumbnail" src={formFile.previewUrl} alt="" />
                          ) : (
                            <span className="td-upload__file-icon" aria-hidden="true">
                              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                <polyline points="14 2 14 8 20 8" />
                              </svg>
                            </span>
                          )}
                          <div className="td-upload__text">
                            <span className="td-upload__name">{formFile?.name || 'Choose File'}</span>
                          </div>
                        </div>
                        <div className="td-upload__actions">
                          {formFile?.name && (
                            <button type="button" className="td-upload__remove" aria-label="Remove file" onClick={() => {
                              setFormFile(null);
                              setRemoveCurrentFile(Boolean(editingRow));
                              setFormErrors((previous) => ({ ...previous, file: '' }));
                            }}>
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                              </svg>
                            </button>
                          )}
                          <button type="button" className="td-upload__btn" aria-label={formFile?.name ? 'Replace design file' : 'Upload design file'} onClick={() => fileInputRef.current?.click()}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                              <polyline points="17 8 12 3 7 8" />
                              <line x1="12" y1="3" x2="12" y2="15" />
                            </svg>
                          </button>
                        </div>
                        <input ref={fileInputRef} type="file" accept=".docx,.pdf,.png,.jpg,.jpeg,.svg" className="td-upload__input" onChange={onFileInputChange} tabIndex={-1} aria-hidden="true" />
                      </div>
                      <p className="td-upload__hint">Upload 1 Accepted file format - docx, pdf, png, jpg, svg (max size - 20MB)</p>
                      {formErrors.file && <span className="td-error">{formErrors.file}</span>}
                    </>
                  )}
                </div>
              </div>

              <div className="td-modal__footer">
                {viewMode ? (
                  <>
                    <button type="button" className="td-btn td-btn--outline" onClick={closeModal}>Close</button>
                    <button type="button" className="td-btn td-btn--primary" onClick={switchToEdit}>Edit</button>
                  </>
                ) : (
                  <>
                    <button type="submit" className="td-btn td-btn--primary" disabled={submitting}>{submitting ? 'Saving...' : editingRow ? 'Update' : 'Submit'}</button>
                    <button type="button" className="td-btn td-btn--outline" onClick={requestCloseModal} disabled={submitting}>Cancel</button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {previewRow && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Design preview" onMouseDown={(e) => { if (e.target === e.currentTarget) setPreviewRow(null); }}>
          <div className="cf-modal td-preview-modal" style={{ width: 'min(720px, 100%)' }}>
            <div className="cf-modal__header">
              <div>
                <h2 className="cf-modal__title td-preview-modal__title">Design Preview</h2>
                <p className="td-preview-modal__name">{previewRow.designFile?.name || 'No file'}</p>
              </div>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setPreviewRow(null)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <div className="td-preview-modal__body">
              {previewRow.previewUrl ? (
                <img src={previewRow.previewUrl} alt={previewRow.name} className="td-preview-modal__image" />
              ) : (
                <div className="td-preview-modal__empty">
                  <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                  <p className="td-preview-modal__empty-title">Preview not available</p>
                  <p className="td-preview-modal__empty-text">The uploaded design file could not be previewed.</p>
                  <p className="td-preview-modal__file-meta">File: {previewRow.designFile?.name || '-'}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}







import { useEffect, useMemo, useRef, useState } from 'react';
import { DESIGN_REPOSITORY_RECORDS } from '../data/designRepository';
import {
  fetchExistingDesignFiles,
  saveExistingDesignFiles,
  getNextExistingContactId,
  formatCreatedOn,
} from '../data/existingDesignFiles';
import { DISTRIBUTORS as FILTER_DISTRIBUTORS } from '../data/distributors';
import FilterModal from '../components/FilterModal';
import DatePicker from '../components/DatePicker';
import Dropdown from '../components/Dropdown';
import './DesignRepository.css';

const PAGE_SIZE_OPTIONS = [12, 24, 48];
const DISTRIBUTORS = [
  'Harbour Coffee Co',
  'Northgate Fitness Limited',
  'Kingsway Hotels',
  'Oakleaf Garden Centre',
  'Acme Distributors',
  'Global Trade Co.',
  'Summit Supplies',
];
const ACCEPTED_EXTS = ['docx', 'pdf', 'png', 'jpg', 'jpeg'];
const ACCEPTED_LABEL = '.docx, .pdf, .png, .jpg, .jpeg';

function buildPageItems(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const items = [];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  items.push(1);
  if (left > 2) items.push('...');
  for (let i = left; i <= right; i += 1) items.push(i);
  if (right < total - 1) items.push('...');
  items.push(total);
  return items;
}

function ImageWithFallback({ src, alt, className }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [src]);
  if (failed || !src) {
    return (
      <div className={`drp-image-fallback ${className || ''}`.trim()} aria-label={alt}>
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      </div>
    );
  }
  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)} loading="lazy" />;
}

function getInitialTab() {
  const params = new URLSearchParams(window.location.search);
  return params.get('tab') === 'existing' ? 'existing' : 'new';
}

function isImageFile(file) {
  const type = (file.type || '').toLowerCase();
  if (type.startsWith('image/')) return true;
  const name = (file.name || '').toLowerCase();
  return /\.(png|jpg|jpeg)$/i.test(name);
}

function fileExt(name) {
  return (name.split('.').pop() || '').toLowerCase();
}

function dateToIso(value) {
  if (!value) return '';
  const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function matchesDistributor(record, option) {
  const normalize = (value) => String(value || '').trim().toLowerCase();
  const ids = [record.contactId, record.distributorId, record.vendorId].filter(Boolean).map(normalize);
  if (ids.length > 0) return ids.includes(normalize(option.value));

  const recordNames = [
    record.distributor,
    record.contact,
    record.company,
    record.brand,
    record.clientName,
    record.companyName,
    record.distributorName,
  ].map(normalize);
  return recordNames.some((name) => name && name === normalize(option.name));
}

const EMPTY_FILTERS = { from: '', to: '', distributor: '' };
const DISTRIBUTOR_OPTIONS = FILTER_DISTRIBUTORS.map(({ name, id, label }) => ({ name, value: id, label }));

export default function DesignRepository({ onOpenRecord }) {
  const [activeTab, setActiveTab] = useState(getInitialTab);
  const [search, setSearch] = useState('');
  const [pageSize, setPageSize] = useState(12);
  const [page, setPage] = useState(1);
  const [showFilter, setShowFilter] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [draftFilters, setDraftFilters] = useState(EMPTY_FILTERS);
  const [dateError, setDateError] = useState('');

  // Existing records state
  const [existingRecords, setExistingRecords] = useState(() => fetchExistingDesignFiles());
  // In-memory blobs for session-created/uploaded files: { [recordId]: [{ name, type, url }] }
  const [fileBlobs, setFileBlobs] = useState({});

  // Details popup
  const [detailsRecord, setDetailsRecord] = useState(null);
  // New design file popup
  const [showNewModal, setShowNewModal] = useState(false);
  const [toast, setToast] = useState('');

  // Keep tab in URL so refresh keeps it
  useEffect(() => {
    const url = new URL(window.location.href);
    if (activeTab === 'existing') url.searchParams.set('tab', 'existing');
    else url.searchParams.delete('tab');
    const next = `${url.pathname}${url.search}${url.hash}`;
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (next !== current) window.history.replaceState(window.history.state, '', next);
  }, [activeTab]);

  // Sync tab when URL changes externally (back/forward)
  useEffect(() => {
    const onPop = () => {
      setActiveTab(getInitialTab());
      setPage(1);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Escape handling is inside DetailsModal (so image preview can close first).

  const newRecords = DESIGN_REPOSITORY_RECORDS;
  const isExisting = activeTab === 'existing';
  const records = isExisting ? existingRecords : newRecords;
  const distributorOptions = DISTRIBUTOR_OPTIONS;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((record) => {
      if (appliedFilters.from || appliedFilters.to) {
        const dateValue = dateToIso(isExisting ? record.createdOn : record.approvedOn);
        if (!dateValue || (appliedFilters.from && dateValue < appliedFilters.from)
          || (appliedFilters.to && dateValue > appliedFilters.to)) return false;
      }

      if (appliedFilters.distributor) {
        const distributor = distributorOptions.find((option) => option.value === appliedFilters.distributor);
        if (!distributor || !matchesDistributor(record, distributor)) return false;
      }

      if (!q) return true;
      if (isExisting) {
        const hay = `${record.contactId} ${record.company} ${record.clientName} ${record.title}`.toLowerCase();
        return hay.includes(q);
      }
      const hay = `${record.code} ${record.brand} ${record.contact} ${record.distributor}`.toLowerCase();
      return hay.includes(q);
    });
  }, [records, search, isExisting, appliedFilters, distributorOptions]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = buildPageItems(safePage, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleRefresh = () => { setSearch(''); setPage(1); };

  const openFilter = () => {
    setDraftFilters({ ...appliedFilters });
    setDateError('');
    setShowFilter(true);
  };

  const setDraftFilter = (key, value) => {
    setDraftFilters((previous) => ({ ...previous, [key]: value }));
    setDateError('');
  };

  const hasInvalidDateRange = Boolean(draftFilters.from && draftFilters.to && draftFilters.to < draftFilters.from);

  const applyFilters = () => {
    if (hasInvalidDateRange) {
      setDateError('To date cannot be before From date');
      return;
    }
    setAppliedFilters({ ...draftFilters });
    setDateError('');
    setPage(1);
    setShowFilter(false);
  };

  const resetFilters = () => {
    setAppliedFilters({ ...EMPTY_FILTERS });
    setDraftFilters({ ...EMPTY_FILTERS });
    setDateError('');
    setPage(1);
    setShowFilter(false);
  };

  const openDetails = (record) => setDetailsRecord(record);
  const closeDetails = () => setDetailsRecord(null);

  const handleCreateDesignFile = ({ distributorName, clientName, files }) => {
    const now = new Date();
    const contactId = getNextExistingContactId(existingRecords);
    const id = `edf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const fileMetas = files.map((f) => ({ name: f.name, type: f.type || '' }));
    const fileUrls = files.map((f) => ({ name: f.name, type: f.type || '', url: URL.createObjectURL(f) }));

    const record = {
      id,
      contactId,
      company: distributorName,
      clientName,
      title: `${contactId} - ${distributorName} - ${clientName}`,
      designCount: files.length,
      designLabel: `${files.length} Design${files.length === 1 ? '' : 's'}`,
      createdOn: formatCreatedOn(now),
      files: fileMetas,
    };

    setExistingRecords((prev) => {
      const next = [record, ...prev];
      saveExistingDesignFiles(next);
      return next;
    });
    setFileBlobs((prev) => ({ ...prev, [id]: fileUrls }));
    setShowNewModal(false);
    setToast('Design file created');
  };

  const detailsFiles = useMemo(() => {
    if (!detailsRecord) return [];
    const blobs = fileBlobs[detailsRecord.id] || [];
    return (detailsRecord.files || []).map((f, idx) => {
      const blob = blobs[idx] || blobs.find((b) => b.name === f.name) || null;
      return { ...f, url: blob?.url || null };
    });
  }, [detailsRecord, fileBlobs]);

  return (
    <div className="drp-page">
      <section className="drp-header-card">
        <h1 className="drp-title">Design Repository</h1>
        <div className="drp-toggle" role="tablist" aria-label="Design repository records">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'new'}
            className={`drp-toggle__btn${activeTab === 'new' ? ' drp-toggle__btn--active' : ''}`}
            onClick={() => { setActiveTab('new'); setPage(1); }}
          >
            New Records
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'existing'}
            className={`drp-toggle__btn${activeTab === 'existing' ? ' drp-toggle__btn--active' : ''}`}
            onClick={() => { setActiveTab('existing'); setPage(1); }}
          >
            Existing Records
          </button>
        </div>
      </section>

      <section className="drp-toolbar-card">
        <div className="drp-toolbar-card__left">
          <h2 className="drp-section-title">Design Files</h2>
          <span className="drp-badge">{filtered.length} Records</span>
        </div>
        <div className="drp-toolbar-card__right">
          <div className="drp-search">
            <span className="drp-search__icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="7" />
                <line x1="20" y1="20" x2="16.65" y2="16.65" />
              </svg>
            </span>
            <input
              type="text"
              className="drp-search__input"
              placeholder="Search"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              aria-label="Search design files"
            />
          </div>
          <button type="button" className={`drp-filter-btn${Object.values(appliedFilters).some(Boolean) ? ' drp-filter-btn--active' : ''}`} onClick={openFilter}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="4" y1="5" x2="20" y2="5" />
              <line x1="7" y1="12" x2="17" y2="12" />
              <line x1="10" y1="19" x2="14" y2="19" />
            </svg>
            <span>Filter</span>
            {Object.values(appliedFilters).some(Boolean) && <span className="drp-filter-btn__dot" aria-label="Filters active" />}
          </button>
          <button type="button" className="drp-refresh-btn" aria-label="Refresh" title="Refresh" onClick={handleRefresh}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" />
              <path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          {isExisting && (
            <button type="button" className="drp-new-file-btn" onClick={() => setShowNewModal(true)}>
              <span className="drp-new-file-btn__plus" aria-hidden="true">+</span>
              <span>New Design File</span>
            </button>
          )}
        </div>
      </section>

      <section className="drp-grid-card">
        <div className="drp-grid-scroll">
          {paged.length === 0 ? (
            <div className="drp-empty">No designs found</div>
          ) : isExisting ? (
            <div className="drp-grid drp-grid--existing">
              {paged.map((item) => (
                <button key={item.id} type="button" className="drp-card drp-card--text" onClick={() => openDetails(item)}>
                  <div className="drp-card__body drp-card__body--text">
                    <div className="drp-card__title-wrap">
                      <h3 className="drp-card__title">{item.title}</h3>
                      <span className="drp-card__tooltip" role="tooltip">{item.title}</span>
                    </div>
                    <div className="drp-card__meta drp-card__meta--bottom">
                      <span className="drp-card__count">{item.designLabel}</span>
                      <span className="drp-card__approved">Created on: {item.createdOn}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="drp-grid">
              {paged.map((item) => (
                <button key={item.id} type="button" className="drp-card" onClick={() => onOpenRecord?.(item.id)}>
                  <div className="drp-card__image-wrap">
                    <ImageWithFallback src={item.image} alt={item.title} className="drp-card__image" />
                  </div>
                  <div className="drp-card__body">
                    <h3 className="drp-card__title" title={item.title}>{item.title}</h3>
                    <div className="drp-card__meta">
                      <span className="drp-card__count">{item.designLabel}</span>
                      <span className="drp-card__approved">Approved: {item.approvedOn}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="drp-footer">
          <div className="drp-footer__left">
            <span className="drp-footer__label">Show:</span>
            <select className="drp-footer__select" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} aria-label="Items per page">
              {PAGE_SIZE_OPTIONS.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
          <div className="drp-pagination" aria-label="Pagination">
            <button type="button" className="drp-page-btn" onClick={() => setPage(1)} disabled={safePage <= 1} aria-label="First page">«</button>
            <button type="button" className="drp-page-btn" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage <= 1} aria-label="Previous page">‹</button>
            {pageItems.map((item, idx) =>
              item === '...' ? (
                <span key={`ellipsis-${idx}`} className="drp-page-ellipsis" aria-hidden="true">…</span>
              ) : (
                <button
                  key={item}
                  type="button"
                  className={`drp-page-btn${safePage === item ? ' drp-page-btn--active' : ''}`}
                  onClick={() => setPage(item)}
                  aria-label={`Page ${item}`}
                  aria-current={safePage === item ? 'page' : undefined}
                >
                  {item}
                </button>
              )
            )}
            <button type="button" className="drp-page-btn" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage >= totalPages} aria-label="Next page">›</button>
            <button type="button" className="drp-page-btn" onClick={() => setPage(totalPages)} disabled={safePage >= totalPages} aria-label="Last page">»</button>
          </div>
        </div>
      </section>

      {showFilter && (
        <FilterModal
          title="Filter"
          width={770}
          bodyMaxHeight={400}
          onClose={() => setShowFilter(false)}
          onReset={resetFilters}
          onApply={applyFilters}
          className="drp-filter-modal"
        >
          <div className="drp-filter-form">
            <p className="drp-filter-subheading">Date Range</p>
            <div className="drp-filter-date-row">
              <div className="drp-filter-field">
                <label className="drp-filter-label" htmlFor="drp-filter-from">From</label>
                <DatePicker
                  id="drp-filter-from"
                  label="From"
                  value={draftFilters.from}
                  onChange={(value) => setDraftFilter('from', value)}
                  placeholder="dd/mm/yy"
                />
              </div>
              <div className="drp-filter-field">
                <label className="drp-filter-label" htmlFor="drp-filter-to">To</label>
                <DatePicker
                  id="drp-filter-to"
                  label="To"
                  value={draftFilters.to}
                  onChange={(value) => setDraftFilter('to', value)}
                  minDate={draftFilters.from}
                  placeholder="dd/mm/yy"
                />
              </div>
            </div>
            {(dateError || hasInvalidDateRange) && <p className="drp-filter-error" role="alert">To date cannot be before From date</p>}
            <div className="drp-filter-field drp-filter-distributor-field">
              <label className="drp-filter-label" htmlFor="drp-filter-distributor">Distributor</label>
              <Dropdown
                id="drp-filter-distributor"
                label="Distributor"
                options={distributorOptions}
                value={draftFilters.distributor}
                placeholder="Select Distributor"
                onChange={(value) => setDraftFilter('distributor', value)}
                searchable
                searchPlaceholder="Search distributor"
                emptyMessage="No distributor found"
                flip
              />
            </div>
          </div>
        </FilterModal>
      )}

      {detailsRecord && (
        <DetailsModal
          record={detailsRecord}
          files={detailsFiles}
          onClose={closeDetails}
        />
      )}

      {showNewModal && (
        <NewDesignFileModal
          distributors={DISTRIBUTORS}
          onClose={() => setShowNewModal(false)}
          onCreate={handleCreateDesignFile}
        />
      )}

      {toast && <div className="drp-toast" role="status" aria-live="polite">{toast}</div>}
    </div>
  );
}
function DetailsModal({ record, files, onClose }) {
  const [previewFile, setPreviewFile] = useState(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (previewFile) setPreviewFile(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, previewFile]);

  const handlePreview = (file) => {
    if (!file.url) {
      // No blob available (persisted metadata only) - open nothing meaningful, but try name
      window.alert('Preview is not available for this file.');
      return;
    }
    if (isImageFile(file)) {
      setPreviewFile(file);
    } else {
      window.open(file.url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDownload = (file) => {
    if (!file.url) {
      window.alert('Download is not available for this file.');
      return;
    }
    const a = document.createElement('a');
    a.href = file.url;
    a.download = file.name || 'design-file';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="drp-modal-overlay drp-modal-overlay--blur" role="dialog" aria-modal="true" aria-label="Design Repository Details" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="drp-details-modal">
        <div className="drp-details-modal__header">
          <h2 className="drp-details-modal__title">Design Repository Details</h2>
          <button type="button" className="drp-icon-close" aria-label="Close" onClick={onClose}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>

        <div className="drp-details-modal__body">
          {(!files || files.length === 0) ? (
            <div className="drp-details-empty">No design files yet</div>
          ) : (
            <div className="drp-file-grid">
              {files.map((file, idx) => (
                <div className="drp-file-tile" key={`${file.name}-${idx}`}>
                  <div className="drp-file-tile__preview">
                    {file.url && isImageFile(file) ? (
                      <img src={file.url} alt={file.name} className="drp-file-tile__thumb" />
                    ) : (
                      <div className="drp-file-tile__docicon" aria-hidden="true">
                        <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                          <line x1="8" y1="13" x2="16" y2="13" />
                          <line x1="8" y1="17" x2="14" y2="17" />
                        </svg>
                        <span className="drp-file-tile__ext">{fileExt(file.name).toUpperCase() || 'FILE'}</span>
                      </div>
                    )}
                  </div>
                  <div className="drp-file-tile__actions">
                    <button type="button" className="drp-pill-btn drp-pill-btn--outline" onClick={() => handlePreview(file)}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" /><circle cx="12" cy="12" r="3" /></svg>
                      <span>Preview</span>
                    </button>
                    <button type="button" className="drp-pill-btn drp-pill-btn--outline" onClick={() => handleDownload(file)}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="drp-details-modal__footer">
          <button type="button" className="drp-pill-btn drp-pill-btn--outline drp-pill-btn--close" onClick={onClose}>Close</button>
        </div>
      </div>

      {previewFile && previewFile.url && (
        <div className="drp-modal-overlay drp-modal-overlay--blur drp-modal-overlay--inner" role="dialog" aria-modal="true" aria-label="File preview" onMouseDown={(e) => { if (e.target === e.currentTarget) setPreviewFile(null); }}>
          <div className="drp-preview-modal">
            <div className="drp-preview-modal__header">
              <h3 className="drp-preview-modal__title">{previewFile.name}</h3>
              <button type="button" className="drp-icon-close" aria-label="Close preview" onClick={() => setPreviewFile(null)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="drp-preview-modal__body">
              <img src={previewFile.url} alt={previewFile.name} className="drp-preview-modal__image" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function NewDesignFileModal({ distributors, onClose, onCreate }) {
  const [distributorName, setDistributorName] = useState('');
  const [clientName, setClientName] = useState('');
  const [files, setFiles] = useState([]);
  const [fileKey, setFileKey] = useState(0);
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const setFieldError = (key, msg) => setErrors((prev) => {
    const next = { ...prev };
    if (msg) next[key] = msg; else delete next[key];
    return next;
  });

  const validateFiles = (nextFiles) => {
    if (nextFiles.length === 0) return 'Required';
    if (nextFiles.length > 10) return 'You can upload up to 10 files';
    for (const f of nextFiles) {
      const ext = fileExt(f.name);
      if (!ACCEPTED_EXTS.includes(ext)) return `Accepted file format - ${ACCEPTED_LABEL} (max size - 20MB)`;
      if (f.size > 20 * 1024 * 1024) return 'Each file must be 20MB or less';
    }
    return '';
  };

  const handleFilesChange = (incomingList) => {
    const incoming = Array.from(incomingList || []);
    const merged = [...files, ...incoming];
    setFiles(merged);
    setFileKey((k) => k + 1);
    const msg = validateFiles(merged);
    setFieldError('files', msg);
  };

  const removeFile = (index) => {
    const next = files.filter((_, i) => i !== index);
    setFiles(next);
    const msg = validateFiles(next);
    if (touched) setFieldError('files', next.length === 0 ? 'Required' : msg);
    else setFieldError('files', msg);
  };

  const addTag = (raw) => {
    const value = raw.trim();
    if (!value) return;
    if (tags.some((t) => t.toLowerCase() === value.toLowerCase())) {
      setTagInput('');
      return;
    }
    const next = [...tags, value];
    setTags(next);
    setTagInput('');
    setFieldError('tags', '');
  };

  const removeTag = (tag) => {
    const next = tags.filter((t) => t !== tag);
    setTags(next);
    if (touched && next.length === 0) setFieldError('tags', 'Required');
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag(tagInput);
    }
  };

  const isValid = distributorName && clientName.trim() && files.length > 0 && tags.length > 0 && !validateFiles(files);

  const handleSubmit = (e) => {
    e.preventDefault();
    setTouched(true);
    const nextErrors = {};
    if (!distributorName) nextErrors.distributorName = 'Required';
    if (!clientName.trim()) nextErrors.clientName = 'Required';
    const fileMsg = validateFiles(files);
    if (fileMsg) nextErrors.files = fileMsg;
    if (tags.length === 0) nextErrors.tags = 'Required';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onCreate({ distributorName, clientName: clientName.trim(), files, tags });
  };

  return (
    <div className="drp-modal-overlay drp-modal-overlay--blur" role="dialog" aria-modal="true" aria-label="New Design File" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="drp-new-modal">
        <div className="drp-new-modal__header">
          <h2 className="drp-new-modal__title">New Design File</h2>
          <button type="button" className="drp-icon-close drp-icon-close--orange" aria-label="Close" onClick={onClose}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>

        <form className="drp-new-modal__form" onSubmit={handleSubmit} noValidate>
          <div className="drp-new-modal__body">
            <div className="drp-form-field">
              <label className="drp-label" htmlFor="ndf-distributor">Distributor Name<span className="drp-required">*</span></label>
              <div className="drp-select-wrap">
                <select id="ndf-distributor" className={`drp-input drp-select${errors.distributorName ? ' drp-input--error' : ''}`} value={distributorName} onChange={(e) => { setDistributorName(e.target.value); setFieldError('distributorName', ''); }}>
                  <option value="">Select Distributor</option>
                  {distributors.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <span className="drp-select-chevron" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg></span>
              </div>
              {errors.distributorName && <span className="drp-error">{errors.distributorName}</span>}
            </div>

            <div className="drp-form-field">
              <label className="drp-label" htmlFor="ndf-client">Client Name<span className="drp-required">*</span></label>
              <input id="ndf-client" className={`drp-input${errors.clientName ? ' drp-input--error' : ''}`} placeholder="Enter Client Name" value={clientName} onChange={(e) => { setClientName(e.target.value); setFieldError('clientName', ''); }} />
              {errors.clientName && <span className="drp-error">{errors.clientName}</span>}
            </div>

            <div className="drp-form-field">
              <label className="drp-label">Upload Designs<span className="drp-required">*</span></label>
              <div className={`drp-file-box${errors.files ? ' drp-file-box--error' : ''}`}>
                <span className="drp-file-box__icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                </span>
                <span className="drp-file-box__text">Choose File</span>
                <input ref={fileInputRef} key={fileKey} type="file" multiple className="drp-file-box__input" accept=".docx,.pdf,.png,.jpg,.jpeg" aria-label="Upload Designs" onChange={(e) => handleFilesChange(e.target.files)} />
                <span className="drp-file-box__icon drp-file-box__icon--right" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                </span>
              </div>
              <p className="drp-help drp-help--orange">Upload upto 10 Accepted file format - .docx, .pdf, .png, .jpg, .jpeg (max size - 20MB)</p>
              {files.length > 0 && (
                <div className="drp-file-list">
                  {files.map((f, i) => (
                    <div className="drp-file-meta" key={`${f.name}-${i}`}>
                      <span className="drp-file-meta__name">{f.name}</span>
                      <button type="button" className="drp-file-remove" aria-label={`Remove ${f.name}`} onClick={() => removeFile(i)}>×</button>
                    </div>
                  ))}
                </div>
              )}
              {errors.files && <span className="drp-error">{errors.files}</span>}
            </div>

            <div className="drp-form-field">
              <label className="drp-label" htmlFor="ndf-tags">Tags<span className="drp-required">*</span></label>
              <div className={`drp-tags-box${errors.tags ? ' drp-tags-box--error' : ''}`} onClick={() => document.getElementById('ndf-tags')?.focus()}>
                {tags.map((tag) => (
                  <span className="drp-tag" key={tag}>
                    <span className="drp-tag__text">{tag}</span>
                    <button type="button" className="drp-tag__remove" aria-label={`Remove ${tag}`} onClick={(e) => { e.stopPropagation(); removeTag(tag); }}>×</button>
                  </span>
                ))}
                <input
                  id="ndf-tags"
                  className="drp-tags-input"
                  placeholder={tags.length === 0 ? 'Type and press Enter to add tags' : ''}
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                />
              </div>
              {errors.tags && <span className="drp-error">{errors.tags}</span>}
            </div>
          </div>

          <div className="drp-new-modal__footer">
            <button type="button" className="drp-pill-btn drp-pill-btn--outline" onClick={onClose}>Cancel</button>
            <button type="submit" className={`drp-pill-btn drp-pill-btn--solid${!isValid ? ' drp-pill-btn--disabled-look' : ''}`} disabled={!isValid} aria-disabled={!isValid}>Create</button>
          </div>
        </form>
      </div>
    </div>
  );
}

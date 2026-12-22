import { useEffect, useMemo, useState } from 'react';
import { GARMENT_STYLES } from '../data/garmentStyles';
import { fetchDesignRequests } from '../data/designRequestsStore';
import './EstimateQuote.css';

function formatRequestedOn(value) {
  const d = value ? new Date(value) : null;
  if (!d || Number.isNaN(d.getTime())) return '-';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  const hh = String(hours).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${minutes}:${seconds} ${ampm}`;
}

function formatDesignRequestId(row) {
  const id = row.designRequestId || '';
  const brand = row.brandName || '';
  return brand ? `${id}(${brand})` : id;
}

function buildPageItems(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const items = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) items.push('...');
  for (let i = left; i <= right; i += 1) items.push(i);
  if (right < total - 1) items.push('...');
  items.push(total);
  return items;
}

export default function EstimateQuote() {
  const [activeStep, setActiveStep] = useState(1);
  const [showCheckPricing, setShowCheckPricing] = useState(false);
  const [showEstimate, setShowEstimate] = useState(false);

  // Check pricing modal
  const [activeTab, setActiveTab] = useState('Polo');
  const [selectedStyle, setSelectedStyle] = useState(null);

  // Estimate modal
  const [requests, setRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState('requestedOn');
  const [sortDir, setSortDir] = useState('desc');
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [selectedRequestId, setSelectedRequestId] = useState('');

  useEffect(() => {
    if (!showEstimate) return;
    let alive = true;
    setRequestsLoading(true);
    fetchDesignRequests()
      .then((data) => { if (alive) setRequests(Array.isArray(data) ? data : []); })
      .finally(() => { if (alive) setRequestsLoading(false); });
    return () => { alive = false; };
  }, [showEstimate]);

  useEffect(() => {
    if (!showCheckPricing && !showEstimate) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setShowCheckPricing(false);
        setShowEstimate(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showCheckPricing, showEstimate]);

  const openCheckPricing = () => {
    setActiveTab('Polo');
    setSelectedStyle(null);
    setShowCheckPricing(true);
  };

  const openEstimate = () => {
    setSearch('');
    setSortKey('requestedOn');
    setSortDir('desc');
    setPage(1);
    setPageSize(10);
    setSelectedRequestId('');
    setShowEstimate(true);
  };

  const tabStyles = GARMENT_STYLES[activeTab] || [];

  const confirmCheckPricing = () => {
    if (!selectedStyle) return;
    try {
      localStorage.setItem('loomwise-estimate-selected-style', JSON.stringify(selectedStyle));
    } catch { /* ignore */ }
    setShowCheckPricing(false);
    setActiveStep(2);
  };

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = (requests || []).map((r) => ({
      ...r,
      _displayId: formatDesignRequestId(r),
      _requestedOn: formatRequestedOn(r.createdAt),
      _requestedOnTs: r.createdAt ? new Date(r.createdAt).getTime() : 0,
    }));
    const filtered = q
      ? list.filter((r) => String(r._displayId).toLowerCase().includes(q) || String(r.brandName || '').toLowerCase().includes(q))
      : list;
    const dir = sortDir === 'asc' ? 1 : -1;
    filtered.sort((a, b) => {
      let av;
      let bv;
      if (sortKey === 'designRequestId') { av = a._displayId; bv = b._displayId; }
      else if (sortKey === 'brandName') { av = a.brandName || ''; bv = b.brandName || ''; }
      else { av = a._requestedOnTs; bv = b._requestedOnTs; }
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' }) * dir;
    });
    // newest first by default already via sortKey requestedOn desc
    return filtered;
  }, [requests, search, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRequests = filteredRequests.slice((safePage - 1) * pageSize, safePage * pageSize);
  const pageItems = buildPageItems(safePage, totalPages);

  useEffect(() => { setPage(1); }, [search, pageSize]);

  const handleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir(key === 'requestedOn' ? 'desc' : 'asc'); }
  };

  const selectRequest = (row) => {
    setSelectedRequestId(row.designRequestId);
    try { localStorage.setItem('loomwise-estimate-selected-request', JSON.stringify(row)); } catch { /* ignore */ }
    setShowEstimate(false);
    setActiveStep(2);
  };

  const sortIcon = (key) => {
    const active = sortKey === key;
    const dir = active ? sortDir : 'none';
    return (
      <span className={`eq-sort-icon${active ? ' eq-sort-icon--active' : ''}`} aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 10l4-4 4 4" opacity={dir === 'desc' ? 0.35 : 1} />
          <path d="M16 14l-4 4-4-4" opacity={dir === 'asc' ? 0.35 : 1} />
        </svg>
      </span>
    );
  };
  return (
    <div className="eq-page">
      <section className="eq-header-card">
        <h1 className="eq-title">Estimate Quote</h1>
      </section>

      <section className="eq-main-card">
        <div className="eq-stepper" aria-label="Quote steps">
          <div className={`eq-step ${activeStep === 1 ? 'eq-step--active' : ''} ${activeStep > 1 ? 'eq-step--done' : ''}`}>
            <span className="eq-step__circle">01</span>
            <span className="eq-step__label">Select Products</span>
          </div>
          <div className={`eq-step ${activeStep === 2 ? 'eq-step--active' : ''} ${activeStep > 2 ? 'eq-step--done' : ''}`}>
            <span className="eq-step__circle">02</span>
            <span className="eq-step__label">Configure Details</span>
          </div>
          <div className={`eq-step ${activeStep === 3 ? 'eq-step--active' : ''}`}>
            <span className="eq-step__circle">03</span>
            <span className="eq-step__label">Review Quote</span>
          </div>
        </div>

        {activeStep === 1 ? (
          <div className="eq-options">
            <article className="eq-option-card" onClick={openCheckPricing} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCheckPricing(); } }} role="button" tabIndex={0}>
              <div className="eq-option-card__image-wrap">
                <img src="/sales/check-pricing.jpg" alt="Check pricing" className="eq-option-card__image" />
              </div>
              <h2 className="eq-option-card__title">Check Pricing</h2>
              <p className="eq-option-card__text">Explore estimated pricing by selecting a product style, decoration, and quantity.</p>
              <button type="button" className="eq-option-card__btn" onClick={(e) => { e.stopPropagation(); openCheckPricing(); }}>Check Pricing</button>
            </article>

            <article className="eq-option-card" onClick={openEstimate} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEstimate(); } }} role="button" tabIndex={0}>
              <div className="eq-option-card__image-wrap">
                <img src="/sales/estimate.webp" alt="Estimate pricing for an approved design" className="eq-option-card__image" />
              </div>
              <h2 className="eq-option-card__title">Estimate Pricing for an Approved Design</h2>
              <p className="eq-option-card__text">Select an approved design or project that is ready to quote to view estimated pricing and continue toward placing your order.</p>
              <button type="button" className="eq-option-card__btn" onClick={(e) => { e.stopPropagation(); openEstimate(); }}>Estimate</button>
            </article>
          </div>
        ) : (
          <div className="eq-placeholder-step">
            <div className="eq-placeholder-step__card">
              <h2 className="eq-placeholder-step__title">{activeStep === 2 ? 'Configure Details' : 'Review Quote'}</h2>
              <p className="eq-placeholder-step__text">Coming soon</p>
              <button type="button" className="eq-back-link" onClick={() => setActiveStep(1)}>Back to Select Products</button>
            </div>
          </div>
        )}
      </section>

      {showCheckPricing && (
        <div className="eq-overlay" role="dialog" aria-modal="true" aria-label="Select Garment Style and Logo Placement" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowCheckPricing(false); }}>
          <div className="eq-modal eq-modal--check">
            <div className="eq-modal__header">
              <h2 className="eq-modal__title">Select Garment Style and Logo Placement</h2>
              <button type="button" className="eq-modal__close" aria-label="Close" onClick={() => setShowCheckPricing(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="eq-tabs" role="tablist" aria-label="Garment type">
              {['Polo', 'Hoodie', 'Test'].map((tab) => (
                <button key={tab} type="button" role="tab" aria-selected={activeTab === tab} className={`eq-tab ${activeTab === tab ? 'eq-tab--active' : ''}`} onClick={() => setActiveTab(tab)}>
                  {tab}
                </button>
              ))}
            </div>

            <div className="eq-garment-grid-wrap">
              {tabStyles.length > 0 ? (
                <div className="eq-garment-grid">
                  {tabStyles.map((style) => {
                    const selected = selectedStyle?.id === style.id;
                    return (
                      <button key={style.id} type="button" className={`eq-garment-card ${selected ? 'eq-garment-card--selected' : ''}`} onClick={() => setSelectedStyle(style)} aria-pressed={selected}>
                        {selected && (
                          <span className="eq-garment-card__check" aria-hidden="true">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                          </span>
                        )}
                        <div className="eq-garment-card__image-wrap">
                          <img src={style.image} alt={style.name} className="eq-garment-card__image" />
                        </div>
                        <div className="eq-garment-card__name">{style.name}</div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="eq-empty-styles">No styles available</div>
              )}
            </div>

            <div className="eq-modal__footer">
              <button type="button" className={`eq-confirm-btn ${selectedStyle ? '' : 'eq-confirm-btn--disabled'}`} disabled={!selectedStyle} onClick={confirmCheckPricing}>
                Confirm &amp; Proceed
              </button>
            </div>
          </div>
        </div>
      )}

      {showEstimate && (
        <div className="eq-overlay" role="dialog" aria-modal="true" aria-label="Use Existing Design Request" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowEstimate(false); }}>
          <div className="eq-modal eq-modal--estimate">
            <div className="eq-modal__header">
              <h2 className="eq-modal__title eq-modal__title--estimate">Use Existing Design Request</h2>
              <button type="button" className="eq-modal__close" aria-label="Close" onClick={() => setShowEstimate(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="eq-estimate-toolbar">
              <div className="eq-search">
                <span className="eq-search__icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="7" /><line x1="20" y1="20" x2="16.65" y2="16.65" />
                  </svg>
                </span>
                <input type="text" className="eq-search__input" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search design requests" />
              </div>
            </div>

            <div className="eq-table-wrap">
              <table className="eq-table">
                <thead>
                  <tr>
                    <th className="eq-th">
                      <button type="button" className="eq-th__sort" onClick={() => handleSort('designRequestId')}>
                        <span>Design Request Id</span>{sortIcon('designRequestId')}
                      </button>
                    </th>
                    <th className="eq-th">
                      <button type="button" className="eq-th__sort" onClick={() => handleSort('brandName')}>
                        <span>Brand Name</span>{sortIcon('brandName')}
                      </button>
                    </th>
                    <th className="eq-th">
                      <button type="button" className="eq-th__sort" onClick={() => handleSort('requestedOn')}>
                        <span>Requested On</span>{sortIcon('requestedOn')}
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {requestsLoading ? (
                    <tr><td className="eq-td eq-td--empty" colSpan={3}>Loading...</td></tr>
                  ) : pagedRequests.length === 0 ? (
                    <tr><td className="eq-td eq-td--empty" colSpan={3}>No design requests found</td></tr>
                  ) : (
                    pagedRequests.map((row) => (
                      <tr key={row.designRequestId} className={`eq-row ${selectedRequestId === row.designRequestId ? 'eq-row--selected' : ''}`} onClick={() => selectRequest(row)}>
                        <td className="eq-td">{row._displayId}</td>
                        <td className="eq-td">{row.brandName || '-'}</td>
                        <td className="eq-td">{row._requestedOn}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="eq-modal-footer">
              <div className="eq-modal-footer__left">
                <span className="eq-show-label">Show:</span>
                <select className="eq-show-select" value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} aria-label="Rows per page">
                  {[10, 20, 50].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div className="eq-pagination" aria-label="Pagination">
                <button type="button" className="eq-page-btn" disabled={safePage <= 1} onClick={() => setPage(1)} aria-label="First page">«</button>
                <button type="button" className="eq-page-btn" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} aria-label="Previous page">‹</button>
                {pageItems.map((item, idx) => item === '...' ? (
                  <span key={`e-${idx}`} className="eq-page-ellipsis">…</span>
                ) : (
                  <button key={item} type="button" className={`eq-page-btn ${safePage === item ? 'eq-page-btn--active' : ''}`} onClick={() => setPage(item)} aria-current={safePage === item ? 'page' : undefined}>{item}</button>
                ))}
                <button type="button" className="eq-page-btn" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} aria-label="Next page">›</button>
                <button type="button" className="eq-page-btn" disabled={safePage >= totalPages} onClick={() => setPage(totalPages)} aria-label="Last page">»</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

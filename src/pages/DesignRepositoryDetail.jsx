import { useEffect, useMemo, useState } from 'react';
import { getDesignRepositoryRecord } from '../data/designRepository';
import './DesignRepositoryDetail.css';

const PAGE_SIZE_OPTIONS = [12, 24, 48];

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
      <div className={`drd-image-fallback ${className || ''}`.trim()} aria-label={alt}>
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      </div>
    );
  }
  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)} />;
}

export default function DesignRepositoryDetail({ recordId, onBack }) {
  const record = getDesignRepositoryRecord(recordId);
  const [pageSize, setPageSize] = useState(12);
  const [page, setPage] = useState(1);
  const [preview, setPreview] = useState(null);

  const items = useMemo(() => {
    if (!record) return [];
    return [
      {
        id: `${record.id}-cn1`,
        title: `LW_${record.code}_CN1`,
        image: record.shirtImage,
        stylesLabel: '2 Styles',
        updatedOn: record.approvedOn,
      },
    ];
  }, [record]);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = buildPageItems(safePage, totalPages);
  const paged = items.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => { setPage(1); }, [pageSize, recordId]);

  useEffect(() => {
    if (!preview) return;
    const onKey = (e) => { if (e.key === 'Escape') setPreview(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [preview]);

  if (!record) {
    return (
      <div className="drd-page">
        <section className="drd-header-card">
          <nav className="drd-breadcrumb" aria-label="Breadcrumb">
            <button type="button" className="drd-breadcrumb__link" onClick={onBack}>Design Repository</button>
            <span className="drd-breadcrumb__sep" aria-hidden="true">&gt;</span>
            <span className="drd-breadcrumb__current">Not found</span>
          </nav>
        </section>
        <section className="drd-content-card">
          <div className="drd-empty">Design record not found.</div>
        </section>
      </div>
    );
  }

  return (
    <div className="drd-page">
      <section className="drd-header-card">
        <div className="drd-header-row">
          <nav className="drd-breadcrumb" aria-label="Breadcrumb">
            <button type="button" className="drd-breadcrumb__link" onClick={onBack}>Design Repository</button>
            <span className="drd-breadcrumb__sep" aria-hidden="true">&gt;</span>
            <span className="drd-breadcrumb__current">{record.title}</span>
          </nav>
          <span className="drd-badge">{items.length} Records</span>
        </div>
      </section>

      <section className="drd-content-card">
        <div className="drd-grid">
          {paged.map((item) => (
            <article key={item.id} className="drd-card">
              <button type="button" className="drd-card__image-wrap" onClick={() => setPreview(item)} aria-label={`Preview ${item.title}`}>
                <ImageWithFallback src={item.image} alt={item.title} className="drd-card__image" />
              </button>
              <div className="drd-card__body">
                <h3 className="drd-card__title" title={item.title}>{item.title}</h3>
                <div className="drd-card__meta">
                  <span className="drd-pill">{item.stylesLabel}</span>
                  <span className="drd-updated">Updated On: {item.updatedOn}</span>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="drd-footer">
          <div className="drd-footer__left">
            <span className="drd-footer__label">Show:</span>
            <select className="drd-footer__select" value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} aria-label="Items per page">
              {PAGE_SIZE_OPTIONS.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
          <div className="drd-pagination" aria-label="Pagination">
            <button type="button" className="drd-page-btn" onClick={() => setPage(1)} disabled={safePage <= 1} aria-label="First page">«</button>
            <button type="button" className="drd-page-btn" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage <= 1} aria-label="Previous page">‹</button>
            {pageItems.map((item, idx) =>
              item === '...' ? (
                <span key={`ellipsis-${idx}`} className="drd-page-ellipsis" aria-hidden="true">…</span>
              ) : (
                <button
                  key={item}
                  type="button"
                  className={`drd-page-btn${safePage === item ? ' drd-page-btn--active' : ''}`}
                  onClick={() => setPage(item)}
                  aria-label={`Page ${item}`}
                  aria-current={safePage === item ? 'page' : undefined}
                >
                  {item}
                </button>
              )
            )}
            <button type="button" className="drd-page-btn" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage >= totalPages} aria-label="Next page">›</button>
            <button type="button" className="drd-page-btn" onClick={() => setPage(totalPages)} disabled={safePage >= totalPages} aria-label="Last page">»</button>
          </div>
        </div>
      </section>

      {preview && (
        <div className="drd-modal-overlay" role="dialog" aria-modal="true" aria-label="Design preview" onMouseDown={(e) => { if (e.target === e.currentTarget) setPreview(null); }}>
          <div className="drd-modal">
            <div className="drd-modal__header">
              <h2 className="drd-modal__title">{preview.title}</h2>
              <button type="button" className="drd-modal__close" aria-label="Close" onClick={() => setPreview(null)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="drd-modal__image-wrap">
              <ImageWithFallback src={preview.image} alt={preview.title} className="drd-modal__image" />
            </div>
            <div className="drd-modal__meta">
              <span className="drd-pill">{preview.stylesLabel}</span>
              <span className="drd-updated">Updated On: {preview.updatedOn}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

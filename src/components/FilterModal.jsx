import { useEffect } from 'react';
import './FilterModal.css';

export default function FilterModal({
  title = 'Filter',
  subtitle,
  onClose,
  onReset,
  onApply,
  children,
  width = 770,
  bodyMaxHeight = 400,
  footerAlign = 'right',
  footerGap = 36,
  resetLabel = 'Reset',
  applyLabel = 'Apply',
  className = '',
  footer,
  hideFooter = false,
}) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="cf-overlay" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div className={`cf-modal${className ? ` ${className}` : ''}`} style={{ width: `min(${width}px, 100%)` }}>
        <div className="cf-modal__header">
          <div className="cf-modal__heading">
            <h2 className="cf-modal__title">{title}</h2>
            {subtitle && <p className="cf-modal__subtitle">{subtitle}</p>}
          </div>
          <button type="button" className="cf-modal__close" aria-label="Close" onClick={onClose}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="cf-modal__body" style={bodyMaxHeight ? { maxHeight: `${bodyMaxHeight}px` } : undefined}>
          {children}
        </div>

        {!hideFooter && (
          <div className={`cf-modal__footer${footerAlign === 'center' ? ' cf-modal__footer--center' : ''}`} style={{ gap: `${footerGap}px` }}>
            {footer || (
              <>
                <button type="button" className="cf-btn cf-btn--outline" onClick={onReset}>{resetLabel}</button>
                <button type="button" className="cf-btn cf-btn--solid" onClick={onApply}>{applyLabel}</button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

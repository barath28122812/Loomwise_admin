import { useCallback, useEffect, useRef, useState } from 'react';
import './Toast.css';

export function useToast(duration = 4000) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const clear = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const hideToast = useCallback(() => {
    clear();
    setToast(null);
  }, [clear]);

  const showToast = useCallback((next) => {
    clear();
    setToast({ id: Date.now(), ...next });
    timerRef.current = window.setTimeout(() => {
      setToast(null);
      timerRef.current = null;
    }, duration);
  }, [clear, duration]);

  useEffect(() => () => clear(), [clear]);

  return { toast, showToast, hideToast };
}

function Icon({ type }) {
  if (type === 'success') {
    return (
      <span className="lw-toast__icon lw-toast__icon--success" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
          <path d="M8 12.5l2.5 2.5 5.5-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  if (type === 'warning') {
    return (
      <span className="lw-toast__icon lw-toast__icon--warning" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path d="M12 3l9 16H3l9-16z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 9v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="12" cy="16" r="1" fill="currentColor" />
        </svg>
      </span>
    );
  }
  return (
    <span className="lw-toast__icon lw-toast__icon--error" aria-hidden="true">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
        <path d="M9 9l6 6M15 9l-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export default function Toast({ toast, onClose }) {
  if (!toast) return null;
  const type = toast.type || 'success';
  return (
    <div className={`lw-toast lw-toast--${type}`} role="status" aria-live="polite">
      <Icon type={type} />
      <span className="lw-toast__message">
        {toast.message}
        {toast.actionLabel && typeof toast.onAction === 'function' && (
          <button type="button" className="lw-toast__action" onClick={toast.onAction}>{toast.actionLabel}</button>
        )}
      </span>
      <button type="button" className="lw-toast__close" aria-label="Close notification" onClick={onClose}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  );
}

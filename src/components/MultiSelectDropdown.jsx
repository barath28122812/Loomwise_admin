import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './MultiSelectDropdown.css';

function Chevron({ direction = 'down' }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points={direction === 'up' ? '18 15 12 9 6 15' : '6 9 12 15 18 9'} />
    </svg>
  );
}

export default function MultiSelectDropdown({
  id,
  label,
  options,
  value = [],
  placeholder,
  onChange,
  className = '',
  menuClassName = '',
  disabled = false,
  searchable = true,
  searchPlaceholder = 'Search...',
  emptyMessage = 'No options found',
  closeOnEscape = false,
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const [searchText, setSearchText] = useState('');
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchRef = useRef(null);

  const selectedSet = new Set(value);
  const selectedOptions = options.filter((o) => selectedSet.has(o.value));
  const visibleOptions = searchable
    ? options.filter((o) => String(o.label || '').toLowerCase().includes(searchText.trim().toLowerCase()))
    : options;

  const updatePosition = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const desiredHeight = Math.min(420, 260);
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openAbove = spaceBelow < desiredHeight && spaceAbove > spaceBelow;
    const available = openAbove ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(180, Math.min(420, available));
    setPosition({
      left: rect.left,
      top: openAbove ? Math.max(8, rect.top - maxHeight - 8) : rect.bottom + 8,
      width: rect.width,
      maxHeight,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return undefined;
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (open && searchable) searchRef.current?.focus();
  }, [open, searchable]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (triggerRef.current?.contains(event.target) || menuRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    if (closeOnEscape) document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      if (closeOnEscape) document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, closeOnEscape]);

  const toggle = (val) => {
    if (selectedSet.has(val)) onChange(value.filter((v) => v !== val));
    else onChange([...value, val]);
  };

  const clearAll = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onChange([]);
  };

  const removeChip = (val, e) => {
    e.stopPropagation();
    onChange(value.filter((v) => v !== val));
  };

  const menu = open && position && (
    <div
      className={`lw-msd-menu${menuClassName ? ` ${menuClassName}` : ''}`}
      ref={menuRef}
      role="listbox"
      aria-label={label}
      aria-multiselectable="true"
      style={{ left: `${position.left}px`, top: `${position.top}px`, width: `${position.width}px`, maxHeight: `${position.maxHeight}px` }}
    >
      {searchable && (
        <div className="lw-msd-menu__search-wrap">
          <input
            ref={searchRef}
            className="lw-msd-menu__search"
            type="text"
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
      )}
      <div className="lw-msd-menu__clear-row">
        <button type="button" className="lw-msd-menu__clear" onMouseDown={clearAll}>Clear all</button>
      </div>
      <div className="lw-msd-menu__options">
        {visibleOptions.map((option) => {
          const checked = selectedSet.has(option.value);
          return (
            <button
              type="button"
              key={option.value}
              role="option"
              aria-selected={checked}
              className={`lw-msd-menu__option${checked ? ' lw-msd-menu__option--selected' : ''}`}
              onClick={() => toggle(option.value)}
            >
              <span className={`lw-msd-menu__check${checked ? ' lw-msd-menu__check--on' : ''}`} aria-hidden="true">
                {checked && (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                )}
              </span>
              <span className="lw-msd-menu__label">{option.label}</span>
            </button>
          );
        })}
        {visibleOptions.length === 0 && <div className="lw-msd-menu__empty">{emptyMessage}</div>}
      </div>
    </div>
  );

  return (
    <div className={`lw-msd${className ? ` ${className}` : ''}`}>
      <button
        type="button"
        id={id}
        ref={triggerRef}
        className={`lw-msd__trigger${open ? ' lw-msd__trigger--open' : ''}`}
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => { if (!disabled) { setSearchText(''); setOpen((p) => !p); } }}
      >
        <span className="lw-msd__value">
          {selectedOptions.length === 0 ? (
            <span className="lw-msd__placeholder">{placeholder}</span>
          ) : (
            <span className="lw-msd__chips">
              {selectedOptions.map((o) => (
                <span key={o.value} className="lw-msd__chip">
                  <span className="lw-msd__chip-text">{o.label}</span>
                  <span className="lw-msd__chip-remove" role="button" tabIndex={-1} aria-label={`Remove ${o.label}`} onClick={(e) => removeChip(o.value, e)}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </span>
                </span>
              ))}
            </span>
          )}
        </span>
        <span className="lw-msd__chevron"><Chevron direction={open ? 'up' : 'down'} /></span>
      </button>
      {typeof document !== 'undefined' && menu ? createPortal(menu, document.body) : null}
    </div>
  );
}

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './Dropdown.css';

function Chevron({ direction }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points={direction === 'up' ? '18 15 12 9 6 15' : '6 9 12 15 18 9'} />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export default function Dropdown({
  id,
  label,
  options,
  value,
  placeholder,
  onChange,
  className = '',
  menuClassName = '',
  disabled = false,
  searchable = false,
  searchPlaceholder = 'Search',
  emptyMessage = 'No options found',
  flip = false,
  showRadio = false,
  checkInRadio = false,
  flipChevron = false,
  menuMaxHeight = 400,
  closeOnEscape = false,
  placement = 'auto',
  focusOptions = false,
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const [searchText, setSearchText] = useState('');
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const optionsRef = useRef(null);
  const searchRef = useRef(null);
  const selected = options.find((option) => option.value === value);
  const visibleOptions = searchable
    ? options.filter((option) => String(option.label || '').toLowerCase().includes(searchText.trim().toLowerCase()))
    : options;

  const updatePosition = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    if (placement === 'below') {
      const wanted = Math.min(320, Math.max(1, options.length) * 44 + 12);
      const below = window.innerHeight - rect.bottom - 20;
      const above = rect.top - 20;
      const openAbove = below < Math.min(wanted, 140) && above > below;
      setPosition({
        left: Math.max(12, Math.min(rect.left, window.innerWidth - rect.width - 12)),
        width: Math.min(rect.width, window.innerWidth - 24),
        maxHeight: Math.min(wanted, openAbove ? above : Math.max(below, 60)),
        ...(openAbove ? { bottom: window.innerHeight - rect.top + 8 } : { top: rect.bottom + 8 }),
      });
      return;
    }
    const menuLimit = Math.min(searchable ? menuMaxHeight : 380, window.innerHeight - 24);
    const desiredHeight = Math.min(menuLimit, 52 + (searchable ? 48 : 0) + options.length * 44);
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openAbove = (flip || spaceBelow < desiredHeight) && spaceAbove > spaceBelow;
    const availableSpace = openAbove ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(120, Math.min(menuLimit, Math.max(120, availableSpace)));
    const width = Math.min(rect.width, window.innerWidth - 24);
    setPosition({
      left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)),
      top: openAbove ? Math.max(12, rect.top - maxHeight - 8) : Math.min(rect.bottom + 8, window.innerHeight - maxHeight - 12),
      width,
      maxHeight,
    });
  }, [flip, menuMaxHeight, options.length, placement, searchable]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    if (placement === 'below') {
      // Make room under the box first, so the list can open below it.
      const wanted = Math.min(320, Math.max(1, options.length) * 44 + 12);
      const missing = (triggerRef.current?.getBoundingClientRect().bottom || 0) + wanted + 20 - window.innerHeight;
      if (missing > 0) window.scrollBy({ top: missing, behavior: 'instant' });
    }
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, options.length, placement, updatePosition]);

  useEffect(() => {
    if (open && searchable) searchRef.current?.focus();
  }, [open, searchable]);

  const positioned = Boolean(position);
  useEffect(() => {
    if (!open || !positioned || !focusOptions) return;
    const target = optionsRef.current?.querySelector('[aria-selected="true"]') || optionsRef.current?.querySelector('[role="option"]');
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'nearest' });
  }, [open, positioned, focusOptions]);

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

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }

    if (focusOptions && event.key === 'Tab') {
      // The list is at the end of the document; continue tabbing from the box instead.
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }

    const optionButtons = optionsRef.current?.querySelectorAll('[role="option"]');
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
      if (optionButtons?.length) {
        event.preventDefault();
        optionButtons[0].click();
      }
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!optionButtons?.length) return;
      event.preventDefault();
      const currentIndex = Array.from(optionButtons).indexOf(document.activeElement);
      const nextIndex = currentIndex < 0
        ? (event.key === 'ArrowDown' ? 0 : optionButtons.length - 1)
        : event.key === 'ArrowDown'
          ? (currentIndex + 1) % optionButtons.length
          : (currentIndex - 1 + optionButtons.length) % optionButtons.length;
      optionButtons[nextIndex].focus();
    }
  };

  const selectOption = (option) => {
    onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const scrollOptions = (direction) => {
    optionsRef.current?.scrollBy({ top: direction * 108, behavior: 'smooth' });
  };

  const menu = open && position && (
    <div
      className={`lw-dropdown-menu${searchable ? ' lw-dropdown-menu--searchable' : ''}${menuClassName ? ` ${menuClassName}` : ''}`}
      ref={menuRef}
      role="listbox"
      aria-label={label}
      style={{ left: `${position.left}px`, top: position.top == null ? 'auto' : `${position.top}px`, bottom: position.bottom == null ? undefined : `${position.bottom}px`, width: `${position.width}px`, maxHeight: `${position.maxHeight}px` }}
      onKeyDown={handleKeyDown}
    >
      <button type="button" className="lw-dropdown-menu__scroll" aria-label="Scroll options up" onClick={() => scrollOptions(-1)}>
        <Chevron direction="up" />
      </button>
      {searchable && (
        <input
          ref={searchRef}
          className="lw-dropdown-menu__search"
          type="search"
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
      )}
      <div className="lw-dropdown-menu__options" ref={optionsRef}>
        {visibleOptions.map((option) => (
          <button
            type="button"
            role="option"
            aria-selected={value === option.value}
            className={`lw-dropdown-menu__option${value === option.value ? ' lw-dropdown-menu__option--selected' : ''}${showRadio ? ' lw-dropdown-menu__option--radio' : ''}`}
            key={option.value}
            onClick={() => selectOption(option)}
          >
            {showRadio && (
              <span className="lw-dropdown-menu__radio" aria-hidden="true">
                {checkInRadio && value === option.value && <CheckIcon />}
              </span>
            )}
            <span>{option.label}</span>
            {value === option.value && !(showRadio && checkInRadio) && <CheckIcon />}
          </button>
        ))}
        {visibleOptions.length === 0 && <div className="lw-dropdown-menu__empty">{emptyMessage}</div>}
      </div>
      <button type="button" className="lw-dropdown-menu__scroll" aria-label="Scroll options down" onClick={() => scrollOptions(1)}>
        <Chevron direction="down" />
      </button>
    </div>
  );

  return (
    <div className={`lw-dropdown${className ? ` ${className}` : ''}`}>
      <button
        type="button"
        id={id}
        ref={triggerRef}
        className={`lw-dropdown__trigger${open ? ' lw-dropdown__trigger--open' : ''}`}
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          setSearchText('');
          setOpen((previous) => !previous);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            setSearchText('');
            setOpen(true);
          }
        }}
      >
        <span className={!selected ? 'lw-dropdown__placeholder' : ''}>{selected?.label || placeholder}</span>
        <span className="lw-dropdown__chevron"><Chevron direction={flipChevron && open ? 'up' : 'down'} /></span>
      </button>
      {typeof document !== 'undefined' && menu ? createPortal(menu, document.body) : null}
    </div>
  );
}

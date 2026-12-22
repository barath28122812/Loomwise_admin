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
    const menuLimit = searchable ? menuMaxHeight : 380;
    const desiredHeight = Math.min(menuLimit, 52 + (searchable ? 48 : 0) + options.length * 54);
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openAbove = flip && spaceBelow < desiredHeight && spaceAbove > spaceBelow;
    const availableSpace = openAbove ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(120, Math.min(menuLimit, availableSpace));
    setPosition({
      left: rect.left,
      top: openAbove ? Math.max(8, rect.top - maxHeight - 8) : rect.bottom + 8,
      width: rect.width,
      maxHeight,
    });
  }, [flip, menuMaxHeight, options.length, searchable]);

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
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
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
      style={{ left: `${position.left}px`, top: `${position.top}px`, width: `${position.width}px`, maxHeight: `${position.maxHeight}px` }}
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

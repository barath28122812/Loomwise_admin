import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './DatePicker.css';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function toIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function fromIsoDate(value) {
  if (!value) return null;
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

function formatDisplayDate(value) {
  const date = fromIsoDate(value);
  if (!date) return '';
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getFullYear()).slice(-2)}`;
}

function CalendarIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export default function DatePicker({ id, label, value, onChange, minDate = '', placeholder = 'dd/mm/yy', className = '' }) {
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const selected = fromIsoDate(value);
    return selected || new Date();
  });
  const [position, setPosition] = useState(null);
  const [today] = useState(() => toIsoDate(new Date()));
  const triggerRef = useRef(null);
  const calendarRef = useRef(null);

  const updatePosition = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(320, window.innerWidth - 24);
    const desiredHeight = 340;
    const belowSpace = window.innerHeight - rect.bottom - 12;
    const aboveSpace = rect.top - 12;
    const openAbove = belowSpace < desiredHeight && aboveSpace > belowSpace;
    const availableSpace = openAbove ? aboveSpace : belowSpace;
    const maxHeight = Math.min(desiredHeight, window.innerHeight - 24, Math.max(160, availableSpace));
    setPosition({
      left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)),
      top: openAbove ? Math.max(12, rect.top - maxHeight - 8) : Math.min(rect.bottom + 8, window.innerHeight - maxHeight - 12),
      width,
      maxHeight,
    });
  };

  useLayoutEffect(() => {
    if (!open) return undefined;
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (triggerRef.current?.contains(event.target) || calendarRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const changeMonth = (amount) => {
    setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() + amount, 1));
  };

  const selectDay = (day) => {
    const selected = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day);
    onChange(toIsoDate(selected));
    setOpen(false);
  };

  const monthYear = `${visibleMonth.toLocaleString('en-US', { month: 'long' })} ${visibleMonth.getFullYear()}`;
  const leadingDays = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1).getDay();
  const daysInMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate();
  const calendarCells = [
    ...Array.from({ length: leadingDays }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  const calendar = open && position && (
    <div
      className="lw-calendar"
      ref={calendarRef}
      role="dialog"
      aria-label={`Choose ${label || 'date'}`}
      style={{ left: `${position.left}px`, top: `${position.top}px`, width: `${position.width}px`, maxHeight: `${position.maxHeight}px` }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
    >
      <div className="lw-calendar__header">
        <button type="button" className="lw-calendar__month-btn" aria-label="Previous month" onClick={() => changeMonth(-1)}>
          <ChevronIcon />
        </button>
        <span className="lw-calendar__month-label">{monthYear}</span>
        <button type="button" className="lw-calendar__month-btn lw-calendar__month-btn--next" aria-label="Next month" onClick={() => changeMonth(1)}>
          <ChevronIcon />
        </button>
      </div>
      <div className="lw-calendar__grid" role="grid">
        {WEEKDAYS.map((weekday) => <span className="lw-calendar__weekday" key={weekday}>{weekday}</span>)}
        {calendarCells.map((day, index) => {
          if (!day) return <span className="lw-calendar__blank" key={`blank-${index}`} />;
          const date = toIsoDate(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day));
          const isSelected = date === value;
          const isToday = date === today;
          const isDisabled = Boolean(minDate && date < minDate);
          return (
            <button
              type="button"
              role="gridcell"
              aria-selected={isSelected}
              aria-label={date}
              className={`lw-calendar__day${isSelected ? ' lw-calendar__day--selected' : ''}${isToday ? ' lw-calendar__day--today' : ''}`}
              key={date}
              disabled={isDisabled}
              onClick={() => selectDay(day)}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className={`lw-date-picker${className ? ` ${className}` : ''}`}>
      <button
        id={id}
        type="button"
        ref={triggerRef}
        className={`lw-date-picker__trigger${open ? ' lw-date-picker__trigger--open' : ''}`}
        aria-label={label || placeholder}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setVisibleMonth(fromIsoDate(value) || new Date());
          setOpen((previous) => !previous);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            setVisibleMonth(fromIsoDate(value) || new Date());
            setOpen(true);
          }
        }}
      >
        <span className="lw-date-picker__icon"><CalendarIcon /></span>
        <span className={value ? 'lw-date-picker__value' : 'lw-date-picker__placeholder'}>
          {value ? formatDisplayDate(value) : placeholder}
        </span>
        <span className="lw-date-picker__chevron"><ChevronIcon /></span>
      </button>
      {typeof document !== 'undefined' && calendar ? createPortal(calendar, document.body) : null}
    </div>
  );
}

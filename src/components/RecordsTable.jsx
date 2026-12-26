import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import FilterModal from './FilterModal';
import './RecordsTable.css';

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 25, 50];

function SortIcon({ direction }) {
  return (
    <span className="rt-sort-icon" aria-hidden="true">
      {direction === 'asc' ? (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 10l4-4 4 4" />
          <path d="M16 14l-4 4-4-4" opacity="0.35" />
        </svg>
      ) : direction === 'desc' ? (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 10l4-4 4 4" opacity="0.35" />
          <path d="M16 14l-4 4-4-4" />
        </svg>
      ) : (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 10l4-4 4 4" />
          <path d="M16 14l-4 4-4-4" />
        </svg>
      )}
    </span>
  );
}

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

export default function RecordsTable({
  columns,
  rows,
  rowKey,
  loading = false,
  searchPlaceholder = 'Search',
  searchAriaLabel = 'Search',
  emptyMessage = 'No records yet',
  emptyContent = null,
  loadingMessage = 'Loading...',
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  defaultPageSize = 10,
  showExport = false,
  exportFilename = 'export.csv',
  onExport,
  exporting = false,
  showFilter = true,
  onFilterClick,
  filterActive = false,
  pageResetKey,
  renderRowActions,
  getRowActions,
  toolbarActions,
  minWidth = 1180,
  defaultSortKey = '',
  defaultSortDir = 'asc',
  columnSettings,
  portalRowActions = false,
  closeRowMenuOnScroll = false,
  rowMenuClassName = '',
  rowMenuHeight = 0,
  expandable = false,
  renderExpandedRow,
  className = '',
}) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState(defaultSortKey);
  const [sortDir, setSortDir] = useState(defaultSortDir);
  const [expandedKeys, setExpandedKeys] = useState({});
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [page, setPage] = useState(1);
  const [visibleKeys, setVisibleKeys] = useState(() => {
    if (!columnSettings) return columns.map((c) => c.key);
    const alwaysVisible = columnSettings.alwaysVisibleKeys || [];
    let saved = columnSettings.defaultVisibleKeys || [];
    try {
      const value = localStorage.getItem(columnSettings.storageKey);
      const parsed = value ? JSON.parse(value) : null;
      if (Array.isArray(parsed)) {
        const selectable = parsed.filter((key) =>
          !alwaysVisible.includes(key) && columns.some((column) => column.key === key)
        );
        if (selectable.length) saved = selectable;
      }
    } catch {
      // Use default column visibility when storage is unavailable.
    }
    return [...new Set([
      ...alwaysVisible,
      ...saved.filter((key) => columns.some((column) => column.key === key)),
    ])];
  });
  const [showColsMenu, setShowColsMenu] = useState(false);
  const [openRowMenu, setOpenRowMenu] = useState(null);
  const [draftVisibleKeys, setDraftVisibleKeys] = useState([]);
  const [rowMenuPosition, setRowMenuPosition] = useState(null);
  const colsMenuRef = useRef(null);
  const rowMenuRef = useRef(null);
  const rowMenuAnchorRef = useRef(null);

  useEffect(() => {
    const onDocDown = (e) => {
      // The "Customize Columns" popup is outside the table header and closes itself.
      if (colsMenuRef.current && !colsMenuRef.current.contains(e.target) && !e.target.closest?.('.rt-columns-modal, .cf-overlay')) setShowColsMenu(false);
      if (rowMenuRef.current && !rowMenuRef.current.contains(e.target)
        && rowMenuAnchorRef.current && !rowMenuAnchorRef.current.contains(e.target)) {
        setOpenRowMenu(null);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenRowMenu(null);
        setShowColsMenu(false);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!closeRowMenuOnScroll || !openRowMenu) return undefined;
    const close = () => setOpenRowMenu(null);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [closeRowMenuOnScroll, openRowMenu]);

  useEffect(() => {
    // Keep visible columns in sync when column definitions change.
    setVisibleKeys((prev) => {
      const valid = prev.filter((k) => columns.some((c) => c.key === k));
      if (columnSettings) {
        return [...new Set([...(columnSettings.alwaysVisibleKeys || []), ...valid])];
      }
      const missing = columns.filter((c) => !valid.includes(c.key)).map((c) => c.key);
      const next = [...valid, ...missing];
      return next.length ? next : columns.map((c) => c.key);
    });
  }, [columns, columnSettings]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      columns.some((col) => {
        const raw = row[col.key];
        const value = typeof col.getSearchValue === 'function' ? col.getSearchValue(row) : raw;
        return col.searchable !== false && String(value ?? '').toLowerCase().includes(q);
      })
    );
  }, [rows, search, columns]);

  const sortedRows = useMemo(() => {
    if (!sortKey) return filteredRows;
    const col = columns.find((c) => c.key === sortKey);
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...filteredRows].sort((a, b) => {
      const av = typeof col?.getSortValue === 'function' ? col.getSortValue(a) : a[sortKey];
      const bv = typeof col?.getSortValue === 'function' ? col.getSortValue(b) : b[sortKey];
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' }) * dir;
    });
  }, [filteredRows, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = sortedRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    setPage(1);
  }, [search, pageSize, pageResetKey]);

  const handleSort = (key) => {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir('asc');
    } else {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    }
  };

  const toggleColumn = (key) => {
    setVisibleKeys((prev) => {
      if (prev.includes(key)) {
        if (prev.length === 1) return prev;
        return prev.filter((k) => k !== key);
      }
      return [...prev, key];
    });
  };

  const optionalColumnKeys = columnSettings
    ? columns.filter((column) => !(columnSettings.alwaysVisibleKeys || []).includes(column.key)).map((column) => column.key)
    : [];

  const openColumnsDialog = () => {
    setDraftVisibleKeys(visibleKeys.filter((key) => !((columnSettings.alwaysVisibleKeys || []).includes(key))));
    setShowColsMenu(true);
  };

  const applyColumnSettings = () => {
    const selected = optionalColumnKeys.filter((key) => draftVisibleKeys.includes(key));
    const nextSelected = selected.length ? selected : optionalColumnKeys.slice(0, 1);
    setVisibleKeys([...(columnSettings.alwaysVisibleKeys || []), ...nextSelected]);
    try {
      localStorage.setItem(columnSettings.storageKey, JSON.stringify(nextSelected));
    } catch (error) {
      console.error('Unable to save table column preferences.', error);
    }
    setShowColsMenu(false);
  };

  const positionRowMenu = (key, button) => {
    if (openRowMenu === key) {
      setOpenRowMenu(null);
      return;
    }
    const rect = button.getBoundingClientRect();
    // With a known menu height, open above the button when there is no room below it.
    const openAbove = rowMenuHeight > 0 && rect.bottom + 6 + rowMenuHeight > window.innerHeight;
    setRowMenuPosition({
      top: openAbove
        ? Math.max(8, rect.top - 6 - rowMenuHeight)
        : Math.max(8, Math.min(rect.bottom + 6, window.innerHeight - 100)),
      left: Math.max(8, rect.right - 156),
    });
    rowMenuAnchorRef.current = button;
    setOpenRowMenu(key);
  };

  const handleExport = () => {
    const visibleCols = columns.filter((c) => visibleKeys.includes(c.key));
    const header = visibleCols.map((c) => `"${c.label.replace(/"/g, '""')}"`).join(',');
    const body = sortedRows
      .map((row) =>
        visibleCols
          .map((c) => {
            const raw = typeof c.getExportValue === 'function' ? c.getExportValue(row) : row[c.key];
            return `"${String(raw ?? '').replace(/"/g, '""')}"`;
          })
          .join(',')
      )
      .join('\n');
    const csv = `${header}\n${body}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = exportFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const visibleColumns = columns.filter((c) => visibleKeys.includes(c.key));
  const pageItems = buildPageItems(safePage, totalPages);
  const showEmpty = !loading && sortedRows.length === 0;
  const getKey = (row, index) => {
    if (typeof rowKey === 'function') return rowKey(row);
    if (typeof rowKey === 'string') return row[rowKey];
    return index;
  };

  const toggleExpanded = (key) => {
    setExpandedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <section className={`rt-card${className ? ` ${className}` : ''}`} aria-label="Records table">
      <div className="rt-toolbar">
        <div className="rt-search">
          <span className="rt-search__icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7" />
              <line x1="20" y1="20" x2="16.65" y2="16.65" />
            </svg>
          </span>
          <input
            type="text"
            className="rt-search__input"
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={searchAriaLabel}
          />
        </div>

        {showFilter && (
          <button type="button" className={`rt-pill-btn${filterActive ? ' rt-pill-btn--active' : ''}`} onClick={onFilterClick}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="4" y1="5" x2="20" y2="5" />
              <line x1="7" y1="12" x2="17" y2="12" />
              <line x1="10" y1="19" x2="14" y2="19" />
            </svg>
            <span>Filter</span>
            {filterActive && <span className="rt-pill-btn__dot" aria-hidden="true" />}
          </button>
        )}

        {showExport && (
          <button
            type="button"
            className="rt-pill-btn"
            onClick={() => (typeof onExport === 'function' ? onExport(sortedRows) : handleExport())}
            disabled={exporting}
            aria-disabled={exporting}
            title="Export"
          >
            {exporting ? (
              <span className="rt-spinner" aria-hidden="true" />
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="12" y1="18" x2="12" y2="12" />
                <polyline points="9 15 12 18 15 15" />
              </svg>
            )}
            <span>{exporting ? 'Exporting...' : 'Export'}</span>
          </button>
        )}

        {toolbarActions}
      </div>

      <div className="rt-table-wrap">
        <table className="rt-table" style={{ minWidth: `${minWidth}px` }}>
          <thead>
            <tr>
              {expandable && <th className="rt-th rt-th--expand" aria-label="Expand" />}
              {visibleColumns.map((col) => {
                const sortable = col.sortable !== false;
                return (
                  <th key={col.key} className="rt-th" style={col.width ? { width: col.width, minWidth: col.width } : undefined} aria-sort={sortable ? (sortKey === col.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none') : undefined}>
                    {sortable ? (
                      <button type="button" className="rt-th__sort" onClick={() => handleSort(col.key)} title={`Sort by ${col.label}`}>
                        <span className="rt-th__label">{col.label}</span>
                        <SortIcon direction={sortKey === col.key ? sortDir : 'none'} />
                      </button>
                    ) : (
                      <span className="rt-th__label" style={{ padding: '0 2px' }}>{col.label}</span>
                    )}
                  </th>
                );
              })}
              <th className="rt-th rt-th--actions">
                <div className="rt-th__actions-inner" ref={colsMenuRef}>
                  <button
                    type="button"
                    className="rt-colvis-btn"
                    aria-label="Show or hide columns"
                    aria-expanded={showColsMenu}
                    onClick={() => columnSettings ? openColumnsDialog() : setShowColsMenu((v) => !v)}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="7" height="16" rx="1" />
                      <rect x="14" y="4" width="7" height="16" rx="1" />
                    </svg>
                  </button>
                  {showColsMenu && !columnSettings && (
                    <div className="rt-colvis-menu" role="menu">
                      {columns.map((col) => (
                        <label key={col.key} className="rt-colvis-menu__item">
                          <input type="checkbox" checked={visibleKeys.includes(col.key)} onChange={() => toggleColumn(col.key)} />
                          <span>{col.label}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr className="rt-row">
                <td className="rt-td rt-td--empty" colSpan={visibleColumns.length + 1 + (expandable ? 1 : 0)}>
                  <span className="rt-empty-text">{loadingMessage}</span>
                </td>
              </tr>
            )}
            {showEmpty && (
              <tr className="rt-row">
                <td className="rt-td rt-td--empty" colSpan={visibleColumns.length + 1 + (expandable ? 1 : 0)}>
                  {emptyContent || <span className="rt-empty-text">{emptyMessage}</span>}
                </td>
              </tr>
            )}
            {!loading &&
              pagedRows.map((row, index) => {
                const key = getKey(row, index);
                const actions = typeof getRowActions === 'function' ? getRowActions(row) : [];
                const isExpanded = !!expandedKeys[key];
                return (
                  <Fragment key={key}>
                  <tr className={`rt-row${isExpanded ? ' rt-row--expanded' : ''}`}>
                    {expandable && (
                      <td className="rt-td rt-td--expand">
                        <button
                          type="button"
                          className={`rt-expand-btn${isExpanded ? ' rt-expand-btn--open' : ''}`}
                          aria-label={isExpanded ? 'Collapse row' : 'Expand row'}
                          aria-expanded={isExpanded}
                          onClick={() => toggleExpanded(key)}
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <polyline points="9 6 15 12 9 18" />
                          </svg>
                        </button>
                      </td>
                    )}
                    {visibleColumns.map((col) => (
                      <td key={col.key} className="rt-td" style={col.width ? { width: col.width, minWidth: col.width } : undefined}>
                        {typeof col.render === 'function' ? (
                          col.render(row)
                        ) : (
                          <span className="rt-cell-text" title={String(row[col.key] ?? '')}>
                            {String(row[col.key] ?? '')}
                          </span>
                        )}
                      </td>
                    ))}
                    <td className="rt-td rt-td--actions">
                      <div className="rt-row-actions" ref={!portalRowActions && openRowMenu === key ? rowMenuRef : null}>
                        <button
                          type="button"
                          className="rt-row-menu-btn"
                          aria-label="Row actions"
                          aria-expanded={openRowMenu === key}
                          onClick={(event) => portalRowActions
                            ? positionRowMenu(key, event.currentTarget)
                            : setOpenRowMenu((prev) => (prev === key ? null : key))}
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <circle cx="5" cy="12" r="1.8" />
                            <circle cx="12" cy="12" r="1.8" />
                            <circle cx="19" cy="12" r="1.8" />
                          </svg>
                        </button>
                        {openRowMenu === key && !portalRowActions && (
                          <div className="rt-row-menu" role="menu">
                            {actions.map((action) => (
                              <button
                                key={action.label}
                                type="button"
                                className={`rt-row-menu__item ${action.danger ? 'rt-row-menu__item--danger' : ''}`}
                                onClick={() => {
                                  setOpenRowMenu(null);
                                  action.onClick(row);
                                }}
                              >
                                {action.icon ? <span className="rt-row-menu__icon" aria-hidden="true">{action.icon}</span> : null}
                                <span>{action.label}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                  {expandable && isExpanded && typeof renderExpandedRow === 'function' && (
                    <tr className="rt-row rt-row--detail">
                      <td className="rt-td rt-td--detail" colSpan={visibleColumns.length + 2}>
                        {renderExpandedRow(row)}
                      </td>
                    </tr>
                  )}
                  </Fragment>
                );
              })}
          </tbody>
        </table>
      </div>

      <div className="rt-mobile-cards" aria-label="Records list">
        {loading && <div className="rt-mobile-empty">{loadingMessage}</div>}
        {showEmpty && <div className="rt-mobile-empty">{emptyContent || <span className="rt-empty-text">{emptyMessage}</span>}</div>}
        {!loading && pagedRows.map((row, index) => {
          const key = getKey(row, index);
          const actions = typeof getRowActions === 'function' ? getRowActions(row) : [];
          const mainCol = visibleColumns[0];
          const statusCol = visibleColumns.find((c) => /status/i.test(c.key) || /status/i.test(c.label));
          const detailCols = visibleColumns.filter((c) => c !== mainCol && c !== statusCol);
          const renderVal = (col) => (typeof col.render === 'function' ? col.render(row) : <span className="rt-cell-text" title={String(row[col.key] ?? '')}>{String(row[col.key] ?? '-')}</span>);
          return (
            <article className="rt-mcard" key={`m-${key}`}>
              <div className="rt-mcard__top">
                <div className="rt-mcard__main">
                  <div className="rt-mcard__title">{mainCol ? renderVal(mainCol) : null}</div>
                  {statusCol ? <div className="rt-mcard__status">{renderVal(statusCol)}</div> : null}
                </div>
                <div className="rt-row-actions" ref={!portalRowActions && openRowMenu === `m-${key}` ? rowMenuRef : null}>
                  <button
                    type="button"
                    className="rt-row-menu-btn"
                    aria-label="Row actions"
                    aria-expanded={openRowMenu === `m-${key}`}
                    onClick={(event) => portalRowActions
                      ? positionRowMenu(`m-${key}`, event.currentTarget)
                      : setOpenRowMenu((prev) => (prev === `m-${key}` ? null : `m-${key}`))}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <circle cx="5" cy="12" r="1.8" />
                      <circle cx="12" cy="12" r="1.8" />
                      <circle cx="19" cy="12" r="1.8" />
                    </svg>
                  </button>
                  {openRowMenu === `m-${key}` && !portalRowActions && (
                    <div className="rt-row-menu" role="menu">
                      {actions.map((action) => (
                        <button
                          key={action.label}
                          type="button"
                          className={`rt-row-menu__item ${action.danger ? 'rt-row-menu__item--danger' : ''}`}
                          onClick={() => {
                            setOpenRowMenu(null);
                            action.onClick(row);
                          }}
                        >
                          {action.icon ? <span className="rt-row-menu__icon" aria-hidden="true">{action.icon}</span> : null}
                          <span>{action.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              {detailCols.length > 0 && (
                <div className="rt-mcard__details">
                  {detailCols.map((col) => (
                    <div className="rt-mcard__field" key={col.key}>
                      <span className="rt-mcard__label">{col.label}</span>
                      <div className="rt-mcard__value">{renderVal(col)}</div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {columnSettings && showColsMenu && (
        <FilterModal
          title={columnSettings.title || 'Customize Columns'}
          subtitle={columnSettings.subtitle || 'Select which columns to display in the table.'}
          onClose={() => setShowColsMenu(false)}
          onReset={() => {
            setDraftVisibleKeys(columnSettings.defaultVisibleKeys || []);
          }}
          onApply={applyColumnSettings}
          width={480}
          bodyMaxHeight={400}
          className="rt-columns-modal"
          footerGap={12}
        >
          <div className="rt-columns-modal__count">
            <span>{draftVisibleKeys.length} of {columnSettings.optionalColumnCount} columns selected</span>
            <button type="button" onClick={() => setDraftVisibleKeys(optionalColumnKeys)}>Select All</button>
          </div>
          <div className="rt-columns-modal__options">
            {columns.filter((column) => !(columnSettings.alwaysVisibleKeys || []).includes(column.key)).map((column) => (
              <label className="rt-columns-modal__option" key={column.key}>
                <span>{column.label}</span>
                <input
                  type="checkbox"
                  checked={draftVisibleKeys.includes(column.key)}
                  disabled={draftVisibleKeys.includes(column.key) && draftVisibleKeys.length === 1}
                  onChange={() => setDraftVisibleKeys((prev) => prev.includes(column.key)
                    ? (prev.length > 1 ? prev.filter((key) => key !== column.key) : prev)
                    : [...prev, column.key])}
                />
              </label>
            ))}
          </div>
          <p className="rt-columns-modal__note">* At least 1 column must be visible</p>
        </FilterModal>
      )}

      {portalRowActions && openRowMenu && rowMenuPosition && createPortal((() => {
        const rowKeyValue = String(openRowMenu).replace(/^m-/, '');
        const activeRow = pagedRows.find((row, index) => String(getKey(row, index)) === rowKeyValue);
        const actions = activeRow && typeof getRowActions === 'function' ? getRowActions(activeRow) : [];
        return (
          <div className={`rt-row-menu rt-row-menu--portal${rowMenuClassName ? ` ${rowMenuClassName}` : ''}`} role="menu" ref={rowMenuRef} style={rowMenuPosition}>
            {actions.map((action) => (
              <button
                key={action.label}
                type="button"
                className={`rt-row-menu__item ${action.danger ? 'rt-row-menu__item--danger' : ''}`}
                role="menuitem"
                onClick={() => {
                  setOpenRowMenu(null);
                  action.onClick(activeRow);
                }}
              >
                {action.icon ? <span className="rt-row-menu__icon" aria-hidden="true">{action.icon}</span> : null}
                <span>{action.label}</span>
              </button>
            ))}
          </div>
        );
      })(), document.body)}

      <div className="rt-footer">
        <div className="rt-footer__left">
          <span className="rt-footer__show-label">Show:</span>
          <select className="rt-footer__select" value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} aria-label="Rows per page">
            {pageSizeOptions.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>

        <div className="rt-pagination" aria-label="Pagination">
          <button type="button" className="rt-page-btn" onClick={() => setPage(1)} disabled={safePage <= 1} aria-label="First page">«</button>
          <button type="button" className="rt-page-btn" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage <= 1} aria-label="Previous page">‹</button>
          {pageItems.map((item, idx) =>
            item === '...' ? (
              <span key={`ellipsis-${idx}`} className="rt-page-ellipsis" aria-hidden="true">…</span>
            ) : (
              <button
                key={item}
                type="button"
                className={`rt-page-btn ${safePage === item ? 'rt-page-btn--active' : ''}`}
                onClick={() => setPage(item)}
                aria-label={`Page ${item}`}
                aria-current={safePage === item ? 'page' : undefined}
              >
                {item}
              </button>
            )
          )}
          <button type="button" className="rt-page-btn" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage >= totalPages} aria-label="Next page">›</button>
          <button type="button" className="rt-page-btn" onClick={() => setPage(totalPages)} disabled={safePage >= totalPages} aria-label="Last page">»</button>
        </div>
      </div>
    </section>
  );
}

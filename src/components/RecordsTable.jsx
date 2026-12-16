import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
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
  const [visibleKeys, setVisibleKeys] = useState(() => columns.map((c) => c.key));
  const [showColsMenu, setShowColsMenu] = useState(false);
  const [openRowMenu, setOpenRowMenu] = useState(null);
  const colsMenuRef = useRef(null);
  const rowMenuRef = useRef(null);

  useEffect(() => {
    const onDocDown = (e) => {
      if (colsMenuRef.current && !colsMenuRef.current.contains(e.target)) setShowColsMenu(false);
      if (rowMenuRef.current && !rowMenuRef.current.contains(e.target)) setOpenRowMenu(null);
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, []);

  useEffect(() => {
    // Keep visible columns in sync when column definitions change.
    setVisibleKeys((prev) => {
      const valid = prev.filter((k) => columns.some((c) => c.key === k));
      const missing = columns.filter((c) => !valid.includes(c.key)).map((c) => c.key);
      const next = [...valid, ...missing];
      return next.length ? next : columns.map((c) => c.key);
    });
  }, [columns]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      columns.some((col) => {
        const raw = row[col.key];
        const value = typeof col.getSearchValue === 'function' ? col.getSearchValue(row) : raw;
        return String(value ?? '').toLowerCase().includes(q);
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
              {visibleColumns.map((col) => (
                <th key={col.key} className="rt-th" style={col.width ? { width: col.width, minWidth: col.width } : undefined} aria-sort={sortKey === col.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                  <button type="button" className="rt-th__sort" onClick={() => handleSort(col.key)} title={`Sort by ${col.label}`}>
                    <span className="rt-th__label">{col.label}</span>
                    <SortIcon direction={sortKey === col.key ? sortDir : 'none'} />
                  </button>
                </th>
              ))}
              <th className="rt-th rt-th--actions">
                <div className="rt-th__actions-inner" ref={colsMenuRef}>
                  <button
                    type="button"
                    className="rt-colvis-btn"
                    aria-label="Show or hide columns"
                    aria-expanded={showColsMenu}
                    onClick={() => setShowColsMenu((v) => !v)}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="7" height="16" rx="1" />
                      <rect x="14" y="4" width="7" height="16" rx="1" />
                    </svg>
                  </button>
                  {showColsMenu && (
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
                  <span className="rt-empty-text">{emptyMessage}</span>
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
                      <div className="rt-row-actions" ref={openRowMenu === key ? rowMenuRef : null}>
                        <button
                          type="button"
                          className="rt-row-menu-btn"
                          aria-label="Row actions"
                          aria-expanded={openRowMenu === key}
                          onClick={() => setOpenRowMenu((prev) => (prev === key ? null : key))}
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <circle cx="5" cy="12" r="1.8" />
                            <circle cx="12" cy="12" r="1.8" />
                            <circle cx="19" cy="12" r="1.8" />
                          </svg>
                        </button>
                        {openRowMenu === key && (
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
                                {action.label}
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

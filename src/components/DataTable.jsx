import { useEffect, useMemo, useState } from 'react'
import './DataTable.css'

function GearIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.04 1.55V21a2 2 0 0 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1.04H3a2 2 0 0 1 0-4h.09A1.7 1.7 0 0 0 4.64 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6 1.7 1.7 0 0 0 10.04 3.05V3a2 2 0 0 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.91-.34l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9a1.7 1.7 0 0 0 1.55 1.04H21a2 2 0 0 1 0 4h-.09A1.7 1.7 0 0 0 19.4 15z" />
    </svg>
  )
}

export default function DataTable({
  columns,
  rows,
  rowKey = 'id',
  loading = false,
  error = '',
  emptyMessage = 'No records found.',
  pageSizeOptions = [10, 25, 50, 100],
  defaultPageSize,
  defaultVisibleKeys,
  storageKey,
  stickyFirst = false,
  stickyLast = false,
  columnSettingsVariant = 'toolbar', // 'toolbar' | 'modal'
  showToolbar = true,
}) {
  const selectableColumns = useMemo(() => columns.filter((c) => c.key !== 'actions' && c.selectable !== false), [columns])
  const pinnedKeys = useMemo(() => columns.filter((c) => c.key === 'actions' || c.selectable === false).map((c) => c.key), [columns])
  const withPinnedKeys = (keys) => Array.from(new Set([...pinnedKeys, ...keys]))

  const loadVisible = () => {
    const allKeys = columns.map((c) => c.key)
    const baseKeys = Array.isArray(defaultVisibleKeys) && defaultVisibleKeys.length ? defaultVisibleKeys.filter((k) => allKeys.includes(k)) : allKeys
    if (!storageKey || typeof window === 'undefined') return withPinnedKeys(baseKeys)
    try {
      const raw = localStorage.getItem(storageKey)
      if (!raw) return withPinnedKeys(baseKeys)
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return allKeys
      const allowed = new Set(selectableColumns.map((c) => c.key))
      const picked = parsed.filter((k) => allowed.has(k))
      if (picked.length === 0) return withPinnedKeys(baseKeys.filter((k) => allowed.has(k)))
      return withPinnedKeys(picked)
    } catch {
      return allKeys
    }
  }

  const [sortKey, setSortKey] = useState('')
  const [sortDir, setSortDir] = useState('asc')
  const [visibleKeys, setVisibleKeys] = useState(loadVisible)
  const [showCols, setShowCols] = useState(false)
  const [draftKeys, setDraftKeys] = useState([])
  const [pageSize, setPageSize] = useState(defaultPageSize || pageSizeOptions[0] || 25)
  const [page, setPage] = useState(1)

  useEffect(() => { setPage(1) }, [rows, pageSize])

  const toggleColumn = (key) => {
    setVisibleKeys((prev) => {
      const isOn = prev.includes(key)
      if (isOn && prev.filter((k) => k !== 'actions').length <= 1) return prev
      return isOn ? prev.filter((k) => k !== key) : [...prev, key]
    })
  }

  const openSettings = () => {
    setDraftKeys(visibleKeys.filter((k) => selectableColumns.some((c) => c.key === k)))
    setShowCols(true)
  }

  const toggleDraft = (key) => {
    setDraftKeys((prev) => {
      const isOn = prev.includes(key)
      if (isOn && prev.length <= 1) return prev
      return isOn ? prev.filter((k) => k !== key) : [...prev, key]
    })
  }

  const allSelectableKeys = selectableColumns.map((c) => c.key)
  const allDraftSelected = allSelectableKeys.length > 0 && allSelectableKeys.every((k) => draftKeys.includes(k))
  const toggleAllDraft = () => {
    if (allDraftSelected) {
      // keep at least 1
      setDraftKeys((prev) => (prev.length > 0 ? [prev[0]] : [allSelectableKeys[0]]))
    } else {
      setDraftKeys(allSelectableKeys)
    }
  }

  const applySettings = () => {
    const next = withPinnedKeys(draftKeys)
    setVisibleKeys(next)
    if (storageKey && typeof window !== 'undefined') {
      try { localStorage.setItem(storageKey, JSON.stringify(draftKeys)) } catch {}
    }
    setShowCols(false)
  }

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows
    const dir = sortDir === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => {
      const av = a[sortKey]
      const bv = b[sortKey]
      if (av == null && bv == null) return 0
      if (av == null) return 1
      if (bv == null) return -1
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir
      return String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' }) * dir
    })
  }, [rows, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const start = (safePage - 1) * pageSize
  const pagedRows = sortedRows.slice(start, start + pageSize)

  const onSort = (key, sortable) => {
    if (!sortable) return
    if (sortKey !== key) { setSortKey(key); setSortDir('asc'); return }
    setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
  }

  const visibleColumns = columns.filter((c) => visibleKeys.includes(c.key))

  const pageNumbers = () => {
    const pages = []
    const max = 5
    let s = Math.max(1, safePage - Math.floor(max / 2))
    let e = Math.min(totalPages, s + max - 1)
    if (e - s + 1 < max) s = Math.max(1, e - max + 1)
    for (let i = s; i <= e; i += 1) pages.push(i)
    return pages
  }

  return (
    <div className="datatable">
      {showToolbar && columnSettingsVariant !== 'modal' && (
        <div className="datatable__toolbar">
          <div className="datatable__toolbar-spacer" />
          <div className="datatable__toolbar-actions">
            <div className="datatable__cols-wrap">
              <button type="button" className="datatable__btn" onClick={() => setShowCols((v) => !v)} aria-expanded={showCols}>
                Columns
              </button>
              {showCols && (
                <div className="datatable__cols-menu" role="menu">
                  {columns.map((col) => (
                    <label key={col.key} className="datatable__cols-item">
                      <input type="checkbox" checked={visibleKeys.includes(col.key)} onChange={() => toggleColumn(col.key)} />
                      <span>{col.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="datatable__scroll">
        <table className={'datatable__table' + (stickyFirst ? ' datatable__table--sticky-first' : '') + (stickyLast ? ' datatable__table--sticky-last' : '')}>
          <thead>
            <tr>
              {visibleColumns.map((col, idx) => {
                const isFirst = stickyFirst && idx === 0
                const isLast = stickyLast && idx === visibleColumns.length - 1
                return (
                  <th key={col.key} className={[col.sortable ? 'datatable__th--sortable' : '', isFirst ? 'datatable__sticky-first' : '', isLast ? 'datatable__sticky-last' : ''].filter(Boolean).join(' ')} onClick={() => onSort(col.key, col.sortable)}>
                    <span className="datatable__th-content">
                      <span>{col.label}</span>
                      {col.sortable && (
                        <span className={'datatable__sort' + (sortKey === col.key ? ' datatable__sort--active' : '')} aria-hidden="true">
                          <svg width="12" height="16" viewBox="0 0 12 16" fill="none"><path d="M6 1L9 5H3L6 1Z" fill={sortKey===col.key && sortDir==='asc' ? 'currentColor' : '#CBD5E1'} /><path d="M6 15L3 11H9L6 15Z" fill={sortKey===col.key && sortDir==='desc' ? 'currentColor' : '#CBD5E1'} /></svg>
                        </span>
                      )}
                      {columnSettingsVariant === 'modal' && isLast && (
                        <button type="button" className="datatable__settings-btn" aria-label="Column settings" onClick={(e) => { e.stopPropagation(); openSettings() }}>
                          <GearIcon />
                        </button>
                      )}
                    </span>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {loading && Array.from({ length: 5 }).map((_, i) => (
              <tr key={'sk-' + i} className="datatable__skeleton-row">
                {visibleColumns.map((col, idx) => (
                  <td key={col.key} className={[stickyFirst && idx===0 ? 'datatable__sticky-first' : '', stickyLast && idx===visibleColumns.length-1 ? 'datatable__sticky-last' : ''].filter(Boolean).join(' ')}><span className="datatable__skeleton" /></td>
                ))}
              </tr>
            ))}
            {!loading && error && (
              <tr><td colSpan={visibleColumns.length || 1} className="datatable__state-cell">{error}</td></tr>
            )}
            {!loading && !error && pagedRows.length === 0 && (
              <tr><td colSpan={visibleColumns.length || 1} className="datatable__state-cell">{emptyMessage}</td></tr>
            )}
            {!loading && !error && pagedRows.map((row) => (
              <tr key={row[rowKey]}>
                {visibleColumns.map((col, idx) => (
                  <td key={col.key} className={[stickyFirst && idx===0 ? 'datatable__sticky-first' : '', stickyLast && idx===visibleColumns.length-1 ? 'datatable__sticky-last' : ''].filter(Boolean).join(' ')}>{col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="datatable__footer">
        <div className="datatable__show">
          <label htmlFor={'dt-page-size-' + (storageKey || 'default')}>Show:</label>
          <select id={'dt-page-size-' + (storageKey || 'default')} value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1) }}>
            {pageSizeOptions.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div className="datatable__pagination">
          <button type="button" className="datatable__page-btn" onClick={() => setPage(1)} disabled={safePage <= 1} aria-label="First page">«</button>
          <button type="button" className="datatable__page-btn" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage <= 1} aria-label="Previous page">‹</button>
          {pageNumbers().map((n) => (
            <button type="button" key={n} className={'datatable__page-btn datatable__page-num' + (n === safePage ? ' datatable__page-num--active' : '')} onClick={() => setPage(n)} aria-current={n === safePage ? 'page' : undefined}>{n}</button>
          ))}
          <button type="button" className="datatable__page-btn" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage >= totalPages} aria-label="Next page">›</button>
          <button type="button" className="datatable__page-btn" onClick={() => setPage(totalPages)} disabled={safePage >= totalPages} aria-label="Last page">»</button>
        </div>
      </div>

      {columnSettingsVariant === 'modal' && showCols && (
        <div className="dt-colmodal-overlay" role="dialog" aria-modal="true" aria-label="Column settings" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowCols(false) }}>
          <div className="dt-colmodal">
            <div className="dt-colmodal__header">
              <div>
                <h3 className="dt-colmodal__title">Column Settings</h3>
                <p className="dt-colmodal__sub">Select which columns to display in the table.</p>
              </div>
              <button type="button" className="dt-colmodal__close" aria-label="Close" onClick={() => setShowCols(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <div className="dt-colmodal__body">
              <div className="dt-colmodal__meta">
                <span>{draftKeys.length} of {selectableColumns.length} columns selected</span>
                <button type="button" className="dt-colmodal__selectall" onClick={toggleAllDraft}>{allDraftSelected ? 'Clear All' : 'Select All'}</button>
              </div>
              <div className="dt-colmodal__list">
                {selectableColumns.map((col) => (
                  <label key={col.key} className="dt-colmodal__item">
                    <input type="checkbox" checked={draftKeys.includes(col.key)} onChange={() => toggleDraft(col.key)} />
                    <span>{col.label}</span>
                  </label>
                ))}
              </div>
              <p className="dt-colmodal__note">* At least 1 column must be visible</p>
            </div>
            <div className="dt-colmodal__footer">
              <button type="button" className="dt-colmodal__btn dt-colmodal__btn--outline" onClick={() => setShowCols(false)}>Cancel</button>
              <button type="button" className="dt-colmodal__btn dt-colmodal__btn--solid" onClick={applySettings}>Apply</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

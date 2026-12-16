import { useMemo, useState } from 'react'
import './DataTable.css'

export default function DataTable({
  columns,
  rows,
  rowKey = 'id',
  loading = false,
  error = '',
  emptyMessage = 'No records found.',
  pageSizeOptions = [25, 50, 100],
}) {
  const [sortKey, setSortKey] = useState('')
  const [sortDir, setSortDir] = useState('asc')
  const [visibleKeys, setVisibleKeys] = useState(() => columns.map((c) => c.key))
  const [showCols, setShowCols] = useState(false)
  const [pageSize, setPageSize] = useState(pageSizeOptions[0] || 25)
  const [page, setPage] = useState(1)

  const toggleColumn = (key) => {
    setVisibleKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
  }

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows
    const col = columns.find((c) => c.key === sortKey)
    const dir = sortDir === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => {
      const av = a[sortKey]
      const bv = b[sortKey]
      if (av == null && bv == null) return 0
      if (av == null) return 1
      if (bv == null) return -1
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir
      return String(av).localeCompare(String(bv)) * dir
    })
  }, [rows, sortKey, sortDir, columns])

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const start = (safePage - 1) * pageSize
  const pagedRows = sortedRows.slice(start, start + pageSize)

  const onSort = (key, sortable) => {
    if (!sortable) return
    if (sortKey !== key) {
      setSortKey(key)
      setSortDir('asc')
      return
    }
    setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
  }

  const visibleColumns = columns.filter((c) => visibleKeys.includes(c.key))

  return (
    <div className="datatable">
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
                    <input
                      type="checkbox"
                      checked={visibleKeys.includes(col.key)}
                      onChange={() => toggleColumn(col.key)}
                    />
                    <span>{col.label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="datatable__scroll">
        <table className="datatable__table">
          <thead>
            <tr>
              {visibleColumns.map((col) => (
                <th key={col.key} className={col.sortable ? 'datatable__th--sortable' : ''} onClick={() => onSort(col.key, col.sortable)}>
                  <span className="datatable__th-content">
                    {col.label}
                    {col.sortable && sortKey === col.key && <span aria-hidden="true">{sortDir === 'asc' ? ' ↑' : ' ↓'}</span>}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={`sk-${i}`} className="datatable__skeleton-row">
                  {visibleColumns.map((col) => (
                    <td key={col.key}><span className="datatable__skeleton" /></td>
                  ))}
                </tr>
              ))
            )}
            {!loading && error && (
              <tr>
                <td colSpan={visibleColumns.length || 1} className="datatable__state-cell">{error}</td>
              </tr>
            )}
            {!loading && !error && pagedRows.length === 0 && (
              <tr>
                <td colSpan={visibleColumns.length || 1} className="datatable__state-cell">{emptyMessage}</td>
              </tr>
            )}
            {!loading && !error && pagedRows.map((row) => (
              <tr key={row[rowKey]}>
                {visibleColumns.map((col) => (
                  <td key={col.key}>{col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="datatable__footer">
        <div className="datatable__show">
          <label htmlFor="dt-page-size">Show</label>
          <select
            id="dt-page-size"
            value={pageSize}
            onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1) }}
          >
            {pageSizeOptions.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div className="datatable__pagination">
          <button type="button" className="datatable__page-btn" onClick={() => setPage(1)} disabled={safePage <= 1} aria-label="First page">«</button>
          <button type="button" className="datatable__page-btn" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage <= 1} aria-label="Previous page">‹</button>
          <span className="datatable__page-info">Page {safePage} of {totalPages}</span>
          <button type="button" className="datatable__page-btn" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage >= totalPages} aria-label="Next page">›</button>
          <button type="button" className="datatable__page-btn" onClick={() => setPage(totalPages)} disabled={safePage >= totalPages} aria-label="Last page">»</button>
        </div>
      </div>
    </div>
  )
}

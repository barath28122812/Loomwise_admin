import { useEffect, useMemo, useState } from 'react'
import DataTable from '../components/DataTable'
import './Contacts.css'

const EMPTY_FILTERS = {
  status: '',
  onboardType: '',
  contactType: '',
  parentCompany: '',
  requestedOnFrom: '',
  requestedOnTo: '',
  onboardedOnFrom: '',
  onboardedOnTo: '',
}

function parseDateValue(value) {
  if (!value) return null
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  d.setHours(0, 0, 0, 0)
  return d
}

function inDateRange(value, from, to) {
  const d = parseDateValue(value)
  if (!d) return false
  if (from) {
    const f = parseDateValue(from)
    if (f && d < f) return false
  }
  if (to) {
    const t = parseDateValue(to)
    if (t && d > t) return false
  }
  return true
}

function hasDateFilter(from, to) {
  return Boolean(from || to)
}

function countActiveFilters(filters) {
  return Object.values(filters).filter((v) => String(v || '').trim() !== '').length
}

export default function Contacts({ contacts = [], onNewDistributor }) {
  const [search, setSearch] = useState('')
  const [view, setView] = useState('all')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showFilter, setShowFilter] = useState(false)
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS)
  const [draftFilters, setDraftFilters] = useState(EMPTY_FILTERS)
  const [dateErrors, setDateErrors] = useState({})
  const [tableKey, setTableKey] = useState(0)

  const parentCompanies = useMemo(() => {
    const set = new Set()
    contacts.forEach((c) => {
      const name = c.parentCompany || c.parentCompanyName || c.legalName || ''
      if (String(name).trim()) set.add(String(name).trim())
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [contacts])

  const activeFilterCount = useMemo(() => countActiveFilters(appliedFilters), [appliedFilters])

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    let list = contacts

    if (q) {
      list = list.filter((r) =>
        [r.id, r.onboardType, r.contactType, r.legalName, r.email].some((v) => String(v || '').toLowerCase().includes(q))
      )
    }

    if (appliedFilters.status) {
      list = list.filter((r) => String(r.status || r.contactStatus || '').toLowerCase() === appliedFilters.status.toLowerCase())
    }
    if (appliedFilters.onboardType) {
      list = list.filter((r) => String(r.onboardType || '').toLowerCase() === appliedFilters.onboardType.toLowerCase())
    }
    if (appliedFilters.contactType) {
      list = list.filter((r) => String(r.contactType || '').toLowerCase() === appliedFilters.contactType.toLowerCase())
    }
    if (appliedFilters.parentCompany) {
      list = list.filter((r) => {
        const name = r.parentCompany || r.parentCompanyName || r.legalName || ''
        return String(name).toLowerCase() === appliedFilters.parentCompany.toLowerCase()
      })
    }
    if (hasDateFilter(appliedFilters.requestedOnFrom, appliedFilters.requestedOnTo)) {
      list = list.filter((r) => inDateRange(r.requestedOn || r.createdAt || r.createdOn || '', appliedFilters.requestedOnFrom, appliedFilters.requestedOnTo))
    }
    if (hasDateFilter(appliedFilters.onboardedOnFrom, appliedFilters.onboardedOnTo)) {
      list = list.filter((r) => inDateRange(r.onboardedOn || '', appliedFilters.onboardedOnFrom, appliedFilters.onboardedOnTo))
    }

    return list
  }, [search, contacts, appliedFilters])

  useEffect(() => {
    if (!showFilter) return
    const onKey = (e) => { if (e.key === 'Escape') setShowFilter(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showFilter])

  const openFilter = () => {
    setDraftFilters(appliedFilters)
    setDateErrors({})
    setShowFilter(true)
  }

  const closeFilter = () => {
    setShowFilter(false)
    setDateErrors({})
  }

  const setDraft = (key, value) => {
    setDraftFilters((prev) => ({ ...prev, [key]: value }))
    setDateErrors((prev) => {
      const next = { ...prev }
      if (key.startsWith('requestedOn')) { delete next.requestedOnTo; }
      if (key.startsWith('onboardedOn')) { delete next.onboardedOnTo; }
      return next
    })
  }

  const validateDates = (filters) => {
    const errs = {}
    if (filters.requestedOnFrom && filters.requestedOnTo && parseDateValue(filters.requestedOnTo) < parseDateValue(filters.requestedOnFrom)) {
      errs.requestedOnTo = 'To date cannot be before From date'
    }
    if (filters.onboardedOnFrom && filters.onboardedOnTo && parseDateValue(filters.onboardedOnTo) < parseDateValue(filters.onboardedOnFrom)) {
      errs.onboardedOnTo = 'To date cannot be before From date'
    }
    return errs
  }

  const applyFilters = () => {
    const errs = validateDates(draftFilters)
    setDateErrors(errs)
    if (Object.keys(errs).length > 0) return
    setAppliedFilters(draftFilters)
    setTableKey((k) => k + 1)
    setShowFilter(false)
  }

  const resetFilters = () => {
    setDraftFilters(EMPTY_FILTERS)
    setAppliedFilters(EMPTY_FILTERS)
    setDateErrors({})
    setTableKey((k) => k + 1)
    setShowFilter(false)
  }

  const columns = [
    { key: 'id', label: 'Contact Id  .', sortable: true },
    { key: 'onboardType', label: 'Onboard Type  .', sortable: true },
    { key: 'contactType', label: 'Contact Type  .', sortable: true },
    { key: 'legalName', label: 'Legal Name  .', sortable: true },
    { key: 'email', label: 'Email  .', sortable: true },
    {
      key: 'actions',
      label: '',
      sortable: false,
      render: () => (
        <button className="contacts__row-action" type="button" aria-label="Open actions menu">...</button>
      ),
    },
  ]

  const refresh = () => {
    setError('')
    setLoading(true)
    window.setTimeout(() => setLoading(false), 400)
  }

  return (
    <div className="contacts-page">
      <section className="contacts-header-card">
        <div className="contacts-header-card__left">
          <h1 className="contacts-header-card__title">Contacts</h1>
          <span className="contacts-header-card__badge">{rows.length} Records</span>
          <select className="contacts__view-select" value={view} onChange={(e) => setView(e.target.value)} aria-label="Contacts view">
            <option value="all">All Contacts</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <div className="contacts-header-card__right">
          <button className="contacts__icon-btn" type="button" onClick={refresh} aria-label="Refresh contacts">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10"/><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14"/></svg>
          </button>
          <button className="contacts__primary-btn" type="button" onClick={onNewDistributor}>+ New Distributor</button>
        </div>
      </section>

      <section className="contacts-card" aria-label="Contacts table section">
        <div className="contacts-card__filters">
          <div className="contacts-search-wrap">
            <span className="contacts-search-wrap__icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            </span>
            <input className="contacts-card__search" type="text" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search contacts" />
          </div>
          <button className={`contacts-card__filter-btn${activeFilterCount > 0 ? ' contacts-card__filter-btn--active' : ''}`} type="button" onClick={openFilter} aria-label="Open filters">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
            <span>Filter</span>
            {activeFilterCount > 0 && <span className="contacts-filter-badge">{activeFilterCount}</span>}
          </button>
        </div>

        {rows.length === 0 && !loading && !error ? (
          <div className="contacts-empty">
            <p className="contacts-empty__text">No contacts yet</p>
            <button className="contacts__primary-btn" type="button" onClick={onNewDistributor}>+ New Distributor</button>
          </div>
        ) : (
          <DataTable
            key={tableKey}
            columns={columns}
            rows={rows}
            rowKey="id"
            loading={loading}
            error={error}
            emptyMessage="No contacts found."
          />
        )}
      </section>

      {showFilter && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Filter" onMouseDown={(e) => { if (e.target === e.currentTarget) closeFilter() }}>
          <div className="cf-modal">
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={closeFilter}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>

            <div className="cf-modal__body">
              <div className="cf-grid">
                <div className="cf-field">
                  <label className="cf-label" htmlFor="cf-status">Status</label>
                  <div className="cf-select-wrap">
                    <select id="cf-status" className="cf-input cf-select" value={draftFilters.status} onChange={(e) => setDraft('status', e.target.value)}>
                      <option value="">Select Status</option>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                      <option value="Pending">Pending</option>
                    </select>
                    <span className="cf-select-chevron" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg></span>
                  </div>
                </div>

                <div className="cf-field">
                  <label className="cf-label" htmlFor="cf-onboardType">Onboard Type</label>
                  <div className="cf-select-wrap">
                    <select id="cf-onboardType" className="cf-input cf-select" value={draftFilters.onboardType} onChange={(e) => setDraft('onboardType', e.target.value)}>
                      <option value="">Select Onboard Type</option>
                      <option value="By Company">By Company</option>
                      <option value="By Distributor">By Distributor</option>
                      <option value="Self Onboard">Self Onboard</option>
                    </select>
                    <span className="cf-select-chevron" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg></span>
                  </div>
                </div>

                <div className="cf-field">
                  <label className="cf-label" htmlFor="cf-contactType">Contact Type</label>
                  <div className="cf-select-wrap">
                    <select id="cf-contactType" className="cf-input cf-select" value={draftFilters.contactType} onChange={(e) => setDraft('contactType', e.target.value)}>
                      <option value="">Select Contact Type</option>
                      <option value="Distributor">Distributor</option>
                      <option value="Wholesaler">Wholesaler</option>
                      <option value="Retailer">Retailer</option>
                      <option value="Agent">Agent</option>
                    </select>
                    <span className="cf-select-chevron" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg></span>
                  </div>
                </div>

                <div className="cf-field">
                  <label className="cf-label" htmlFor="cf-parentCompany">Parent Company</label>
                  <div className="cf-select-wrap">
                    <select id="cf-parentCompany" className="cf-input cf-select" value={draftFilters.parentCompany} onChange={(e) => setDraft('parentCompany', e.target.value)}>
                      <option value="">Select Parent Company</option>
                      {parentCompanies.map((name) => <option key={name} value={name}>{name}</option>)}
                    </select>
                    <span className="cf-select-chevron" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg></span>
                  </div>
                </div>

                <div className="cf-field">
                  <label className="cf-label" htmlFor="cf-requestedFrom">Requested on - From</label>
                  <div className="cf-date-wrap">
                    <span className="cf-date-icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
                    </span>
                    <input id="cf-requestedFrom" type="date" className={`cf-input cf-input--date${!draftFilters.requestedOnFrom ? ' cf-input--empty-date' : ''}`} value={draftFilters.requestedOnFrom} onChange={(e) => setDraft('requestedOnFrom', e.target.value)} placeholder="Select date" />
                    {!draftFilters.requestedOnFrom && <span className="cf-date-placeholder">Select date</span>}
                  </div>
                </div>

                <div className="cf-field">
                  <label className="cf-label" htmlFor="cf-requestedTo">Requested on - To</label>
                  <div className="cf-date-wrap">
                    <span className="cf-date-icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
                    </span>
                    <input id="cf-requestedTo" type="date" className={`cf-input cf-input--date${!draftFilters.requestedOnTo ? ' cf-input--empty-date' : ''}`} min={draftFilters.requestedOnFrom || undefined} value={draftFilters.requestedOnTo} onChange={(e) => setDraft('requestedOnTo', e.target.value)} placeholder="Select date" />
                    {!draftFilters.requestedOnTo && <span className="cf-date-placeholder">Select date</span>}
                  </div>
                  {dateErrors.requestedOnTo && <span className="cf-error">{dateErrors.requestedOnTo}</span>}
                </div>

                <div className="cf-field">
                  <label className="cf-label" htmlFor="cf-onboardedFrom">Onboarded on - From</label>
                  <div className="cf-date-wrap">
                    <span className="cf-date-icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
                    </span>
                    <input id="cf-onboardedFrom" type="date" className={`cf-input cf-input--date${!draftFilters.onboardedOnFrom ? ' cf-input--empty-date' : ''}`} value={draftFilters.onboardedOnFrom} onChange={(e) => setDraft('onboardedOnFrom', e.target.value)} placeholder="Select date" />
                    {!draftFilters.onboardedOnFrom && <span className="cf-date-placeholder">Select date</span>}
                  </div>
                </div>

                <div className="cf-field">
                  <label className="cf-label" htmlFor="cf-onboardedTo">Onboarded on - To</label>
                  <div className="cf-date-wrap">
                    <span className="cf-date-icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
                    </span>
                    <input id="cf-onboardedTo" type="date" className={`cf-input cf-input--date${!draftFilters.onboardedOnTo ? ' cf-input--empty-date' : ''}`} min={draftFilters.onboardedOnFrom || undefined} value={draftFilters.onboardedOnTo} onChange={(e) => setDraft('onboardedOnTo', e.target.value)} placeholder="Select date" />
                    {!draftFilters.onboardedOnTo && <span className="cf-date-placeholder">Select date</span>}
                  </div>
                  {dateErrors.onboardedOnTo && <span className="cf-error">{dateErrors.onboardedOnTo}</span>}
                </div>
              </div>
            </div>

            <div className="cf-modal__footer">
              <button type="button" className="cf-btn cf-btn--outline" onClick={resetFilters}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid" onClick={applyFilters}>Apply</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

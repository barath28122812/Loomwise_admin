import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import DataTable from '../components/DataTable'
import MultiSelectDropdown from '../components/MultiSelectDropdown'
import Dropdown from '../components/Dropdown'
import './Contacts.css'

const STATUS_OPTIONS = [
  'Active', 'Inactive', 'Pending Review', 'Info Required', 'Draft', 'Created',
  'Onboarded', 'Pending Onboard', 'Pending Re-review', 'Under Distributor Review',
]

const ONBOARD_TYPE_OPTIONS_RAW = [
  'Wyoming Harmon', 'Jackson Avery', 'Branday', 'Amanda Fischer', 'Stall', 'Test', 'aaludra',
  'SP', 'Crocodile', 'olipii', 'Garments', 'VendorDemo', 'Tiruppur exporter', 'Crocodile', 'LP',
  'HarikrishnanLLC', 'New Vendor', 'Praveen & co', 'Geiger- vendor discussions',
  'Spider Enterprise Private Limited', 'Justice League Enterprise private limited',
  'Rocky Apparels Private Limited', 'Paperkraft Limited', 'XORO', 'Taxaba', 'Binofip',
  'LuxeFabric Apparel Industries Inc.', 'TitanThread Apparel Co.',
  'VertexWear Apparel Manufacturing Inc.', 'IronStitch Apparel Industries LLC',
  'SkyThread Apparel Solutions Inc.', 'BluePeak Textile Manufacturing LLC',
  'RedStone Apparel Manufacturing Inc.', 'PeakLine Garment Manufacturing LLC',
  'EverFit Apparel Manufacturing Corp.', 'UrbanWeave Clothing Manufacturing LLC',
  'Tech Innovators Ltd', 'Global Manufacturing Solutions LLCs', 'Legal Business name',
  'Golden Loom Apparel Co.', 'Golden Loom Apparel Co.', 'SilverThread Garments LLC',
  'Atlantic Stitch Apparel Inc.', 'Atlantic Stitch Apparel Inc.', 'Edit Submits', 'Create flow',
  'Onboarding Flow', 'Created CS', 'Direct Approve', 'Onboarding Link', 'Summit Group',
  'American Business for Solutions.',
]
const ONBOARD_TYPE_OPTIONS = ONBOARD_TYPE_OPTIONS_RAW.filter((v, i, arr) => arr.indexOf(v) === i)

const EMPTY_FILTERS = {
  status: [], onboardType: [], contactType: '', parentCompany: '',
  requestedOnFrom: '', requestedOnTo: '', onboardedOnFrom: '', onboardedOnTo: '',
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
  if (from) { const f = parseDateValue(from); if (f && d < f) return false }
  if (to) { const t = parseDateValue(to); if (t && d > t) return false }
  return true
}
function hasDateFilter(from, to) { return Boolean(from || to) }
function countActiveFilters(f) {
  let n = 0
  if (Array.isArray(f.status) && f.status.length) n += 1
  if (Array.isArray(f.onboardType) && f.onboardType.length) n += 1
  ;['contactType','parentCompany','requestedOnFrom','requestedOnTo','onboardedOnFrom','onboardedOnTo'].forEach((k) => { if (String(f[k]||'').trim() !== '') n += 1 })
  return n
}

export default function Contacts({ contacts = [], onNewDistributor, onViewContact }) {
  const [search, setSearch] = useState('')
  const [view, setView] = useState('all')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showFilter, setShowFilter] = useState(false)
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS)
  const [draftFilters, setDraftFilters] = useState(EMPTY_FILTERS)
  const [dateErrors, setDateErrors] = useState({})
  const [tableKey, setTableKey] = useState(0)
  const [actionMenu, setActionMenu] = useState(null)

  useEffect(() => {
    const close = (event) => {
      if (event.target instanceof Element && event.target.closest('.contacts__action-wrap, .contacts__action-menu')) return
      setActionMenu(null)
    }
    const onKey = (event) => {
      if (event.key === 'Escape') setActionMenu(null)
    }
    document.addEventListener('pointerdown', close)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', close)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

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

    if (view === 'distributors') list = list.filter((r) => String(r.contactType||'').toLowerCase() === 'distributor')
    if (view === 'parent') list = list.filter((r) => Boolean(r.parentCompany || r.parentCompanyName))

    if (q) {
      list = list.filter((r) => [r.id, r.legalName, r.email].some((v) => String(v||'').toLowerCase().includes(q)))
    }
    if (Array.isArray(appliedFilters.status) && appliedFilters.status.length) {
      const set = new Set(appliedFilters.status.map((s) => s.toLowerCase()))
      list = list.filter((r) => set.has(String(r.status||r.contactStatus||'').toLowerCase()))
    }
    if (Array.isArray(appliedFilters.onboardType) && appliedFilters.onboardType.length) {
      const set = new Set(appliedFilters.onboardType.map((s) => s.toLowerCase()))
      list = list.filter((r) => set.has(String(r.onboardType||'').toLowerCase()))
    }
    if (appliedFilters.contactType) list = list.filter((r) => String(r.contactType||'').toLowerCase() === appliedFilters.contactType.toLowerCase())
    if (appliedFilters.parentCompany) list = list.filter((r) => {
      const name = r.parentCompany || r.parentCompanyName || r.legalName || ''
      return String(name).toLowerCase() === appliedFilters.parentCompany.toLowerCase()
    })
    if (hasDateFilter(appliedFilters.requestedOnFrom, appliedFilters.requestedOnTo)) {
      list = list.filter((r) => inDateRange(r.requestedOn||r.createdAt||r.createdOn||'', appliedFilters.requestedOnFrom, appliedFilters.requestedOnTo))
    }
    if (hasDateFilter(appliedFilters.onboardedOnFrom, appliedFilters.onboardedOnTo)) {
      list = list.filter((r) => inDateRange(r.onboardedOn||'', appliedFilters.onboardedOnFrom, appliedFilters.onboardedOnTo))
    }
    return list
  }, [search, view, contacts, appliedFilters])

  useEffect(() => {
    if (!showFilter) return
    const onKey = (e) => { if (e.key === 'Escape') setShowFilter(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showFilter])

  const openFilter = () => {
    setDraftFilters({ ...appliedFilters, status: [...(appliedFilters.status||[])], onboardType: [...(appliedFilters.onboardType||[])] })
    setDateErrors({})
    setShowFilter(true)
  }
  const closeFilter = () => { setShowFilter(false); setDateErrors({}) }
  const setDraft = (key, value) => {
    setDraftFilters((prev) => ({ ...prev, [key]: value }))
    setDateErrors((prev) => {
      const next = { ...prev }
      if (key.startsWith('requestedOn')) delete next.requestedOnTo
      if (key.startsWith('onboardedOn')) delete next.onboardedOnTo
      return next
    })
  }
  const validateDates = (f) => {
    const errs = {}
    if (f.requestedOnFrom && f.requestedOnTo && parseDateValue(f.requestedOnTo) < parseDateValue(f.requestedOnFrom)) errs.requestedOnTo = 'To date cannot be before From date'
    if (f.onboardedOnFrom && f.onboardedOnTo && parseDateValue(f.onboardedOnTo) < parseDateValue(f.onboardedOnFrom)) errs.onboardedOnTo = 'To date cannot be before From date'
    return errs
  }
  const applyFilters = () => {
    const errs = validateDates(draftFilters)
    setDateErrors(errs)
    if (Object.keys(errs).length) return
    setAppliedFilters({ ...draftFilters, status: [...(draftFilters.status||[])], onboardType: [...(draftFilters.onboardType||[])] })
    setTableKey((k) => k + 1)
    setShowFilter(false)
  }
  const resetFilters = () => {
    const empty = { ...EMPTY_FILTERS, status: [], onboardType: [] }
    setDraftFilters(empty); setAppliedFilters(empty); setDateErrors({}); setTableKey((k)=>k+1); setShowFilter(false)
  }

  const columns = [
    { key: 'id', label: 'Contact Id', sortable: true, selectable: false },
    { key: 'onboardType', label: 'Onboard Type', sortable: true },
    { key: 'contactType', label: 'Contact Type', sortable: true },
    { key: 'legalName', label: 'Legal Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'onboardedOn', label: 'Onboarded On', sortable: true, render: (v) => v ? String(v).slice(0,10) : '' },
    { key: 'createdBy', label: 'Created By', sortable: true },
    { key: 'updatedBy', label: 'Updated By', sortable: true },
    { key: 'status', label: 'Status', sortable: true },
    {
      key: 'actions', label: '', sortable: false,
      render: (_, row) => (
        <div className="contacts__action-wrap">
          <button
            type="button"
            className={'contacts__row-action' + (actionMenu?.id === row.id ? ' contacts__row-action--open' : '')}
            aria-label="Row actions"
            aria-haspopup="menu"
            aria-expanded={actionMenu?.id === row.id}
            onClick={(e) => {
              e.stopPropagation()
              const rect = e.currentTarget.getBoundingClientRect()
              setActionMenu((prev) => (
                prev?.id === row.id
                  ? null
                  : { id: row.id, top: rect.bottom + 6, left: rect.right }
              ))
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx="12" cy="5" r="1.6" />
              <circle cx="12" cy="12" r="1.6" />
              <circle cx="12" cy="19" r="1.6" />
            </svg>
          </button>
        </div>
      ),
    },
  ]

  const viewOptions = [
    { value: 'all', label: 'All Contacts' },
    { value: 'distributors', label: 'Distributors' },
    { value: 'parent', label: 'Parent Company' },
  ]
  const statusOptions = STATUS_OPTIONS.map((s) => ({ value: s, label: s }))
  const onboardTypeOptions = ONBOARD_TYPE_OPTIONS.map((s) => ({ value: s, label: s }))

  const refresh = () => { setError(''); setLoading(true); window.setTimeout(() => setLoading(false), 400) }

  return (
    <div className="contacts-page">
      <section className="contacts-header-card">
        <div className="contacts-header-card__left">
          <h1 className="contacts-header-card__title">Contacts</h1>
          <span className="contacts-header-card__badge">{rows.length} Records</span>
          <div className="contacts__view-dropdown">
            <Dropdown id="contacts-view" label="Contacts view" value={view} options={viewOptions} onChange={setView} placeholder="All Contacts" />
          </div>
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
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            </span>
            <input className="contacts-card__search" type="text" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search contacts" />
          </div>
          <button className={'contacts-card__filter-btn' + (activeFilterCount > 0 ? ' contacts-card__filter-btn--active' : '')} type="button" onClick={openFilter} aria-label="Open filters">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="16" y2="12" />
              <line x1="4" y1="17" x2="12" y2="17" />
            </svg>
            <span>Filter</span>
            {activeFilterCount > 0 && <span className="contacts-filter-badge">{activeFilterCount}</span>}
          </button>
        </div>

        <DataTable
          key={tableKey}
          columns={columns}
          rows={rows}
          rowKey="id"
          loading={loading}
          error={error}
          emptyMessage="No contacts found."
          pageSizeOptions={[10,25,50,100]}
          defaultPageSize={100}
          defaultVisibleKeys={['id','onboardType','contactType','legalName','email','actions']}
          storageKey="loomwise-contacts-columns"
          stickyFirst
          stickyLast
          columnSettingsVariant="modal"
          showToolbar={false}
        />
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
                  <label className="cf-label">Status</label>
                  <MultiSelectDropdown id="cf-status" label="Status" options={statusOptions} value={draftFilters.status} placeholder="Select Status" onChange={(v)=>setDraft('status',v)} searchPlaceholder="Search..." />
                </div>
                <div className="cf-field">
                  <label className="cf-label">Onboard Type</label>
                  <MultiSelectDropdown id="cf-onboardType" label="Onboard Type" options={onboardTypeOptions} value={draftFilters.onboardType} placeholder="Select Onboard Type" onChange={(v)=>setDraft('onboardType',v)} searchPlaceholder="Search..." />
                </div>
                <div className="cf-field">
                  <label className="cf-label" htmlFor="cf-contactType">Contact Type</label>
                  <div className="cf-select-wrap"><select id="cf-contactType" className="cf-input cf-select" value={draftFilters.contactType} onChange={(e)=>setDraft('contactType',e.target.value)}><option value="">Select Contact Type</option><option value="Distributor">Distributor</option><option value="Wholesaler">Wholesaler</option><option value="Retailer">Retailer</option><option value="Agent">Agent</option></select><span className="cf-select-chevron" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg></span></div>
                </div>
                <div className="cf-field">
                  <label className="cf-label" htmlFor="cf-parentCompany">Parent Company</label>
                  <div className="cf-select-wrap"><select id="cf-parentCompany" className="cf-input cf-select" value={draftFilters.parentCompany} onChange={(e)=>setDraft('parentCompany',e.target.value)}><option value="">Select Parent Company</option>{parentCompanies.map((n)=><option key={n} value={n}>{n}</option>)}</select><span className="cf-select-chevron" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg></span></div>
                </div>
                {[
                  ['requestedOnFrom','Requested on - From'],['requestedOnTo','Requested on - To'],
                  ['onboardedOnFrom','Onboarded on - From'],['onboardedOnTo','Onboarded on - To'],
                ].map(([key,label]) => (
                  <div className="cf-field" key={key}>
                    <label className="cf-label" htmlFor={'cf-' + key}>{label}</label>
                    <div className="cf-date-wrap">
                      <span className="cf-date-icon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg></span>
                      <input id={'cf-' + key} type="date" className={'cf-input cf-input--date' + (!draftFilters[key] ? ' cf-input--empty-date' : '')} value={draftFilters[key]} onChange={(e)=>setDraft(key,e.target.value)} />
                      {!draftFilters[key] && <span className="cf-date-placeholder">Select date</span>}
                    </div>
                    {dateErrors[key] && <span className="cf-error">{dateErrors[key]}</span>}
                  </div>
                ))}
              </div>
            </div>
            <div className="cf-modal__footer">
              <button type="button" className="cf-btn cf-btn--outline" onClick={resetFilters}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid" onClick={applyFilters}>Apply</button>
            </div>
          </div>
        </div>
      )}

      {actionMenu && typeof document !== 'undefined' && createPortal(
        <div
          className="contacts__action-menu"
          role="menu"
          style={{ top: actionMenu.top, left: actionMenu.left }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const id = actionMenu.id
              setActionMenu(null)
              if (onViewContact) onViewContact(id)
              else window.location.assign('/contacts/view?id=' + encodeURIComponent(id))
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12C4 7 8 5 12 5s8 2 10 7c-2 5-6 7-10 7S4 17 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <span>View</span>
          </button>
        </div>,
        document.body,
      )}
    </div>
  )
}

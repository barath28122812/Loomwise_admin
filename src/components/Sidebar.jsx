import { useEffect, useRef, useState } from 'react'
import './Sidebar.css'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'grid' },
  { id: 'contacts', label: 'Contacts', icon: 'users' },
  { id: 'leads', label: 'Leads', icon: 'target' },
  { id: 'vendors', label: 'Vendors', icon: 'truck' },
  {
    id: 'design',
    label: 'Design',
    icon: 'pen',
    children: [
      { id: 'design-request', label: 'Design Request' },
      { id: 'design-repository', label: 'Design Repository' },
      { id: 'design-trending', label: 'Trending Designs' },
      { id: 'design-concept-template', label: 'Design Concept Template' },
    ],
  },
  { id: 'sales', label: 'Sales', icon: 'tag', children: [
    { id: 'sales-estimate-quote', label: 'Estimate Quote' },
    { id: 'sales-quote', label: 'Quote' },
    { id: 'sales-order', label: 'Order' },
    { id: 'sales-invoice', label: 'Invoice' },
  ] },
  { id: 'purchase', label: 'Purchase', icon: 'bag', children: [
    { id: 'purchase-commercial-invoice', label: 'Commercial Invoice' },
    { id: 'purchase-orders', label: 'Orders' },
    { id: 'purchase-payment', label: 'Payment' },
    { id: 'purchase-production-milestone', label: 'Production Milestone' },
  ] },
  { id: 'shipment', label: 'Shipment', icon: 'ship' },
  { id: 'invoices-freight', label: 'Invoices-Freight', icon: 'invoice' },
  { id: 'payment-receipt', label: 'Payment Receipt', icon: 'wallet' },
  { id: 'access-history', label: 'Access History', icon: 'user-clock' },
  { id: 'setup', label: 'Setup', icon: 'sliders', children: [
    { id: 'setup-users', label: 'Users' },
    { id: 'setup-roles', label: 'Roles' },
    { id: 'setup-process-flow', label: 'Process Flow' },
    { id: 'setup-bank', label: 'Bank' },
    { id: 'setup-branch', label: 'Branch' },
  ] },
  { id: 'products', label: 'Products', icon: 'tshirt' },
  { id: 'settings', label: 'Settings', icon: 'settings', children: [
    { id: 'settings-organization', label: 'Organizational Settings' },
    { id: 'settings-department', label: 'Department' },
    { id: 'settings-data-setup', label: 'Data Setup' },
    { id: 'settings-payment-configuration', label: 'Payment Configuration' },
  ] },
]

function Icon({ name }) {
  const common = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }
  switch (name) {
    case 'grid': return (<svg {...common}><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>)
    case 'users': return (<svg {...common}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>)
    case 'target': return (<svg {...common}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>)
    case 'truck': return (<svg {...common}><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>)
    case 'pen': return (<svg {...common}><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>)
    case 'cart': return (<svg {...common}><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>)
    case 'bag': return (<svg {...common}><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>)
    case 'ship': return (<svg {...common}><path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.38 7.38"/><path d="M12 10V4"/></svg>)
    case 'file': return (<svg {...common}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>)
    case 'invoice': return (<svg {...common}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>)
    case 'receipt': return (<svg {...common}><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><line x1="16" y1="8" x2="8" y2="8"/><line x1="16" y1="12" x2="8" y2="12"/></svg>)
    case 'wallet': return (<svg {...common}><path d="M21 12V7.5A2.5 2.5 0 0 0 18.5 5H5a2 2 0 0 1-2-2V5a2 2 0 0 0 2 2h16v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h13.5A2.5 2.5 0 0 1 21 5.5"/><path d="M16 14h5v4h-5a2 2 0 0 1 0-4Z"/></svg>)
    case 'history': return (<svg {...common}><path d="M3 12a9 9 0 1 0 3-6.7"/><polyline points="3 4 3 10 9 10"/><path d="M12 7v5l3 3"/></svg>)
    case 'user-clock': return (<svg {...common}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><circle cx="18" cy="18" r="4"/><path d="M18 16v2l1.5 1.5"/></svg>)
    case 'sliders': return (<svg {...common}><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>)
    case 'box': return (<svg {...common}><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>)
    case 'tshirt': return (<svg {...common}><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23Z"/></svg>)
    case 'tag': return (<svg {...common}><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>)
    case 'settings': return (<svg {...common}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.04 1.55V21a2 2 0 0 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.53 15a1.7 1.7 0 0 0-1.55-1.04H2.9a2 2 0 0 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.11 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.53a1.7 1.7 0 0 0 1-.04 1.7 1.7 0 0 0 1.04-1.55V2.9a2 2 0 0 1 4 0v.09a1.7 1.7 0 0 0 1.04 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.47 9c.07.33.07.67 0 1a1.7 1.7 0 0 0 1.55 1.04h.08a2 2 0 0 1 0 4h-.09a1.7 1.7 0 0 0-1.55 1.04Z"/></svg>)
    default: return null
  }
}

function getInitialOpenGroups(activePage) {
  const next = {}
  for (const item of NAV_ITEMS) {
    if (Array.isArray(item.children) && item.children.some((c) => c.id === activePage)) {
      next[item.id] = true
    }
  }
  return next
}

export default function Sidebar({ activePage, onNavigate, mobileOpen, onCloseMobile, onHoverChange, region = 'UK', onRegionChange }) {
  const [expanded, setExpanded] = useState(false)
  const [openGroups, setOpenGroups] = useState(() => getInitialOpenGroups(activePage))
  const navRef = useRef(null)
  const isExpanded = expanded || !!mobileOpen

  const setHover = (val) => {
    setExpanded(val)
    onHoverChange?.(val)
    if (!val) {
      setOpenGroups({})
    } else {
      setOpenGroups((prev) => {
        const next = { ...prev }
        let changed = false
        for (const item of NAV_ITEMS) {
          if (Array.isArray(item.children) && item.children.some((c) => c.id === activePage)) {
            // keep only the active group open when expanding
            for (const it of NAV_ITEMS) { if (Array.isArray(it.children)) next[it.id] = it.id === item.id }
            changed = true
            break
          }
        }
        return changed ? next : prev
      })
    }
  }

  const toggleGroup = (id) => {
    setOpenGroups((prev) => {
      const willOpen = !prev[id]
      if (!willOpen) return { ...prev, [id]: false }
      const next = {}
      for (const item of NAV_ITEMS) {
        if (Array.isArray(item.children)) next[item.id] = false
      }
      next[id] = true
      return next
    })
  }

  useEffect(() => {
    const el = navRef.current?.querySelector('.sidebar__item--active')
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' })
    }
  }, [activePage])

  useEffect(() => {
    setOpenGroups((prev) => {
      let activeGroupId = null
      for (const item of NAV_ITEMS) {
        if (Array.isArray(item.children) && item.children.some((c) => c.id === activePage)) {
          activeGroupId = item.id
          break
        }
      }
      if (!activeGroupId) return prev
      const next = {}
      for (const item of NAV_ITEMS) {
        if (Array.isArray(item.children)) next[item.id] = item.id === activeGroupId
      }
      const same = Object.keys(next).every((k) => !!prev[k] === !!next[k]) && Object.keys(prev).every((k) => !!prev[k] === !!next[k])
      return same ? prev : next
    })
  }, [activePage])

  return (
    <aside
      className={`sidebar ${isExpanded ? 'sidebar--expanded' : ''} ${mobileOpen ? 'sidebar--mobile-open' : ''}`}
      aria-label="Primary navigation"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div className="sidebar__mobile-top">
        <span className="sidebar__mobile-title">Menu</span>
        <button type="button" className="sidebar__mobile-close" aria-label="Close menu" onClick={() => onCloseMobile?.()}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <label className="sidebar__mobile-region" htmlFor="drawer-region-select">
        <span>Region</span>
        <select id="drawer-region-select" value={region} onChange={(event) => onRegionChange?.(event.target.value)}>
          <option value="UK">UK</option>
          <option value="EUR">EUR</option>
        </select>
      </label>
      <nav className="sidebar__nav" aria-label="Sidebar menu" ref={navRef}>
        {NAV_ITEMS.map((item) => {
          const hasChildren = Array.isArray(item.children) && item.children.length > 0
          const isActive = activePage === item.id || (hasChildren && item.children.some((c) => c.id === activePage))
          const isOpen = !!openGroups[item.id]
          if (!hasChildren) {
            return (
              <button key={item.id} type="button" className={`sidebar__item ${isActive ? 'sidebar__item--active' : ''}${item.id === 'invoices-freight' ? ' sidebar__item--freight' : ''}`} onClick={() => { onNavigate(item.id); onCloseMobile?.() }} title={!isExpanded ? item.label : undefined}>
                <span className="sidebar__item-icon"><Icon name={item.icon} /></span>
                <span className="sidebar__item-label">{item.label}</span>
              </button>
            )
          }
          return (
            <div key={item.id} className="sidebar__group">
              <button type="button" className={`sidebar__item sidebar__item--group ${isActive ? 'sidebar__item--active' : ''}`} onClick={() => { if (!isExpanded) { onNavigate(item.children[0].id); onCloseMobile?.() } else if (isOpen) { toggleGroup(item.id) } else { toggleGroup(item.id); onNavigate(item.children[0].id) } }} title={!isExpanded ? item.label : undefined} aria-expanded={isExpanded ? isOpen : undefined}>
                <span className="sidebar__item-icon"><Icon name={item.icon} /></span>
                <span className="sidebar__item-label">{item.label}</span>
                <span className={`sidebar__chevron ${isOpen ? 'sidebar__chevron--open' : ''}`} aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                </span>
              </button>
              {isExpanded && isOpen && (
                <div className="sidebar__subnav">
                  {item.children.map((child) => (<button key={child.id} type="button" className={`sidebar__subitem ${activePage === child.id ? 'sidebar__subitem--active' : ''}`} onClick={() => { onNavigate(child.id); onCloseMobile?.() }}>{child.label}</button>))}
                </div>
              )}
            </div>
          )
        })}
        {isExpanded && <div className="sidebar__footer"><span className="sidebar__version">Version 1.0.0</span></div>}
      </nav>
      <div className="sidebar__collapse-handle" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          {expanded ? <polyline points="15 18 9 12 15 6"/> : <polyline points="9 18 15 12 9 6"/>}
        </svg>
      </div>
    </aside>
  )
}







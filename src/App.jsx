import { useEffect, useState } from 'react'
import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import Contacts from './pages/Contacts'
import CreateDistributor from './pages/CreateDistributor'
import Leads from './pages/Leads'
import Vendors from './pages/Vendors'
import CreateVendor from './pages/CreateVendor'
import DesignRequests from './pages/DesignRequests'
import CreateDesignRequest from './pages/CreateDesignRequest'
import DesignRepository from './pages/DesignRepository'
import DesignRepositoryDetail from './pages/DesignRepositoryDetail'
import PlaceholderPage from './pages/PlaceholderPage'
import Login from './pages/Login'
import VendorOnboarding from './pages/VendorOnboarding'
import { useAuth } from './auth/AuthContext.jsx'
import './App.css'

const PAGE_TITLES = {
  contacts: 'Contacts',
  'contacts-create-distributor': 'New Distributor',
  leads: 'Leads',
  vendors: 'Vendors',
  'vendors-create': 'New Vendor',
  'design-request': 'Design Request',
  'design-request-new': 'New Design Request',
  'design-repository': 'Design Repository',
  'design-repository-detail': 'Design Repository',
  'design-trending': 'Trending Designs',
  'design-concept-template': 'Design Concept Template',
  'sales-orders': 'Sales Orders',
  'sales-quotes': 'Sales Quotes',
  'purchase-orders': 'Purchase Orders',
  'purchase-requests': 'Purchase Requests',
  shipment: 'Shipment',
  'invoices-freight': 'Invoices-Freight',
  'payment-receipt': 'Payment Receipt',
  'access-history': 'Access History',
  'setup-general': 'Setup General',
  'setup-roles': 'Setup Roles',
  products: 'Products',
  'settings-profile': 'Settings Profile',
  'settings-security': 'Settings Security',
}

const PAGE_PATHS = {
  contacts: '/contacts',
  'contacts-create-distributor': '/contacts/new-distributor',
  leads: '/leads',
  vendors: '/vendors',
  'vendors-create': '/vendors/create',
  'design-request': '/design/design-request',
  'design-request-new': '/design/design-request/new',
  'design-repository': '/design/design-repository',
  'design-trending': '/design/trending-designs',
  'design-concept-template': '/design/design-concept-template',
}

function designRepositoryIdFromPath(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/'
  const match = clean.match(/^\/design\/design-repository\/([^/]+)$/)
  return match ? decodeURIComponent(match[1]) : null
}

function pageFromPath(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/'
  if (designRepositoryIdFromPath(clean)) return 'design-repository-detail'
  const match = Object.entries(PAGE_PATHS).find(([, path]) => path === clean)
  return match ? match[0] : 'contacts'
}

function getRedirectTarget() {
  const params = new URLSearchParams(window.location.search)
  const redirect = params.get('redirect')
  if (redirect && redirect.startsWith('/') && !redirect.startsWith('//')) {
    return redirect
  }
  return '/contacts'
}

function isLoginPath(pathname) {
  return (pathname || '').replace(/\/+$/, '') === '/login'
}

function vendorOnboardingTokenFromPath(pathname) {
  const match = (pathname || '').match(/^\/vendor-onboarding\/([^/]+)\/?$/)
  return match ? match[1] : null
}

function isVendorOnboardingPath(pathname) {
  return /^\/vendor-onboarding\/[^/]+\/?$/.test(pathname || '')
}

export default function App() {
  const { user, loading, logout } = useAuth()
  const [activePage, setActivePage] = useState(() => pageFromPath(window.location.pathname))
  const [designRepositoryId, setDesignRepositoryId] = useState(() => designRepositoryIdFromPath(window.location.pathname))
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [sidebarExpanded, setSidebarExpanded] = useState(false)
  const [region, setRegion] = useState(() => {
    const saved = localStorage.getItem('loomwise-region')
    return saved === 'EUR' || saved === 'UK' ? saved : 'UK'
  })
  const [contacts, setContacts] = useState([])
  const [authPath, setAuthPath] = useState(() => `${window.location.pathname}${window.location.search}`)

  useEffect(() => {
    localStorage.setItem('loomwise-region', region)
  }, [region])

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 1024) setMobileNavOpen(false)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const onPopState = () => {
      setActivePage(pageFromPath(window.location.pathname))
      setDesignRepositoryId(designRepositoryIdFromPath(window.location.pathname))
      setAuthPath(`${window.location.pathname}${window.location.search}`)
      setMobileNavOpen(false)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (loading) return

    const path = window.location.pathname
    const onLogin = isLoginPath(path)
    if (isVendorOnboardingPath(path)) return

    if (!user && !onLogin) {
      const redirect = `${window.location.pathname}${window.location.search}` || '/contacts'
      const target = `/login?redirect=${encodeURIComponent(redirect)}`
      window.history.replaceState({}, '', target)
      setAuthPath(target)
      return
    }

    if (user && onLogin) {
      const target = getRedirectTarget()
      window.history.replaceState({}, '', target)
      setActivePage(pageFromPath(target))
      setDesignRepositoryId(designRepositoryIdFromPath(target))
      setAuthPath(target)
    }
  }, [loading, user])

  const navigateTo = (path) => {
    if (window.location.pathname + window.location.search !== path) {
      window.history.pushState({}, '', path)
    }
    setAuthPath(path)
    setActivePage(pageFromPath(path))
    setMobileNavOpen(false)
  }

  const handleNavigate = (pageId) => {
    setActivePage(pageId)
    setDesignRepositoryId(null)
    setMobileNavOpen(false)
    const path = PAGE_PATHS[pageId] || `/${pageId}`
    if (window.location.pathname !== path) {
      window.history.pushState({ pageId }, '', path)
    }
    setAuthPath(path)
  }

  const openDesignRepositoryRecord = (id) => {
    const path = `/design/design-repository/${encodeURIComponent(id)}`
    setActivePage('design-repository-detail')
    setDesignRepositoryId(id)
    setMobileNavOpen(false)
    if (window.location.pathname !== path) {
      window.history.pushState({ pageId: 'design-repository-detail', id }, '', path)
    }
    setAuthPath(path)
  }

  const handleSaveContact = (contact) => {
    setContacts((prev) => [...prev, contact])
    handleNavigate('contacts')
  }

  const handleSignOut = async () => {
    await logout()
    const target = '/login'
    window.history.replaceState({}, '', target)
    setAuthPath(target)
    setMobileNavOpen(false)
  }

  const handleLoginSuccess = (target) => {
    const safeTarget = target && target.startsWith('/') && !target.startsWith('//') ? target : '/contacts'
    window.history.replaceState({}, '', safeTarget)
    setActivePage(pageFromPath(safeTarget))
    setDesignRepositoryId(designRepositoryIdFromPath(safeTarget))
    setAuthPath(safeTarget)
  }

  const nextContactId = `CNT${String(contacts.length + 1).padStart(5, '0')}`
  const publicVendorToken = vendorOnboardingTokenFromPath(window.location.pathname)

  if (publicVendorToken) {
    return <VendorOnboarding key={publicVendorToken} token={publicVendorToken} />
  }

  const renderPage = () => {
    if (activePage === 'contacts') {
      return <Contacts contacts={contacts} onNewDistributor={() => handleNavigate('contacts-create-distributor')} />
    }
    if (activePage === 'contacts-create-distributor') {
      return (
        <CreateDistributor
          region={region}
          nextContactId={nextContactId}
          onCancel={() => handleNavigate('contacts')}
          onSave={handleSaveContact}
        />
      )
    }
    if (activePage === 'leads') {
      return <Leads />
    }
    if (activePage === 'vendors') {
      return <Vendors onNewVendor={() => handleNavigate('vendors-create')} />
    }
    if (activePage === 'vendors-create') {
      return <CreateVendor onBack={() => handleNavigate('vendors')} />
    }
    if (activePage === 'design-request') {
      return <DesignRequests onNewDesignRequest={() => handleNavigate('design-request-new')} />
    }
    if (activePage === 'design-request-new') {
      return <CreateDesignRequest onBack={() => handleNavigate('design-request')} onSaved={() => handleNavigate('design-request')} />
    }
    if (activePage === 'design-repository') {
      return <DesignRepository contacts={contacts} onOpenRecord={openDesignRepositoryRecord} />
    }
    if (activePage === 'design-repository-detail') {
      return <DesignRepositoryDetail recordId={designRepositoryId} onBack={() => handleNavigate('design-repository')} />
    }
    if (activePage === 'design-trending') {
      return <PlaceholderPage title="Trending Designs" message="Coming soon" />
    }
    if (activePage === 'design-concept-template') {
      return <PlaceholderPage title="Design Concept Template" message="Coming soon" />
    }
    const title = PAGE_TITLES[activePage] || 'Contacts'
    return <PlaceholderPage title={title} />
  }

  if (loading) {
    return (
      <div className="app-auth-loading" aria-live="polite" aria-busy="true">
        <div className="app-auth-loading__spinner" />
        <span className="app-auth-loading__text">Loading...</span>
      </div>
    )
  }

  const onLoginPage = isLoginPath(window.location.pathname)

  if (!user) {
    const current = `${window.location.pathname}${window.location.search}` || '/contacts'
    const redirectTo = isLoginPath(window.location.pathname) ? getRedirectTarget() : current
    return <Login redirectTo={redirectTo} onSuccess={handleLoginSuccess} />
  }

  if (onLoginPage) {
    return (
      <div className="app-auth-loading" aria-live="polite" aria-busy="true">
        <div className="app-auth-loading__spinner" />
        <span className="app-auth-loading__text">Loading...</span>
      </div>
    )
  }

  return (
    <div className="app-shell">
      {mobileNavOpen && <button className="app-shell__backdrop" aria-label="Close navigation menu" onClick={() => setMobileNavOpen(false)} />}
      <div className={`app-shell__sidebar-wrap ${mobileNavOpen ? 'app-shell__sidebar-wrap--open' : ''}`}>
        <Sidebar
          activePage={
            activePage.startsWith('contacts')
              ? 'contacts'
              : activePage.startsWith('vendors')
                ? 'vendors'
                : activePage === 'design-request-new'
                  ? 'design-request'
                  : activePage === 'design-repository-detail'
                    ? 'design-repository'
                    : activePage
          }
          onNavigate={handleNavigate}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
          onHoverChange={setSidebarExpanded}
        />
      </div>
      <div className={`app-shell__main ${sidebarExpanded ? 'app-shell__main--sidebar-expanded' : ''}`}>
        <div className="app-shell__topbar-row">
          <button className="app-shell__mobile-menu-btn" type="button" aria-label="Open navigation menu" onClick={() => setMobileNavOpen(true)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          </button>
          <div className="app-shell__topbar-host">
            <Topbar region={region} onRegionChange={setRegion} onLogoClick={() => handleNavigate('contacts')} onSignOut={handleSignOut} />
          </div>
        </div>
        <main className="app-shell__content">
          {renderPage()}
        </main>
      </div>
    </div>
  )
}

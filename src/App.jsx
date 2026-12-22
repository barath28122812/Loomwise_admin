import { useEffect, useState } from 'react'
import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import Contacts from './pages/Contacts'
import Dashboard from './pages/Dashboard'
import CreateDistributor from './pages/CreateDistributor'
import ViewContact from './pages/ViewContact'
import Leads from './pages/Leads'
import Vendors from './pages/Vendors'
import CreateVendor from './pages/CreateVendor'
import { getVendorById } from './data/vendorsStore'
import DesignRequests from './pages/DesignRequests'
import CreateDesignRequest from './pages/CreateDesignRequest'
import ViewDesignRequest from './pages/ViewDesignRequest'
import DesignRepository from './pages/DesignRepository'
import DesignRepositoryDetail from './pages/DesignRepositoryDetail'
import TrendingDesigns from './pages/TrendingDesigns'
import DesignConceptTemplate from './pages/DesignConceptTemplate'
import EstimateQuote from './pages/EstimateQuote'
import OrderList from './pages/OrderList'
import CreateOrder from './pages/CreateOrder'
import InvoiceList from './pages/InvoiceList'
import CreateInvoice from './pages/CreateInvoice'
import CommercialInvoices from './pages/CommercialInvoices'
import PurchaseOrders from './pages/PurchaseOrders'
import CreatePurchaseOrder from './pages/CreatePurchaseOrder'
import PurchasePayments from './pages/PurchasePayments'
import CreatePurchasePayment from './pages/CreatePurchasePayment'
import ProductionMilestones from './pages/ProductionMilestones'
import Shipments from './pages/Shipments'
import CreateShipment from './pages/CreateShipment'
import FreightInvoices from './pages/FreightInvoices'
import CreateFreightInvoice from './pages/CreateFreightInvoice'
import QuoteList from './pages/QuoteList'
import CreateQuote from './pages/CreateQuote'
import PaymentReceipts from './pages/PaymentReceipts'
import CreatePaymentReceipt from './pages/CreatePaymentReceipt'
import AccessHistory from './pages/AccessHistory'
import Users from './pages/Users'
import CreateUser from './pages/CreateUser'
import Roles from './pages/Roles'
import CreateRole from './pages/CreateRole'
import ProcessFlow from './pages/ProcessFlow'
import CreateProcessFlow from './pages/CreateProcessFlow'
import Bank from './pages/Bank'
import CreateBank from './pages/CreateBank'
import Branch from './pages/Branch'
import CreateBranch from './pages/CreateBranch'
import Products from './pages/Products'
import CreateProduct from './pages/CreateProduct'
import OrganizationSettings from './pages/OrganizationSettings'
import Department from './pages/Department'
import DataSetup from './pages/DataSetup'
import PaymentConfiguration from './pages/PaymentConfiguration'
import PlaceholderPage from './pages/PlaceholderPage'
import Login from './pages/Login'
import VendorOnboarding from './pages/VendorOnboarding'
import { useAuth } from './auth/AuthContext.jsx'
import { apiFetch } from './api'
import './App.css'

const PAGE_TITLES = {
  dashboard: 'Dashboard',
  contacts: 'Contacts',
  'contacts-view': 'View Contact',
  'contacts-create-distributor': 'New Distributor',
  leads: 'Leads',
  vendors: 'Vendors',
  'vendors-create': 'New Vendor',
  'vendors-view': 'View Vendor',
  'vendors-edit': 'Edit Vendor',
  'design-request': 'Design Request',
  'design-request-new': 'New Design Request',
  'design-request-view': 'View Design Request',
  'design-repository': 'Design Repository',
  'design-repository-detail': 'Design Repository',
  'design-trending': 'Trending Designs',
  'design-concept-template': 'Design Concept Template',
  'sales-estimate-quote': 'Estimate Quote',
  'sales-quote': 'Quote',
  'sales-quote-create': 'New Quote',
  'sales-order': 'Orders',
  'sales-order-create': 'Create New Order',
  'sales-invoice': 'Invoice',
  'sales-invoice-create': 'Create Invoice',
  'purchase-commercial-invoice': 'Commercial Invoices',
  'purchase-orders': 'Purchase Orders',
  'purchase-orders-create': 'New Purchase Order',
  'purchase-payment': 'Purchase Payment',
  'purchase-payment-create': 'New Purchase Payment',
  'purchase-production-milestone': 'Production Milestone',
  shipment: 'Shipment',
  'shipment-create': 'New Shipment',
  'invoices-freight': 'Invoices-Freight',
  'invoices-freight-create': 'New Invoice-Freight',
  'payment-receipt': 'Payment Receipt',
  'payment-receipt-create': 'New Payment Receipt',
  'access-history': 'Access History',
  'setup-users': 'Users',
  'setup-users-create': 'New User',
  'setup-roles': 'Roles',
  'setup-roles-create': 'New Role',
  'setup-process-flow': 'Process Flow',
  'setup-process-flow-create': 'New Process Flow',
  'setup-bank': 'Bank',
  'setup-bank-create': 'New Bank',
  'setup-branch': 'Branch',
  'setup-branch-create': 'New Branch',
  products: 'Products',
  'products-create': 'New Product',
  'settings-organization': 'Organization settings',
  'settings-department': 'Department',
  'settings-data-setup': 'Data Setup',
  'settings-payment-configuration': 'Payment Configuration',
}
const PAGE_PATHS = {
  dashboard: '/dashboard',
  contacts: '/contacts',
  'contacts-view': '/contacts/view',
  'contacts-create-distributor': '/contacts/new-distributor',
  leads: '/leads',
  vendors: '/module-vendor',
  'vendors-create': '/module-vendor/create',
  'design-request': '/design/design-request',
  'design-request-new': '/design/design-request/new',
  'design-request-view': '/design/design-request/view',
  'design-repository': '/design/design-repository',
  'design-trending': '/design/trending-designs',
  'design-concept-template': '/design/design-concept-template',
  'sales-estimate-quote': '/sales/estimate-quote',
  'sales-quote': '/sales/quote',
  'sales-quote-create': '/sales/quote/create',
  'sales-order': '/sales/orders',
  'sales-order-create': '/sales/orders/create',
  'sales-invoice': '/sales/invoices',
  'sales-invoice-create': '/sales/invoices/create',
  'purchase-commercial-invoice': '/purchase/bills',
  'purchase-orders': '/purchase/orders',
  'purchase-orders-create': '/purchase/orders/create',
  'purchase-payment': '/purchase/payment',
  'purchase-payment-create': '/purchase/payment/create',
  'purchase-production-milestone': '/purchase/production-milestone',
  shipment: '/shipment',
  'shipment-create': '/shipment/create',
  'invoices-freight': '/invoices-freight',
  'invoices-freight-create': '/invoices-freight/create',
  'payment-receipt': '/payment-receipt',
  'payment-receipt-create': '/payment-receipt/create',
  'access-history': '/access-history',
  'setup-users': '/setup/users',
  'setup-users-create': '/setup/users/create',
  'setup-roles': '/setup/roles',
  'setup-roles-create': '/setup/roles/create',
  'setup-process-flow': '/setup/process-flow',
  'setup-process-flow-create': '/setup/process-flow/create',
  'setup-bank': '/setup/bank',
  'setup-bank-create': '/setup/bank/create',
  'setup-branch': '/setup/branch',
  'setup-branch-create': '/setup/branch/create',
  products: '/products',
  'products-create': '/products/create',
  'settings-organization': '/settings/organization-settings',
  'settings-department': '/settings/department',
  'settings-data-setup': '/settings/data-setup',
  'settings-payment-configuration': '/settings/payment-configuration',
}

function designRepositoryIdFromPath(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/'
  const match = clean.match(/^\/design\/design-repository\/([^/]+)$/)
  return match ? decodeURIComponent(match[1]) : null
}

function orderStepFromSearch(search) {
  const params = new URLSearchParams(search || '')
  const step = params.get('step')
  const allowed = new Set(['basic-details', 'designs-products-pricing', 'summary-discounts', 'proforma-invoice'])
  return allowed.has(step) ? step : 'basic-details'
}

function designConceptTemplateIdFromPath(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/'
  const match = clean.match(/^\/design\/design-concept-template\/([^/]+)$/)
  return match ? decodeURIComponent(match[1]) : null
}

function pageFromPath(pathname, search = window.location.search) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/'
  if (clean === '/' || clean === '/catalog') return 'dashboard'
  if (clean.split('?')[0] === '/contacts/view') return 'contacts-view'
  if (clean === '/design/design-request/view') return 'design-request-view'
  if (clean === '/module-vendor/create' || clean === '/vendors/create') return 'vendors-create'
  if (clean === '/module-vendor' || clean === '/vendors') {
    const mode = new URLSearchParams(search || '').get('mode')
    if (mode === 'view') return 'vendors-view'
    if (mode === 'edit') return 'vendors-edit'
    return 'vendors'
  }
  if (designRepositoryIdFromPath(clean)) return 'design-repository-detail'
  if (designConceptTemplateIdFromPath(clean)) return 'design-concept-template'
  const match = Object.entries(PAGE_PATHS).find(([, path]) => path === clean)
  return match ? match[0] : 'contacts'
}

function getRedirectTarget() {
  const params = new URLSearchParams(window.location.search)
  const redirect = params.get('redirect')
  if (redirect && redirect.startsWith('/') && !redirect.startsWith('//')) {
    return redirect
  }
  return '/dashboard'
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
  const [activePage, setActivePage] = useState(() => pageFromPath(window.location.pathname, window.location.search))
  const [designRepositoryId, setDesignRepositoryId] = useState(() => designRepositoryIdFromPath(window.location.pathname))
  const [designConceptTemplateId, setDesignConceptTemplateId] = useState(() => designConceptTemplateIdFromPath(window.location.pathname))
  const [orderStep, setOrderStepState] = useState(() => orderStepFromSearch(window.location.search))
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [sidebarExpanded, setSidebarExpanded] = useState(false)
  const [region, setRegion] = useState(() => {
    const saved = localStorage.getItem('loomwise-region')
    return saved === 'EUR' || saved === 'UK' ? saved : 'UK'
  })
  const [contacts, setContacts] = useState(() => {
    try {
      const raw = localStorage.getItem('loomwise-contacts')
      const parsed = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  })
  const [authPath, setAuthPath] = useState(() => `${window.location.pathname}${window.location.search}`)

  useEffect(() => {
    localStorage.setItem('loomwise-region', region)
  }, [region])

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 639) setMobileNavOpen(false)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const onPopState = () => {
      setActivePage(pageFromPath(window.location.pathname, window.location.search))
      setDesignRepositoryId(designRepositoryIdFromPath(window.location.pathname))
      setDesignConceptTemplateId(designConceptTemplateIdFromPath(window.location.pathname))
      setOrderStepState(orderStepFromSearch(window.location.search))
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
      const currentPath = `${window.location.pathname}${window.location.search}`
      const redirect = currentPath === '/' || currentPath === '/catalog' ? '/dashboard' : currentPath || '/dashboard'
      const target = `/login?redirect=${encodeURIComponent(redirect)}`
      window.history.replaceState({}, '', target)
      setAuthPath(target)
      return
    }

    if (user && !onLogin && (path === '/' || path === '/catalog')) {
      window.history.replaceState({}, '', '/dashboard')
      setActivePage('dashboard')
      setAuthPath('/dashboard')
      return
    }

    if (user && onLogin) {
      const target = getRedirectTarget()
      window.history.replaceState({}, '', target)
      setActivePage(pageFromPath(target, window.location.search))
      setDesignRepositoryId(designRepositoryIdFromPath(target))
      setDesignConceptTemplateId(designConceptTemplateIdFromPath(target))
      setAuthPath(target)
    }
  }, [loading, user])

  const navigateTo = (path) => {
    if (window.location.pathname + window.location.search !== path) {
      window.history.pushState({}, '', path)
    }
    setAuthPath(path)
    const target = new URL(path, window.location.origin)
    setActivePage(pageFromPath(target.pathname, target.search))
    setMobileNavOpen(false)
  }

  const handleNavigate = (pageId) => {
    setActivePage(pageId)
    setDesignRepositoryId(null)
    setDesignConceptTemplateId(null)
    setMobileNavOpen(false)
    const path = PAGE_PATHS[pageId] || `/${pageId}`
    if (window.location.pathname !== path || window.location.search) {
      window.history.pushState({ pageId }, '', path)
    }
    setAuthPath(path)
  }

  const openCreateOrder = (step = 'basic-details') => {
    const path = `/sales/orders/create?step=${encodeURIComponent(step)}`
    setActivePage('sales-order-create')
    setDesignRepositoryId(null)
    setDesignConceptTemplateId(null)
    setOrderStepState(step)
    setMobileNavOpen(false)
    window.history.pushState({ pageId: 'sales-order-create' }, '', path)
    setAuthPath(path)
  }

  const setOrderStep = (step) => {
    const path = `/sales/orders/create?step=${encodeURIComponent(step)}`
    window.history.pushState({ pageId: 'sales-order-create' }, '', path)
    setAuthPath(path)
    setOrderStepState(step)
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

  const handleSaveContact = async (contact) => {
    let saved = { ...contact }
    try {
      const res = await apiFetch('/api/contacts', {
        method: 'POST',
        body: JSON.stringify(contact),
      })
      if (res && res.ok) {
        const data = await res.json().catch(() => null)
        if (data) {
          const record = data.contact || data.data || data
          if (record && typeof record === 'object') {
            saved = { ...saved, ...record }
          }
        }
      }
    } catch (_) {
      // Keep local save when API is unavailable.
    }
    setContacts((prev) => {
      const next = [saved, ...prev]
      try { localStorage.setItem('loomwise-contacts', JSON.stringify(next)) } catch {}
      return next
    })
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
    const requestedTarget = target && target.startsWith('/') && !target.startsWith('//') ? target : '/dashboard'
    const safeTarget = requestedTarget === '/' || requestedTarget === '/catalog' ? '/dashboard' : requestedTarget
    window.history.replaceState({}, '', safeTarget)
    const targetUrl = new URL(safeTarget, window.location.origin)
    setActivePage(pageFromPath(targetUrl.pathname, targetUrl.search))
    setDesignRepositoryId(designRepositoryIdFromPath(safeTarget))
    setAuthPath(safeTarget)
  }

  const nextContactId = `CNT${String(contacts.length + 1).padStart(5, '0')}`
  const publicVendorToken = vendorOnboardingTokenFromPath(window.location.pathname)

  if (publicVendorToken) {
    return <VendorOnboarding key={publicVendorToken} token={publicVendorToken} />
  }

  const renderPage = () => {
    if (activePage === 'dashboard') {
      return <Dashboard region={region} />
    }
    if (activePage === 'contacts') {
      return <Contacts contacts={contacts} onNewDistributor={() => handleNavigate('contacts-create-distributor')} onViewContact={(id) => { window.history.pushState({}, '', `/contacts/view?id=${encodeURIComponent(id)}`); setAuthPath(`/contacts/view?id=${encodeURIComponent(id)}`); setActivePage('contacts-view') }} />
    }
    if (activePage === 'contacts-view') {
      const id = new URLSearchParams(window.location.search).get('id')
      return <ViewContact contact={contacts.find((c) => c.id === id)} onBack={() => handleNavigate('contacts')} />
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
      return (
        <Vendors
          onNewVendor={() => handleNavigate('vendors-create')}
          onOpenVendor={(mode, id) => navigateTo(`/module-vendor?mode=${mode}&id=${encodeURIComponent(id)}`)}
        />
      )
    }
    if (activePage === 'vendors-create') {
      return <CreateVendor mode="create" onBack={() => handleNavigate('vendors')} onSaved={(vendor) => navigateTo(`/module-vendor?mode=view&id=${encodeURIComponent(vendor.vendorId)}`)} />
    }
    if (activePage === 'vendors-view' || activePage === 'vendors-edit') {
      const mode = activePage === 'vendors-view' ? 'view' : 'edit'
      const id = new URLSearchParams(window.location.search).get('id')
      const vendor = id ? getVendorById(id) : null
      if (!vendor) {
        return (
          <div className="vendor-not-found">
            <p>Vendor not found.</p>
            <button type="button" className="nv-btn nv-btn--outline" onClick={() => handleNavigate('vendors')}>Back to Vendors</button>
          </div>
        )
      }
      return (
        <CreateVendor
          key={`${mode}-${vendor.vendorId}`}
          mode={mode}
          vendor={vendor}
          onBack={() => handleNavigate('vendors')}
          onCancel={() => navigateTo(`/module-vendor?mode=view&id=${encodeURIComponent(vendor.vendorId)}`)}
          onSaved={(saved) => navigateTo(`/module-vendor?mode=view&id=${encodeURIComponent(saved.vendorId)}`)}
        />
      )
    }
    if (activePage === 'design-request') {
      return <DesignRequests onNewDesignRequest={() => handleNavigate('design-request-new')} />
    }
    if (activePage === 'design-request-new') {
      return (
        <CreateDesignRequest
          onBack={() => handleNavigate('design-request')}
          onSaved={(request) => {
            const id = request?._id || request?.id || request?.designRequestId
            navigateTo(`/design/design-request/view?id=${encodeURIComponent(id || '')}`)
          }}
        />
      )
    }
    if (activePage === 'design-request-view') {
      const requestId = new URLSearchParams(window.location.search).get('id')
      return <ViewDesignRequest key={requestId || 'missing'} requestId={requestId} onBack={() => handleNavigate('design-request')} />
    }
    if (activePage === 'design-repository') {
      return <DesignRepository contacts={contacts} onOpenRecord={openDesignRepositoryRecord} />
    }
    if (activePage === 'design-repository-detail') {
      return <DesignRepositoryDetail recordId={designRepositoryId} onBack={() => handleNavigate('design-repository')} />
    }
    if (activePage === 'design-trending') {
      return <TrendingDesigns />
    }
    if (activePage === 'design-concept-template') {
      return <DesignConceptTemplate templateId={designConceptTemplateId} />
    }
    if (activePage === 'sales-estimate-quote') {
      return <EstimateQuote />
    }
    if (activePage === 'sales-quote') {
      return <QuoteList onNewQuote={() => handleNavigate('sales-quote-create')} />
    }
    if (activePage === 'sales-quote-create') {
      return <CreateQuote onBack={() => handleNavigate('sales-quote')} onSaved={() => handleNavigate('sales-quote')} />
    }
    if (activePage === 'sales-order') {
      return <OrderList onNewOrder={() => openCreateOrder('basic-details')} />
    }
    if (activePage === 'sales-order-create') {
      return <CreateOrder step={orderStep} onStepChange={setOrderStep} onBack={() => handleNavigate('sales-order')} onSaved={() => handleNavigate('sales-order')} />
    }
    if (activePage === 'sales-invoice') {
      return <InvoiceList onNewInvoice={() => handleNavigate('sales-invoice-create')} />
    }
    if (activePage === 'sales-invoice-create') {
      return <CreateInvoice onBack={() => handleNavigate('sales-invoice')} onSaved={() => handleNavigate('sales-invoice')} />
    }
    if (activePage === 'purchase-commercial-invoice') {
      return <CommercialInvoices />
    }
    if (activePage === 'purchase-orders') {
      return <PurchaseOrders onCreate={() => handleNavigate('purchase-orders-create')} />
    }
    if (activePage === 'purchase-orders-create') {
      return <CreatePurchaseOrder onBack={() => handleNavigate('purchase-orders')} onSaved={() => handleNavigate('purchase-orders')} />
    }
    if (activePage === 'purchase-payment') {
      return <PurchasePayments onCreate={() => handleNavigate('purchase-payment-create')} />
    }
    if (activePage === 'purchase-payment-create') {
      return <CreatePurchasePayment onBack={() => handleNavigate('purchase-payment')} onSaved={() => handleNavigate('purchase-payment')} />
    }
    if (activePage === 'purchase-production-milestone') {
      return <ProductionMilestones />
    }
    if (activePage === 'shipment') {
      return <Shipments onCreate={() => handleNavigate('shipment-create')} />
    }
    if (activePage === 'shipment-create') {
      return <CreateShipment onBack={() => handleNavigate('shipment')} onSaved={() => handleNavigate('shipment')} />
    }
    if (activePage === 'invoices-freight') {
      return <FreightInvoices onCreate={() => handleNavigate('invoices-freight-create')} />
    }
    if (activePage === 'invoices-freight-create') {
      return <CreateFreightInvoice onBack={() => handleNavigate('invoices-freight')} onSaved={() => handleNavigate('invoices-freight')} />
    }
    if (activePage === 'payment-receipt') {
      return <PaymentReceipts onCreate={() => handleNavigate('payment-receipt-create')} />
    }
    if (activePage === 'payment-receipt-create') {
      return <CreatePaymentReceipt onBack={() => handleNavigate('payment-receipt')} onSaved={() => handleNavigate('payment-receipt')} />
    }
    if (activePage === 'access-history') {
      return <AccessHistory />
    }
    if (activePage === 'setup-users') {
      return <Users onCreate={() => handleNavigate('setup-users-create')} />
    }
    if (activePage === 'setup-users-create') {
      return <CreateUser onBack={() => handleNavigate('setup-users')} onSaved={() => handleNavigate('setup-users')} />
    }
    if (activePage === 'setup-roles') {
      return <Roles onCreate={() => handleNavigate('setup-roles-create')} />
    }
    if (activePage === 'setup-roles-create') {
      return <CreateRole onBack={() => handleNavigate('setup-roles')} onSaved={() => handleNavigate('setup-roles')} />
    }
    if (activePage === 'setup-process-flow') {
      return <ProcessFlow onCreate={() => handleNavigate('setup-process-flow-create')} />
    }
    if (activePage === 'setup-process-flow-create') {
      return <CreateProcessFlow onBack={() => handleNavigate('setup-process-flow')} onSaved={() => handleNavigate('setup-process-flow')} />
    }
    if (activePage === 'setup-bank') {
      return <Bank onCreate={() => handleNavigate('setup-bank-create')} />
    }
    if (activePage === 'setup-bank-create') {
      return <CreateBank onBack={() => handleNavigate('setup-bank')} onSaved={() => handleNavigate('setup-bank')} />
    }
    if (activePage === 'setup-branch') {
      return <Branch onCreate={() => handleNavigate('setup-branch-create')} />
    }
    if (activePage === 'setup-branch-create') {
      return <CreateBranch onBack={() => handleNavigate('setup-branch')} onSaved={() => handleNavigate('setup-branch')} />
    }
    if (activePage === 'products') {
      return <Products onCreate={() => handleNavigate('products-create')} />
    }
    if (activePage === 'products-create') {
      return <CreateProduct onBack={() => handleNavigate('products')} onSaved={() => handleNavigate('products')} />
    }
    if (activePage === 'settings-organization') {
      return <OrganizationSettings />
    }
    if (activePage === 'settings-department') {
      return <Department />
    }
    if (activePage === 'settings-data-setup') {
      return <DataSetup />
    }
    if (activePage === 'settings-payment-configuration') {
      return <PaymentConfiguration />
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
    const current = `${window.location.pathname}${window.location.search}` || '/dashboard'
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
                  : activePage === 'design-request-view'
                    ? 'design-request'
                  : activePage === 'design-repository-detail'
                    ? 'design-repository'
                    : activePage === 'sales-quote-create'
                      ? 'sales-quote'
                      : activePage === 'sales-order-create'
                        ? 'sales-order'
                        : activePage === 'sales-invoice-create'
                          ? 'sales-invoice'
                          : activePage === 'purchase-orders-create'
                            ? 'purchase-orders'
                            : activePage === 'purchase-payment-create'
                              ? 'purchase-payment'
                              : activePage === 'shipment-create'
                                ? 'shipment'
                                : activePage === 'invoices-freight-create'
                                  ? 'invoices-freight'
                                  : activePage === 'payment-receipt-create'
                                    ? 'payment-receipt'
                                    : activePage === 'setup-users-create'
                                      ? 'setup-users'
                                      : activePage === 'setup-roles-create'
                                        ? 'setup-roles'
                                        : activePage === 'setup-process-flow-create'
                                          ? 'setup-process-flow'
                                          : activePage === 'setup-bank-create'
                                            ? 'setup-bank'
                                            : activePage === 'setup-branch-create'
                                              ? 'setup-branch'
                                              : activePage === 'products-create'
                                                ? 'products'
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
            <Topbar region={region} onRegionChange={setRegion} onLogoClick={() => handleNavigate('dashboard')} onSignOut={handleSignOut} />
          </div>
        </div>
        <main className="app-shell__content">
          {renderPage()}
        </main>
      </div>
    </div>
  )
}

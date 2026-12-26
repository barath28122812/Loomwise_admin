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
import ShipmentDetail from './pages/ShipmentDetail'
import FreightInvoices from './pages/FreightInvoices'
import CreateFreightInvoice from './pages/CreateFreightInvoice'
import FreightInvoiceDetail from './pages/FreightInvoiceDetail'
import { getFreightInvoiceById } from './data/freightInvoices'
import QuoteList from './pages/QuoteList'
import CreateQuote from './pages/CreateQuote'
import PaymentReceipts from './pages/PaymentReceipts'
import CreatePaymentReceipt from './pages/CreatePaymentReceipt'
import PaymentReceiptDetail from './pages/PaymentReceiptDetail'
import AccessHistory from './pages/AccessHistory'
import Users from './pages/Users'
import CreateUser from './pages/CreateUser'
import Roles from './pages/Roles'
import CreateRole from './pages/CreateRole'
import ViewRole from './pages/ViewRole'
import EditRole from './pages/EditRole'
import ProcessFlow from './pages/ProcessFlow'
import CreateProcessFlow from './pages/CreateProcessFlow'
import ProcessFlowForm from './pages/ProcessFlowForm'
import Bank from './pages/Bank'
import CreateBank from './pages/CreateBank'
import BankForm from './pages/BankForm'
import Branch from './pages/Branch'
import CreateBranch from './pages/CreateBranch'
import BranchForm from './pages/BranchForm'
import Products from './pages/Products'
import ProductForm from './pages/CreateProduct'
import OrganizationSettings from './pages/OrganizationSettings'
import Department from './pages/Department'
import DataSetup from './pages/DataSetup'
import PaymentConfiguration from './pages/PaymentConfiguration'
import PlaceholderPage from './pages/PlaceholderPage'
import Login from './pages/Login'
import VendorOnboarding from './pages/VendorOnboarding'
import { getUserById } from './data/users'
import { TOPBAR_BRANCHES, getSelectableTopbarBranchOptions } from './data/topbarBranches'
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
  'shipment-view': 'View Shipment',
  'invoices-freight': 'Invoices-Freight',
  'invoices-freight-create': 'New Invoice-Freight',
  'invoices-freight-view': 'View Invoice-Freight',
  'invoices-freight-edit': 'Edit Invoice-Freight',
  'payment-receipt': 'Payment Receipt',
  'payment-receipt-create': 'New Payment Receipt',
  'payment-receipt-view': 'View Payment Receipt',
  'access-history': 'Access History',
  'setup-users': 'Users',
  'setup-users-create': 'New User',
  'setup-users-view': 'View User',
  'setup-users-edit': 'Edit User',
  'setup-roles': 'Roles',
  'setup-roles-create': 'New Role',
  'setup-roles-view': 'View Role',
  'setup-roles-edit': 'Edit Role',
  'setup-process-flow': 'Process Flow',
  'setup-process-flow-create': 'New Process Flow',
  'setup-process-flow-view': 'View Process Flow',
  'setup-process-flow-edit': 'Edit Process Flow',
  'setup-process-flow-clone': 'Clone Process Flow',
  'setup-bank': 'Bank',
  'setup-bank-create': 'New Bank',
  'setup-bank-view': 'View Bank',
  'setup-bank-edit': 'Edit Bank',
  'setup-branch': 'Branch',
  'setup-branch-create': 'New Branch',
  'setup-branch-view': 'View Branch',
  'setup-branch-edit': 'Edit Branch',
  products: 'Products',
  'products-create': 'New Product',
  'products-view': 'View Product',
  'products-edit': 'Edit Product',
  'products-clone': 'Clone Product',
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
  'invoices-freight-view': '/invoices-freight/view',
  'invoices-freight-edit': '/invoices-freight/edit',
  'payment-receipt': '/payment-receipt',
  'payment-receipt-create': '/payment-receipt/create',
  'access-history': '/access-history',
  'setup-users': '/setup/users',
  'setup-users-create': '/setup/users/create',
  'setup-users-view': '/setup/users/view',
  'setup-users-edit': '/setup/users/edit',
  'setup-roles': '/setup/roles',
  'setup-roles-create': '/setup/roles/create',
  'setup-roles-view': '/setup/roles/view',
  'setup-roles-edit': '/setup/roles/edit',
  'setup-process-flow': '/setup/process-flow',
  'setup-process-flow-create': '/setup/process-flow/create',
  'setup-process-flow-view': '/setup/process-flow/view',
  'setup-process-flow-edit': '/setup/process-flow/edit',
  'setup-process-flow-clone': '/setup/process-flow/clone',
  'setup-bank': '/setup/bank',
  'setup-bank-create': '/setup/bank/create',
  'setup-bank-view': '/setup/bank/view',
  'setup-bank-edit': '/setup/bank/edit',
  'setup-branch': '/setup/branch',
  'setup-branch-create': '/setup/branch/create',
  'setup-branch-view': '/setup/branch/view',
  'setup-branch-edit': '/setup/branch/edit',
  products: '/products',
  'products-create': '/products/create',
  'products-view': '/products/view',
  'products-edit': '/products/edit',
  'products-clone': '/products/clone',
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

function shipmentIdFromPath(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/'
  const match = clean.match(/^\/shipment\/([^/]+)$/)
  if (!match) return null
  const id = decodeURIComponent(match[1])
  if (!id || id.toLowerCase() === 'create') return null
  return id
}

function paymentReceiptIdFromPath(pathname) {
  const match = (pathname || '').match(/^\/payment-receipt\/([^/]+)\/view\/?$/)
  return match ? decodeURIComponent(match[1]) : null
}

function pageFromPath(pathname, search = window.location.search) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/'
  if (clean === '/' || clean === '/catalog' || clean === '/admin' || clean === '/admin/index.html') return 'dashboard'
  if (clean.split('?')[0] === '/contacts/view') return 'contacts-view'
  if (clean === '/design/design-request/view') return 'design-request-view'
  const pfMatch = clean.match(/^\/setup\/process-flow\/(view|edit|clone)\/(.+)$/)
  if (pfMatch) return `setup-process-flow-${pfMatch[1]}`
  if (clean === '/invoices-freight/view') return 'invoices-freight-view'
  if (clean === '/invoices-freight/edit') return 'invoices-freight-edit'
  if (paymentReceiptIdFromPath(clean)) return 'payment-receipt-view'
  if (clean === '/module-vendor/create' || clean === '/vendors/create') return 'vendors-create'
  if (clean === '/module-vendor' || clean === '/vendors') {
    const mode = new URLSearchParams(search || '').get('mode')
    if (mode === 'view') return 'vendors-view'
    if (mode === 'edit') return 'vendors-edit'
    return 'vendors'
  }
  if (shipmentIdFromPath(clean)) return 'shipment-view'
  if (designRepositoryIdFromPath(clean)) return 'design-repository-detail'
  if (designConceptTemplateIdFromPath(clean)) return 'design-concept-template'
  const match = Object.entries(PAGE_PATHS).find(([, path]) => path === clean)
  return match ? match[0] : 'contacts'
}

function getRedirectTarget() {
  const params = new URLSearchParams(window.location.search)
  const redirect = params.get('redirect')
  // Only pages of this app: no other website, and not the login page itself.
  if (redirect && /^\/(?![/\\])/.test(redirect) && !isLoginPath(redirect.split(/[?#]/)[0])) {
    return redirect
  }
  return '/admin'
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
  const { user, loading, authError, logout, refresh } = useAuth()
  const [activePage, setActivePage] = useState(() => pageFromPath(window.location.pathname, window.location.search))
  const [designRepositoryId, setDesignRepositoryId] = useState(() => designRepositoryIdFromPath(window.location.pathname))
  const [designConceptTemplateId, setDesignConceptTemplateId] = useState(() => designConceptTemplateIdFromPath(window.location.pathname))
  const [orderStep, setOrderStepState] = useState(() => orderStepFromSearch(window.location.search))
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [sidebarExpanded, setSidebarExpanded] = useState(false)
  const [region, setRegion] = useState(() => {
    const saved = localStorage.getItem('loomwise-region')
    const options = getSelectableTopbarBranchOptions(saved || '')
    if (saved && options.some((branch) => branch.value === saved)) return saved
    if (options.length > 0) return options[0].value
    return 'UK'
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
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMobileNavOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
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
      setActivePage(pageFromPath(window.location.pathname, window.location.search))
      setDesignRepositoryId(designRepositoryIdFromPath(window.location.pathname))
      setDesignConceptTemplateId(designConceptTemplateIdFromPath(window.location.pathname))
      setOrderStepState(orderStepFromSearch(window.location.search))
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

  const handleNavigate = (pageId, opts) => {
    setActivePage(pageId)
    setDesignRepositoryId(null)
    setDesignConceptTemplateId(null)
    setMobileNavOpen(false)
    const base = PAGE_PATHS[pageId] || `/${pageId}`
    const qs = opts?.query ? `?${new URLSearchParams(opts.query).toString()}` : ''
    const path = `${base}${qs}`
    if (window.location.pathname + window.location.search !== path) {
      window.history.pushState({ pageId }, '', path)
    }
    setAuthPath(base)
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
    const requestedTarget = target && /^\/(?![/\\])/.test(target) ? target : '/admin'
    const safeTarget = requestedTarget === '/' || requestedTarget === '/catalog' ? '/dashboard' : requestedTarget
    window.history.replaceState({}, '', safeTarget)
    const targetUrl = new URL(safeTarget, window.location.origin)
    setActivePage(pageFromPath(targetUrl.pathname, targetUrl.search))
    setDesignRepositoryId(designRepositoryIdFromPath(targetUrl.pathname))
    setDesignConceptTemplateId(designConceptTemplateIdFromPath(targetUrl.pathname))
    setOrderStepState(orderStepFromSearch(targetUrl.search))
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
      return <CreatePurchaseOrder onBack={() => handleNavigate('purchase-orders')} onSaved={(record) => record?.poNumber ? navigateTo(`/purchase/orders?created=${encodeURIComponent(record.poNumber)}`) : handleNavigate('purchase-orders')} />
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
      return (
        <Shipments
          onCreate={() => handleNavigate('shipment-create')}
          onView={(row) => navigateTo(`/shipment/${encodeURIComponent(row.shipmentId)}`)}
        />
      )
    }
    if (activePage === 'shipment-create') {
      return <CreateShipment onBack={() => handleNavigate('shipment')} onSaved={() => handleNavigate('shipment')} />
    }
    if (activePage === 'shipment-view') {
      const shipmentId = shipmentIdFromPath(window.location.pathname) || new URLSearchParams(window.location.search).get('id')
      return <ShipmentDetail key={shipmentId || 'missing'} shipmentId={shipmentId} onBack={() => handleNavigate('shipment')} />
    }
    if (activePage === 'invoices-freight') {
      return (
        <FreightInvoices
          onCreate={() => handleNavigate('invoices-freight-create')}
          onView={(row) => navigateTo(`/invoices-freight/view?id=${encodeURIComponent(row.invoiceFreightId)}`)}
          onEdit={(row) => navigateTo(`/invoices-freight/edit?id=${encodeURIComponent(row.invoiceFreightId)}`)}
        />
      )
    }
    if (activePage === 'invoices-freight-create') {
      return <CreateFreightInvoice onBack={() => handleNavigate('invoices-freight')} onSaved={(status) => {
        try {
          sessionStorage.setItem('loomwise-freight-invoice-toast', status);
        } catch (error) {
          console.error('Unable to queue the freight invoice success message.', error);
        }
        handleNavigate('invoices-freight');
      }} />
    }
    if (activePage === 'invoices-freight-view') {
      const invoiceId = new URLSearchParams(window.location.search).get('id') || '';
      return <FreightInvoiceDetail key={invoiceId || 'missing'} invoiceFreightId={invoiceId} onBack={() => handleNavigate('invoices-freight')} />
    }
    if (activePage === 'invoices-freight-edit') {
      const invoiceId = new URLSearchParams(window.location.search).get('id') || '';
      const record = getFreightInvoiceById(invoiceId);
      if (!record) return <FreightInvoiceDetail key={invoiceId || 'missing'} invoiceFreightId={invoiceId} onBack={() => handleNavigate('invoices-freight')} />
      return <CreateFreightInvoice key={`edit-${invoiceId}`} mode="edit" record={record} onBack={() => handleNavigate('invoices-freight')} onSaved={(status) => {
        try {
          sessionStorage.setItem('loomwise-freight-invoice-toast', status);
        } catch (error) {
          console.error('Unable to queue the freight invoice success message.', error);
        }
        handleNavigate('invoices-freight');
      }} />
    }
    if (activePage === 'payment-receipt') {
      return <PaymentReceipts
        onCreate={() => handleNavigate('payment-receipt-create')}
        onView={(row) => navigateTo(`/payment-receipt/${encodeURIComponent(row.paymentId)}/view`)}
      />
    }
    if (activePage === 'payment-receipt-create') {
      return <CreatePaymentReceipt onBack={() => handleNavigate('payment-receipt')} onSaved={() => handleNavigate('payment-receipt')} />
    }
    if (activePage === 'payment-receipt-view') {
      const paymentId = paymentReceiptIdFromPath(window.location.pathname)
        || new URLSearchParams(window.location.search).get('id')
        || ''
      return <PaymentReceiptDetail key={paymentId || 'missing'} paymentId={paymentId} onBack={() => handleNavigate('payment-receipt')} />
    }
    if (activePage === 'access-history') {
      return <AccessHistory />
    }
    if (activePage === 'setup-users') {
      return (
        <Users
          onCreate={() => handleNavigate('setup-users-create')}
          onView={(row) => navigateTo(`/setup/users/view?id=${encodeURIComponent(row.id)}`)}
          onEdit={(row) => navigateTo(`/setup/users/edit?id=${encodeURIComponent(row.id)}`)}
        />
      )
    }
    if (activePage === 'setup-users-create') {
      return <CreateUser key="create" branch={region} onBack={() => handleNavigate('setup-users')} onSaved={() => handleNavigate('setup-users')} />
    }
    if (activePage === 'setup-users-view' || activePage === 'setup-users-edit') {
      const mode = activePage === 'setup-users-view' ? 'view' : 'edit'
      const id = new URLSearchParams(window.location.search).get('id') || ''
      return <CreateUser key={`${mode}-${id}`} mode={mode} user={getUserById(id)} onBack={() => handleNavigate('setup-users')} onSaved={() => handleNavigate('setup-users')} />
    }
    if (activePage === 'setup-roles') {
      return <Roles
        onCreate={() => handleNavigate('setup-roles-create')}
        onView={(row) => handleNavigate('setup-roles-view', { query: { id: row.id } })}
        onEdit={(row) => handleNavigate('setup-roles-edit', { query: { id: row.id } })}
      />
    }
    if (activePage === 'setup-roles-create') {
      return <CreateRole onBack={() => handleNavigate('setup-roles')} onSaved={() => handleNavigate('setup-roles')} />
    }
    if (activePage === 'setup-roles-view') {
      const id = new URLSearchParams(window.location.search).get('id') || ''
      return <ViewRole key={`view-${id}`} roleId={id} onBack={() => handleNavigate('setup-roles')} />
    }
    if (activePage === 'setup-roles-edit') {
      const id = new URLSearchParams(window.location.search).get('id') || ''
      return <EditRole key={`edit-${id}`} roleId={id} onBack={() => handleNavigate('setup-roles')} onSaved={() => handleNavigate('setup-roles')} />
    }
    if (activePage === 'setup-process-flow') {
      return <ProcessFlow
        onCreate={() => handleNavigate('setup-process-flow-create')}
        onView={(row) => handleNavigate('setup-process-flow-view', { query: { id: row.processId } })}
        onEdit={(row) => handleNavigate('setup-process-flow-edit', { query: { id: row.processId } })}
        onClone={(row) => handleNavigate('setup-process-flow-clone', { query: { id: row.processId } })}
      />
    }
    if (activePage === 'setup-process-flow-create') {
      return <CreateProcessFlow onBack={() => handleNavigate('setup-process-flow')} onSaved={() => handleNavigate('setup-process-flow')} />
    }
    if (activePage === 'setup-process-flow-view' || activePage === 'setup-process-flow-edit' || activePage === 'setup-process-flow-clone') {
      const mode = activePage === 'setup-process-flow-view' ? 'view' : activePage === 'setup-process-flow-clone' ? 'clone' : 'edit'
      const pathMatch = (window.location.pathname || '').match(/^\/setup\/process-flow\/(?:view|edit|clone)\/(.+)$/)
      const id = new URLSearchParams(window.location.search).get('id') || (pathMatch ? decodeURIComponent(pathMatch[1]) : '')
      return <ProcessFlowForm
        key={`${mode}-${id}`}
        mode={mode}
        processId={id}
        onBack={() => handleNavigate('setup-process-flow')}
        onSaved={() => handleNavigate('setup-process-flow')}
        onOpenEdit={(newId) => handleNavigate('setup-process-flow-edit', { query: { id: newId } })}
      />
    }
    if (activePage === 'setup-bank') {
      return <Bank
        onCreate={() => handleNavigate('setup-bank-create')}
        onView={(row) => handleNavigate('setup-bank-view', { query: { id: row.bankId } })}
        onEdit={(row) => handleNavigate('setup-bank-edit', { query: { id: row.bankId } })}
      />
    }
    if (activePage === 'setup-bank-create') {
      return <CreateBank onBack={() => handleNavigate('setup-bank')} onSaved={() => handleNavigate('setup-bank')} />
    }
    if (activePage === 'setup-bank-view' || activePage === 'setup-bank-edit') {
      const mode = activePage === 'setup-bank-view' ? 'view' : 'edit'
      const id = new URLSearchParams(window.location.search).get('id') || ''
      return <BankForm key={`${mode}-${id}`} mode={mode} bankId={id} onBack={() => handleNavigate('setup-bank')} onSaved={() => handleNavigate('setup-bank')} />
    }
    if (activePage === 'setup-branch') {
      return <Branch
        onCreate={() => handleNavigate('setup-branch-create')}
        onView={(row) => handleNavigate('setup-branch-view', { query: { id: row.branchCode } })}
        onEdit={(row) => handleNavigate('setup-branch-edit', { query: { id: row.branchCode } })}
      />
    }
    if (activePage === 'setup-branch-create') {
      return <CreateBranch onBack={() => handleNavigate('setup-branch')} onSaved={() => handleNavigate('setup-branch')} />
    }
    if (activePage === 'setup-branch-view' || activePage === 'setup-branch-edit') {
      const mode = activePage === 'setup-branch-view' ? 'view' : 'edit'
      const id = new URLSearchParams(window.location.search).get('id') || ''
      return <BranchForm key={`${mode}-${id}`} mode={mode} branchCode={id} onBack={() => handleNavigate('setup-branch')} onSaved={() => handleNavigate('setup-branch')} />
    }
    if (activePage === 'products') {
      return <Products
        onCreate={() => handleNavigate('products-create')}
        onView={(row) => handleNavigate('products-view', { query: { id: row.productId } })}
        onEdit={(row) => handleNavigate('products-edit', { query: { id: row.productId } })}
        onClone={(row) => handleNavigate('products-clone', { query: { id: row.productId } })}
      />
    }
    if (activePage === 'products-create' || activePage === 'products-view' || activePage === 'products-edit' || activePage === 'products-clone') {
      const mode = activePage === 'products-view' ? 'view' : activePage === 'products-edit' ? 'edit' : activePage === 'products-clone' ? 'clone' : 'create'
      const id = new URLSearchParams(window.location.search).get('id') || ''
      return <ProductForm key={`${mode}-${id}`} mode={mode} productId={id} onBack={() => handleNavigate('products')} onSaved={() => handleNavigate('products')} />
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

  if (authError && !user) {
    return (
      <div className="app-auth-loading" role="alert">
        <span className="app-auth-loading__text">{authError}</span>
        <button type="button" onClick={refresh}>Retry</button>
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
                              : activePage === 'shipment-create' || activePage === 'shipment-view'
                                ? 'shipment'
                                : activePage === 'invoices-freight-create' || activePage === 'invoices-freight-view' || activePage === 'invoices-freight-edit'
                                  ? 'invoices-freight'
                                  : activePage === 'payment-receipt-create' || activePage === 'payment-receipt-view'
                                    ? 'payment-receipt'
                                    : activePage.startsWith('setup-users-')
                                      ? 'setup-users'
                                      : activePage.startsWith('setup-roles-')
                                        ? 'setup-roles'
                                        : activePage === 'setup-process-flow-create'
                                          ? 'setup-process-flow'
                                          : activePage === 'setup-bank-create'
                                            ? 'setup-bank'
                                            : activePage === 'setup-branch-create'
                                              ? 'setup-branch'
                                              : activePage.startsWith('products-')
                                                ? 'products'
                                                : activePage
          }
          onNavigate={handleNavigate}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
          onHoverChange={setSidebarExpanded}
          region={region}
          onRegionChange={setRegion}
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










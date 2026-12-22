import { useState } from 'react'
import Dropdown from '../components/Dropdown'
import { getStatesForCountry, getCitiesForState } from '../data/locationData'
import CountryCodePicker from '../components/CountryCodePicker'
import './CreateDistributor.css'

const TABS = ['Basic Info', 'Other Details', 'Department POCs', 'Address', 'Banks', 'Documents', 'Comments', 'Terms']

const CS_EXECUTIVE_OPTIONS = [
  { value: 'salesrep@yzcalo.com', label: 'Sale Rep (salesrep@yzcalo.com)' },
  { value: 'ajith.cj@aaludra.com', label: 'Ajith CJ (ajith.cj@aaludra.com)' },
  { value: 'csexecutive@olipii.com', label: 'emailtest CS (csexecutive@olipii.com)' },
  { value: 'ezhilarasi@ooynib.com', label: 'test admin (ezhilarasi@ooynib.com)' },
  { value: 'newcs@gmaill.com', label: 'New CS (newcs@gmaill.com)' },
  { value: 'jack.sparrow-cs@sparkpolo.com', label: 'Jack Sparrow (jack.sparrow-cs@sparkpolo.com)' },
  { value: 'ragul.g@aaludra.com', label: 'Adams John (ragul.g@aaludra.com)' },
  { value: 'bharath@ozsaip.com', label: 'Bharath A (bharath@ozsaip.com)' },
  { value: 'harikrishnan.r@aaludra.com', label: 'Harikrishnan RD (harikrishnan.r@aaludra.com)' },
  { value: 'support@aaludra.com', label: 'Aaludra Support (support@aaludra.com)' },
  { value: 'indrazith.m@aaludra.com', label: 'Indrazith M (indrazith.m@aaludra.com)' },
]

const FINANCE_EXECUTIVE_OPTIONS = [
  { value: 'shivaji@yzcalo.com', label: 'Shivaji R (shivaji@yzcalo.com)' },
  { value: 'ezhilarasi@ooynib.com', label: 'test admin (ezhilarasi@ooynib.com)' },
  { value: 'suganyababu1110@gmail.com', label: 'Suganya Babu (suganyababu1110@gmail.com)' },
  { value: 'will.turner-fi@sparkpolo.com', label: 'Will Turner (will.turner-fi@sparkpolo.com)' },
  { value: 'ragul.g@aaludra.com', label: 'Adams John (ragul.g@aaludra.com)' },
  { value: 'designlead@ozsaip.com', label: 'Design Lead (designlead@ozsaip.com)' },
  { value: 'finance@ozsaip.com', label: 'Finance Admin (finance@ozsaip.com)' },
  { value: 'harikrishnan.r@aaludra.com', label: 'Harikrishnan RD (harikrishnan.r@aaludra.com)' },
  { value: 'support@aaludra.com', label: 'Aaludra Support (support@aaludra.com)' },
  { value: 'indrazith.m@aaludra.com', label: 'Indrazith M (indrazith.m@aaludra.com)' },
]

const ACCOUNT_TYPE_OPTIONS = [
  { value: 'National', label: 'National' },
  { value: 'Independent', label: 'Independent' },
]


const EXTRA_LOCATION_DATA = {
  'United Kingdom': {
    'England': ['London', 'Manchester', 'Birmingham', 'Leeds'],
    'Scotland': ['Edinburgh', 'Glasgow', 'Aberdeen'],
    'Wales': ['Cardiff', 'Swansea', 'Newport'],
    'Northern Ireland': ['Belfast', 'Derry'],
  },
  'Germany': {
    'Bavaria': ['Munich', 'Nuremberg', 'Augsburg'],
    'Berlin': ['Berlin'],
    'Hesse': ['Frankfurt', 'Wiesbaden'],
    'North Rhine-Westphalia': ['Cologne', 'Dusseldorf', 'Dortmund'],
  },
}

function getStates(country) {
  const fromData = getStatesForCountry(country)
  if (fromData.length) return fromData
  return Object.keys(EXTRA_LOCATION_DATA[country] || {})
}
function getCities(country, state) {
  const fromData = getCitiesForState(country, state)
  if (fromData.length) return fromData
  return (EXTRA_LOCATION_DATA[country] && EXTRA_LOCATION_DATA[country][state]) || []
}


const initialForm = {
  assignCsExecutive: '',
  assignFinanceExecutive: '',
  assignSalesExecutive: '',
  accountType: '',
  contactType: 'Distributor',
  onboardType: 'By Loomwise',
  legalBusinessName: '',
  dba: '',
  companyWebsite: '',
  contactFirstName: '',
  contactLastName: '',
  contactEmail: '',
  alternateEmail: '',
  phoneCode: '+1',
  phoneCountryIso2: 'us',
  phoneNumber: '',
  phoneExt: '',
  faxNumber: '',
  country: '',
  state: '',
  city: '',
  addressLine1: '',
  addressLine2: '',
  zipcode: '',
  salesRepresentative: '',
  membershipType: 'ASI',
  asiNumber: '',
  ppaiNumber: '',
  sageNumber: '',
  upicNumber: '',
  dcNumber: '',
  procurementSameAsPrimary: false,
  procurementFirstName: '',
  procurementLastName: '',
  procurementEmail: '',
  procurementPhoneCode: '+1',
  procurementPhoneCountryIso2: 'us',
  procurementPhoneNumber: '',
  procurementPhoneExt: '',
  apSameAsPrimary: false,
  apSameAsProcurement: false,
  apFirstName: '',
  apLastName: '',
  apEmail: '',
  apPhoneCode: '+1',
  apPhoneCountryIso2: 'us',
  apPhoneNumber: '',
  apPhoneExt: '',
  resaleCertYesNo: 'No',
  taxNumber: '',
  billingCountry: '',
  billingState: '',
  billingCity: '',
  billingAddressLine1: '',
  billingAddressLine2: '',
  billingZipcode: '',
  shippingSameAsBilling: false,
  shippingCountry: '',
  shippingState: '',
  shippingCity: '',
  shippingAddressLine1: '',
  shippingAddressLine2: '',
  shippingZipcode: '',
  salesWebsite: '',
  dnbNumber: '',
  businessStructure: '',
  dateEstablished: '',
  legalCountryOfOperation: '',
  pocs: [],
  addresses: [],
  banks: [],
  documents: [],
  comments: [],
  commentDraft: '',
  creditTermsYesNo: 'No',
  creditDays: '',
  discountYesNo: 'No',
  discountPercentage: '',
}

export default function CreateDistributor({ region, nextContactId, onCancel, onSave }) {
  const [activeTab, setActiveTab] = useState('Basic Info')
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [resaleCertFile, setResaleCertFile] = useState(null)
  const [companyLogoFile, setCompanyLogoFile] = useState(null)
  const [legalDocsFiles, setLegalDocsFiles] = useState([])
  const [toast, setToast] = useState('')
  const [basicInfoSaved, setBasicInfoSaved] = useState(false)
  const [showPocModal, setShowPocModal] = useState(false)
  const [pocForm, setPocForm] = useState({ firstName: '', lastName: '', mobile: '', email: '', department: '', status: 'Active' })
  const [showAddressModal, setShowAddressModal] = useState(false)
  const [addressForm, setAddressForm] = useState({ addressName: '', addressType: '', addressCategory: '', state: '', city: '', country: '' })
  const [showBankModal, setShowBankModal] = useState(false)
  const [bankForm, setBankForm] = useState({ bankName: '', accountNo: '', country: '', status: 'Active' })
  const [showDocModal, setShowDocModal] = useState(false)
  const [docForm, setDocForm] = useState({ documentName: '', updatedBy: '', documentType: 'External' })
  const [creditDocsFile, setCreditDocsFile] = useState(null)
  const [saving, setSaving] = useState(false)

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handlePrimaryCopyToProcurement = (checked) => {
    setForm((prev) => ({
      ...prev,
      procurementSameAsPrimary: checked,
      procurementFirstName: checked ? prev.contactFirstName : '',
      procurementLastName: checked ? prev.contactLastName : '',
      procurementEmail: checked ? prev.contactEmail : '',
      procurementPhoneCode: checked ? prev.phoneCode : prev.procurementPhoneCode,
      procurementPhoneCountryIso2: checked ? prev.phoneCountryIso2 : prev.procurementPhoneCountryIso2,
      procurementPhoneNumber: checked ? prev.phoneNumber : '',
      procurementPhoneExt: checked ? prev.phoneExt : '',
    }))
  }

  const handleApSameAsPrimary = (checked) => {
    setForm((prev) => ({
      ...prev,
      apSameAsPrimary: checked,
      apSameAsProcurement: checked ? false : prev.apSameAsProcurement,
      apFirstName: checked ? prev.contactFirstName : '',
      apLastName: checked ? prev.contactLastName : '',
      apEmail: checked ? prev.contactEmail : '',
      apPhoneCode: checked ? prev.phoneCode : prev.apPhoneCode,
      apPhoneCountryIso2: checked ? prev.phoneCountryIso2 : prev.apPhoneCountryIso2,
      apPhoneNumber: checked ? prev.phoneNumber : '',
      apPhoneExt: checked ? prev.phoneExt : '',
    }))
  }

  const handleApSameAsProcurement = (checked) => {
    setForm((prev) => ({
      ...prev,
      apSameAsProcurement: checked,
      apSameAsPrimary: checked ? false : prev.apSameAsPrimary,
      apFirstName: checked ? prev.procurementFirstName : '',
      apLastName: checked ? prev.procurementLastName : '',
      apEmail: checked ? prev.procurementEmail : '',
      apPhoneCode: checked ? prev.procurementPhoneCode : prev.apPhoneCode,
      apPhoneCountryIso2: checked ? prev.procurementPhoneCountryIso2 : prev.apPhoneCountryIso2,
      apPhoneNumber: checked ? prev.procurementPhoneNumber : '',
      apPhoneExt: checked ? prev.procurementPhoneExt : '',
    }))
  }

  const handleShippingSameAsBilling = (checked) => {
    setForm((prev) => ({
      ...prev,
      shippingSameAsBilling: checked,
      shippingCountry: checked ? prev.billingCountry : prev.shippingCountry,
      shippingState: checked ? prev.billingState : prev.shippingState,
      shippingCity: checked ? prev.billingCity : prev.shippingCity,
      shippingAddressLine1: checked ? prev.billingAddressLine1 : prev.shippingAddressLine1,
      shippingAddressLine2: checked ? prev.billingAddressLine2 : prev.shippingAddressLine2,
      shippingZipcode: checked ? prev.billingZipcode : prev.shippingZipcode,
    }))
  }

  const validateFile = (file, allowedExts, maxMB = 2) => {
    if (!file) return ''
    const ext = (file.name.split('.').pop() || '').toLowerCase()
    if (!allowedExts.includes(ext)) return `Invalid file type. Allowed: ${allowedExts.join(', ')}`
    if (file.size > maxMB * 1024 * 1024) return `File too large. Max ${maxMB}MB`
    return ''
  }

  const validate = () => {
    const e = {}
    if (!form.assignCsExecutive) e.assignCsExecutive = 'Required'
    if (!form.assignFinanceExecutive) e.assignFinanceExecutive = 'Required'
    if (!form.assignSalesExecutive) e.assignSalesExecutive = 'Required'
    if (!form.accountType) e.accountType = 'Required'
    if (!form.legalBusinessName.trim()) e.legalBusinessName = 'Required'
    if (!form.companyWebsite.trim()) e.companyWebsite = 'Required'
    if (!form.contactFirstName.trim()) e.contactFirstName = 'Required'
    if (!form.contactLastName.trim()) e.contactLastName = 'Required'
    if (!form.contactEmail.trim()) e.contactEmail = 'Required'
    if (!form.phoneNumber.trim()) e.phoneNumber = 'Required'
    if (!form.country) e.country = 'Required'
    if (!form.state) e.state = 'Required'
    if (!form.city) e.city = 'Required'
    if (!form.addressLine1.trim()) e.addressLine1 = 'Required'
    if (!form.zipcode.trim()) e.zipcode = 'Required'
    if (form.membershipType === 'ASI' && !form.asiNumber.trim()) e.asiNumber = 'Required when ASI is selected'
    if (form.membershipType === 'PPAI' && !form.ppaiNumber.trim()) e.ppaiNumber = 'Required when PPAI is selected'
    if (!form.procurementFirstName.trim()) e.procurementFirstName = 'Required'
    if (!form.procurementLastName.trim()) e.procurementLastName = 'Required'
    if (!form.procurementEmail.trim()) e.procurementEmail = 'Required'
    if (!form.apFirstName.trim()) e.apFirstName = 'Required'
    if (!form.apLastName.trim()) e.apLastName = 'Required'
    if (!form.apEmail.trim()) e.apEmail = 'Required'
    setErrors(e)
    return e
  }

  const validateOtherDetails = () => {
    const e = {}
    if (form.salesWebsite && form.salesWebsite.trim()) {
      try { new URL(form.salesWebsite) } catch { e.salesWebsite = 'Enter a valid URL (e.g. https://example.com)' }
    }
    const resaleErr = validateFile(resaleCertFile, ['docx', 'pdf'])
    if (resaleErr) e.resaleCertFile = resaleErr
    const logoErr = validateFile(companyLogoFile, ['jpg', 'jpeg', 'pdf', 'png'])
    if (logoErr) e.companyLogoFile = logoErr
    legalDocsFiles.forEach((f, i) => {
      const err = validateFile(f, ['docx', 'pdf'])
      if (err) e[`legalDoc_${i}`] = err
    })
    setErrors(e)
    return e
  }

  const buildContactPayload = () => ({
    ...form,
    id: nextContactId,
    onboardType: form.onboardType || 'By Loomwise',
    contactType: form.contactType || 'Distributor',
    legalName: form.legalBusinessName || 'New Distributor',
    email: form.contactEmail || '',
    status: 'Active',
    requestedOn: new Date().toISOString(),
    createdBy: 'You',
  })

  const handleSaveContinue = async () => {
    const e = validate()
    if (Object.keys(e).length > 0) {
      const firstKey = Object.keys(e)[0]
      const el = document.querySelector(`[name="${firstKey}"]`) || document.querySelector(`[data-field="${firstKey}"]`)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    if (saving) return
    setSaving(true)
    try {
      const payload = buildContactPayload()
      await onSave(payload)
    } finally {
      setSaving(false)
    }
  }

  const handleNotifyFinance = () => {
    const e = validateOtherDetails()
    if (Object.keys(e).length > 0) {
      const firstKey = Object.keys(e)[0]
      const el = document.querySelector(`[name="${firstKey}"], [data-field="${firstKey}"]`)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    setToast('Finance team notified')
    setTimeout(() => setToast(''), 2500)
    setActiveTab('Department POCs')
  }

  const addPoc = () => {
    setForm((prev) => ({ ...prev, pocs: [...prev.pocs, { ...pocForm, id: Date.now() }] }))
    setPocForm({ firstName: '', lastName: '', mobile: '', email: '', department: '', status: 'Active' })
    setShowPocModal(false)
  }
  const addAddress = () => {
    setForm((prev) => ({ ...prev, addresses: [...prev.addresses, { ...addressForm, id: Date.now(), updatedBy: 'You' }] }))
    setAddressForm({ addressName: '', addressType: '', addressCategory: '', state: '', city: '', country: '' })
    setShowAddressModal(false)
  }
  const addBank = () => {
    setForm((prev) => ({ ...prev, banks: [...prev.banks, { ...bankForm, id: Date.now() }] }))
    setBankForm({ bankName: '', accountNo: '', country: '', status: 'Active' })
    setShowBankModal(false)
  }
  const addDocument = () => {
    setForm((prev) => ({ ...prev, documents: [...prev.documents, { ...docForm, id: `DOC-${String(prev.documents.length + 1).padStart(4, '0')}`, updatedBy: 'You • 16 Jan 2026 • 05.30 pm' }] }))
    setDocForm({ documentName: '', updatedBy: '', documentType: 'External' })
    setShowDocModal(false)
  }
  const addComment = () => {
    if (!form.commentDraft.trim()) return
    setForm((prev) => ({ ...prev, comments: [{ id: Date.now(), author: 'You', time: new Date().toLocaleString(), text: prev.commentDraft.trim() }, ...prev.comments], commentDraft: '' }))
  }
  const handleSaveOnboard = async () => {
    if (saving) return
    setSaving(true)
    try {
      const payload = buildContactPayload()
      await onSave(payload)
    } finally {
      setSaving(false)
    }
  }

  const isApDisabled = form.apSameAsPrimary || form.apSameAsProcurement
  const isProcDisabled = form.procurementSameAsPrimary

  return (
    <div className="create-distributor">
      {toast && <div className="cd-toast" role="status">{toast}</div>}
      <div className="create-distributor__breadcrumb">
        <button type="button" className="create-distributor__breadcrumb-link" onClick={onCancel}>Contacts</button>
        <span>{'>'}</span>
        <span>New Distributor</span>
      </div>

      <div className="create-distributor__tabs" role="tablist" aria-label="Distributor form tabs">
        {TABS.map((tab) => (
          <button key={tab} type="button" role="tab" aria-selected={activeTab === tab} className={`create-distributor__tab ${activeTab === tab ? 'create-distributor__tab--active' : ''}`} onClick={() => setActiveTab(tab)}>
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'Other Details' && (
        <form className="create-distributor__card" onSubmit={(e) => e.preventDefault()}>
          <section className="cd-section">
            <h3 className="cd-section__title">Financial Details</h3>
            <div className="cd-grid">
              <div className="cd-field cd-field--span3">
                <span className="cd-label">I'm a branded merchandise distributor and will upload my resale certificate (tax-exempt).</span>
                <div className="cd-radio-row">
                  <label className="cd-radio"><input type="radio" name="resaleCertYesNo" value="Yes" checked={form.resaleCertYesNo === 'Yes'} onChange={(e) => setField('resaleCertYesNo', e.target.value)} /> Yes</label>
                  <label className="cd-radio"><input type="radio" name="resaleCertYesNo" value="No" checked={form.resaleCertYesNo === 'No'} onChange={(e) => setField('resaleCertYesNo', e.target.value)} /> No</label>
                </div>
              </div>
              <div className="cd-field cd-field--span2" data-field="resaleCertFile">
                <span className="cd-label">Sales Tax Exemption Certificate</span>
                <label className={`cd-filebox ${form.resaleCertYesNo !== 'Yes' ? 'cd-filebox--disabled' : ''}`}>
                  <span className="cd-filebox__icon" aria-hidden="true">📄</span>
                  <span className={`cd-filebox__text ${resaleCertFile ? 'cd-filebox__text--value' : ''}`}>{resaleCertFile ? resaleCertFile.name : 'Choose File'}</span>
                  <span className="cd-filebox__icon" aria-hidden="true">⬆</span>
                  <input type="file" name="resaleCertFile" className="cd-filebox__input" disabled={form.resaleCertYesNo !== 'Yes'} accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => {
                    const f = e.target.files && e.target.files[0]
                    if (!f) { setResaleCertFile(null); return }
                    const err = validateFile(f, ['docx', 'pdf'])
                    setErrors((prev) => ({ ...prev, resaleCertFile: err }))
                    if (!err) setResaleCertFile(f); else setResaleCertFile(null)
                  }} />
                </label>
                <span className="cd-help">Accepted file format - docx, pdf (max size - 2MB)</span>
                {errors.resaleCertFile && <span className="cd-error">{errors.resaleCertFile}</span>}
              </div>
              <label className="cd-field">
                <span className="cd-label">Tax Number</span>
                <input className="cd-input" name="taxNumber" value={form.taxNumber} onChange={(e) => setField('taxNumber', e.target.value)} placeholder="Enter tax number" />
              </label>
            </div>
          </section>
          <section className="cd-section">
            <h3 className="cd-section__title">Billing Address</h3>
            <div className="cd-grid">
              <label className="cd-field">
                <span className="cd-label">Country</span>
                <select className="cd-input" value={form.billingCountry} onChange={(e) => { setField('billingCountry', e.target.value); setField('billingState', ''); setField('billingCity', ''); if (form.shippingSameAsBilling) handleShippingSameAsBilling(true) }}>
                  <option value="">Enter Country</option>
                  <option value="USA">United States</option>
                  <option value="UK">United Kingdom</option>
                  <option value="DE">Germany</option>
                </select>
              </label>
              <label className="cd-field">
                <span className="cd-label">State</span>
                <input className="cd-input" value={form.billingState} onChange={(e) => setField('billingState', e.target.value)} placeholder="Enter State" disabled={!form.billingCountry} />
              </label>
              <label className="cd-field">
                <span className="cd-label">City</span>
                <input className="cd-input" value={form.billingCity} onChange={(e) => setField('billingCity', e.target.value)} placeholder="Enter City" disabled={!form.billingState} />
              </label>
              <label className="cd-field">
                <span className="cd-label">Address Line 1</span>
                <input className="cd-input" value={form.billingAddressLine1} onChange={(e) => setField('billingAddressLine1', e.target.value)} placeholder="Enter Address Line 1" />
              </label>
              <label className="cd-field">
                <span className="cd-label">Address Line 2</span>
                <input className="cd-input" value={form.billingAddressLine2} onChange={(e) => setField('billingAddressLine2', e.target.value)} placeholder="Enter Address Line 2" />
              </label>
              <label className="cd-field">
                <span className="cd-label">Zipcode</span>
                <input className="cd-input" value={form.billingZipcode} onChange={(e) => setField('billingZipcode', e.target.value)} placeholder="Enter your zip code" />
              </label>
              <div className="cd-field cd-field--span3">
                <label className="cd-checkbox"><input type="checkbox" checked={form.shippingSameAsBilling} onChange={(e) => handleShippingSameAsBilling(e.target.checked)} /><span>Shipping Address same as Billing Address</span></label>
              </div>
            </div>
          </section>
          <section className="cd-section">
            <h3 className="cd-section__title">Shipping Address</h3>
            <div className="cd-grid">
              <label className="cd-field">
                <span className="cd-label">Country</span>
                <select className="cd-input" value={form.shippingCountry} onChange={(e) => setField('shippingCountry', e.target.value)} disabled={form.shippingSameAsBilling}>
                  <option value="">Enter Country</option>
                  <option value="USA">United States</option>
                  <option value="UK">United Kingdom</option>
                  <option value="DE">Germany</option>
                </select>
              </label>
              <label className="cd-field">
                <span className="cd-label">State</span>
                <input className="cd-input" value={form.shippingState} onChange={(e) => setField('shippingState', e.target.value)} placeholder="Enter State" disabled={form.shippingSameAsBilling} />
              </label>
              <label className="cd-field">
                <span className="cd-label">City</span>
                <input className="cd-input" value={form.shippingCity} onChange={(e) => setField('shippingCity', e.target.value)} placeholder="Enter City" disabled={form.shippingSameAsBilling} />
              </label>
              <label className="cd-field">
                <span className="cd-label">Address Line 1</span>
                <input className="cd-input" value={form.shippingAddressLine1} onChange={(e) => setField('shippingAddressLine1', e.target.value)} placeholder="Enter Address Line 1" disabled={form.shippingSameAsBilling} />
              </label>
              <label className="cd-field">
                <span className="cd-label">Address Line 2</span>
                <input className="cd-input" value={form.shippingAddressLine2} onChange={(e) => setField('shippingAddressLine2', e.target.value)} placeholder="Enter Address Line 2" disabled={form.shippingSameAsBilling} />
              </label>
              <label className="cd-field">
                <span className="cd-label">Zipcode</span>
                <input className="cd-input" value={form.shippingZipcode} onChange={(e) => setField('shippingZipcode', e.target.value)} placeholder="Enter your zip code" disabled={form.shippingSameAsBilling} />
              </label>
            </div>
          </section>
          <section className="cd-section">
            <h3 className="cd-section__title">Branding & Design Assets</h3>
            <div className="cd-grid">
              <div className="cd-field cd-field--span2" data-field="companyLogoFile">
                <span className="cd-label">Company Logo</span>
                <label className="cd-filebox">
                  <span className="cd-filebox__icon" aria-hidden="true">📄</span>
                  <span className={`cd-filebox__text ${companyLogoFile ? 'cd-filebox__text--value' : ''}`}>{companyLogoFile ? companyLogoFile.name : 'Choose File'}</span>
                  <span className="cd-filebox__icon" aria-hidden="true">⬆</span>
                  <input type="file" name="companyLogoFile" className="cd-filebox__input" accept=".jpg,.jpeg,.pdf,.png,image/jpeg,image/png,application/pdf" onChange={(e) => {
                    const f = e.target.files && e.target.files[0]
                    if (!f) { setCompanyLogoFile(null); return }
                    const err = validateFile(f, ['jpg', 'jpeg', 'pdf', 'png'])
                    setErrors((prev) => ({ ...prev, companyLogoFile: err }))
                    if (!err) setCompanyLogoFile(f); else setCompanyLogoFile(null)
                  }} />
                </label>
                <span className="cd-help">Accepted file format - jpg, jpeg, pdf, png (max size - 2MB)</span>
                {companyLogoFile && !errors.companyLogoFile && (
                  <div className="cd-file-picked"><span>{companyLogoFile.name}</span><button type="button" className="cd-file-remove" onClick={() => setCompanyLogoFile(null)} aria-label="Remove logo file">×</button></div>
                )}
                {errors.companyLogoFile && <span className="cd-error">{errors.companyLogoFile}</span>}
              </div>
            </div>
          </section>
          <section className="cd-section">
            <h3 className="cd-section__title">Sales</h3>
            <div className="cd-grid">
              <label className="cd-field">
                <span className="cd-label">Company Website</span>
                <input className="cd-input" name="salesWebsite" value={form.salesWebsite} onChange={(e) => setField('salesWebsite', e.target.value)} placeholder="Enter company website (e.g., https://example.com)" />
                {errors.salesWebsite && <span className="cd-error">{errors.salesWebsite}</span>}
              </label>
              <label className="cd-field"><span className="cd-label">Dun & Bradstreet Number</span><input className="cd-input" value={form.dnbNumber} onChange={(e) => setField('dnbNumber', e.target.value)} placeholder="Enter D&B number" /></label>
              <label className="cd-field"><span className="cd-label">Business Structure</span><input className="cd-input" value={form.businessStructure} onChange={(e) => setField('businessStructure', e.target.value)} placeholder="Enter business structure (e.g., LLC, Inc.)" /></label>
              <label className="cd-field"><span className="cd-label">Date Established</span><input className="cd-input" type="date" value={form.dateEstablished} onChange={(e) => setField('dateEstablished', e.target.value)} /></label>
            </div>
          </section>
          <section className="cd-section">
            <h3 className="cd-section__title">Legal & Compliance</h3>
            <div className="cd-grid">
              <div className="cd-field cd-field--span2" data-field="legalDocsFiles">
                <span className="cd-label">Upload Documents</span>
                <label className="cd-filebox">
                  <span className="cd-filebox__icon" aria-hidden="true">📄</span>
                  <span className="cd-filebox__text">Choose Files</span>
                  <span className="cd-filebox__icon" aria-hidden="true">⬆</span>
                  <input type="file" multiple className="cd-filebox__input" accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => {
                    const files = Array.from(e.target.files || [])
                    const newErrors = { ...errors }
                    files.forEach((f, idx) => {
                      const err = validateFile(f, ['docx', 'pdf'])
                      if (err) newErrors[`legalDoc_${legalDocsFiles.length + idx}`] = err
                    })
                    const valid = files.filter((f) => !validateFile(f, ['docx', 'pdf']))
                    setErrors(newErrors)
                    setLegalDocsFiles((prev) => [...prev, ...valid])
                    e.target.value = ''
                  }} />
                </label>
                <span className="cd-help">Accepted file format - docx, pdf (max size - 2MB)</span>
                {legalDocsFiles.length > 0 && (
                  <ul className="cd-file-list">
                    {legalDocsFiles.map((f, i) => (
                      <li key={`${f.name}-${i}`} className="cd-file-list__item"><span>{f.name}</span><button type="button" className="cd-file-remove" onClick={() => setLegalDocsFiles((prev) => prev.filter((_, idx) => idx !== i))} aria-label={`Remove ${f.name}`}>×</button></li>
                    ))}
                  </ul>
                )}
              </div>
              <label className="cd-field"><span className="cd-label">Country of Operation</span><select className="cd-input" value={form.legalCountryOfOperation} onChange={(e) => setField('legalCountryOfOperation', e.target.value)}><option value="">Select Country</option><option value="USA">United States</option><option value="UK">United Kingdom</option><option value="DE">Germany</option></select></label>
            </div>
          </section>
          <div className="cd-footer"><button type="button" className="cd-btn cd-btn--primary" onClick={handleNotifyFinance}>Notify to Finance</button></div>
        </form>
      )}

      {activeTab === 'Basic Info' && (
        <form className="create-distributor__card" onSubmit={(e) => e.preventDefault()}>
          <section className="cd-section">
            <h3 className="cd-section__title">Internal Tracking</h3>
            <div className="cd-grid">
              <label className="cd-field"><span className="cd-label">Assign Branch<span className="required-star">*</span></span><input className="cd-input cd-input--readonly" value={region} readOnly name="assignBranch" /></label>
              <div className="cd-field" data-field="assignCsExecutive">
                <span className="cd-label">Assign CS Executive<span className="required-star">*</span></span>
                <Dropdown id="cd-assignCsExecutive" label="Assign CS Executive" className="cd-select-dropdown" placeholder="Select CS Executive" value={form.assignCsExecutive} searchable searchPlaceholder="Search..." options={CS_EXECUTIVE_OPTIONS} onChange={(val) => { setField('assignCsExecutive', val); setErrors((p) => ({...p, assignCsExecutive:''})) }} />
                {errors.assignCsExecutive && <span className="cd-error">{errors.assignCsExecutive}</span>}
              </div>
              <div className="cd-field" data-field="assignFinanceExecutive">
                <span className="cd-label">Assign Finance Executive<span className="required-star">*</span></span>
                <Dropdown id="cd-assignFinanceExecutive" label="Assign Finance Executive" className="cd-select-dropdown" placeholder="Select Finance Executive" value={form.assignFinanceExecutive} searchable searchPlaceholder="Search..." options={FINANCE_EXECUTIVE_OPTIONS} onChange={(val) => { setField('assignFinanceExecutive', val); setErrors((p) => ({...p, assignFinanceExecutive:''})) }} />
                {errors.assignFinanceExecutive && <span className="cd-error">{errors.assignFinanceExecutive}</span>}
              </div>
              <div className="cd-field" data-field="assignSalesExecutive">
                <span className="cd-label">Assign Sales Executive<span className="required-star">*</span></span>
                <Dropdown id="cd-assignSalesExecutive" label="Assign Sales Executive" className="cd-select-dropdown" placeholder="Select Sales Executive" value={form.assignSalesExecutive} searchable searchPlaceholder="Search..." options={CS_EXECUTIVE_OPTIONS} onChange={(val) => { setField('assignSalesExecutive', val); setErrors((p) => ({...p, assignSalesExecutive:''})) }} />
                {errors.assignSalesExecutive && <span className="cd-error">{errors.assignSalesExecutive}</span>}
              </div>
              <div className="cd-field" data-field="accountType">
                <span className="cd-label">Account Type<span className="required-star">*</span></span>
                <Dropdown id="cd-accountType" label="Account Type" className="cd-select-dropdown" placeholder="Select Account Type" value={form.accountType} searchable searchPlaceholder="Search..." options={ACCOUNT_TYPE_OPTIONS} onChange={(val) => { setField('accountType', val); setErrors((p) => ({...p, accountType:''})) }} />
                {errors.accountType && <span className="cd-error">{errors.accountType}</span>}
              </div>
            </div>
          </section>
          <section className="cd-section">
            <h3 className="cd-section__title">Company Information</h3>
            <div className="cd-grid">
              <label className="cd-field"><span className="cd-label">Contact ID</span><input className="cd-input cd-input--readonly" value={nextContactId} readOnly name="contactId" /></label>
              <label className="cd-field"><span className="cd-label">Contact Type<span className="required-star">*</span></span><input className="cd-input cd-input--readonly" value="Distributor" readOnly name="contactType" /></label>
              <label className="cd-field"><span className="cd-label">Onboard Type<span className="required-star">*</span></span><input className="cd-input cd-input--readonly" value="By Loomwise" readOnly name="onboardType" /></label>
              <label className="cd-field"><span className="cd-label">Legal Business Name<span className="required-star">*</span></span><input className="cd-input" name="legalBusinessName" value={form.legalBusinessName} onChange={(e) => setField('legalBusinessName', e.target.value)} placeholder="Enter your legal name" />{errors.legalBusinessName && <span className="cd-error">{errors.legalBusinessName}</span>}</label>
              <label className="cd-field"><span className="cd-label">Doing Business As(DBA)</span><input className="cd-input" name="dba" value={form.dba} onChange={(e) => setField('dba', e.target.value)} placeholder="Enter doing business as" /></label>
              <label className="cd-field"><span className="cd-label">Company Website<span className="required-star">*</span></span><input className="cd-input" name="companyWebsite" value={form.companyWebsite} onChange={(e) => setField('companyWebsite', e.target.value)} placeholder="Enter your website URL" />{errors.companyWebsite && <span className="cd-error">{errors.companyWebsite}</span>}</label>
              <label className="cd-field"><span className="cd-label">Contact First Name<span className="required-star">*</span></span><input className="cd-input" name="contactFirstName" value={form.contactFirstName} onChange={(e) => setField('contactFirstName', e.target.value)} placeholder="Enter your first name" />{errors.contactFirstName && <span className="cd-error">{errors.contactFirstName}</span>}</label>
              <label className="cd-field"><span className="cd-label">Contact Last Name<span className="required-star">*</span></span><input className="cd-input" name="contactLastName" value={form.contactLastName} onChange={(e) => setField('contactLastName', e.target.value)} placeholder="Enter your last name" />{errors.contactLastName && <span className="cd-error">{errors.contactLastName}</span>}</label>
              <label className="cd-field"><span className="cd-label">Contact Email<span className="required-star">*</span></span><input className="cd-input" name="contactEmail" type="email" value={form.contactEmail} onChange={(e) => setField('contactEmail', e.target.value)} placeholder="Enter your email address" />{errors.contactEmail && <span className="cd-error">{errors.contactEmail}</span>}</label>
              <label className="cd-field"><span className="cd-label">Enter alternate email address</span><input className="cd-input" name="alternateEmail" value={form.alternateEmail} onChange={(e) => setField('alternateEmail', e.target.value)} placeholder="Enter alternate email address" /></label>
              <label className="cd-field cd-field--span2"><span className="cd-label">Phone Number<span className="required-star">*</span></span><div className="cd-phone-row"><CountryCodePicker valueIso2={form.phoneCountryIso2} ariaLabel="Phone country code" onChange={(c) => { setField('phoneCountryIso2', c.iso2); setField('phoneCode', c.dialCode) }} /><input className="cd-input" name="phoneNumber" value={form.phoneNumber} onChange={(e) => setField('phoneNumber', e.target.value)} placeholder="Enter phone number" /><input className="cd-input cd-input--ext" value={form.phoneExt} onChange={(e) => setField('phoneExt', e.target.value)} placeholder="Ext" aria-label="Phone extension" /></div>{errors.phoneNumber && <span className="cd-error">{errors.phoneNumber}</span>}</label>
              <label className="cd-field"><span className="cd-label">Fax Number</span><input className="cd-input" name="faxNumber" value={form.faxNumber} onChange={(e) => setField('faxNumber', e.target.value)} placeholder="Enter your fax number" /></label>
              <label className="cd-field"><span className="cd-label">Country<span className="required-star">*</span></span><select className="cd-input" name="country" value={form.country} onChange={(e) => { setField('country', e.target.value); setField('state', ''); setField('city', ''); setErrors((p) => ({...p, country:'', state:'', city:''})) }}><option value="">Select Country</option><option value="United States">United States</option><option value="United Kingdom">United Kingdom</option><option value="Germany">Germany</option></select>{errors.country && <span className="cd-error">{errors.country}</span>}</label>
              <div className="cd-field" data-field="state">
                <span className="cd-label">State<span className="required-star">*</span></span>
                <Dropdown
                  id="cd-state"
                  label="State"
                  className="cd-select-dropdown"
                  placeholder="Select State"
                  value={form.state}
                  disabled={!form.country}
                  searchable
                  searchPlaceholder="Search state"
                  options={getStates(form.country).map((s) => ({ value: s, label: s }))}
                  onChange={(val) => { setField('state', val); setField('city', ''); setErrors((p) => ({...p, state:'', city:''})) }}
                />
                {errors.state && <span className="cd-error">{errors.state}</span>}
              </div>
              <div className="cd-field" data-field="city">
                <span className="cd-label">City<span className="required-star">*</span></span>
                <Dropdown
                  id="cd-city"
                  label="City"
                  className="cd-select-dropdown"
                  placeholder="Select City"
                  value={form.city}
                  disabled={!form.state}
                  searchable
                  searchPlaceholder="Search city"
                  options={getCities(form.country, form.state).map((c) => ({ value: c, label: c }))}
                  onChange={(val) => { setField('city', val); setErrors((p) => ({...p, city:''})) }}
                />
                {errors.city && <span className="cd-error">{errors.city}</span>}
              </div>
              <label className="cd-field"><span className="cd-label">Address Line 1<span className="required-star">*</span></span><input className="cd-input" name="addressLine1" value={form.addressLine1} onChange={(e) => setField('addressLine1', e.target.value)} placeholder="Enter Address Line 1" />{errors.addressLine1 && <span className="cd-error">{errors.addressLine1}</span>}</label>
              <label className="cd-field"><span className="cd-label">Address Line 2</span><input className="cd-input" name="addressLine2" value={form.addressLine2} onChange={(e) => setField('addressLine2', e.target.value)} placeholder="Enter Address Line 2" /></label>
              <label className="cd-field"><span className="cd-label">Zipcode<span className="required-star">*</span></span><input className="cd-input" name="zipcode" value={form.zipcode} onChange={(e) => setField('zipcode', e.target.value)} placeholder="Enter your zip code" />{errors.zipcode && <span className="cd-error">{errors.zipcode}</span>}</label>
              <label className="cd-field"><span className="cd-label">Loomwise Sales Representative</span><input className="cd-input" name="salesRepresentative" value={form.salesRepresentative} onChange={(e) => setField('salesRepresentative', e.target.value)} placeholder="Enter Loomwise Sales Representative" /></label>
            </div>
          </section>
          <section className="cd-section">
            <h3 className="cd-section__title">Promotional IDs</h3>
            <div className="cd-grid">
              <div className="cd-field cd-field--span3"><span className="cd-label">Membership Type<span className="required-star">*</span></span><div className="cd-radio-row"><label className="cd-radio"><input type="radio" name="membershipType" value="ASI" checked={form.membershipType === 'ASI'} onChange={(e) => setField('membershipType', e.target.value)} /> ASI</label><label className="cd-radio"><input type="radio" name="membershipType" value="PPAI" checked={form.membershipType === 'PPAI'} onChange={(e) => setField('membershipType', e.target.value)} /> PPAI</label></div></div>
              <label className="cd-field"><span className="cd-label">ASI Number<span className="required-star">*</span></span><input className="cd-input" name="asiNumber" value={form.asiNumber} onChange={(e) => setField('asiNumber', e.target.value)} placeholder="Enter ASI Number" disabled={form.membershipType !== 'ASI'} />{errors.asiNumber && <span className="cd-error">{errors.asiNumber}</span>}</label>
              <label className="cd-field"><span className="cd-label">PPAI Number</span><input className="cd-input" name="ppaiNumber" value={form.ppaiNumber} onChange={(e) => setField('ppaiNumber', e.target.value)} placeholder="Enter PPAI Number" disabled={form.membershipType !== 'PPAI'} />{errors.ppaiNumber && <span className="cd-error">{errors.ppaiNumber}</span>}</label>
              <label className="cd-field"><span className="cd-label">SAGE Number</span><input className="cd-input" name="sageNumber" value={form.sageNumber} onChange={(e) => setField('sageNumber', e.target.value)} placeholder="Enter SAGE Number" /></label>
              <label className="cd-field"><span className="cd-label">UPIC Number</span><input className="cd-input" name="upicNumber" value={form.upicNumber} onChange={(e) => setField('upicNumber', e.target.value)} placeholder="Enter UPIC Number" /></label>
              <label className="cd-field"><span className="cd-label">DC Number</span><input className="cd-input" name="dcNumber" value={form.dcNumber} onChange={(e) => setField('dcNumber', e.target.value)} placeholder="Enter DC Number" /></label>
            </div>
          </section>
          <section className="cd-section">
            <h3 className="cd-section__title">Procurement</h3>
            <div className="cd-grid">
              <div className="cd-field cd-field--span3"><label className="cd-checkbox"><input type="checkbox" checked={form.procurementSameAsPrimary} onChange={(e) => handlePrimaryCopyToProcurement(e.target.checked)} /><span>Procurement contact is the same as the Primary contact</span></label></div>
              <label className="cd-field"><span className="cd-label">Procurement First Name<span className="required-star">*</span></span><input className="cd-input" name="procurementFirstName" value={form.procurementFirstName} onChange={(e) => setField('procurementFirstName', e.target.value)} placeholder="Enter Procurement First Name" disabled={isProcDisabled} />{errors.procurementFirstName && <span className="cd-error">{errors.procurementFirstName}</span>}</label>
              <label className="cd-field"><span className="cd-label">Procurement Last Name<span className="required-star">*</span></span><input className="cd-input" name="procurementLastName" value={form.procurementLastName} onChange={(e) => setField('procurementLastName', e.target.value)} placeholder="Enter Procurement Last Name" disabled={isProcDisabled} />{errors.procurementLastName && <span className="cd-error">{errors.procurementLastName}</span>}</label>
              <label className="cd-field"><span className="cd-label">Procurement Email<span className="required-star">*</span></span><input className="cd-input" name="procurementEmail" type="email" value={form.procurementEmail} onChange={(e) => setField('procurementEmail', e.target.value)} placeholder="Enter Procurement Email" disabled={isProcDisabled} />{errors.procurementEmail && <span className="cd-error">{errors.procurementEmail}</span>}</label>
              <label className="cd-field cd-field--span2"><span className="cd-label">Procurement Phone Number</span><div className="cd-phone-row"><CountryCodePicker valueIso2={form.procurementPhoneCountryIso2} ariaLabel="Procurement phone country code" disabled={isProcDisabled} onChange={(c) => { setField('procurementPhoneCountryIso2', c.iso2); setField('procurementPhoneCode', c.dialCode) }} /><input className="cd-input" value={form.procurementPhoneNumber} onChange={(e) => setField('procurementPhoneNumber', e.target.value)} placeholder="Enter Procurement Phone Number" disabled={isProcDisabled} /><input className="cd-input cd-input--ext" value={form.procurementPhoneExt} onChange={(e) => setField('procurementPhoneExt', e.target.value)} placeholder="Ext" disabled={isProcDisabled} aria-label="Procurement phone extension" /></div></label>
            </div>
          </section>
          <section className="cd-section">
            <h3 className="cd-section__title">Accounts Payable</h3>
            <div className="cd-grid">
              <div className="cd-field cd-field--span3"><label className="cd-checkbox"><input type="checkbox" checked={form.apSameAsPrimary} onChange={(e) => handleApSameAsPrimary(e.target.checked)} /><span>Accounts Payable contact is the same as the Primary Contact</span></label><label className="cd-checkbox"><input type="checkbox" checked={form.apSameAsProcurement} onChange={(e) => handleApSameAsProcurement(e.target.checked)} /><span>Accounts Payable contact is the same as the Procurement Contact</span></label></div>
              <label className="cd-field"><span className="cd-label">AP First Name<span className="required-star">*</span></span><input className="cd-input" name="apFirstName" value={form.apFirstName} onChange={(e) => setField('apFirstName', e.target.value)} placeholder="Enter AP First Name" disabled={isApDisabled} />{errors.apFirstName && <span className="cd-error">{errors.apFirstName}</span>}</label>
              <label className="cd-field"><span className="cd-label">AP Last Name<span className="required-star">*</span></span><input className="cd-input" name="apLastName" value={form.apLastName} onChange={(e) => setField('apLastName', e.target.value)} placeholder="Enter AP Last Name" disabled={isApDisabled} />{errors.apLastName && <span className="cd-error">{errors.apLastName}</span>}</label>
              <label className="cd-field"><span className="cd-label">AP Email<span className="required-star">*</span></span><input className="cd-input" name="apEmail" type="email" value={form.apEmail} onChange={(e) => setField('apEmail', e.target.value)} placeholder="Enter AP Email" disabled={isApDisabled} />{errors.apEmail && <span className="cd-error">{errors.apEmail}</span>}</label>
              <label className="cd-field cd-field--span2"><span className="cd-label">AP Phone Number</span><div className="cd-phone-row"><CountryCodePicker valueIso2={form.apPhoneCountryIso2} ariaLabel="AP phone country code" disabled={isApDisabled} onChange={(c) => { setField('apPhoneCountryIso2', c.iso2); setField('apPhoneCode', c.dialCode) }} /><input className="cd-input" value={form.apPhoneNumber} onChange={(e) => setField('apPhoneNumber', e.target.value)} placeholder="Enter AP Phone Number" disabled={isApDisabled} /><input className="cd-input cd-input--ext" value={form.apPhoneExt} onChange={(e) => setField('apPhoneExt', e.target.value)} placeholder="Ext" disabled={isApDisabled} aria-label="AP phone extension" /></div></label>
            </div>
          </section>
          <div className="cd-footer">
            <button type="button" className="cd-btn cd-btn--outline" onClick={onCancel}>Cancel</button>
            <button type="button" className="cd-btn cd-btn--primary" onClick={handleSaveContinue} disabled={saving}>{saving ? 'Saving...' : 'Save & Continue'}</button>
          </div>
        </form>
      )}

      {activeTab === 'Department POCs' && (
        <div className="create-distributor__card cd-tab-panel">
          <div className="cd-tab-toolbar">
            <div className="cd-tab-toolbar__left">
              <input className="cd-input cd-tab-search" placeholder="Search…" aria-label="Search POCs" />
              <button type="button" className="cd-btn cd-btn--outline">Filter</button>
            </div>
            <button type="button" className="cd-btn cd-btn--primary" onClick={() => setShowPocModal(true)}>+ New POC</button>
          </div>
          {form.pocs.length === 0 ? (
            <div className="contacts-empty"><p className="contacts-empty__text">No POCs yet</p><button className="cd-btn cd-btn--primary" type="button" onClick={() => setShowPocModal(true)}>+ New POC</button></div>
          ) : (
            <div className="datatable__scroll"><table className="datatable__table"><thead><tr><th>First Name ⇅</th><th>Last Name ⇅</th><th>Mobile Number</th><th>Email ⇅</th><th>Department ⇅</th><th>Status ⇅</th><th></th></tr></thead><tbody>{form.pocs.map((p) => (<tr key={p.id}><td>{p.firstName}</td><td>{p.lastName}</td><td>{p.mobile}</td><td>{p.email}</td><td>{p.department}</td><td><span className={`cd-status-pill ${p.status === 'Active' ? 'cd-status-pill--active' : 'cd-status-pill--inactive'}`}>{p.status}</span></td><td><button className="contacts__row-action" type="button" aria-label="Actions">⋮</button></td></tr>))}</tbody></table></div>
          )}
          <div className="cd-tab-footer"><span>Show: <select className="cd-input" style={{width:'auto',display:'inline-block',padding:'4px 8px'}}><option>10</option><option>25</option><option>50</option></select></span><span>« ‹ 1 › »</span></div>
        </div>
      )}

      {activeTab === 'Address' && (
        <div className="create-distributor__card cd-tab-panel">
          <div className="cd-tab-toolbar">
            <div className="cd-tab-toolbar__left">
              <input className="cd-input cd-tab-search" placeholder="Search…" aria-label="Search addresses" />
              <button type="button" className="cd-btn cd-btn--outline">Filter</button>
            </div>
            <button type="button" className="cd-btn cd-btn--primary" onClick={() => setShowAddressModal(true)}>+ New Address</button>
          </div>
          {form.addresses.length === 0 ? (
            <div className="contacts-empty"><p className="contacts-empty__text">No addresses yet</p><button className="cd-btn cd-btn--primary" type="button" onClick={() => setShowAddressModal(true)}>+ New Address</button></div>
          ) : (
            <div className="datatable__scroll"><table className="datatable__table"><thead><tr><th>Address Name ⇅</th><th>Address Type ⇅</th><th>Address Category ⇅</th><th>State ⇅</th><th>City ⇅</th><th>Country ⇅</th><th>Updated By</th><th></th></tr></thead><tbody>{form.addresses.map((a) => (<tr key={a.id}><td>{a.addressName}</td><td>{a.addressType}</td><td>{a.addressCategory}</td><td>{a.state}</td><td>{a.city}</td><td>{a.country}</td><td>{a.updatedBy}</td><td><button className="contacts__row-action" type="button" aria-label="Actions">⋮</button></td></tr>))}</tbody></table></div>
          )}
          <div className="cd-tab-footer"><span>Show: <select className="cd-input" style={{width:'auto',display:'inline-block',padding:'4px 8px'}}><option>10</option><option>25</option><option>50</option></select></span><span>« ‹ 1 › »</span></div>
        </div>
      )}

      {activeTab === 'Banks' && (
        <div className="create-distributor__card cd-tab-panel">
          <div className="cd-tab-toolbar">
            <div className="cd-tab-toolbar__left">
              <input className="cd-input cd-tab-search" placeholder="Search…" aria-label="Search banks" />
              <button type="button" className="cd-btn cd-btn--outline">Filter</button>
            </div>
            <button type="button" className="cd-btn cd-btn--primary" onClick={() => setShowBankModal(true)}>+ New Bank</button>
          </div>
          {form.banks.length === 0 ? (
            <div className="contacts-empty"><p className="contacts-empty__text">No banks yet</p><button className="cd-btn cd-btn--primary" type="button" onClick={() => setShowBankModal(true)}>+ New Bank</button></div>
          ) : (
            <div className="datatable__scroll"><table className="datatable__table"><thead><tr><th>Bank Name ⇅</th><th>Account No</th><th>Country ⇅</th><th>Status ⇅</th><th></th></tr></thead><tbody>{form.banks.map((b) => (<tr key={b.id}><td>{b.bankName}</td><td>{b.accountNo}</td><td>{b.country}</td><td><span className="cd-status-pill cd-status-pill--active">{b.status}</span></td><td><button className="contacts__row-action" type="button" aria-label="Actions">⋮</button></td></tr>))}</tbody></table></div>
          )}
          <div className="cd-tab-footer"><span>Show: <select className="cd-input" style={{width:'auto',display:'inline-block',padding:'4px 8px'}}><option>10</option><option>25</option><option>50</option></select></span><span>« ‹ 1 › »</span></div>
        </div>
      )}

      {activeTab === 'Documents' && (
        <div className="create-distributor__card cd-tab-panel">
          <div className="cd-tab-toolbar">
            <div className="cd-tab-toolbar__left">
              <input className="cd-input cd-tab-search" placeholder="Search…" aria-label="Search documents" />
              <button type="button" className="cd-btn cd-btn--outline">Filter</button>
            </div>
            <button type="button" className="cd-btn cd-btn--primary" onClick={() => setShowDocModal(true)}>+ New Document</button>
          </div>
          {form.documents.length === 0 ? (
            <div className="contacts-empty"><p className="contacts-empty__text">No documents yet</p><button className="cd-btn cd-btn--primary" type="button" onClick={() => setShowDocModal(true)}>+ New Document</button></div>
          ) : (
            <div className="datatable__scroll"><table className="datatable__table"><thead><tr><th>Id ⇅</th><th>Document Name ⇅</th><th>Updated By</th><th>Document Type ⇅</th><th></th></tr></thead><tbody>{form.documents.map((d) => (<tr key={d.id}><td>{d.id}</td><td>{d.documentName}</td><td>{d.updatedBy}</td><td>{d.documentType}</td><td><button className="contacts__row-action" type="button" aria-label="Actions">⋮</button></td></tr>))}</tbody></table></div>
          )}
          <div className="cd-tab-footer"><span>Show: <select className="cd-input" style={{width:'auto',display:'inline-block',padding:'4px 8px'}}><option>10</option><option>25</option><option>50</option></select></span><span>« ‹ 1 › »</span></div>
        </div>
      )}

      {activeTab === 'Comments' && (
        <div className="create-distributor__card">
          <h3 className="cd-section__title">Comment</h3>
          <textarea className="cd-textarea" placeholder="Add a Comment..." value={form.commentDraft} onChange={(e) => setField('commentDraft', e.target.value)} />
          <div><button type="button" className="cd-btn cd-btn--primary" disabled={!form.commentDraft.trim()} onClick={addComment}>Add Comment</button></div>
          <div className="cd-comment-list">
            {form.comments.map((c) => (<div key={c.id} className="cd-comment-item"><div className="cd-comment-meta"><strong>{c.author}</strong> • {c.time}</div><div>{c.text}</div></div>))}
          </div>
        </div>
      )}

      {activeTab === 'Terms' && (
        <div className="create-distributor__card">
          {!basicInfoSaved && <div className="cd-info-banner"><strong>Note:</strong> Please complete the Basic Info tab and create the contact first before adding credit terms.</div>}
          <h3 className="cd-section__title">Credit Terms</h3>
          <div className="cd-grid">
            <label className="cd-field"><span className="cd-label">Account Type</span><input className="cd-input cd-input--readonly" value={form.accountType || 'Select Account Type'} readOnly /></label>
            <div className="cd-field"><span className="cd-label">Eligible for credit Terms<span className="required-star">*</span></span><div className="cd-radio-row"><label className="cd-radio"><input type="radio" checked={form.creditTermsYesNo === 'Yes'} onChange={() => setField('creditTermsYesNo', 'Yes')} /> Yes</label><label className="cd-radio"><input type="radio" checked={form.creditTermsYesNo === 'No'} onChange={() => setField('creditTermsYesNo', 'No')} /> No</label></div></div>
            <label className="cd-field"><span className="cd-label">Credit Days</span><input className="cd-input" value={form.creditDays} onChange={(e) => setField('creditDays', e.target.value)} placeholder="Enter Credit Days" disabled={form.creditTermsYesNo !== 'Yes'} /></label>
            <div className="cd-field"><span className="cd-label">Eligible for Discount<span className="required-star">*</span></span><div className="cd-radio-row"><label className="cd-radio"><input type="radio" checked={form.discountYesNo === 'Yes'} onChange={() => setField('discountYesNo', 'Yes')} /> Yes</label><label className="cd-radio"><input type="radio" checked={form.discountYesNo === 'No'} onChange={() => setField('discountYesNo', 'No')} /> No</label></div></div>
            <label className="cd-field"><span className="cd-label">Discount Percentage</span><input className="cd-input" type="number" min="0" max="100" value={form.discountPercentage} onChange={(e) => setField('discountPercentage', e.target.value)} placeholder="Enter Discount Percentage" disabled={form.discountYesNo !== 'Yes'} /></label>
            <div className="cd-field"><span className="cd-label">Credit Documents</span><label className="cd-filebox"><span className="cd-filebox__icon">📄</span><span className={`cd-filebox__text ${creditDocsFile ? 'cd-filebox__text--value' : ''}`}>{creditDocsFile ? creditDocsFile.name : 'Choose File'}</span><span className="cd-filebox__icon">⬆</span><input type="file" className="cd-filebox__input" accept=".docx,.pdf,.png,.jpg,.jpeg" onChange={(e) => setCreditDocsFile(e.target.files?.[0] || null)} /></label><span className="cd-help">Accepted file format - docx, pdf, png, jpg, jpeg (max size - 2MB)</span></div>
          </div>
          <div className="cd-footer"><button type="button" className="cd-btn cd-btn--outline" onClick={onCancel}>Cancel</button><button type="button" className="cd-btn cd-btn--primary" onClick={handleSaveOnboard}>Save & Onboard</button></div>
        </div>
      )}

      {/* Modals (simple) */}
      {showPocModal && (
        <div className="cd-modal-backdrop" role="dialog" aria-modal="true">
          <div className="cd-modal">
            <h4>New POC</h4>
            <label className="cd-field"><span className="cd-label">First Name</span><input className="cd-input" value={pocForm.firstName} onChange={(e) => setPocForm(p => ({...p, firstName: e.target.value}))} /></label>
            <label className="cd-field"><span className="cd-label">Last Name</span><input className="cd-input" value={pocForm.lastName} onChange={(e) => setPocForm(p => ({...p, lastName: e.target.value}))} /></label>
            <label className="cd-field"><span className="cd-label">Mobile Number</span><input className="cd-input" value={pocForm.mobile} onChange={(e) => setPocForm(p => ({...p, mobile: e.target.value}))} /></label>
            <label className="cd-field"><span className="cd-label">Email</span><input className="cd-input" value={pocForm.email} onChange={(e) => setPocForm(p => ({...p, email: e.target.value}))} /></label>
            <label className="cd-field"><span className="cd-label">Department</span><input className="cd-input" value={pocForm.department} onChange={(e) => setPocForm(p => ({...p, department: e.target.value}))} /></label>
            <label className="cd-field"><span className="cd-label">Status</span><select className="cd-input" value={pocForm.status} onChange={(e) => setPocForm(p => ({...p, status: e.target.value}))}><option>Active</option><option>Inactive</option></select></label>
            <div className="cd-modal-actions"><button className="cd-btn cd-btn--outline" type="button" onClick={() => setShowPocModal(false)}>Cancel</button><button className="cd-btn cd-btn--primary" type="button" onClick={addPoc}>Save</button></div>
          </div>
        </div>
      )}

      {showAddressModal && (
        <div className="cd-modal-backdrop" role="dialog" aria-modal="true">
          <div className="cd-modal">
            <h4>New Address</h4>
            <label className="cd-field"><span className="cd-label">Address Name</span><input className="cd-input" value={addressForm.addressName} onChange={(e) => setAddressForm(p => ({...p, addressName: e.target.value}))} /></label>
            <label className="cd-field"><span className="cd-label">Address Type</span><input className="cd-input" value={addressForm.addressType} onChange={(e) => setAddressForm(p => ({...p, addressType: e.target.value}))} /></label>
            <label className="cd-field"><span className="cd-label">Address Category</span><input className="cd-input" value={addressForm.addressCategory} onChange={(e) => setAddressForm(p => ({...p, addressCategory: e.target.value}))} /></label>
            <label className="cd-field"><span className="cd-label">State</span><input className="cd-input" value={addressForm.state} onChange={(e) => setAddressForm(p => ({...p, state: e.target.value}))} /></label>
            <label className="cd-field"><span className="cd-label">City</span><input className="cd-input" value={addressForm.city} onChange={(e) => setAddressForm(p => ({...p, city: e.target.value}))} /></label>
            <label className="cd-field"><span className="cd-label">Country</span><input className="cd-input" value={addressForm.country} onChange={(e) => setAddressForm(p => ({...p, country: e.target.value}))} /></label>
            <div className="cd-modal-actions"><button className="cd-btn cd-btn--outline" type="button" onClick={() => setShowAddressModal(false)}>Cancel</button><button className="cd-btn cd-btn--primary" type="button" onClick={addAddress}>Save</button></div>
          </div>
        </div>
      )}

      {showBankModal && (
        <div className="cd-modal-backdrop" role="dialog" aria-modal="true">
          <div className="cd-modal">
            <h4>New Bank</h4>
            <label className="cd-field"><span className="cd-label">Bank Name</span><input className="cd-input" value={bankForm.bankName} onChange={(e) => setBankForm(p => ({...p, bankName: e.target.value}))} /></label>
            <label className="cd-field"><span className="cd-label">Account No</span><input className="cd-input" value={bankForm.accountNo} onChange={(e) => setBankForm(p => ({...p, accountNo: e.target.value}))} /></label>
            <label className="cd-field"><span className="cd-label">Country</span><input className="cd-input" value={bankForm.country} onChange={(e) => setBankForm(p => ({...p, country: e.target.value}))} /></label>
            <label className="cd-field"><span className="cd-label">Status</span><select className="cd-input" value={bankForm.status} onChange={(e) => setBankForm(p => ({...p, status: e.target.value}))}><option>Active</option><option>Inactive</option></select></label>
            <div className="cd-modal-actions"><button className="cd-btn cd-btn--outline" type="button" onClick={() => setShowBankModal(false)}>Cancel</button><button className="cd-btn cd-btn--primary" type="button" onClick={addBank}>Save</button></div>
          </div>
        </div>
      )}

      {showDocModal && (
        <div className="cd-modal-backdrop" role="dialog" aria-modal="true">
          <div className="cd-modal">
            <h4>New Document</h4>
            <label className="cd-field"><span className="cd-label">Document Name</span><input className="cd-input" value={docForm.documentName} onChange={(e) => setDocForm(p => ({...p, documentName: e.target.value}))} /></label>
            <label className="cd-field"><span className="cd-label">Document Type</span><select className="cd-input" value={docForm.documentType} onChange={(e) => setDocForm(p => ({...p, documentType: e.target.value}))}><option>External</option><option>Internal</option></select></label>
            <div className="cd-modal-actions"><button className="cd-btn cd-btn--outline" type="button" onClick={() => setShowDocModal(false)}>Cancel</button><button className="cd-btn cd-btn--primary" type="button" onClick={addDocument}>Save</button></div>
          </div>
        </div>
      )}
    </div>
  )
}

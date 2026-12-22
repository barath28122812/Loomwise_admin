import { useState } from 'react'
import './ViewContact.css'

const STATUS_COLORS = {
  'Active': { bg: '#DCFCE7', color: '#166534' },
  'Inactive': { bg: '#F3F4F6', color: '#4B5563' },
  'Pending Review': { bg: '#FEF3C7', color: '#92400E' },
  'Info Required': { bg: '#FEE2E2', color: '#991B1B' },
  'Draft': { bg: '#E0E7FF', color: '#3730A3' },
  'Created': { bg: '#DBEAFE', color: '#1E40AF' },
  'Onboarded': { bg: '#D1FAE5', color: '#065F46' },
  'Pending Onboard': { bg: '#FFEDD5', color: '#C2410C' },
  'Pending Re-review': { bg: '#FEF3C7', color: '#B45309' },
  'Under Distributor Review': { bg: '#EDE9FE', color: '#5B21B6' },
}

function Field({ label, value }) {
  return (
    <label className="vc-field">
      <span className="vc-label">{label}</span>
      <input className="vc-input" value={value == null ? '' : String(value)} readOnly disabled />
    </label>
  )
}

function Section({ title, fields }) {
  return (
    <section className="vc-section">
      <h3 className="vc-section__title">{title}</h3>
      <div className="vc-grid">{fields.map(([label, value]) => <Field key={label} label={label} value={value} />)}</div>
    </section>
  )
}

export default function ViewContact({ contact, onBack }) {
  const [tab, setTab] = useState('Basic Info')
  const c = contact || { id: '', status: 'Created' }
  const status = c.status || c.contactStatus || 'Created'
  const sc = STATUS_COLORS[status] || { bg: '#F3F4F6', color: '#4B5563' }

  return (
    <div className="vc-page">
      <nav className="vc-breadcrumb" aria-label="Breadcrumb">
        <button type="button" className="vc-breadcrumb__link" onClick={onBack}>Contacts</button>
        <span>&gt;</span>
        <span>View Contact</span>
        <span className="vc-status" style={{ background: sc.bg, color: sc.color }}>{status}</span>
      </nav>

      <div className="vc-tabs" role="tablist" aria-label="Contact sections">
        {['Basic Info', 'Other Details', 'Terms'].map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} className={'vc-tab' + (tab === t ? ' vc-tab--active' : '')} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      <div className="vc-card">
        {tab === 'Basic Info' && (
          <>
            <Section title="Company Information" fields={[
              ['Contact Id', c.id], ['Contact Type', c.contactType], ['Onboard Type', c.onboardType],
              ['Legal Business Name', c.legalName], ['Doing Business As (DBA)', c.dba],
              ['Company Website', c.companyWebsite], ['Contact First Name', c.contactFirstName],
              ['Contact Last Name', c.contactLastName], ['Contact Email', c.contactEmail],
            ]} />
            <Section title="Phone & Address" fields={[
              ['Phone Country Code', c.phoneCode], ['Phone Number', c.phoneNumber], ['Phone Extension', c.phoneExt],
              ['Alternate Email', c.alternateEmail], ['Fax Number', c.faxNumber], ['Country', c.country],
              ['State', c.state], ['City', c.city], ['Address Line 1', c.addressLine1],
              ['Address Line 2', c.addressLine2], ['Zipcode', c.zipcode], ['Sales Representative', c.salesRepresentative],
            ]} />
            <Section title="Internal Tracking" fields={[
              ['Assign CS Executive', c.assignCsExecutive], ['Assign Finance Executive', c.assignFinanceExecutive],
              ['Assign Sales Executive', c.assignSalesExecutive], ['Account Type', c.accountType],
            ]} />
            <Section title="Accounts Payable" fields={[
              ['AP First Name', c.apFirstName], ['AP Last Name', c.apLastName], ['AP Email', c.apEmail],
              ['AP Phone Code', c.apPhoneCode], ['AP Phone Number', c.apPhoneNumber], ['AP Phone Extension', c.apPhoneExt],
            ]} />
          </>
        )}
        {tab === 'Other Details' && (
          <>
            <Section title="Financial Details" fields={[
              ['Resale Certificate', c.resaleCertYesNo], ['Tax Number', c.taxNumber],
            ]} />
            <Section title="Billing Address" fields={[
              ['Billing Country', c.billingCountry], ['Billing State', c.billingState], ['Billing City', c.billingCity],
              ['Billing Address Line 1', c.billingAddressLine1], ['Billing Address Line 2', c.billingAddressLine2], ['Billing Zipcode', c.billingZipcode],
            ]} />
            <Section title="Shipping Address" fields={[
              ['Shipping Country', c.shippingCountry], ['Shipping State', c.shippingState], ['Shipping City', c.shippingCity],
              ['Shipping Address Line 1', c.shippingAddressLine1], ['Shipping Address Line 2', c.shippingAddressLine2], ['Shipping Zipcode', c.shippingZipcode],
            ]} />
            <Section title="Sales" fields={[
              ['Sales Website', c.salesWebsite], ['Dun & Bradstreet Number', c.dnbNumber], ['Business Structure', c.businessStructure], ['Date Established', c.dateEstablished],
            ]} />
          </>
        )}
        {tab === 'Terms' && (
          <>
            <Section title="Terms" fields={[
              ['Eligible for credit Terms', c.creditTermsYesNo], ['Credit Days', c.creditDays],
              ['Discount', c.discountYesNo], ['Discount Percentage', c.discountPercentage],
            ]} />
            <Section title="Metadata" fields={[
              ['Created By', c.createdBy], ['Updated By', c.updatedBy], ['Created On', c.createdAt], ['Onboarded On', c.onboardedOn],
            ]} />
          </>
        )}
      </div>
    </div>
  )
}

import { useMemo, useRef, useState } from 'react';
import Dropdown from '../components/Dropdown';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import { DISTRIBUTORS } from '../data/distributors';
import { loadOrders } from '../data/orders';
import { loadInvoices, saveInvoices, getNextInvoiceNo } from '../data/invoices';
import './CreateInvoice.css';

const STEPS = [
  { slug: 'basic-details', label: 'Basic Details' },
  { slug: 'order-preview', label: 'Order Preview' },
  { slug: 'shipment-payment', label: 'Shipment & Payment' },
];

const PAYMENT_TERMS = ['Pre-payment', 'Net 15', 'Net 30', 'Net 45', 'Net 60'];

const COUNTRY_STATE_CITY = {
  India: { 'Tamil Nadu': ['Coimbatore', 'Chennai', 'Tiruppur'], Karnataka: ['Bengaluru', 'Mysuru'], Maharashtra: ['Mumbai', 'Pune'] },
  'United States': { California: ['Los Angeles', 'San Francisco'], Texas: ['Austin', 'Dallas'], 'New York': ['New York City', 'Buffalo'] },
  'United Kingdom': { England: ['London', 'Manchester'], Scotland: ['Edinburgh', 'Glasgow'] },
};

const DISTRIBUTOR_DETAILS = {
  'CNT001': { company: 'ASB Vendor Relations', contacts: ['ASB Vendor Relations'], paymentTerms: 'Net 30', address1: '12 Market Street', address2: '', country: 'United States', state: 'California', city: 'Los Angeles', zipcode: '90001' },
  'CNT003': { company: 'Bill Prady Co', contacts: ['Bill Prady'], paymentTerms: 'Net 15', address1: '44 Sunset Blvd', address2: 'Suite 5', country: 'United States', state: 'California', city: 'Los Angeles', zipcode: '90028' },
};
function detailsForDistributor(id, name) {
  if (DISTRIBUTOR_DETAILS[id]) return DISTRIBUTOR_DETAILS[id];
  return { company: name || '', contacts: [name || 'Primary Contact'], paymentTerms: 'Net 30', address1: '', address2: '', country: '', state: '', city: '', zipcode: '' };
}

function toIso(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function CreateInvoice({ onBack, onSaved }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});

  const [distributorId, setDistributorId] = useState('');
  const [distributorCompany, setDistributorCompany] = useState('');
  const [orderNo, setOrderNo] = useState('');
  const [clientName, setClientName] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(() => toIso(new Date()));
  const [invoiceDueDate, setInvoiceDueDate] = useState('');
  const [contactName, setContactName] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('');

  const [billing, setBilling] = useState({ country: '', state: '', city: '', address1: '', address2: '', zipcode: '' });
  const [sameAddress, setSameAddress] = useState(true);
  const [shipping, setShipping] = useState({ country: '', state: '', city: '', address1: '', address2: '', zipcode: '' });

  const orders = useMemo(() => loadOrders(), []);
  const distributorOptions = useMemo(() => DISTRIBUTORS.map((d) => ({ value: d.id, label: d.label || `${d.name} (${d.id})` })), []);
  const selectedDistributor = DISTRIBUTORS.find((d) => d.id === distributorId);
  const distributorDetails = detailsForDistributor(distributorId, selectedDistributor?.name);
  const contactOptions = (distributorDetails.contacts || []).map((c) => ({ value: c, label: c }));
  const countryOptions = Object.keys(COUNTRY_STATE_CITY).map((c) => ({ value: c, label: c }));

  const orderOptions = useMemo(() => {
    if (!distributorId) return [];
    const name = selectedDistributor?.name;
    const filtered = orders.filter((o) => o.details?.distributorId === distributorId || o.distributor === distributorId || o.distributor === name);
    const list = filtered.length > 0 ? filtered : orders;
    return list.map((o) => ({ value: o.orderId, label: `${o.orderId} (${o.quoteReferenceNumber || ''})` }));
  }, [distributorId, orders, selectedDistributor?.name]);

  const stateOptionsFor = (country) => country ? Object.keys(COUNTRY_STATE_CITY[country] || {}).map((s) => ({ value: s, label: s })) : [];
  const cityOptionsFor = (country, state) => country && state ? ((COUNTRY_STATE_CITY[country] || {})[state] || []).map((c) => ({ value: c, label: c })) : [];

  const updateBilling = (patch) => {
    setBilling((prev) => {
      const next = { ...prev, ...patch };
      if (sameAddress) setShipping(next);
      return next;
    });
  };
  const updateShipping = (patch) => setShipping((p) => ({ ...p, ...patch }));

  const onDistributorChange = (id) => {
    setDistributorId(id);
    const d = DISTRIBUTORS.find((x) => x.id === id);
    const det = detailsForDistributor(id, d?.name);
    setDistributorCompany(det.company || d?.name || '');
    setContactName('');
    setOrderNo('');
    setClientName('');
    setPaymentTerms(det.paymentTerms || '');
    const nextBilling = { country: det.country || '', state: det.state || '', city: det.city || '', address1: det.address1 || '', address2: det.address2 || '', zipcode: det.zipcode || '' };
    setBilling(nextBilling);
    if (sameAddress) setShipping(nextBilling);
    setErrors((p) => ({ ...p, distributorId: '', contactName: '', orderNo: '' }));
  };

  const onOrderChange = (id) => {
    setOrderNo(id);
    const o = orders.find((x) => x.orderId === id);
    if (o) {
      setClientName(o.clientName || o.distributor || '');
      const det = o.details || {};
      const b = det.billing || {};
      const nextBilling = {
        country: b.country || billing.country,
        state: b.state || billing.state,
        city: b.city || billing.city,
        address1: b.address1 || billing.address1,
        address2: b.address2 || billing.address2,
        zipcode: b.zipcode || billing.zipcode,
      };
      setBilling(nextBilling);
      if (sameAddress) setShipping(nextBilling);
      if (det.paymentTerms) setPaymentTerms(det.paymentTerms);
    }
    setErrors((p) => ({ ...p, orderNo: '' }));
  };

  const toggleSameAddress = (checked) => {
    setSameAddress(checked);
    if (checked) setShipping({ ...billing });
  };
  const validate = () => {
    const next = {};
    if (!distributorId) next.distributorId = 'Distributor Name is required.';
    if (!orderNo) next.orderNo = 'Order Number is required.';
    if (!clientName.trim()) next.clientName = 'Client Name is required.';
    if (!invoiceDate) next.invoiceDate = 'Invoice Date is required.';
    if (invoiceDueDate && invoiceDate && invoiceDueDate < invoiceDate) next.invoiceDueDate = 'Invoice Due Date cannot be before Invoice Date.';
    if (!contactName) next.contactName = 'Contact POC Name is required.';
    if (!paymentTerms) next.paymentTerms = 'Payment Terms is required.';
    if (!billing.country) next.billingCountry = 'Country is required.';
    if (!billing.state) next.billingState = 'State is required.';
    if (!billing.city) next.billingCity = 'City is required.';
    if (!billing.address1.trim()) next.billingAddress1 = 'Address Line 1 is required.';
    if (!billing.zipcode.trim()) next.billingZipcode = 'Zipcode is required.';
    if (!sameAddress) {
      if (!shipping.country) next.shippingCountry = 'Country is required.';
      if (!shipping.state) next.shippingState = 'State is required.';
      if (!shipping.city) next.shippingCity = 'City is required.';
      if (!shipping.address1.trim()) next.shippingAddress1 = 'Address Line 1 is required.';
      if (!shipping.zipcode.trim()) next.shippingZipcode = 'Zipcode is required.';
    }
    setErrors(next);
    const keys = Object.keys(next);
    if (keys.length > 0) {
      const el = document.querySelector('[data-err="' + keys[0] + '"]');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return keys.length === 0;
  };

  const saveAndNext = () => {
    if (!validate()) return;
    const rows = loadInvoices();
    const d = DISTRIBUTORS.find((x) => x.id === distributorId);
    const o = orders.find((x) => x.orderId === orderNo);
    const record = {
      invoiceNo: getNextInvoiceNo(rows),
      orderNo,
      distributor: d?.label || d?.name || '',
      paymentTerm: paymentTerms,
      designRequestId: o?.designRequest || '',
      clientName,
      totalAmount: 0,
      status: 'Draft',
      createdAt: new Date().toISOString(),
      details: { distributorId, distributorCompany, contactName, invoiceDate, invoiceDueDate, billing: { ...billing }, shipping: { ...shipping }, sameAddress },
    };
    saveInvoices([record, ...rows]);
    showToast({ type: 'success', message: 'Invoice saved' });
    setStep(1);
  };

  const renderAddressFields = (prefix, values, onChange, disabled) => {
    const stOpts = stateOptionsFor(values.country);
    const cityOpts = cityOptionsFor(values.country, values.state);
    const handle = (key, v) => {
      if (key === 'country') { onChange({ country: v, state: '', city: '' }); return; }
      if (key === 'state') { onChange({ state: v, city: '' }); return; }
      onChange({ [key]: v });
    };
    const field = (key, label, placeholder, required, errKey, kind) => (
      <div className="ci-field" data-err={errKey}>
        <label className="ci-label">{label}{required && <span className="ci-req">*</span>}</label>
        {kind === 'dropdown' ? (
          <div className={(disabled || (key === 'state' && !values.country) || (key === 'city' && !values.state)) ? 'ci-disabled-wrap' : ''}>
            <Dropdown
              id={`ci-${prefix}-${key}`}
              label={label}
              options={key === 'country' ? countryOptions : key === 'state' ? stOpts : cityOpts}
              value={values[key]}
              placeholder={placeholder}
              onChange={(v) => { handle(key, v); setErrors((p) => ({ ...p, [errKey]: '' })); }}
              className="ci-dd"
              searchable={key === 'country'}
              searchPlaceholder="Search"
              disabled={disabled || (key === 'state' && !values.country) || (key === 'city' && !values.state)}
            />
          </div>
        ) : (
          <input className={`ci-input${errors[errKey] ? ' ci-input--err' : ''}`} placeholder={placeholder} value={values[key]} disabled={disabled} onChange={(e) => { onChange({ [key]: e.target.value }); setErrors((p) => ({ ...p, [errKey]: '' })); }} />
        )}
        {errors[errKey] && <p className="ci-error">{errors[errKey]}</p>}
      </div>
    );
    return (
      <div className="ci-grid">
        {field('country', 'Country', 'Enter Country', true, `${prefix}Country`, 'dropdown')}
        {field('state', 'State', 'Enter State', true, `${prefix}State`, 'dropdown')}
        {field('city', 'City', 'Enter City', true, `${prefix}City`, 'dropdown')}
        {field('address1', 'Address Line 1', 'Enter Address Line 1', true, `${prefix}Address1`, 'input')}
        {field('address2', 'Address Line 2', 'Enter Address Line 2', false, '', 'input')}
        {field('zipcode', 'Zipcode', 'Enter Zipcode', true, `${prefix}Zipcode`, 'input')}
      </div>
    );
  };

  return (
    <div className="ci-page">
      <section className="ci-header-card">
        <div className="ci-breadcrumb">
          <button type="button" className="ci-breadcrumb__link" onClick={onBack}>Invoice</button>
          <span className="ci-breadcrumb__sep">&gt;</span>
          <span className="ci-breadcrumb__current">Create Invoice</span>
        </div>
      </section>

      <section className="ci-form-card">
        <div className="ci-stepper">
          {STEPS.map((s, i) => {
            const active = step === i;
            return (
              <button key={s.slug} type="button" className={`ci-step${active ? ' ci-step--active' : ''}`} onClick={() => setStep(i)}>
                <span className="ci-step__circle">{String(i + 1).padStart(2, '0')}</span>
                <span className="ci-step__label">{s.label}</span>
              </button>
            );
          })}
        </div>

        {step !== 0 ? (
          <div className="ci-soon">
            <h2 className="ci-soon__title">Coming soon</h2>
            <p className="ci-soon__text">This step is not available yet.</p>
            <button type="button" className="ci-back-btn" onClick={() => setStep(0)}>Back to Basic Details</button>
            <button type="button" className="ci-back-btn" onClick={onSaved} style={{ marginLeft: 16 }}>Go to Invoices</button>
          </div>
        ) : (
          <>
            <h2 className="ci-section-title">Distributor Details</h2>
            <div className="ci-grid">
              <div className="ci-field" data-err="distributorId">
                <label className="ci-label">Distributor Name<span className="ci-req">*</span></label>
                <Dropdown id="ci-distributor" label="Distributor Name" options={distributorOptions} value={distributorId} placeholder="Select Distributor" onChange={onDistributorChange} className="ci-dd" />
                {errors.distributorId && <p className="ci-error">{errors.distributorId}</p>}
              </div>
              <div className="ci-field">
                <label className="ci-label">Distributor Company Name</label>
                <input className="ci-input ci-input--readonly" placeholder="Distributor Company Name" value={distributorCompany} readOnly />
              </div>
              <div className="ci-field" data-err="orderNo">
                <label className="ci-label">Order Number<span className="ci-req">*</span></label>
                <div className={!distributorId ? 'ci-disabled-wrap' : ''}>
                  <Dropdown id="ci-order" label="Order Number" options={orderOptions} value={orderNo} placeholder="Select Order Number" onChange={onOrderChange} className="ci-dd" />
                </div>
                {errors.orderNo && <p className="ci-error">{errors.orderNo}</p>}
              </div>

              <div className="ci-field" data-err="clientName">
                <label className="ci-label">Client Name<span className="ci-req">*</span></label>
                <input className={`ci-input ci-input--readonly${errors.clientName ? ' ci-input--err' : ''}`} placeholder="Client Name" value={clientName} readOnly />
                {errors.clientName && <p className="ci-error">{errors.clientName}</p>}
              </div>
              <div className="ci-field" data-err="invoiceDate">
                <label className="ci-label">Invoice Date<span className="ci-req">*</span></label>
                <DatePicker id="ci-invoice-date" label="Invoice Date" value={invoiceDate} onChange={(v) => { setInvoiceDate(v); setErrors((p)=>({...p,invoiceDate:'',invoiceDueDate:''})); }} className="ci-dd" />
                {errors.invoiceDate && <p className="ci-error">{errors.invoiceDate}</p>}
              </div>
              <div className="ci-field" data-err="invoiceDueDate">
                <label className="ci-label">Invoice Due Date</label>
                <DatePicker id="ci-invoice-due" label="Invoice Due Date" value={invoiceDueDate} onChange={(v) => { setInvoiceDueDate(v); setErrors((p)=>({...p,invoiceDueDate:''})); }} minDate={invoiceDate || ''} placeholder="Select Invoice Due Date" className="ci-dd" />
                {errors.invoiceDueDate && <p className="ci-error">{errors.invoiceDueDate}</p>}
              </div>

              <div className="ci-field" data-err="contactName">
                <label className="ci-label">Contact POC Name<span className="ci-req">*</span></label>
                <div className={!distributorId ? 'ci-disabled-wrap' : ''}>
                  <Dropdown id="ci-contact" label="Contact POC Name" options={contactOptions} value={contactName} placeholder="Select Contact" onChange={(v) => { setContactName(v); setErrors((p)=>({...p,contactName:''})); }} className="ci-dd" />
                </div>
                {errors.contactName && <p className="ci-error">{errors.contactName}</p>}
              </div>
              <div className="ci-field" data-err="paymentTerms">
                <label className="ci-label">Payment Terms<span className="ci-req">*</span></label>
                <Dropdown id="ci-payment" label="Payment Terms" options={PAYMENT_TERMS.map((v)=>({value:v,label:v}))} value={paymentTerms} placeholder="Select Payment Terms" onChange={(v) => { setPaymentTerms(v); setErrors((p)=>({...p,paymentTerms:''})); }} className="ci-dd" />
                {errors.paymentTerms && <p className="ci-error">{errors.paymentTerms}</p>}
              </div>
            </div>

            <h2 className="ci-section-title ci-section-title--mt">Billing Address</h2>
            <div className="ci-address-panel">
              {renderAddressFields('billing', billing, updateBilling, false)}
            </div>

            <h2 className="ci-section-title ci-section-title--mt">Shipping Address</h2>
            <label className="ci-checkbox">
              <input type="checkbox" checked={sameAddress} onChange={(e) => toggleSameAddress(e.target.checked)} />
              <span className={`ci-checkbox__box ${sameAddress ? 'ci-checkbox__box--checked' : ''}`} aria-hidden="true">
                {sameAddress && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
              </span>
              <span>Shipping Address same as Billing Address</span>
            </label>
            <div className="ci-address-panel">
              {renderAddressFields('shipping', shipping, updateShipping, sameAddress)}
            </div>

            <div className="ci-form-footer">
              <button type="button" className="ci-save-btn" onClick={saveAndNext}>Save and Next</button>
            </div>
          </>
        )}
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

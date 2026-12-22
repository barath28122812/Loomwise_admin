import { useEffect, useMemo, useRef, useState } from 'react';
import Dropdown from '../components/Dropdown';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import { DISTRIBUTORS } from '../data/distributors';
import { loadQuotes } from '../data/quotes';
import { loadOrders, saveOrders, getNextOrderId } from '../data/orders';
import './CreateOrder.css';

const STEPS = [
  { slug: 'basic-details', label: 'Basic Details' },
  { slug: 'designs-products-pricing', label: 'Designs, Products & Pricing' },
  { slug: 'summary-discounts', label: 'Summary & Discounts' },
  { slug: 'proforma-invoice', label: 'Proforma Invoice' },
];

const PAYMENT_TERMS = ['Net 15', 'Net 30', 'Net 45', 'Net 60', 'Advance'];

const COUNTRY_STATE_CITY = {
  India: { 'Tamil Nadu': ['Coimbatore', 'Chennai', 'Tiruppur'], Karnataka: ['Bengaluru', 'Mysuru'], Maharashtra: ['Mumbai', 'Pune'] },
  'United States': { California: ['Los Angeles', 'San Francisco'], Texas: ['Austin', 'Dallas'], 'New York': ['New York City', 'Buffalo'] },
  'United Kingdom': { England: ['London', 'Manchester'], Scotland: ['Edinburgh', 'Glasgow'] },
};

const DISTRIBUTOR_DETAILS = {
  'CNT001': { contacts: ['ASB Vendor Relations'], address1: '12 Market Street', address2: '', country: 'United States', state: 'California', city: 'Los Angeles', zipcode: '90001' },
  'CNT003': { contacts: ['Bill Prady'], address1: '44 Sunset Blvd', address2: 'Suite 5', country: 'United States', state: 'California', city: 'Los Angeles', zipcode: '90028' },
};
function detailsForDistributor(id, name) {
  if (DISTRIBUTOR_DETAILS[id]) return DISTRIBUTOR_DETAILS[id];
  return { contacts: [name || 'Primary Contact'], address1: '', address2: '', country: '', state: '', city: '', zipcode: '' };
}

function toIso(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function fromIso(v) { if (!v) return null; const [y,m,d]=v.split('-').map(Number); if(!y||!m||!d) return null; return new Date(y,m-1,d); }
function formatDisplay(iso) {
  const d = fromIso(iso); if (!d) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

const calendarIcon = (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>);
const fileIcon = (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>);
const uploadIcon = (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>);
const checkIcon = (<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>);

export default function CreateOrder({ step, onStepChange, onBack, onSaved }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const fileRef = useRef(null);
  const [errors, setErrors] = useState({});

  const [orderId] = useState(() => getNextOrderId(loadOrders()));
  const [distributorId, setDistributorId] = useState('');
  const [contactName, setContactName] = useState('');
  const [quoteNumber, setQuoteNumber] = useState('');

  const [quoteCreatedOn, setQuoteCreatedOn] = useState('');
  const [quoteExpiresAfter, setQuoteExpiresAfter] = useState('');
  const [quoteDueDate, setQuoteDueDate] = useState('');
  const [customerPo, setCustomerPo] = useState('');
  const [customerPoDate, setCustomerPoDate] = useState('');
  const [estimatedDelivery, setEstimatedDelivery] = useState('');
  const [estimatedDeliveryDate, setEstimatedDeliveryDate] = useState('');
  const [quoteSource, setQuoteSource] = useState('');
  const [poFile, setPoFile] = useState(null);

  const [paymentTerms, setPaymentTerms] = useState('');

  const [billing, setBilling] = useState({ country: '', state: '', city: '', address1: '', address2: '', zipcode: '' });
  const [sameAddress, setSameAddress] = useState(true);
  const [shipping, setShipping] = useState({ country: '', state: '', city: '', address1: '', address2: '', zipcode: '' });

  const quotes = useMemo(() => loadQuotes(), []);
  const distributorOptions = useMemo(() => DISTRIBUTORS.map((d) => ({ value: d.id, label: d.label || `${d.name} (${d.id})` })), []);
  const selectedDistributor = DISTRIBUTORS.find((d) => d.id === distributorId);
  const distributorDetails = detailsForDistributor(distributorId, selectedDistributor?.name);
  const contactOptions = (distributorDetails.contacts || []).map((c) => ({ value: c, label: c }));

  const quoteOptions = useMemo(() => {
    if (!distributorId) return [];
    const filtered = quotes.filter((q) => q.details?.distributorId === distributorId || q.distributor === distributorId || q.distributorName === selectedDistributor?.name);
    const list = filtered.length > 0 ? filtered : quotes;
    return list.map((q) => ({ value: q.quoteNo, label: `${q.quoteNo} (${q.versionNo || 'V1'})` }));
  }, [distributorId, quotes, selectedDistributor?.name]);

  const countryOptions = Object.keys(COUNTRY_STATE_CITY).map((c) => ({ value: c, label: c }));
  const stateOptionsFor = (country) => country ? Object.keys(COUNTRY_STATE_CITY[country] || {}).map((s) => ({ value: s, label: s })) : [];
  const cityOptionsFor = (country, state) => country && state ? ((COUNTRY_STATE_CITY[country] || {})[state] || []).map((c) => ({ value: c, label: c })) : [];

  const onDistributorChange = (id) => {
    setDistributorId(id);
    const d = DISTRIBUTORS.find((x) => x.id === id);
    const det = detailsForDistributor(id, d?.name);
    setContactName('');
    setQuoteNumber('');
    setPaymentTerms('');
    const nextBilling = { country: det.country || '', state: det.state || '', city: det.city || '', address1: det.address1 || '', address2: det.address2 || '', zipcode: det.zipcode || '' };
    setBilling(nextBilling);
    setShipping(sameAddress ? nextBilling : { country: '', state: '', city: '', address1: '', address2: '', zipcode: '' });
    setErrors((p) => ({ ...p, distributorId: '', contactName: '', quoteNumber: '' }));
  };

  const onQuoteChange = (no) => {
    setQuoteNumber(no);
    const q = quotes.find((x) => x.quoteNo === no);
    if (q) {
      const det = q.details || {};
      setQuoteCreatedOn(det.createdOn || toIso(new Date(q.createdAt)));
      setQuoteExpiresAfter(det.expiresAfter || '');
      setQuoteDueDate(det.dueDate || '');
      setCustomerPo(det.customerPo || '');
      setCustomerPoDate(det.customerPoDate || '');
      setEstimatedDelivery(det.delivery || '');
      setQuoteSource(q.quoteSource || '');
      setPaymentTerms(det.paymentTerms || paymentTerms);
      const nextBilling = {
        country: det.country || billing.country,
        state: det.state || billing.state,
        city: det.city || billing.city,
        address1: det.address1 || billing.address1,
        address2: det.address2 || billing.address2,
        zipcode: det.zipcode || billing.zipcode,
      };
      setBilling(nextBilling);
      if (sameAddress) setShipping(nextBilling);
    }
    setErrors((p) => ({ ...p, quoteNumber: '' }));
  };

  const updateBilling = (patch) => {
    setBilling((prev) => {
      const next = { ...prev, ...patch };
      if (sameAddress) setShipping(next);
      return next;
    });
  };

  const updateShipping = (patch) => setShipping((p) => ({ ...p, ...patch }));

  const toggleSameAddress = (checked) => {
    setSameAddress(checked);
    if (checked) setShipping({ ...billing });
  };

  const onPoFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const okExt = ['.pdf', '.doc', '.docx', '.png', '.jpg', '.jpeg'];
    const ext = '.' + (file.name.split('.').pop() || '').toLowerCase();
    if (!okExt.includes(ext)) { showToast({ type: 'warning', message: 'File not supported' }); return; }
    if (file.size > 20 * 1024 * 1024) { showToast({ type: 'warning', message: 'File not supported' }); return; }
    setPoFile(file);
  };

  const validate = () => {
    const next = {};
    if (!distributorId) next.distributorId = 'Distributor Name is required.';
    if (!contactName) next.contactName = 'Contact POC Name is required.';
    if (!quoteNumber) next.quoteNumber = 'Quote Number is required.';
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
    const rows = loadOrders();
    const q = quotes.find((x) => x.quoteNo === quoteNumber);
    const d = DISTRIBUTORS.find((x) => x.id === distributorId);
    const record = {
      orderId,
      orderType: 'Internal',
      quoteReferenceNumber: quoteNumber,
      distributor: d?.name || d?.id || '',
      clientName: d?.name || '',
      designRequest: q?.designRequest || '',
      status: 'Draft',
      createdAt: new Date().toISOString(),
      details: {
        distributorId, contactName, quoteNumber,
        quoteCreatedOn, quoteExpiresAfter, quoteDueDate,
        customerPo, customerPoDate, estimatedDelivery, estimatedDeliveryDate, quoteSource,
        paymentTerms, poFileName: poFile?.name || '',
        billing: { ...billing }, shipping: { ...shipping }, sameAddress,
      },
    };
    saveOrders([record, ...rows]);
    showToast({ type: 'success', message: 'Order saved' });
    onStepChange('designs-products-pricing');
  };
  const currentStep = STEPS.findIndex((s) => s.slug === step);
  const activeIndex = currentStep >= 0 ? currentStep : 0;
  const activeSlug = STEPS[activeIndex].slug;

  const renderAddressFields = (prefix, values, onChange, disabled) => {
    const stOpts = stateOptionsFor(values.country);
    const cityOpts = cityOptionsFor(values.country, values.state);
    const handle = (key, v) => {
      if (key === 'country') { onChange({ country: v, state: '', city: '' }); return; }
      if (key === 'state') { onChange({ state: v, city: '' }); return; }
      onChange({ [key]: v });
    };
    const field = (key, label, placeholder, required, errKey, kind) => (
      <div className="co-field" data-err={errKey}>
        <label className="co-label">{label}{required && <span className="co-req">*</span>}</label>
        {kind === 'dropdown' ? (
          <div className={(disabled || (key === 'state' && !values.country) || (key === 'city' && !values.state)) ? 'co-disabled-wrap' : ''}>
            <Dropdown
              id={`co-${prefix}-${key}`}
              label={label}
              options={key === 'country' ? countryOptions : key === 'state' ? stOpts : cityOpts}
              value={values[key]}
              placeholder={placeholder}
              onChange={(v) => { handle(key, v); setErrors((p)=>({ ...p, [errKey]: '' })); }}
              className="co-dd"
              disabled={disabled || (key === 'state' && !values.country) || (key === 'city' && !values.state)}
            />
          </div>
        ) : (
          <input className={`co-input${errors[errKey] ? ' co-input--err' : ''}`} placeholder={placeholder} value={values[key]} disabled={disabled} onChange={(e) => { onChange({ [key]: e.target.value }); setErrors((p)=>({ ...p, [errKey]: '' })); }} />
        )}
        {errors[errKey] && <p className="co-error">{errors[errKey]}</p>}
      </div>
    );
    return (
      <div className="co-grid">
        {field('country', 'Country', 'Select country', true, `${prefix}Country`, 'dropdown')}
        {field('state', 'State', 'Select state', true, `${prefix}State`, 'dropdown')}
        {field('city', 'City', 'Select city', true, `${prefix}City`, 'dropdown')}
        {field('address1', 'Address Line 1', 'Enter street address', true, `${prefix}Address1`, 'input')}
        {field('address2', 'Address Line 2', 'Apartment, suite, etc. (optional)', false, '', 'input')}
        {field('zipcode', 'Zipcode', 'Enter zipcode', true, `${prefix}Zipcode`, 'input')}
      </div>
    );
  };

  return (
    <div className="co-page">
      <section className="co-header-card">
        <div className="co-breadcrumb">
          <button type="button" className="co-breadcrumb__link" onClick={onBack}>Orders</button>
          <span className="co-breadcrumb__sep">&gt;</span>
          <span className="co-breadcrumb__current">Create New Order</span>
        </div>
      </section>

      <section className="co-form-card">
        <div className="co-stepper">
          {STEPS.map((s, i) => {
            const active = activeIndex === i;
            return (
              <button key={s.slug} type="button" className={`co-step${active ? ' co-step--active' : ''}`} onClick={() => onStepChange(s.slug)}>
                <span className="co-step__circle">{String(i + 1).padStart(2, '0')}</span>
                <span className="co-step__label">{s.label}</span>
              </button>
            );
          })}
        </div>

        {activeSlug !== 'basic-details' ? (
          <div className="co-soon">
            <h2 className="co-soon__title">Coming soon</h2>
            <p className="co-soon__text">This step is not available yet.</p>
            <button type="button" className="co-back-btn" onClick={() => onStepChange('basic-details')}>Back to Basic Details</button>
            <button type="button" className="co-back-btn" onClick={onSaved} style={{ marginLeft: 16 }}>Go to Orders</button>
          </div>
        ) : (
          <>
            <h2 className="co-section-title">Order Details</h2>
            <div className="co-grid">
              <div className="co-field">
                <label className="co-label">Order Id</label>
                <input className="co-input co-input--readonly" value={orderId} readOnly />
              </div>
              <div className="co-field" data-err="distributorId">
                <label className="co-label">Distributor Name<span className="co-req">*</span></label>
                <Dropdown id="co-distributor" label="Distributor Name" options={distributorOptions} value={distributorId} placeholder="Select Distributor" onChange={onDistributorChange} className="co-dd" />
                {errors.distributorId && <p className="co-error">{errors.distributorId}</p>}
              </div>
              <div className="co-field" data-err="contactName">
                <label className="co-label">Contact POC Name<span className="co-req">*</span></label>
                <div className={!distributorId ? 'co-disabled-wrap' : ''}>
                  <Dropdown id="co-contact" label="Contact POC Name" options={contactOptions} value={contactName} placeholder="Select Contact POC" onChange={(v) => { setContactName(v); setErrors((p)=>({...p,contactName:''})); }} className="co-dd" />
                </div>
                {errors.contactName && <p className="co-error">{errors.contactName}</p>}
              </div>
              <div className="co-field" data-err="quoteNumber">
                <label className="co-label">Quote Number<span className="co-req">*</span></label>
                <div className={!distributorId ? 'co-disabled-wrap' : ''}>
                  <Dropdown id="co-quote" label="Quote Number" options={quoteOptions} value={quoteNumber} placeholder="Select Quote" onChange={onQuoteChange} className="co-dd" />
                </div>
                {errors.quoteNumber && <p className="co-error">{errors.quoteNumber}</p>}
              </div>
            </div>

            <h2 className="co-section-title co-section-title--mt">Quote Information</h2>
            <p className="co-note">This section will auto-fill when you select a Quote Number from the Order Details section above.</p>
            <div className="co-grid">
              <div className="co-field">
                <label className="co-label">Quote Created on</label>
                <div className="co-date-readonly"><span className="co-date-readonly__icon" aria-hidden="true">{calendarIcon}</span><span className={`co-date-readonly__text ${quoteCreatedOn ? '' : 'co-date-readonly__text--ph'}`}>{quoteCreatedOn ? formatDisplay(quoteCreatedOn) : 'MMM DD, YYYY'}</span></div>
              </div>
              <div className="co-field">
                <label className="co-label">Quote Expires After</label>
                <Dropdown id="co-expires" label="Quote Expires After" options={['7 Days','15 Days','30 Days','60 Days'].map((v)=>({value:v,label:v}))} value={quoteExpiresAfter} placeholder="Select Expiry Period" onChange={() => {}} className="co-dd" disabled />
              </div>
              <div className="co-field">
                <label className="co-label">Quote Due Date</label>
                <div className="co-date-readonly"><span className="co-date-readonly__icon" aria-hidden="true">{calendarIcon}</span><span className={`co-date-readonly__text ${quoteDueDate ? '' : 'co-date-readonly__text--ph'}`}>{quoteDueDate ? formatDisplay(quoteDueDate) : 'MMM DD, YYYY'}</span></div>
              </div>
              <div className="co-field">
                <label className="co-label">Customer PO Number</label>
                <input className="co-input" placeholder="Enter PO Number" value={customerPo} onChange={(e) => setCustomerPo(e.target.value)} />
              </div>
              <div className="co-field">
                <label className="co-label">Customer PO Date</label>
                <div className="co-date-readonly"><span className="co-date-readonly__icon" aria-hidden="true">{calendarIcon}</span><span className={`co-date-readonly__text ${customerPoDate ? '' : 'co-date-readonly__text--ph'}`}>{customerPoDate ? formatDisplay(customerPoDate) : 'MMM DD, YYYY'}</span></div>
              </div>
              <div className="co-field">
                <label className="co-label">Estimated Delivery</label>
                <Dropdown id="co-delivery" label="Estimated Delivery" options={['1-2 Weeks','2-3 Weeks','3-4 Weeks','4-6 Weeks'].map((v)=>({value:v,label:v}))} value={estimatedDelivery} placeholder="Select Delivery Time" onChange={() => {}} className="co-dd" disabled />
              </div>
              <div className="co-field">
                <label className="co-label">Estimated Delivery Date</label>
                <DatePicker id="co-delivery-date" label="Estimated Delivery Date" value={estimatedDeliveryDate} onChange={setEstimatedDeliveryDate} placeholder="Select date" className="co-dd" />
              </div>
              <div className="co-field">
                <label className="co-label">Quote Source</label>
                <input className="co-input co-input--readonly" placeholder="Enter Quote Source" value={quoteSource} readOnly />
              </div>
              <div className="co-field">
                <label className="co-label">Distributor PO</label>
                <div className="co-upload" onClick={() => fileRef.current?.click()} role="button" tabIndex={0} onKeyDown={(e)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault(); fileRef.current?.click();}}}>
                  <div className="co-upload__left">
                    <span className="co-upload__icon" aria-hidden="true">{fileIcon}</span>
                    <span className={`co-upload__name ${poFile ? 'co-upload__name--filled' : ''}`}>{poFile?.name || 'Choose File'}</span>
                  </div>
                  <span className="co-upload__action" aria-hidden="true">{uploadIcon}</span>
                  <input ref={fileRef} type="file" className="co-file-input" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" onChange={onPoFile} />
                </div>
              </div>
            </div>

            <h2 className="co-section-title co-section-title--mt">Distributor Details</h2>
            <p className="co-note">This section will auto-fill when you select a Distributor from the Order Details section above (from distributor contact), but can be edited.</p>
            <div className="co-grid">
              <div className="co-field">
                <label className="co-label">Payment Terms</label>
                <Dropdown id="co-payment" label="Payment Terms" options={PAYMENT_TERMS.map((v)=>({value:v,label:v}))} value={paymentTerms} placeholder="Select Payment Terms" onChange={setPaymentTerms} className="co-dd" />
              </div>
            </div>

            <h2 className="co-section-title co-section-title--mt">Billing Address</h2>
            <p className="co-note">This section will auto-fill when you select a Quote Number from the Order Details section above, but can be edited.</p>
            {renderAddressFields('billing', billing, updateBilling, false)}

            <h2 className="co-section-title co-section-title--mt">Shipping Address</h2>
            <label className="co-checkbox">
              <input type="checkbox" checked={sameAddress} onChange={(e) => toggleSameAddress(e.target.checked)} />
              <span className={`co-checkbox__box ${sameAddress ? 'co-checkbox__box--checked' : ''}`} aria-hidden="true">{sameAddress && checkIcon}</span>
              <span>Shipping Address same as Billing Address</span>
            </label>
            {renderAddressFields('shipping', shipping, updateShipping, sameAddress)}

            <div className="co-form-footer">
              <button type="button" className="co-save-btn" onClick={saveAndNext}>Save and Next</button>
            </div>
          </>
        )}
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

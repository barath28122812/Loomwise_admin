import { useMemo, useRef, useState } from 'react';
import Dropdown from '../components/Dropdown';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import {
  QUOTE_DISTRIBUTORS,
  QUOTE_PAYMENT_TERMS,
  QUOTE_COUNTRIES,
  QUOTE_EXPIRES_AFTER,
  QUOTE_ESTIMATED_DELIVERY,
} from '../data/quoteOptions';
import { getQuoteStatesForCountry, getQuoteCitiesForState } from '../data/quoteLocationData';
import { loadQuotes } from '../data/quotes';
import { loadOrders, createOrder, getNextOrderId } from '../data/orders';
import './CreateOrder.css';

const STEPS = [
  { slug: 'basic-details', label: 'Basic Details' },
  { slug: 'designs-products-pricing', label: 'Designs, Products & Pricing' },
  { slug: 'summary-discounts', label: 'Summary & Discounts' },
  { slug: 'proforma-invoice', label: 'Proforma Invoice' },
];

const REQUIRED_LABELS = {
  distributorId: 'Distributor Name',
  contactName: 'Contact POC Name',
  quoteNumber: 'Quote Number',
  billingCountry: 'Country',
  billingState: 'State',
  billingCity: 'City',
  billingAddress1: 'Address Line 1',
  billingZipcode: 'Zipcode',
  shippingCountry: 'Country',
  shippingState: 'State',
  shippingCity: 'City',
  shippingAddress1: 'Address Line 1',
  shippingZipcode: 'Zipcode',
};

const toOptions = (values) => values.map((v) => ({ value: v, label: v }));
const EMPTY_ADDRESS = { country: '', state: '', city: '', address1: '', address2: '', zipcode: '' };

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

function clearShippingErrors(prev) {
  const next = { ...prev };
  Object.keys(REQUIRED_LABELS).forEach((key) => {
    if (key.startsWith('shipping')) next[key] = '';
  });
  return next;
}

export default function CreateOrder({ step, onStepChange, onBack, onSaved }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const fileRef = useRef(null);
  const savingRef = useRef(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const [orderId, setOrderId] = useState(() => getNextOrderId(loadOrders()));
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

  const [billing, setBilling] = useState({ ...EMPTY_ADDRESS });
  const [sameAddress, setSameAddress] = useState(true);
  const [shipping, setShipping] = useState({ ...EMPTY_ADDRESS });

  const quotes = useMemo(() => loadQuotes(), []);
  const distributorOptions = useMemo(
    () => QUOTE_DISTRIBUTORS.map((d) => ({ value: d.email, label: d.label })),
    [],
  );
  const selectedDistributor = QUOTE_DISTRIBUTORS.find((d) => d.email === distributorId);
  const contactOptions = selectedDistributor ? toOptions([selectedDistributor.name]) : [];

  const quoteOptions = useMemo(() => {
    if (!distributorId) return [];
    const filtered = quotes.filter((q) => q.details?.distributorId === distributorId || q.distributor === distributorId || q.distributorName === selectedDistributor?.name);
    const list = filtered.length > 0 ? filtered : quotes;
    return list.map((q) => ({ value: q.quoteNo, label: `${q.quoteNo} (${q.versionNo || 'V1'})` }));
  }, [distributorId, quotes, selectedDistributor?.name]);

  const countryOptions = useMemo(() => toOptions(QUOTE_COUNTRIES), []);
  const stateOptionsFor = (country) => toOptions(country ? getQuoteStatesForCountry(country) : []);
  const cityOptionsFor = (country, state) => toOptions(country && state ? getQuoteCitiesForState(country, state) : []);

  const onDistributorChange = (email) => {
    setDistributorId(email);
    setContactName('');
    setQuoteNumber('');
    setQuoteCreatedOn('');
    setQuoteExpiresAfter('');
    setQuoteDueDate('');
    setCustomerPo('');
    setCustomerPoDate('');
    setEstimatedDelivery('');
    setEstimatedDeliveryDate('');
    setQuoteSource('');
    setPaymentTerms('');
    setBilling({ ...EMPTY_ADDRESS });
    setShipping({ ...EMPTY_ADDRESS });
    setErrors((p) => ({ ...p, distributorId: '', contactName: '', quoteNumber: '', ...clearShippingErrors({}) }));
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
      const nextBilling = { ...billing };
      Object.keys(EMPTY_ADDRESS).forEach((key) => {
        if (det[key]) nextBilling[key] = det[key];
      });
      setBilling(nextBilling);
      if (sameAddress) setShipping(nextBilling);
    }
    setErrors((p) => ({ ...p, quoteNumber: '' }));
  };

  const updateBilling = (patch) => {
    const next = { ...billing, ...patch };
    setBilling(next);
    if (sameAddress) {
      setShipping(next);
      setErrors(clearShippingErrors);
    }
  };

  const updateShipping = (patch) => setShipping((p) => ({ ...p, ...patch }));

  const toggleSameAddress = (checked) => {
    setSameAddress(checked);
    if (checked) {
      setShipping({ ...billing });
      setErrors(clearShippingErrors);
    }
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
    const values = {
      distributorId, contactName, quoteNumber,
      billingCountry: billing.country, billingState: billing.state, billingCity: billing.city,
      billingAddress1: billing.address1, billingZipcode: billing.zipcode,
      shippingCountry: shipping.country, shippingState: shipping.state, shippingCity: shipping.city,
      shippingAddress1: shipping.address1, shippingZipcode: shipping.zipcode,
    };
    const next = {};
    const fields = document.querySelectorAll('.co-form-card [data-err]');
    fields.forEach((el) => {
      const key = el.getAttribute('data-err');
      const label = REQUIRED_LABELS[key];
      if (!label) return;
      const val = values[key];
      if (val == null || String(val).trim() === '') next[key] = `${label} is required.`;
    });
    setErrors(next);
    const firstKey = Array.from(fields)
      .map((el) => el.getAttribute('data-err'))
      .find((key) => next[key]);
    if (firstKey) {
      const el = document.querySelector(`[data-err="${firstKey}"]`);
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return !firstKey;
  };

  const saveAndNext = async () => {
    if (savingRef.current) return;
    if (!validate()) return;
    savingRef.current = true;
    setSaving(true);
    setSubmitError('');
    try {
      const q = quotes.find((x) => x.quoteNo === quoteNumber);
      const record = {
        orderType: 'Internal',
        quoteReferenceNumber: quoteNumber,
        distributor: selectedDistributor?.label || '',
        distributorName: selectedDistributor?.name || '',
        distributorId,
        clientName: contactName || '',
        designRequest: q?.designRequest || '',
        designRequestId: q?.designRequest || '',
        status: 'Draft',
        createdAt: new Date().toISOString(),
        details: {
          distributorId, distributorName: selectedDistributor?.name || '', contactName, quoteNumber,
          quoteCreatedOn, quoteExpiresAfter, quoteDueDate,
          customerPo, customerPoDate, estimatedDelivery, estimatedDeliveryDate, quoteSource,
          paymentTerms, poFileName: poFile?.name || '',
          billing: { ...billing }, shipping: { ...shipping }, sameAddress,
        },
      };
      const saved = await createOrder(record);
      setOrderId(saved.orderId);
      try { sessionStorage.setItem('loomwise-order-toast', 'created'); } catch { /* ignore */ }
      onSaved();
    } catch (error) {
      const message = error?.message || 'Unable to save the order. Please try again.';
      setSubmitError(message);
      showToast({ type: 'error', message });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const currentStep = STEPS.findIndex((s) => s.slug === step);
  const activeIndex = currentStep >= 0 ? currentStep : 0;
  const activeSlug = STEPS[activeIndex].slug;

  const renderAddressFields = (prefix, values, onChange, readOnly) => {
    const side = prefix === 'billing' ? 'Billing' : 'Shipping';
    const stOpts = stateOptionsFor(values.country);
    const cityOpts = cityOptionsFor(values.country, values.state);
    const handle = (key, v) => {
      if (key === 'country') {
        onChange({ country: v, state: '', city: '' });
        setErrors((p) => ({ ...p, [`${prefix}Country`]: '', [`${prefix}State`]: '', [`${prefix}City`]: '' }));
        return;
      }
      if (key === 'state') {
        onChange({ state: v, city: '' });
        setErrors((p) => ({ ...p, [`${prefix}State`]: '', [`${prefix}City`]: '' }));
        return;
      }
      onChange({ [key]: v });
      if (key !== 'address2') setErrors((p) => ({ ...p, [`${prefix}${key === 'address1' ? 'Address1' : 'Zipcode'}`]: '' }));
    };
    const inputClass = (errKey) => `co-input${readOnly ? ' co-input--readonly' : ''}${errors[errKey] ? ' co-input--err' : ''}`;
    const field = (key, label, placeholder, required, errKey, kind) => {
      const dependentDisabled = !readOnly && ((key === 'state' && !values.country) || (key === 'city' && !values.state));
      const disabled = readOnly || dependentDisabled;
      return (
        <div className="co-field" data-err={errKey}>
          <label className="co-label">{label}{required && <span className="co-req">*</span>}</label>
          {kind === 'dropdown' ? (
            <div className={readOnly ? 'co-readonly-wrap' : dependentDisabled ? 'co-disabled-wrap' : ''}>
              <Dropdown
                id={`co-${prefix}-${key}`}
                label={`${label} (${side})`}
                options={key === 'country' ? countryOptions : key === 'state' ? stOpts : cityOpts}
                value={values[key]}
                placeholder={placeholder}
                onChange={(v) => handle(key, v)}
                className={`co-dd${errors[errKey] ? ' co-dd--err' : ''}`}
                disabled={disabled}
                searchable={key === 'country'}
                searchPlaceholder="Search Country"
                menuMaxHeight={400}
                flip
              />
            </div>
          ) : (
            <input
              id={`co-${prefix}-${key}`}
              className={inputClass(errKey)}
              placeholder={placeholder}
              value={values[key]}
              readOnly={readOnly}
              disabled={dependentDisabled}
              aria-readonly={readOnly}
              onChange={(e) => handle(key, e.target.value)}
            />
          )}
          {errors[errKey] && <p className="co-error">{errors[errKey]}</p>}
        </div>
      );
    };
    return (
      <div className="co-grid">
        {field('country', 'Country', 'Select country', true, `${prefix}Country`, 'dropdown')}
        <div className="co-field" data-err={`${prefix}State`}>
          <label className="co-label">State<span className="co-req">*</span></label>
          {stOpts.length > 0 ? (
            <div className={readOnly ? 'co-readonly-wrap' : ''}>
              <Dropdown
                id={`co-${prefix}-state`}
                label={`State (${side})`}
                options={stOpts}
                value={values.state}
                placeholder="Select state"
                onChange={(v) => handle('state', v)}
                className={`co-dd${errors[`${prefix}State`] ? ' co-dd--err' : ''}`}
                disabled={readOnly}
                menuMaxHeight={400}
                flip
              />
            </div>
          ) : (
            <input
              id={`co-${prefix}-state`}
              className={inputClass(`${prefix}State`)}
              placeholder="Enter State"
              value={values.state}
              readOnly={readOnly}
              disabled={!readOnly && !values.country}
              aria-readonly={readOnly}
              onChange={(e) => handle('state', e.target.value)}
            />
          )}
          {errors[`${prefix}State`] && <p className="co-error">{errors[`${prefix}State`]}</p>}
        </div>
        <div className="co-field" data-err={`${prefix}City`}>
          <label className="co-label">City<span className="co-req">*</span></label>
          {cityOpts.length > 0 ? (
            <div className={readOnly ? 'co-readonly-wrap' : ''}>
              <Dropdown
                id={`co-${prefix}-city`}
                label={`City (${side})`}
                options={cityOpts}
                value={values.city}
                placeholder="Select city"
                onChange={(v) => handle('city', v)}
                className={`co-dd${errors[`${prefix}City`] ? ' co-dd--err' : ''}`}
                disabled={readOnly}
                menuMaxHeight={400}
                flip
              />
            </div>
          ) : (
            <input
              id={`co-${prefix}-city`}
              className={inputClass(`${prefix}City`)}
              placeholder="Enter City"
              value={values.city}
              readOnly={readOnly}
              disabled={!readOnly && !values.state}
              aria-readonly={readOnly}
              onChange={(e) => handle('city', e.target.value)}
            />
          )}
          {errors[`${prefix}City`] && <p className="co-error">{errors[`${prefix}City`]}</p>}
        </div>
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
                <Dropdown
                  id="co-distributor"
                  label="Distributor Name"
                  options={distributorOptions}
                  value={distributorId}
                  placeholder="Select Distributor"
                  onChange={onDistributorChange}
                  className={`co-dd${errors.distributorId ? ' co-dd--err' : ''}`}
                  searchable
                  searchPlaceholder="Search Distributor"
                  menuMaxHeight={400}
                  flip
                />
                {errors.distributorId && <p className="co-error">{errors.distributorId}</p>}
              </div>
              <div className="co-field" data-err="contactName">
                <label className="co-label">Contact POC Name<span className="co-req">*</span></label>
                <div className={!distributorId ? 'co-disabled-wrap' : ''}>
                  <Dropdown
                    id="co-contact"
                    label="Contact POC Name"
                    options={contactOptions}
                    value={contactName}
                    placeholder="Select Contact POC"
                    disabled={!distributorId}
                    onChange={(v) => { setContactName(v); setErrors((p)=>({...p,contactName:''})); }}
                    className={`co-dd${errors.contactName ? ' co-dd--err' : ''}`}
                  />
                </div>
                {errors.contactName && <p className="co-error">{errors.contactName}</p>}
              </div>
              <div className="co-field" data-err="quoteNumber">
                <label className="co-label">Quote Number<span className="co-req">*</span></label>
                <div className={!distributorId ? 'co-disabled-wrap' : ''}>
                  <Dropdown
                    id="co-quote"
                    label="Quote Number"
                    options={quoteOptions}
                    value={quoteNumber}
                    placeholder="Select Quote"
                    disabled={!distributorId}
                    onChange={onQuoteChange}
                    className={`co-dd${errors.quoteNumber ? ' co-dd--err' : ''}`}
                  />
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
                <Dropdown id="co-expires" label="Quote Expires After" options={toOptions(QUOTE_EXPIRES_AFTER)} value={quoteExpiresAfter} placeholder="Select Expiry Period" onChange={() => {}} className="co-dd" disabled />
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
                <Dropdown id="co-delivery" label="Estimated Delivery" options={toOptions(QUOTE_ESTIMATED_DELIVERY)} value={estimatedDelivery} placeholder="Select Delivery Time" onChange={() => {}} className="co-dd" disabled />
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
                <Dropdown id="co-payment" label="Payment Terms" options={toOptions(QUOTE_PAYMENT_TERMS)} value={paymentTerms} placeholder="Select Payment Terms" onChange={setPaymentTerms} className="co-dd" />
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
              {submitError && <p className="co-error co-submit-error" role="alert">{submitError}</p>}
              <button type="button" className="co-save-btn" onClick={saveAndNext} disabled={saving} aria-busy={saving}>
                {saving ? <><span className="co-spinner" aria-hidden="true" />Saving...</> : 'Save and Next'}
              </button>
            </div>
          </>
        )}
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

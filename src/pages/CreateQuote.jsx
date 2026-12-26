import { useMemo, useRef, useState } from 'react';
import Dropdown from '../components/Dropdown';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import { useAuth } from '../auth/AuthContext.jsx';
import {
  QUOTE_DISTRIBUTORS,
  QUOTE_PAYMENT_TERMS,
  QUOTE_COUNTRIES,
  QUOTE_EXPIRES_AFTER,
  QUOTE_ESTIMATED_DELIVERY,
  QUOTE_SOURCES,
} from '../data/quoteOptions';
import { getQuoteStatesForCountry, getQuoteCitiesForState } from '../data/quoteLocationData';
import { loadQuotes, createQuote, getNextQuoteNo } from '../data/quotes';
import './CreateQuote.css';

const REQUIRED_LABELS = {
  distributorId: 'Distributor Name',
  contactName: 'Contact POC Name',
  paymentTerms: 'Payment Terms',
  country: 'Country',
  state: 'State',
  city: 'City',
  address1: 'Address Line 1',
  zipcode: 'Zipcode',
  createdOn: 'Quote Created on',
  expiresAfter: 'Quote Expires After',
  delivery: 'Estimated Delivery',
  quoteSource: 'Quote Source',
};

const toOptions = (values) => values.map((v) => ({ value: v, label: v }));

function toIso(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function fromIso(v) {
  if (!v) return null;
  const [y, m, d] = v.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}
function addDays(iso, days) {
  const d = fromIso(iso);
  if (!d) return '';
  d.setDate(d.getDate() + days);
  return toIso(d);
}
function durationDays(value) {
  const match = String(value || '').trim().match(/^(\d+)\s*(day|days|week|weeks)$/i);
  if (!match) return NaN;
  const amount = Number(match[1]);
  return /week/i.test(match[2]) ? amount * 7 : amount;
}
function formatDisplay(iso) {
  const d = fromIso(iso);
  if (!d) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

export default function CreateQuote({ onBack, onSaved }) {
  const { user } = useAuth();
  const { toast, showToast, hideToast } = useToast(2800);
  const fileRef = useRef(null);
  const savingRef = useRef(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const [distributorId, setDistributorId] = useState('');
  const [contactName, setContactName] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('');
  const [country, setCountry] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [address1, setAddress1] = useState('');
  const [address2, setAddress2] = useState('');
  const [zipcode, setZipcode] = useState('');

  const [quoteNo, setQuoteNo] = useState(() => getNextQuoteNo(loadQuotes()));
  const [createdOn, setCreatedOn] = useState(() => toIso(new Date()));
  const [expiresAfter, setExpiresAfter] = useState('');
  const [customerPo, setCustomerPo] = useState('');
  const [customerPoDate, setCustomerPoDate] = useState('');
  const [delivery, setDelivery] = useState('');
  const [quoteSource, setQuoteSource] = useState('');
  const [poFile, setPoFile] = useState(null);

  const distributorOptions = useMemo(
    () => QUOTE_DISTRIBUTORS.map((d) => ({ value: d.email, label: d.label, name: d.name })),
    [],
  );
  const selectedDistributor = QUOTE_DISTRIBUTORS.find((d) => d.email === distributorId);
  const contactOptions = selectedDistributor ? toOptions([selectedDistributor.name]) : [];

  const countryOptions = useMemo(() => toOptions(QUOTE_COUNTRIES), []);
  const stateOptions = useMemo(
    () => (country ? toOptions(getQuoteStatesForCountry(country)) : []),
    [country],
  );
  const cityOptions = useMemo(
    () => (country && state ? toOptions(getQuoteCitiesForState(country, state)) : []),
    [country, state],
  );

  const dueDate = useMemo(() => {
    const days = durationDays(expiresAfter);
    if (!createdOn || !Number.isFinite(days)) return '';
    return addDays(createdOn, days);
  }, [createdOn, expiresAfter]);

  const onDistributorChange = (email) => {
    setDistributorId(email);
    setContactName('');
    setErrors((p) => ({ ...p, distributorId: '', contactName: '' }));
  };

  const onCountryChange = (v) => {
    setCountry(v);
    setState('');
    setCity('');
  };
  const onStateChange = (v) => {
    setState(v);
    setCity('');
  };

  const onPoFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const okExt = ['.pdf', '.doc', '.docx', '.png', '.jpg', '.jpeg'];
    const ext = '.' + (file.name.split('.').pop() || '').toLowerCase();
    if (!okExt.includes(ext)) { showToast({ type: 'warning', message: 'File not supported' }); setErrors((p) => ({ ...p, poFile: 'Accepted: pdf, doc, docx, png, jpg.' })); return; }
    if (file.size > 20 * 1024 * 1024) { showToast({ type: 'warning', message: 'File not supported' }); setErrors((p) => ({ ...p, poFile: 'Max file size is 20MB.' })); return; }
    setPoFile(file);
    setErrors((p) => ({ ...p, poFile: '' }));
  };

  const validate = () => {
    const values = {
      distributorId, contactName, paymentTerms, country, state, city,
      address1, zipcode, createdOn, expiresAfter, delivery, quoteSource,
    };
    const next = {};
    const fields = document.querySelectorAll('.cq-form-card [data-err]');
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
      const now = new Date().toISOString();
      const record = {
        versionNo: 'V1',
        quoteType: 'INTERNAL',
        quoteSource,
        createdBy: user?.email || 'Admin',
        createdAt: now,
        designRequest: '',
        status: 'Pending Review',
        actionRequired: true,
        versions: [{ versionNo: 'V1', createdAt: now, status: 'Pending Review' }],
        details: {
          distributorId,
          distributorName: selectedDistributor?.name || '',
          contactName,
          paymentTerms,
          country,
          state,
          city,
          address1,
          address2,
          zipcode,
          createdOn,
          expiresAfter,
          dueDate,
          customerPo,
          customerPoDate,
          delivery,
          poFileName: poFile?.name || '',
        },
      };
      const saved = await createQuote(record);
      setQuoteNo(saved.quoteNo);
      try { sessionStorage.setItem('loomwise-quote-toast', 'created'); } catch { /* ignore */ }
      onSaved();
    } catch (error) {
      const message = error?.message || 'Unable to save the quote. Please try again.';
      setSubmitError(message);
      showToast({ type: 'error', message });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="cq-page">
      <section className="cq-header-card">
        <div className="cq-breadcrumb">
          <button type="button" className="cq-breadcrumb__link" onClick={onBack}>Quote</button>
          <span className="cq-breadcrumb__sep">&gt;</span>
          <span className="cq-breadcrumb__current">New Quote</span>
        </div>
      </section>

      <section className="cq-form-card">
        <div className="cq-stepper">
          {['Basic Details', 'Designs, Products & Pricing', 'Summary & Discounts', 'Proforma Invoice'].map((label, i) => {
            const n = i + 1;
            const active = n === 1;
            return (
              <div key={label} className={`cq-step ${active ? 'cq-step--active' : ''}`}>
                <span className="cq-step__circle">{String(n).padStart(2, '0')}</span>
                <span className="cq-step__label">{label}</span>
              </div>
            );
          })}
        </div>

        <h2 className="cq-section-title">Quote To</h2>
        <div className="cq-grid">
          <div className="cq-field" data-err="distributorId">
            <label className="cq-label">Distributor Name<span className="cq-req">*</span></label>
            <Dropdown
              id="cq-distributor"
              label="Distributor Name"
              options={distributorOptions}
              value={distributorId}
              placeholder="Select Distributor"
              onChange={onDistributorChange}
              className="cq-dd"
              searchable
              searchPlaceholder="Search Distributor"
              menuMaxHeight={400}
              flip
            />
            {errors.distributorId && <p className="cq-error">{errors.distributorId}</p>}
          </div>
          <div className="cq-field" data-err="contactName">
            <label className="cq-label">Contact POC Name<span className="cq-req">*</span></label>
            <div className={!distributorId ? 'cq-disabled-wrap' : ''}>
              <Dropdown
                id="cq-contact"
                label="Contact POC Name"
                options={contactOptions}
                value={contactName}
                placeholder="Select Contact"
                disabled={!distributorId}
                onChange={(v) => { setContactName(v); setErrors((p) => ({ ...p, contactName: '' })); }}
                className="cq-dd"
              />
            </div>
            {errors.contactName && <p className="cq-error">{errors.contactName}</p>}
          </div>
          <div className="cq-field" data-err="paymentTerms">
            <label className="cq-label">Payment Terms<span className="cq-req">*</span></label>
            <Dropdown id="cq-payment" label="Payment Terms" options={toOptions(QUOTE_PAYMENT_TERMS)} value={paymentTerms} placeholder="Select Payment Terms" onChange={(v) => { setPaymentTerms(v); setErrors((p) => ({ ...p, paymentTerms: '' })); }} className="cq-dd" />
            {errors.paymentTerms && <p className="cq-error">{errors.paymentTerms}</p>}
          </div>

          <div className="cq-field" data-err="country">
            <label className="cq-label">Country<span className="cq-req">*</span></label>
            <Dropdown
              id="cq-country"
              label="Country"
              options={countryOptions}
              value={country}
              placeholder="Select Country"
              onChange={(v) => { onCountryChange(v); setErrors((p) => ({ ...p, country: '', state: '', city: '' })); }}
              className="cq-dd"
              searchable
              searchPlaceholder="Search Country"
              menuMaxHeight={400}
              flip
            />
            {errors.country && <p className="cq-error">{errors.country}</p>}
          </div>
          <div className="cq-field" data-err="state">
            <label className="cq-label">State<span className="cq-req">*</span></label>
            {stateOptions.length > 0 ? (
              <Dropdown id="cq-state" label="State" options={stateOptions} value={state} placeholder="Select State" onChange={(v) => { onStateChange(v); setErrors((p) => ({ ...p, state: '', city: '' })); }} className="cq-dd" />
            ) : (
              <input
                id="cq-state"
                className={`cq-input ${errors.state ? 'cq-input--err' : ''}`}
                placeholder="Enter State"
                value={state}
                disabled={!country}
                onChange={(e) => { setState(e.target.value); setCity(''); setErrors((p) => ({ ...p, state: '', city: '' })); }}
              />
            )}
            {errors.state && <p className="cq-error">{errors.state}</p>}
          </div>
          <div className="cq-field" data-err="city">
            <label className="cq-label">City<span className="cq-req">*</span></label>
            {cityOptions.length > 0 ? (
              <Dropdown id="cq-city" label="City" options={cityOptions} value={city} placeholder="Select City" onChange={(v) => { setCity(v); setErrors((p) => ({ ...p, city: '' })); }} className="cq-dd" />
            ) : (
              <input
                id="cq-city"
                className={`cq-input ${errors.city ? 'cq-input--err' : ''}`}
                placeholder="Enter City"
                value={city}
                disabled={!state}
                onChange={(e) => { setCity(e.target.value); setErrors((p) => ({ ...p, city: '' })); }}
              />
            )}
            {errors.city && <p className="cq-error">{errors.city}</p>}
          </div>

          <div className="cq-field" data-err="address1">
            <label className="cq-label">Address Line 1<span className="cq-req">*</span></label>
            <input className={`cq-input ${errors.address1 ? 'cq-input--err' : ''}`} placeholder="Enter Address" value={address1} onChange={(e) => { setAddress1(e.target.value); setErrors((p) => ({ ...p, address1: '' })); }} />
            {errors.address1 && <p className="cq-error">{errors.address1}</p>}
          </div>
          <div className="cq-field">
            <label className="cq-label">Address Line 2</label>
            <input className="cq-input" placeholder="Enter Address" value={address2} onChange={(e) => setAddress2(e.target.value)} />
          </div>
          <div className="cq-field" data-err="zipcode">
            <label className="cq-label">Zipcode<span className="cq-req">*</span></label>
            <input className={`cq-input ${errors.zipcode ? 'cq-input--err' : ''}`} placeholder="Enter Zipcode" value={zipcode} onChange={(e) => { setZipcode(e.target.value); setErrors((p) => ({ ...p, zipcode: '' })); }} />
            {errors.zipcode && <p className="cq-error">{errors.zipcode}</p>}
          </div>
        </div>

        <h2 className="cq-section-title cq-section-title--mt">Quote Information</h2>
        <div className="cq-grid">
          <div className="cq-field">
            <label className="cq-label">Quote Reference Number</label>
            <input className="cq-input cq-input--readonly" value={quoteNo} readOnly />
          </div>
          <div className="cq-field" data-err="createdOn">
            <label className="cq-label">Quote Created on<span className="cq-req">*</span></label>
            <div className="cq-date-readonly" aria-label="Quote Created on">
              <span className="cq-date-readonly__icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              </span>
              <span className="cq-date-readonly__text">{formatDisplay(createdOn)}</span>
            </div>
            {errors.createdOn && <p className="cq-error">{errors.createdOn}</p>}
          </div>
          <div className="cq-field" data-err="expiresAfter">
            <label className="cq-label">Quote Expires After<span className="cq-req">*</span></label>
            <Dropdown id="cq-expires" label="Quote Expires After" options={toOptions(QUOTE_EXPIRES_AFTER)} value={expiresAfter} placeholder="Select Quote Expiry" onChange={(v) => { setExpiresAfter(v); setErrors((p) => ({ ...p, expiresAfter: '' })); }} className="cq-dd" />
            {errors.expiresAfter && <p className="cq-error">{errors.expiresAfter}</p>}
          </div>

          <div className="cq-field">
            <label className="cq-label">Quote Due Date</label>
            <div className="cq-date-readonly">
              <span className="cq-date-readonly__icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              </span>
              <span className={`cq-date-readonly__text ${dueDate ? '' : 'cq-date-readonly__text--ph'}`}>{dueDate ? formatDisplay(dueDate) : 'Select Due Date'}</span>
            </div>
          </div>
          <div className="cq-field">
            <label className="cq-label">Customer PO Number</label>
            <input className="cq-input" placeholder="Enter Customer PO Number" value={customerPo} onChange={(e) => setCustomerPo(e.target.value)} />
          </div>
          <div className="cq-field">
            <label className="cq-label">Customer PO Date</label>
            <DatePicker id="cq-podate" label="Customer PO Date" value={customerPoDate} onChange={setCustomerPoDate} placeholder="Enter Customer PO Date" className="cq-dd" />
          </div>

          <div className="cq-field" data-err="delivery">
            <label className="cq-label">Estimated Delivery<span className="cq-req">*</span></label>
            <Dropdown id="cq-delivery" label="Estimated Delivery" options={toOptions(QUOTE_ESTIMATED_DELIVERY)} value={delivery} placeholder="Select Delivery Time" onChange={(v) => { setDelivery(v); setErrors((p) => ({ ...p, delivery: '' })); }} className="cq-dd" />
            {errors.delivery && <p className="cq-error">{errors.delivery}</p>}
          </div>
          <div className="cq-field" data-err="quoteSource">
            <label className="cq-label">Quote Source<span className="cq-req">*</span></label>
            <Dropdown id="cq-source" label="Quote Source" options={toOptions(QUOTE_SOURCES)} value={quoteSource} placeholder="Select Quote Source" onChange={(v) => { setQuoteSource(v); setErrors((p) => ({ ...p, quoteSource: '' })); }} className="cq-dd" />
            {errors.quoteSource && <p className="cq-error">{errors.quoteSource}</p>}
          </div>
          <div className="cq-field">
            <label className="cq-label">Upload Distributor PO</label>
            <div className="cq-upload" onClick={() => fileRef.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileRef.current?.click(); } }}>
              <div className="cq-upload__left">
                <span className="cq-upload__icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                </span>
                <span className={`cq-upload__name ${poFile ? 'cq-upload__name--filled' : ''}`}>{poFile?.name || 'Choose File'}</span>
              </div>
              <span className="cq-upload__action" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              </span>
              <input ref={fileRef} type="file" className="cq-file-input" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" onChange={onPoFile} />
            </div>
            {errors.poFile && <p className="cq-error">{errors.poFile}</p>}
          </div>
        </div>

        <div className="cq-form-footer">
          {submitError && <p className="cq-error cq-submit-error" role="alert">{submitError}</p>}
          <button type="button" className="cq-save-btn" onClick={saveAndNext} disabled={saving} aria-busy={saving}>
            {saving ? <><span className="cq-spinner" aria-hidden="true" />Saving...</> : 'Save & Next'}
          </button>
        </div>
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

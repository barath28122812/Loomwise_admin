import { useMemo, useRef, useState } from 'react';
import Dropdown from '../components/Dropdown';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import { DISTRIBUTORS } from '../data/distributors';
import { loadQuotes, saveQuotes, getNextQuoteNo } from '../data/quotes';
import './CreateQuote.css';

const PAYMENT_TERMS = ['Net 15', 'Net 30', 'Net 45', 'Net 60', 'Advance'];
const EXPIRES_AFTER = ['7 Days', '15 Days', '30 Days', '60 Days'];
const DELIVERY = ['1-2 Weeks', '2-3 Weeks', '3-4 Weeks', '4-6 Weeks'];
const QUOTE_SOURCES = ['Email', 'Phone', 'Website', 'Estimate Quote W/O-Po', 'Walk-in'];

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
function addDays(iso, days) { const d = fromIso(iso); if (!d) return ''; d.setDate(d.getDate()+days); return toIso(d); }
function formatDisplay(iso) {
  const d = fromIso(iso); if (!d) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

export default function CreateQuote({ onBack, onSaved }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const fileRef = useRef(null);
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({});

  const [distributorId, setDistributorId] = useState('');
  const [contactName, setContactName] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('');
  const [country, setCountry] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [address1, setAddress1] = useState('');
  const [address2, setAddress2] = useState('');
  const [zipcode, setZipcode] = useState('');

  const [quoteNo] = useState(() => getNextQuoteNo(loadQuotes()));
  const [createdOn, setCreatedOn] = useState(() => toIso(new Date()));
  const [expiresAfter, setExpiresAfter] = useState('');
  const [customerPo, setCustomerPo] = useState('');
  const [customerPoDate, setCustomerPoDate] = useState('');
  const [delivery, setDelivery] = useState('');
  const [quoteSource, setQuoteSource] = useState('');
  const [poFile, setPoFile] = useState(null);

  const distributorOptions = useMemo(() => DISTRIBUTORS.map((d) => ({ value: d.id, label: d.label || `${d.name} (${d.id})` })), []);
  const selectedDistributor = DISTRIBUTORS.find((d) => d.id === distributorId);
  const distributorDetails = detailsForDistributor(distributorId, selectedDistributor?.name);
  const contactOptions = (distributorDetails.contacts || []).map((c) => ({ value: c, label: c }));

  const countryOptions = Object.keys(COUNTRY_STATE_CITY).map((c) => ({ value: c, label: c }));
  const stateOptions = country ? Object.keys(COUNTRY_STATE_CITY[country] || {}).map((s) => ({ value: s, label: s })) : [];
  const cityOptions = country && state ? ((COUNTRY_STATE_CITY[country] || {})[state] || []).map((c) => ({ value: c, label: c })) : [];

  const dueDate = useMemo(() => {
    const days = parseInt(expiresAfter, 10);
    if (!createdOn || !Number.isFinite(days)) return '';
    return addDays(createdOn, days);
  }, [createdOn, expiresAfter]);

  const onDistributorChange = (id) => {
    setDistributorId(id);
    const d = DISTRIBUTORS.find((x) => x.id === id);
    const det = detailsForDistributor(id, d?.name);
    setContactName('');
    setAddress1(det.address1 || '');
    setAddress2(det.address2 || '');
    setCountry(det.country || '');
    setState(det.state || '');
    setCity(det.city || '');
    setZipcode(det.zipcode || '');
    setErrors((p) => ({ ...p, distributorId: '', contactName: '' }));
  };

  const onCountryChange = (v) => { setCountry(v); setState(''); setCity(''); };
  const onStateChange = (v) => { setState(v); setCity(''); };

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
    const next = {};
    if (!distributorId) next.distributorId = 'Distributor Name is required.';
    if (!contactName) next.contactName = 'Contact POC Name is required.';
    if (!paymentTerms) next.paymentTerms = 'Payment Terms is required.';
    if (!country) next.country = 'Country is required.';
    if (!state) next.state = 'State is required.';
    if (!city) next.city = 'City is required.';
    if (!address1.trim()) next.address1 = 'Address Line 1 is required.';
    if (!zipcode.trim()) next.zipcode = 'Zipcode is required.';
    if (!createdOn) next.createdOn = 'Quote Created on is required.';
    if (!expiresAfter) next.expiresAfter = 'Quote Expires After is required.';
    if (!delivery) next.delivery = 'Estimated Delivery is required.';
    if (!quoteSource) next.quoteSource = 'Quote Source is required.';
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
    const rows = loadQuotes();
    const now = new Date().toISOString();
    const d = DISTRIBUTORS.find((x) => x.id === distributorId);
    const record = {
      quoteNo,
      versionNo: 'V1',
      quoteType: 'INTERNAL',
      quoteSource,
      createdBy: 'Admin',
      createdAt: now,
      designRequest: '',
      status: 'Pending Review',
      actionRequired: true,
      versions: [{ versionNo: 'V1', createdAt: now, status: 'Pending Review' }],
      details: { distributorId, distributorName: d?.name || '', contactName, paymentTerms, country, state, city, address1, address2, zipcode, createdOn, expiresAfter, dueDate, customerPo, customerPoDate, delivery, poFileName: poFile?.name || '' },
    };
    saveQuotes([record, ...rows]);
    showToast({ type: 'success', message: 'Quote saved' });
    setStep(2);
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
            const active = step === n;
            return (
              <div key={label} className={`cq-step ${active ? 'cq-step--active' : ''}`}>
                <span className="cq-step__circle">{String(n).padStart(2, '0')}</span>
                <span className="cq-step__label">{label}</span>
              </div>
            );
          })}
        </div>

        {step !== 1 ? (
          <div className="cq-soon">
            <h2 className="cq-soon__title">Coming soon</h2>
            <p className="cq-soon__text">This step is not available yet.</p>
            <button type="button" className="cq-back-btn" onClick={() => setStep(1)}>Back to Basic Details</button>
            <button type="button" className="cq-back-btn" onClick={onSaved} style={{ marginLeft: 16 }}>Go to Quote List</button>
          </div>
        ) : (
          <>
            <h2 className="cq-section-title">Quote To</h2>
            <div className="cq-grid">
              <div className="cq-field" data-err="distributorId">
                <label className="cq-label">Distributor Name<span className="cq-req">*</span></label>
                <Dropdown id="cq-distributor" label="Distributor Name" options={distributorOptions} value={distributorId} placeholder="Select Distributor" onChange={onDistributorChange} className="cq-dd" />
                {errors.distributorId && <p className="cq-error">{errors.distributorId}</p>}
              </div>
              <div className="cq-field" data-err="contactName">
                <label className="cq-label">Contact POC Name<span className="cq-req">*</span></label>
                <div className={!distributorId ? 'cq-disabled-wrap' : ''}>
                  <Dropdown id="cq-contact" label="Contact POC Name" options={contactOptions} value={contactName} placeholder="Select Contact" onChange={(v) => { setContactName(v); setErrors((p)=>({...p,contactName:''})); }} className="cq-dd" />
                </div>
                {errors.contactName && <p className="cq-error">{errors.contactName}</p>}
              </div>
              <div className="cq-field" data-err="paymentTerms">
                <label className="cq-label">Payment Terms<span className="cq-req">*</span></label>
                <Dropdown id="cq-payment" label="Payment Terms" options={PAYMENT_TERMS.map((v)=>({value:v,label:v}))} value={paymentTerms} placeholder="Select Payment Terms" onChange={(v)=>{setPaymentTerms(v); setErrors((p)=>({...p,paymentTerms:''}));}} className="cq-dd" />
                {errors.paymentTerms && <p className="cq-error">{errors.paymentTerms}</p>}
              </div>

              <div className="cq-field" data-err="country">
                <label className="cq-label">Country<span className="cq-req">*</span></label>
                <Dropdown id="cq-country" label="Country" options={countryOptions} value={country} placeholder="Select Country" onChange={(v)=>{onCountryChange(v); setErrors((p)=>({...p,country:''}));}} className="cq-dd" />
                {errors.country && <p className="cq-error">{errors.country}</p>}
              </div>
              <div className="cq-field" data-err="state">
                <label className="cq-label">State<span className="cq-req">*</span></label>
                <div className={!country ? 'cq-disabled-wrap' : ''}>
                  <Dropdown id="cq-state" label="State" options={stateOptions} value={state} placeholder="Select State" onChange={(v)=>{onStateChange(v); setErrors((p)=>({...p,state:''}));}} className="cq-dd" />
                </div>
                {errors.state && <p className="cq-error">{errors.state}</p>}
              </div>
              <div className="cq-field" data-err="city">
                <label className="cq-label">City<span className="cq-req">*</span></label>
                <div className={!state ? 'cq-disabled-wrap' : ''}>
                  <Dropdown id="cq-city" label="City" options={cityOptions} value={city} placeholder="Select City" onChange={(v)=>{setCity(v); setErrors((p)=>({...p,city:''}));}} className="cq-dd" />
                </div>
                {errors.city && <p className="cq-error">{errors.city}</p>}
              </div>

              <div className="cq-field" data-err="address1">
                <label className="cq-label">Address Line 1<span className="cq-req">*</span></label>
                <input className={`cq-input ${errors.address1 ? 'cq-input--err' : ''}`} placeholder="Enter Address" value={address1} onChange={(e)=>{setAddress1(e.target.value); setErrors((p)=>({...p,address1:''}));}} />
                {errors.address1 && <p className="cq-error">{errors.address1}</p>}
              </div>
              <div className="cq-field">
                <label className="cq-label">Address Line 2</label>
                <input className="cq-input" placeholder="Enter Address" value={address2} onChange={(e)=>setAddress2(e.target.value)} />
              </div>
              <div className="cq-field" data-err="zipcode">
                <label className="cq-label">Zipcode<span className="cq-req">*</span></label>
                <input className={`cq-input ${errors.zipcode ? 'cq-input--err' : ''}`} placeholder="Enter Zipcode" value={zipcode} onChange={(e)=>{setZipcode(e.target.value); setErrors((p)=>({...p,zipcode:''}));}} />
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
                <DatePicker id="cq-created" label="Quote Created on" value={createdOn} onChange={(v)=>{setCreatedOn(v); setErrors((p)=>({...p,createdOn:''}));}} className="cq-dd" />
                {errors.createdOn && <p className="cq-error">{errors.createdOn}</p>}
              </div>
              <div className="cq-field" data-err="expiresAfter">
                <label className="cq-label">Quote Expires After<span className="cq-req">*</span></label>
                <Dropdown id="cq-expires" label="Quote Expires After" options={EXPIRES_AFTER.map((v)=>({value:v,label:v}))} value={expiresAfter} placeholder="Select Quote Expiry" onChange={(v)=>{setExpiresAfter(v); setErrors((p)=>({...p,expiresAfter:''}));}} className="cq-dd" />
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
                <input className="cq-input" placeholder="Enter Customer PO Number" value={customerPo} onChange={(e)=>setCustomerPo(e.target.value)} />
              </div>
              <div className="cq-field">
                <label className="cq-label">Customer PO Date</label>
                <DatePicker id="cq-podate" label="Customer PO Date" value={customerPoDate} onChange={setCustomerPoDate} placeholder="Enter Customer PO Date" className="cq-dd" />
              </div>

              <div className="cq-field" data-err="delivery">
                <label className="cq-label">Estimated Delivery<span className="cq-req">*</span></label>
                <Dropdown id="cq-delivery" label="Estimated Delivery" options={DELIVERY.map((v)=>({value:v,label:v}))} value={delivery} placeholder="Select Delivery Time" onChange={(v)=>{setDelivery(v); setErrors((p)=>({...p,delivery:''}));}} className="cq-dd" />
                {errors.delivery && <p className="cq-error">{errors.delivery}</p>}
              </div>
              <div className="cq-field" data-err="quoteSource">
                <label className="cq-label">Quote Source<span className="cq-req">*</span></label>
                <Dropdown id="cq-source" label="Quote Source" options={QUOTE_SOURCES.map((v)=>({value:v,label:v}))} value={quoteSource} placeholder="Select Quote Source" onChange={(v)=>{setQuoteSource(v); setErrors((p)=>({...p,quoteSource:''}));}} className="cq-dd" />
                {errors.quoteSource && <p className="cq-error">{errors.quoteSource}</p>}
              </div>
              <div className="cq-field">
                <label className="cq-label">Upload Distributor PO</label>
                <div className="cq-upload" onClick={() => fileRef.current?.click()} role="button" tabIndex={0} onKeyDown={(e)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault(); fileRef.current?.click();}}}>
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
              <button type="button" className="cq-save-btn" onClick={saveAndNext}>Save &amp; Next</button>
            </div>
          </>
        )}
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

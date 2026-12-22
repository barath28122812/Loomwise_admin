import { useEffect, useMemo, useState } from 'react';
import Dropdown from '../components/Dropdown';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import { DISTRIBUTORS } from '../data/distributors';
import { loadOrders } from '../data/orders';
import { fetchVendors } from '../data/vendorsStore';
import { loadPurchaseOrders, savePurchaseOrders, getNextPurchaseOrderNumber } from '../data/purchaseOrders';
import { upsertMilestoneForPurchaseOrder } from '../data/productionMilestones';
import './CreatePurchaseOrder.css';

const STEPS = ['Order Details', 'Design Files', 'Item Details'];
const PAYMENT_TERMS = ['Pre-payment', 'Net 15', 'Net 30', 'Net 45', 'Net 60'];
const PROCESS_FLOWS = ['Cut & Sew', 'Knitting', 'Dyeing', 'Printing', 'Embroidery', 'Sublimation'];
const WAREHOUSE_ADDRESS = { country: 'India', state: 'Tamil Nadu', city: 'Tiruppur', address1: 'Warehouse 1, Industrial Area', address2: '', zipcode: '641604' };
const COUNTRY_STATE_CITY = {
  India: { 'Tamil Nadu': ['Coimbatore', 'Chennai', 'Tiruppur'], Karnataka: ['Bengaluru', 'Mysuru'], Maharashtra: ['Mumbai', 'Pune'] },
  'United States': { California: ['Los Angeles', 'San Francisco'], Texas: ['Austin', 'Dallas'], 'New York': ['New York City', 'Buffalo'] },
  'United Kingdom': { England: ['London', 'Manchester'], Scotland: ['Edinburgh', 'Glasgow'] },
};
const DISTRIBUTOR_DETAILS = {
  'CNT001': { address1: '12 Market Street', address2: '', country: 'United States', state: 'California', city: 'Los Angeles', zipcode: '90001' },
  'CNT003': { address1: '44 Sunset Blvd', address2: 'Suite 5', country: 'United States', state: 'California', city: 'Los Angeles', zipcode: '90028' },
};
function detailsForDistributor(id) { return DISTRIBUTOR_DETAILS[id] || { address1: '', address2: '', country: '', state: '', city: '', zipcode: '' }; }
function toIso(d) { const y=d.getFullYear(); const m=String(d.getMonth()+1).padStart(2,'0'); const day=String(d.getDate()).padStart(2,'0'); return `${y}-${m}-${day}`; }
function vendorLabel(v) { return v?.vendorName || v?.companyName || v?.name || v?.vendorId || 'Vendor'; }
function vendorContacts(v) {
  const contacts = Array.isArray(v?.contacts) ? v.contacts : [];
  const list = contacts.length ? contacts : (v?.contactPersonName ? [{ name: v.contactPersonName, email: v.email || v.contactEmail || '', phone: v.phone || v.contactPhone || '' }] : []);
  return list.map((c, i) => ({ value: String(i), label: c.name || c.contactName || `Contact ${i+1}`, email: c.email || c.contactEmail || '', phone: c.phone || c.contactPhone || c.mobile || '' }));
}

export default function CreatePurchaseOrder({ onBack, onSaved }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [vendors, setVendors] = useState([]);

  const [poNumber] = useState(() => getNextPurchaseOrderNumber(loadPurchaseOrders()));
  const [createdOn, setCreatedOn] = useState(() => toIso(new Date()));
  const [vendorId, setVendorId] = useState('');
  const [distributorId, setDistributorId] = useState('');
  const [salesOrderNo, setSalesOrderNo] = useState('');
  const [clientName, setClientName] = useState('');
  const [procurementContact, setProcurementContact] = useState('');
  const [procurementEmail, setProcurementEmail] = useState('');
  const [procurementPhone, setProcurementPhone] = useState('');
  const [blindShipment, setBlindShipment] = useState('No');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('');
  const [notes, setNotes] = useState('');
  const [shipTo, setShipTo] = useState('warehouse');
  const [address, setAddress] = useState({ ...WAREHOUSE_ADDRESS });
  const [processFlow, setProcessFlow] = useState('');

  useEffect(() => { fetchVendors().then(setVendors).catch(() => setVendors([])); }, []);

  const orders = useMemo(() => loadOrders(), []);
  const distributorOptions = useMemo(() => DISTRIBUTORS.map((d) => ({ value: d.id, label: d.label || `${d.name} (${d.id})` })), []);
  const vendorOptions = useMemo(() => vendors.map((v) => ({ value: v.vendorId || v.id || vendorLabel(v), label: `${vendorLabel(v)}${v.vendorId ? ` (${v.vendorId})` : ''}` })), [vendors]);
  const selectedVendor = vendors.find((v) => (v.vendorId || v.id || vendorLabel(v)) === vendorId);
  const contactOptions = useMemo(() => vendorContacts(selectedVendor), [selectedVendor]);
  const selectedDistributor = DISTRIBUTORS.find((d) => d.id === distributorId);

  const salesOrderOptions = useMemo(() => {
    if (!distributorId) return [];
    const name = selectedDistributor?.name;
    const filtered = orders.filter((o) => o.details?.distributorId === distributorId || o.distributor === distributorId || o.distributor === name);
    const list = filtered.length > 0 ? filtered : orders;
    return list.map((o) => ({ value: o.orderId, label: o.orderId }));
  }, [distributorId, orders, selectedDistributor?.name]);

  const countryOptions = Object.keys(COUNTRY_STATE_CITY).map((c) => ({ value: c, label: c }));
  const stateOptions = address.country ? Object.keys(COUNTRY_STATE_CITY[address.country] || {}).map((s) => ({ value: s, label: s })) : [];
  const cityOptions = address.country && address.state ? ((COUNTRY_STATE_CITY[address.country] || {})[address.state] || []).map((c) => ({ value: c, label: c })) : [];

  const updateAddress = (patch) => setAddress((p) => ({ ...p, ...patch }));

  const onVendorChange = (id) => {
    setVendorId(id); setProcurementContact(''); setProcurementEmail(''); setProcurementPhone(''); setErrors((p)=>({...p,vendorId:'',procurementContact:''}));
  };
  const onContactChange = (val) => {
    setProcurementContact(val);
    const c = contactOptions.find((x) => x.value === val);
    setProcurementEmail(c?.email || ''); setProcurementPhone(c?.phone || '');
    setErrors((p)=>({...p,procurementContact:''}));
  };
  const onDistributorChange = (id) => {
    setDistributorId(id); setSalesOrderNo(''); setClientName('');
    if (shipTo === 'distributor') updateAddress({ ...detailsForDistributor(id) });
    setErrors((p)=>({...p,distributorId:'',salesOrderNo:'',clientName:''}));
  };
  const onSalesOrderChange = (id) => {
    setSalesOrderNo(id);
    const o = orders.find((x) => x.orderId === id);
    setClientName(o?.clientName || '');
    setErrors((p)=>({...p,salesOrderNo:'',clientName:''}));
  };
  const onShipToChange = (mode) => {
    setShipTo(mode);
    if (mode === 'warehouse') setAddress({ ...WAREHOUSE_ADDRESS });
    else setAddress({ ...detailsForDistributor(distributorId) });
  };
  const validate = () => {
    const next = {};
    if (!createdOn) next.createdOn = 'Purchase Order created on is required.';
    if (!vendorId) next.vendorId = 'Vendor Name is required.';
    if (!distributorId) next.distributorId = 'Distributor Name is required.';
    if (!salesOrderNo) next.salesOrderNo = 'Sales Order Number is required.';
    if (!clientName.trim()) next.clientName = 'Client Name is required.';
    if (!procurementContact) next.procurementContact = 'Procurement Contact is required.';
    if (!deliveryDate) next.deliveryDate = 'Delivery Date is required.';
    else if (createdOn && deliveryDate < createdOn) next.deliveryDate = 'Delivery Date cannot be before created on.';
    if (!paymentTerms) next.paymentTerms = 'Payment Terms is required.';
    if (!notes.trim()) next.notes = 'Additional Notes is required.';
    if (!address.country) next.country = 'Country is required.';
    if (!address.state) next.state = 'State is required.';
    if (!address.city) next.city = 'City is required.';
    if (!address.address1.trim()) next.address1 = 'Address Line 1 is required.';
    if (!address.zipcode.trim()) next.zipcode = 'Zipcode is required.';
    if (!processFlow) next.processFlow = 'Process Flow is required.';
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
    const rows = loadPurchaseOrders();
    const vendor = vendors.find((v) => (v.vendorId || v.id || vendorLabel(v)) === vendorId);
    const dist = DISTRIBUTORS.find((d) => d.id === distributorId);
    const selectedOrder = orders.find((o) => o.orderId === salesOrderNo);
    const record = {
      poNumber,
      salesOrderNo,
      vendor: vendorLabel(vendor),
      clientName,
      distributor: dist?.name || dist?.label || distributorId,
      createdBy: 'Admin',
      createdAt: new Date().toISOString(),
      status: 'Draft',
      designRequestId: selectedOrder?.designRequest || '-',
      details: {
        createdOn, vendorId, distributorId, procurementContact: contactOptions.find((c)=>c.value===procurementContact)?.label || '', procurementEmail, procurementPhone,
        blindShipment, deliveryDate, paymentTerms, notes, shipTo, address: { ...address }, processFlow,
      },
    };
    savePurchaseOrders([record, ...rows]);
    upsertMilestoneForPurchaseOrder(record);
    showToast({ type: 'success', message: 'Purchase order saved' });
    setStep(1);
  };

  return (
    <div className="cpo-page">
      <section className="cpo-header-card">
        <div className="cpo-breadcrumb">
          <button type="button" className="cpo-breadcrumb__link" onClick={onBack}>Purchase Order</button>
          <span className="cpo-breadcrumb__sep">&gt;</span>
          <span className="cpo-breadcrumb__current">New Purchase Order</span>
        </div>
      </section>

      <section className="cpo-form-card">
        <div className="cpo-stepper">
          {STEPS.map((label, i) => (
            <button key={label} type="button" className={`cpo-step${step === i ? ' cpo-step--active' : ''}`} onClick={() => setStep(i)}>
              <span className="cpo-step__circle">{String(i + 1).padStart(2, '0')}</span>
              <span className="cpo-step__label">{label}</span>
            </button>
          ))}
        </div>

        {step !== 0 ? (
          <div className="cpo-soon">
            <h2 className="cpo-soon__title">Coming soon</h2>
            <p className="cpo-soon__text">This step is not available yet.</p>
            <button type="button" className="cpo-back-btn" onClick={() => setStep(0)}>Back to Order Details</button>
            <button type="button" className="cpo-back-btn" onClick={onSaved} style={{ marginLeft: 16 }}>Go to Purchase Orders</button>
          </div>
        ) : (
          <>
            <h2 className="cpo-section-title">Order Details</h2>
            <div className="cpo-grid">
              <div className="cpo-field">
                <label className="cpo-label">Purchase Order Number</label>
                <input className="cpo-input cpo-input--readonly" value={poNumber} readOnly />
              </div>
              <div className="cpo-field" data-err="createdOn">
                <label className="cpo-label">Purchase Order created on<span className="cpo-req">*</span></label>
                <DatePicker id="cpo-created" label="Purchase Order created on" value={createdOn} onChange={(v) => { setCreatedOn(v); setErrors((p)=>({...p,createdOn:'',deliveryDate:''})); }} className="cpo-dd" />
                {errors.createdOn && <p className="cpo-error">{errors.createdOn}</p>}
              </div>
              <div className="cpo-field" data-err="vendorId">
                <label className="cpo-label">Vendor Name<span className="cpo-req">*</span></label>
                <Dropdown id="cpo-vendor" label="Vendor Name" options={vendorOptions} value={vendorId} placeholder="Select Vendor" onChange={onVendorChange} className="cpo-dd" />
                {errors.vendorId && <p className="cpo-error">{errors.vendorId}</p>}
              </div>

              <div className="cpo-field" data-err="distributorId">
                <label className="cpo-label">Distributor Name<span className="cpo-req">*</span></label>
                <Dropdown id="cpo-distributor" label="Distributor Name" options={distributorOptions} value={distributorId} placeholder="Select Distributor" onChange={onDistributorChange} className="cpo-dd" />
                {errors.distributorId && <p className="cpo-error">{errors.distributorId}</p>}
              </div>
              <div className="cpo-field" data-err="salesOrderNo">
                <label className="cpo-label">Sales Order Number<span className="cpo-req">*</span></label>
                <div className={!distributorId ? 'cpo-disabled-wrap' : ''}>
                  <Dropdown id="cpo-sales-order" label="Sales Order Number" options={salesOrderOptions} value={salesOrderNo} placeholder="Select Sales Order" onChange={onSalesOrderChange} className="cpo-dd" />
                </div>
                {errors.salesOrderNo && <p className="cpo-error">{errors.salesOrderNo}</p>}
              </div>
              <div className="cpo-field" data-err="clientName">
                <label className="cpo-label">Client Name<span className="cpo-req">*</span></label>
                <input className={`cpo-input cpo-input--readonly${errors.clientName ? ' cpo-input--err' : ''}`} placeholder="Enter Client Name" value={clientName} readOnly />
                {errors.clientName && <p className="cpo-error">{errors.clientName}</p>}
              </div>

              <div className="cpo-field" data-err="procurementContact">
                <label className="cpo-label">Procurement Contact<span className="cpo-req">*</span></label>
                <div className={!vendorId ? 'cpo-disabled-wrap' : ''}>
                  <Dropdown id="cpo-proc-contact" label="Procurement Contact" options={contactOptions} value={procurementContact} placeholder="Select Procurement Contact" onChange={onContactChange} className="cpo-dd" />
                </div>
                {errors.procurementContact && <p className="cpo-error">{errors.procurementContact}</p>}
              </div>
              <div className="cpo-field">
                <label className="cpo-label">Procurement Contact Email</label>
                <input className="cpo-input cpo-input--readonly" placeholder="Enter Contact Person Email" value={procurementEmail} readOnly />
              </div>
              <div className="cpo-field">
                <label className="cpo-label">Procurement Contact Phone</label>
                <input className="cpo-input cpo-input--readonly" placeholder="Enter Contact Person Phone" value={procurementPhone} readOnly />
              </div>

              <div className="cpo-field">
                <label className="cpo-label">Is this Order Blind Shipment ?<span className="cpo-req">*</span></label>
                <div className="cpo-radio-row">
                  {['Yes', 'No'].map((opt) => (
                    <label key={opt} className="cpo-radio">
                      <input type="radio" name="blindShipment" checked={blindShipment === opt} onChange={() => setBlindShipment(opt)} />
                      <span className={`cpo-radio__dot ${blindShipment === opt ? 'cpo-radio__dot--checked' : ''}`} aria-hidden="true" />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="cpo-field" data-err="deliveryDate">
                <label className="cpo-label">Delivery Date<span className="cpo-req">*</span></label>
                <DatePicker id="cpo-delivery" label="Delivery Date" value={deliveryDate} onChange={(v) => { setDeliveryDate(v); setErrors((p)=>({...p,deliveryDate:''})); }} minDate={createdOn || ''} placeholder="Enter Delivery Date" className="cpo-dd" />
                {errors.deliveryDate && <p className="cpo-error">{errors.deliveryDate}</p>}
              </div>
              <div className="cpo-field" data-err="paymentTerms">
                <label className="cpo-label">Payment Terms<span className="cpo-req">*</span></label>
                <Dropdown id="cpo-payment" label="Payment Terms" options={PAYMENT_TERMS.map((v)=>({value:v,label:v}))} value={paymentTerms} placeholder="Select Payment Terms" onChange={(v)=>{setPaymentTerms(v); setErrors((p)=>({...p,paymentTerms:''}));}} className="cpo-dd" />
                {errors.paymentTerms && <p className="cpo-error">{errors.paymentTerms}</p>}
              </div>

              <div className="cpo-field cpo-field--notes" data-err="notes">
                <label className="cpo-label">Additional Notes<span className="cpo-req">*</span></label>
                <textarea className={`cpo-textarea${errors.notes ? ' cpo-input--err' : ''}`} placeholder="Additional Notes" value={notes} onChange={(e)=>{setNotes(e.target.value); setErrors((p)=>({...p,notes:''}));}} />
                {errors.notes && <p className="cpo-error">{errors.notes}</p>}
              </div>
            </div>

            <div className="cpo-ship-header">
              <h2 className="cpo-section-title cpo-section-title--mt cpo-section-title--no-border">Shipping Address</h2>
              <div className="cpo-radio-row cpo-radio-row--ship">
                <label className="cpo-radio">
                  <input type="radio" name="shipTo" checked={shipTo === 'warehouse'} onChange={() => onShipToChange('warehouse')} />
                  <span className={`cpo-radio__dot ${shipTo === 'warehouse' ? 'cpo-radio__dot--checked' : ''}`} aria-hidden="true" />
                  <span>Ship to Warehouse</span>
                </label>
                <label className="cpo-radio">
                  <input type="radio" name="shipTo" checked={shipTo === 'distributor'} onChange={() => onShipToChange('distributor')} />
                  <span className={`cpo-radio__dot ${shipTo === 'distributor' ? 'cpo-radio__dot--checked' : ''}`} aria-hidden="true" />
                  <span>Ship to Distributor</span>
                </label>
              </div>
            </div>
            <div className="cpo-grid">
              <div className="cpo-field" data-err="country">
                <label className="cpo-label">Country<span className="cpo-req">*</span></label>
                <Dropdown id="cpo-country" label="Country" options={countryOptions} value={address.country} placeholder="Select Country" onChange={(v)=>{updateAddress({ country:v, state:'', city:'' }); setErrors((p)=>({...p,country:''}));}} className="cpo-dd" />
                {errors.country && <p className="cpo-error">{errors.country}</p>}
              </div>
              <div className="cpo-field" data-err="state">
                <label className="cpo-label">State<span className="cpo-req">*</span></label>
                <div className={!address.country ? 'cpo-disabled-wrap' : ''}>
                  <Dropdown id="cpo-state" label="State" options={stateOptions} value={address.state} placeholder="Select State" onChange={(v)=>{updateAddress({ state:v, city:'' }); setErrors((p)=>({...p,state:''}));}} className="cpo-dd" />
                </div>
                {errors.state && <p className="cpo-error">{errors.state}</p>}
              </div>
              <div className="cpo-field" data-err="city">
                <label className="cpo-label">City<span className="cpo-req">*</span></label>
                <div className={!address.state ? 'cpo-disabled-wrap' : ''}>
                  <Dropdown id="cpo-city" label="City" options={cityOptions} value={address.city} placeholder="Select City" onChange={(v)=>{updateAddress({ city:v }); setErrors((p)=>({...p,city:''}));}} className="cpo-dd" />
                </div>
                {errors.city && <p className="cpo-error">{errors.city}</p>}
              </div>
              <div className="cpo-field" data-err="address1">
                <label className="cpo-label">Address Line 1<span className="cpo-req">*</span></label>
                <input className={`cpo-input${errors.address1 ? ' cpo-input--err' : ''}`} placeholder="Enter Address Line 1" value={address.address1} onChange={(e)=>{updateAddress({ address1:e.target.value }); setErrors((p)=>({...p,address1:''}));}} />
                {errors.address1 && <p className="cpo-error">{errors.address1}</p>}
              </div>
              <div className="cpo-field">
                <label className="cpo-label">Address Line 2</label>
                <input className="cpo-input" placeholder="Enter Address Line 2" value={address.address2} onChange={(e)=>updateAddress({ address2:e.target.value })} />
              </div>
              <div className="cpo-field" data-err="zipcode">
                <label className="cpo-label">Zipcode<span className="cpo-req">*</span></label>
                <input className={`cpo-input${errors.zipcode ? ' cpo-input--err' : ''}`} placeholder="Enter Zipcode" value={address.zipcode} onChange={(e)=>{updateAddress({ zipcode:e.target.value }); setErrors((p)=>({...p,zipcode:''}));}} />
                {errors.zipcode && <p className="cpo-error">{errors.zipcode}</p>}
              </div>
            </div>

            <h2 className="cpo-section-title cpo-section-title--mt">Process Flow Details</h2>
            <div className="cpo-grid">
              <div className="cpo-field" data-err="processFlow">
                <label className="cpo-label">Select Process Flow<span className="cpo-req">*</span></label>
                <Dropdown id="cpo-process" label="Process Flow" options={PROCESS_FLOWS.map((v)=>({value:v,label:v}))} value={processFlow} placeholder="Select Process Flow" onChange={(v)=>{setProcessFlow(v); setErrors((p)=>({...p,processFlow:''}));}} className="cpo-dd" />
                {errors.processFlow && <p className="cpo-error">{errors.processFlow}</p>}
              </div>
            </div>

            <div className="cpo-form-footer">
              <button type="button" className="cpo-save-btn" onClick={saveAndNext}>Save &amp; Next</button>
            </div>
          </>
        )}
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

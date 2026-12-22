import { useEffect, useMemo, useRef, useState } from 'react';
import Dropdown from '../components/Dropdown';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import { loadPurchaseOrders } from '../data/purchaseOrders';
import { loadShipments, saveShipments, getNextShipmentId } from '../data/shipments';
import './CreateShipment.css';

const CARRIERS = ['DHL', 'FedEx', 'UPS', 'Royal Mail', 'DPD', 'Other'];
const COUNTRY_STATE_CITY = {
  India: { 'Tamil Nadu': ['Coimbatore', 'Chennai', 'Tiruppur'], Karnataka: ['Bengaluru', 'Mysuru'], Maharashtra: ['Mumbai', 'Pune'] },
  'United States': { California: ['Los Angeles', 'San Francisco'], Texas: ['Austin', 'Dallas'], 'New York': ['New York City', 'Buffalo'] },
  'United Kingdom': { England: ['London', 'Manchester'], Scotland: ['Edinburgh', 'Glasgow'] },
};
function toIso(d) { const y=d.getFullYear(); const m=String(d.getMonth()+1).padStart(2,'0'); const day=String(d.getDate()).padStart(2,'0'); return `${y}-${m}-${day}`; }

export default function CreateShipment({ onBack, onSaved }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const fileRef = useRef(null);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [allShipments, setAllShipments] = useState([]);

  const [shipmentNumber] = useState(() => getNextShipmentId(loadShipments()));
  const [orderNo, setOrderNo] = useState('');
  const [saleOrderNumber, setSaleOrderNumber] = useState('');
  const [clientName, setClientName] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [drCode, setDrCode] = useState('');
  const [inboundShipmentId, setInboundShipmentId] = useState('');
  const [shipmentDate, setShipmentDate] = useState('');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [carrierName, setCarrierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [address, setAddress] = useState({ country: '', state: '', city: '', address1: '', address2: '', zipcode: '' });
  const [packingListId, setPackingListId] = useState('');
  const [packing, setPacking] = useState({ totalCartons: 0, totalItems: 0, totalCartonWeight: 0, totalNetProductWeight: 0, totalGrossWeight: 0, items: [] });
  const [images, setImages] = useState([]); // {file, name}
  const [errors, setErrors] = useState({});

  useEffect(() => { setPurchaseOrders(loadPurchaseOrders()); setAllShipments(loadShipments()); }, []);

  const orderOptions = useMemo(() => purchaseOrders.map((po) => ({ value: po.poNumber, label: po.poNumber })), [purchaseOrders]);
  const selectedOrder = useMemo(() => purchaseOrders.find((po) => po.poNumber === orderNo), [purchaseOrders, orderNo]);

  // Inbound shipments for the selected order (from stored shipments). If none exist, list stays empty.
  const inboundOptions = useMemo(() => {
    if (!orderNo) return [];
    return allShipments
      .filter((s) => String(s.type || '').toUpperCase() === 'INBOUND' && (s.poNo === orderNo || s.orderNo === orderNo))
      .map((s) => ({ value: s.shipmentId, label: s.shipmentId }));
  }, [allShipments, orderNo]);

  // Packing lists for selected inbound shipment. No packing-list store exists yet, so empty by default.
  const packingListOptions = useMemo(() => {
    if (!inboundShipmentId) return [];
    const inbound = allShipments.find((s) => s.shipmentId === inboundShipmentId);
    const lists = Array.isArray(inbound?.packingLists) ? inbound.packingLists : [];
    return lists.map((pl) => ({ value: String(pl.id || pl.name), label: String(pl.name || pl.id) }));
  }, [allShipments, inboundShipmentId]);

  const countryOptions = Object.keys(COUNTRY_STATE_CITY).map((c) => ({ value: c, label: c }));
  const stateOptions = address.country ? Object.keys(COUNTRY_STATE_CITY[address.country] || {}).map((s) => ({ value: s, label: s })) : [];
  const cityOptions = address.country && address.state ? ((COUNTRY_STATE_CITY[address.country] || {})[address.state] || []).map((c) => ({ value: c, label: c })) : [];

  const updateAddress = (patch) => setAddress((p) => ({ ...p, ...patch }));
  const setErr = (k, v='') => setErrors((p) => ({ ...p, [k]: v }));

  const onOrderChange = (poNo) => {
    setOrderNo(poNo);
    const po = purchaseOrders.find((p) => p.poNumber === poNo);
    setSaleOrderNumber(po?.salesOrderNo || '');
    setClientName(po?.clientName || '');
    setVendorName(po?.vendor || '');
    setDrCode(po?.designRequestId || '');
    setInboundShipmentId('');
    setPackingListId('');
    setPacking({ totalCartons: 0, totalItems: 0, totalCartonWeight: 0, totalNetProductWeight: 0, totalGrossWeight: 0, items: [] });
    const a = po?.details?.address || {};
    setAddress({
      country: a.country || '',
      state: a.state || '',
      city: a.city || '',
      address1: a.address1 || '',
      address2: a.address2 || '',
      zipcode: a.zipcode || '',
    });
    setErrors((p) => ({ ...p, orderNo: '', inboundShipmentId: '', packingListId: '' }));
  };

  const onInboundChange = (id) => {
    setInboundShipmentId(id);
    setPackingListId('');
    setPacking({ totalCartons: 0, totalItems: 0, totalCartonWeight: 0, totalNetProductWeight: 0, totalGrossWeight: 0, items: [] });
    setErr('inboundShipmentId');
    setErr('packingListId');
  };

  const onPackingListChange = (id) => {
    setPackingListId(id);
    const inbound = allShipments.find((s) => s.shipmentId === inboundShipmentId);
    const lists = Array.isArray(inbound?.packingLists) ? inbound.packingLists : [];
    const pl = lists.find((x) => String(x.id || x.name) === id);
    if (pl) {
      setPacking({
        totalCartons: Number(pl.totalCartons) || 0,
        totalItems: Number(pl.totalItems) || 0,
        totalCartonWeight: Number(pl.totalCartonWeight) || 0,
        totalNetProductWeight: Number(pl.totalNetProductWeight) || 0,
        totalGrossWeight: Number(pl.totalGrossWeight) || 0,
        items: Array.isArray(pl.items) ? pl.items : [],
      });
    } else {
      setPacking({ totalCartons: 0, totalItems: 0, totalCartonWeight: 0, totalNetProductWeight: 0, totalGrossWeight: 0, items: [] });
    }
    setErr('packingListId');
  };
  const onFilesChange = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;
    const next = [...images];
    let err = '';
    for (const file of picked) {
      const name = (file.name || '').toLowerCase();
      const okType = file.type === 'application/pdf' || file.type === 'image/jpeg' || name.endsWith('.pdf') || name.endsWith('.jpg') || name.endsWith('.jpeg');
      if (!okType) { err = 'Accepted file format up to 5 - pdf, JPG (max size - 10MB)'; continue; }
      if (file.size > 10 * 1024 * 1024) { err = 'Accepted file format up to 5 - pdf, JPG (max size - 10MB)'; continue; }
      if (next.length >= 5) { err = 'Accepted file format up to 5 - pdf, JPG (max size - 10MB)'; break; }
      const key = `${file.name}-${file.size}-${file.lastModified}`;
      if (!next.some((x) => x.key === key)) next.push({ key, file, name: file.name });
    }
    setImages(next);
    if (err) setErr('images', err);
    else setErr('images');
  };
  const removeImage = (key) => { setImages((prev) => prev.filter((x) => x.key !== key)); setErr('images'); };

  const validate = () => {
    const next = {};
    if (!orderNo) next.orderNo = 'Order No is required.';
    if (!inboundShipmentId) next.inboundShipmentId = 'Inbound Shipment Id is required.';
    if (!shipmentDate) next.shipmentDate = 'Shipment Date is required.';
    if (!expectedDeliveryDate) next.expectedDeliveryDate = 'Expected Delivery Date is required.';
    else if (shipmentDate && expectedDeliveryDate < shipmentDate) next.expectedDeliveryDate = 'Expected Delivery Date cannot be before Shipment Date.';
    if (!carrierName) next.carrierName = 'Carrier Name is required.';
    if (!trackingNumber.trim()) next.trackingNumber = 'Tracking Number/ Reference Number is required.';
    if (!deliveryNotes.trim()) next.deliveryNotes = 'Delivery Notes is required.';
    if (!address.country) next.country = 'Country is required.';
    if (!address.state) next.state = 'State is required.';
    if (!address.city) next.city = 'City is required.';
    if (!address.zipcode.trim()) next.zipcode = 'Zipcode is required.';
    if (!packingListId) next.packingListId = 'Packing Lists is required.';
    if (images.length === 0) next.images = next.images || 'Shipment Images are required.';
    setErrors((p) => ({ ...p, ...next }));
    // keep file type/size error if already set and no "required" override needed
    const merged = { ...errors, ...next };
    // but we want next to win for required checks
    const finalErrs = { ...errors, ...next };
    // ensure keys not in next are preserved? no, we should set only known ones; easier rebuild
    const full = {};
    if (!orderNo) full.orderNo = 'Order No is required.';
    if (!inboundShipmentId) full.inboundShipmentId = 'Inbound Shipment Id is required.';
    if (!shipmentDate) full.shipmentDate = 'Shipment Date is required.';
    if (!expectedDeliveryDate) full.expectedDeliveryDate = 'Expected Delivery Date is required.';
    else if (shipmentDate && expectedDeliveryDate < shipmentDate) full.expectedDeliveryDate = 'Expected Delivery Date cannot be before Shipment Date.';
    if (!carrierName) full.carrierName = 'Carrier Name is required.';
    if (!trackingNumber.trim()) full.trackingNumber = 'Tracking Number/ Reference Number is required.';
    if (!deliveryNotes.trim()) full.deliveryNotes = 'Delivery Notes is required.';
    if (!address.country) full.country = 'Country is required.';
    if (!address.state) full.state = 'State is required.';
    if (!address.city) full.city = 'City is required.';
    if (!address.zipcode.trim()) full.zipcode = 'Zipcode is required.';
    if (!packingListId) full.packingListId = 'Packing Lists is required.';
    if (images.length === 0) full.images = 'Shipment Images are required.';
    else if (errors.images && errors.images.includes('Accepted')) full.images = errors.images;
    setErrors(full);
    const keys = Object.keys(full);
    if (keys.length > 0) {
      const el = document.querySelector('[data-err="' + keys[0] + '"]');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return keys.length === 0;
  };

  const onCreate = () => {
    if (!validate()) return;
    const rows = loadShipments();
    const record = {
      shipmentId: shipmentNumber,
      vendor: vendorName || '-',
      poNo: orderNo,
      drCode: drCode || '-',
      type: 'OUTBOUND',
      fulfillment: 'FULL',
      client: clientName || '-',
      shippedOn: shipmentDate,
      status: 'Pending Review',
      details: {
        saleOrderNumber, inboundShipmentId, expectedDeliveryDate, carrierName, trackingNumber, deliveryNotes,
        address: { ...address },
        packingListId, packing: { ...packing },
        imageNames: images.map((x) => x.name),
      },
      createdAt: new Date().toISOString(),
    };
    saveShipments([record, ...rows]);
    try { sessionStorage.setItem('loomwise-shipment-toast', 'created'); } catch { /* ignore */ }
    onSaved();
  };
  return (
    <div className="csh-page">
      <section className="csh-header-card">
        <div className="csh-breadcrumb">
          <button type="button" className="csh-breadcrumb__link" onClick={onBack}>Shipment</button>
          <span className="csh-breadcrumb__sep">&gt;</span>
          <span className="csh-breadcrumb__current">New Shipment</span>
        </div>
      </section>

      <section className="csh-form-card">
        <h2 className="csh-section-title">Shipment Details</h2>
        <div className="csh-grid">
          <div className="csh-field">
            <label className="csh-label">Shipment Number</label>
            <input className="csh-input csh-input--readonly" value={shipmentNumber} readOnly />
          </div>
          <div className="csh-field" data-err="orderNo">
            <label className="csh-label">Order No<span className="csh-req">*</span></label>
            <Dropdown id="csh-order" label="Order No" options={orderOptions} value={orderNo} placeholder="Select Order No" onChange={onOrderChange} className="csh-dd" />
            {errors.orderNo && <p className="csh-error">{errors.orderNo}</p>}
          </div>
          <div className="csh-field">
            <label className="csh-label">Sale Order Number</label>
            <input className="csh-input csh-input--readonly" placeholder="Sale Order Number" value={saleOrderNumber} readOnly />
          </div>

          <div className="csh-field">
            <label className="csh-label">Client Name</label>
            <input className="csh-input csh-input--readonly" placeholder="Client Name" value={clientName} readOnly />
          </div>
          <div className="csh-field">
            <label className="csh-label">Shipment Type</label>
            <input className="csh-input csh-input--readonly" value="OUTBOUND" readOnly />
          </div>
          <div className="csh-field" data-err="inboundShipmentId">
            <label className="csh-label">Inbound Shipment Id<span className="csh-req">*</span></label>
            <div className={!orderNo ? 'csh-disabled-wrap' : ''}>
              <Dropdown id="csh-inbound" label="Inbound Shipment Id" options={inboundOptions} value={inboundShipmentId} placeholder="Select Inbound Shipment Id" onChange={onInboundChange} className="csh-dd" disabled={!orderNo} />
            </div>
            {errors.inboundShipmentId && <p className="csh-error">{errors.inboundShipmentId}</p>}
          </div>

          <div className="csh-field" data-err="shipmentDate">
            <label className="csh-label">Shipment Date<span className="csh-req">*</span></label>
            <DatePicker id="csh-ship-date" label="Shipment Date" value={shipmentDate} onChange={(v)=>{setShipmentDate(v); setErr('shipmentDate'); if(expectedDeliveryDate && v && expectedDeliveryDate < v) setExpectedDeliveryDate('');}} placeholder="Select Shipment Date" className="csh-dd" />
            {errors.shipmentDate && <p className="csh-error">{errors.shipmentDate}</p>}
          </div>
          <div className="csh-field" data-err="expectedDeliveryDate">
            <label className="csh-label">Expected Delivery Date<span className="csh-req">*</span></label>
            <DatePicker id="csh-edd" label="Expected Delivery Date" value={expectedDeliveryDate} onChange={(v)=>{setExpectedDeliveryDate(v); setErr('expectedDeliveryDate');}} minDate={shipmentDate || ''} placeholder="Select Expected Delivery Date" className="csh-dd" />
            {errors.expectedDeliveryDate && <p className="csh-error">{errors.expectedDeliveryDate}</p>}
          </div>
          <div className="csh-field" data-err="carrierName">
            <label className="csh-label">Carrier Name<span className="csh-req">*</span></label>
            <Dropdown id="csh-carrier" label="Carrier Name" options={CARRIERS.map((c)=>({value:c,label:c}))} value={carrierName} placeholder="Select Carrier Name" onChange={(v)=>{setCarrierName(v); setErr('carrierName');}} className="csh-dd" />
            {errors.carrierName && <p className="csh-error">{errors.carrierName}</p>}
          </div>

          <div className="csh-field" data-err="trackingNumber">
            <label className="csh-label">Tracking Number/ Reference Number<span className="csh-req">*</span></label>
            <input className={`csh-input${errors.trackingNumber ? ' csh-input--err' : ''}`} placeholder="Enter Tracking Number/ Reference Number" value={trackingNumber} onChange={(e)=>{setTrackingNumber(e.target.value); setErr('trackingNumber');}} />
            {errors.trackingNumber && <p className="csh-error">{errors.trackingNumber}</p>}
          </div>
          <div className="csh-field csh-field--span-2" data-err="deliveryNotes">
            <label className="csh-label">Delivery Notes<span className="csh-req">*</span></label>
            <textarea className={`csh-textarea${errors.deliveryNotes ? ' csh-input--err' : ''}`} placeholder="Enter any delivery notes or instructions" value={deliveryNotes} onChange={(e)=>{setDeliveryNotes(e.target.value); setErr('deliveryNotes');}} />
            {errors.deliveryNotes && <p className="csh-error">{errors.deliveryNotes}</p>}
          </div>
        </div>

        <h2 className="csh-section-title csh-section-title--mt">Shipping Address</h2>
        <div className="csh-address-panel">
          <div className="csh-grid">
            <div className="csh-field" data-err="country">
              <label className="csh-label">Country<span className="csh-req">*</span></label>
              <Dropdown id="csh-country" label="Country" options={countryOptions} value={address.country} placeholder="Select Country" onChange={(v)=>{updateAddress({ country:v, state:'', city:'' }); setErr('country');}} className="csh-dd" />
              {errors.country && <p className="csh-error">{errors.country}</p>}
            </div>
            <div className="csh-field" data-err="state">
              <label className="csh-label">State<span className="csh-req">*</span></label>
              <div className={!address.country ? 'csh-disabled-wrap' : ''}>
                <Dropdown id="csh-state" label="State" options={stateOptions} value={address.state} placeholder="Select State" onChange={(v)=>{updateAddress({ state:v, city:'' }); setErr('state');}} className="csh-dd" disabled={!address.country} />
              </div>
              {errors.state && <p className="csh-error">{errors.state}</p>}
            </div>
            <div className="csh-field" data-err="city">
              <label className="csh-label">City<span className="csh-req">*</span></label>
              <div className={!address.state ? 'csh-disabled-wrap' : ''}>
                <Dropdown id="csh-city" label="City" options={cityOptions} value={address.city} placeholder="Select City" onChange={(v)=>{updateAddress({ city:v }); setErr('city');}} className="csh-dd" disabled={!address.state} />
              </div>
              {errors.city && <p className="csh-error">{errors.city}</p>}
            </div>
            <div className="csh-field">
              <label className="csh-label">Address Line 1</label>
              <input className="csh-input" placeholder="Enter Address Line 1" value={address.address1} onChange={(e)=>updateAddress({ address1:e.target.value })} />
            </div>
            <div className="csh-field">
              <label className="csh-label">Address Line 2</label>
              <input className="csh-input" placeholder="Enter Address Line 2" value={address.address2} onChange={(e)=>updateAddress({ address2:e.target.value })} />
            </div>
            <div className="csh-field" data-err="zipcode">
              <label className="csh-label">Zipcode<span className="csh-req">*</span></label>
              <input className={`csh-input${errors.zipcode ? ' csh-input--err' : ''}`} placeholder="Enter Zipcode" value={address.zipcode} onChange={(e)=>{updateAddress({ zipcode:e.target.value }); setErr('zipcode');}} />
              {errors.zipcode && <p className="csh-error">{errors.zipcode}</p>}
            </div>
          </div>
        </div>
        <h2 className="csh-section-title csh-section-title--mt">Packing Details</h2>
        <div className="csh-grid">
          <div className="csh-field" data-err="packingListId">
            <label className="csh-label">Packing Lists<span className="csh-req">*</span></label>
            <div className={!inboundShipmentId ? 'csh-disabled-wrap' : ''}>
              <Dropdown id="csh-packing" label="Packing Lists" options={packingListOptions} value={packingListId} placeholder="Select Packing List" onChange={onPackingListChange} className="csh-dd" disabled={!inboundShipmentId} />
            </div>
            {errors.packingListId && <p className="csh-error">{errors.packingListId}</p>}
          </div>
          <div className="csh-field">
            <label className="csh-label">Total Cartons</label>
            <input className="csh-input csh-input--readonly" value={String(packing.totalCartons)} readOnly />
          </div>
          <div className="csh-field">
            <label className="csh-label">Total Items in Carton</label>
            <input className="csh-input csh-input--readonly" value={String(packing.totalItems)} readOnly />
          </div>
          <div className="csh-field">
            <label className="csh-label">Total Carton Weight (In kg)</label>
            <input className="csh-input csh-input--readonly" value={String(packing.totalCartonWeight)} readOnly />
          </div>
          <div className="csh-field">
            <label className="csh-label">Total Net Product Weight (In kg)</label>
            <input className="csh-input csh-input--readonly" value={String(packing.totalNetProductWeight)} readOnly />
          </div>
          <div className="csh-field">
            <label className="csh-label">Total Gross Weight (In kg)</label>
            <input className="csh-input csh-input--readonly" value={String(packing.totalGrossWeight)} readOnly />
          </div>
        </div>

        <div className="csh-pack-table-wrap">
          <table className="csh-pack-table">
            <thead>
              <tr>
                <th>Carton No</th>
                <th>Product</th>
                <th>Order Qty</th>
                <th>Pending Qty</th>
              </tr>
            </thead>
            <tbody>
              {packing.items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="csh-pack-empty"> </td>
                </tr>
              ) : packing.items.map((item, idx) => (
                <tr key={item.cartonNo || idx}>
                  <td>{item.cartonNo ?? '-'}</td>
                  <td>{item.product ?? '-'}</td>
                  <td>{item.orderQty ?? '-'}</td>
                  <td>{item.pendingQty ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="csh-section-title csh-section-title--mt">Shipment Images</h2>
        <div className="csh-grid">
          <div className="csh-field csh-field--span-2" data-err="images">
            <label className="csh-label">Upload Shipment Images<span className="csh-req">*</span></label>
            <input ref={fileRef} type="file" multiple accept=".pdf,.jpg,.jpeg,application/pdf,image/jpeg" style={{ display: 'none' }} onChange={onFilesChange} />
            <div className={`csh-filebox${errors.images ? ' csh-filebox--err' : ''}`} onClick={() => fileRef.current?.click()} onKeyDown={(e)=>{ if(e.key==='Enter'||e.key===' ') { e.preventDefault(); fileRef.current?.click(); } }} role="button" tabIndex={0}>
              <span className="csh-filebox__left">
                <span className="csh-filebox__icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                </span>
                <span className="csh-filebox__placeholder">Choose File</span>
              </span>
              <span className="csh-filebox__upload" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              </span>
            </div>
            <p className="csh-hint">Accepted file format up to 5 - pdf, JPG (max size - 10MB)</p>
            {errors.images && <p className="csh-error">{errors.images}</p>}
            {images.length > 0 && (
              <div className="csh-chips">
                {images.map((img) => (
                  <span key={img.key} className="csh-chip">
                    <span className="csh-chip__text">{img.name}</span>
                    <button type="button" className="csh-chip__remove" aria-label={`Remove ${img.name}`} onClick={() => removeImage(img.key)}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="csh-form-footer">
          <button type="button" className="csh-create-btn" onClick={onCreate}>Create</button>
        </div>
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

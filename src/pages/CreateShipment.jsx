import { useEffect, useMemo, useRef, useState } from 'react';
import Dropdown from '../components/Dropdown';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import { QUOTE_COUNTRIES } from '../data/quoteOptions';
import { getQuoteStatesForCountry, getQuoteCitiesForState } from '../data/quoteLocationData';
import { loadPurchaseOrders } from '../data/purchaseOrders';
import { loadShipments, saveShipments, getNextShipmentId } from '../data/shipments';
import './CreateShipment.css';

const CARRIERS = ['DHL', 'FedX'];
const INBOUND_OPTIONS = [{ value: 'SH48', label: 'SH48' }];
const PACKING_OPTIONS = [{ value: 'PK66', label: 'PK66' }];

const ORDER_OPTIONS = [
  { value: 'PO/NO/383', label: 'PO/NO/383 (Kylynn Melton)', poNo: 'PO/NO/383', client: 'Kylynn Melton' },
  { value: 'PO/NO/382', label: 'PO/NO/382 (Aimee Richmond)', poNo: 'PO/NO/382', client: 'Aimee Richmond' },
  { value: 'PO/NO/376', label: 'PO/NO/376 (Creative Packaging)', poNo: 'PO/NO/376', client: 'Creative Packaging' },
  { value: 'PO/NO/368', label: 'PO/NO/368 (Creative Packaging)', poNo: 'PO/NO/368', client: 'Creative Packaging' },
  { value: 'PO/NO/367', label: 'PO/NO/367 (Creative Packaging)', poNo: 'PO/NO/367', client: 'Creative Packaging' },
  { value: 'PO/NO/366', label: 'PO/NO/366 (Creative Packaging)', poNo: 'PO/NO/366', client: 'Creative Packaging' },
  { value: 'PO/NO/365', label: 'PO/NO/365 (Creative Packaging)', poNo: 'PO/NO/365', client: 'Creative Packaging' },
  { value: 'PO/NO/357', label: 'PO/NO/357 (Jael Lara)', poNo: 'PO/NO/357', client: 'Jael Lara' },
  { value: 'PO/NO/356', label: 'PO/NO/356 (Servicenow)', poNo: 'PO/NO/356', client: 'Servicenow' },
  { value: 'PO/NO/355', label: 'PO/NO/355 (qwertyu)', poNo: 'PO/NO/355', client: 'qwertyu' },
  { value: 'PO/NO/354', label: 'PO/NO/354 (Adidas)', poNo: 'PO/NO/354', client: 'Adidas' },
  { value: 'PO/NO/353', label: 'PO/NO/353 (Google)', poNo: 'PO/NO/353', client: 'Google' },
  { value: 'PO/NO/351', label: 'PO/NO/351 (Google)', poNo: 'PO/NO/351', client: 'Google' },
  { value: 'PO/NO/346', label: 'PO/NO/346 (Google)', poNo: 'PO/NO/346', client: 'Google' },
  { value: 'PO/NO/344', label: 'PO/NO/344 (Google)', poNo: 'PO/NO/344', client: 'Google' },
  { value: 'PO/NO/343', label: 'PO/NO/343 (Google)', poNo: 'PO/NO/343', client: 'Google' },
  { value: 'PO/NO/342', label: 'PO/NO/342 (Google)', poNo: 'PO/NO/342', client: 'Google' },
  { value: 'PO/NO/337', label: 'PO/NO/337 (EmailFlow Design QA)', poNo: 'PO/NO/337', client: 'EmailFlow Design QA' },
  { value: 'PO/NO/333', label: 'PO/NO/333 (Google)', poNo: 'PO/NO/333', client: 'Google' },
  { value: 'PO/NO/331', label: 'PO/NO/331 (qwerrty)', poNo: 'PO/NO/331', client: 'qwerrty' },
  { value: 'PO/NO/330', label: 'PO/NO/330 (Design Email Retest 31323)', poNo: 'PO/NO/330', client: 'Design Email Retest 31323' },
  { value: 'PO/NO/328', label: 'PO/NO/328 (United Spirite)', poNo: 'PO/NO/328', client: 'United Spirite' },
  { value: 'PO/NO/326', label: 'PO/NO/326 (Design Email Retest 31323)', poNo: 'PO/NO/326', client: 'Design Email Retest 31323' },
  { value: 'PO/NO/325', label: 'PO/NO/325 (Design Email Retest 31323)', poNo: 'PO/NO/325', client: 'Design Email Retest 31323' },
  { value: 'PO/NO/324', label: 'PO/NO/324 (Design Email Retest 31323)', poNo: 'PO/NO/324', client: 'Design Email Retest 31323' },
  { value: 'PO/NO/319', label: 'PO/NO/319 (Design Email Retest 31323)', poNo: 'PO/NO/319', client: 'Design Email Retest 31323' },
  { value: 'PO/NO/318', label: 'PO/NO/318 (Design Email Retest 31323)', poNo: 'PO/NO/318', client: 'Design Email Retest 31323' },
  { value: 'PO/NO/315', label: 'PO/NO/315 (EmailFlow Design QA)', poNo: 'PO/NO/315', client: 'EmailFlow Design QA' },
  { value: 'PO/NO/313', label: 'PO/NO/313 (EmailFlow Design QA)', poNo: 'PO/NO/313', client: 'EmailFlow Design QA' },
  { value: 'PO/NO/311', label: 'PO/NO/311 (wdefr)', poNo: 'PO/NO/311', client: 'wdefr' },
  { value: 'PO/NO/310', label: 'PO/NO/310 (AAludra)', poNo: 'PO/NO/310', client: 'AAludra' },
  { value: 'PO/NO/309', label: 'PO/NO/309 (AAludra)', poNo: 'PO/NO/309', client: 'AAludra' },
  { value: 'PO/NO/308', label: 'PO/NO/308 (AAludra)', poNo: 'PO/NO/308', client: 'AAludra' },
  { value: 'PO/NO/307', label: 'PO/NO/307 (Google)', poNo: 'PO/NO/307', client: 'Google' },
  { value: 'PO/NO/305', label: 'PO/NO/305 (US POLO)', poNo: 'PO/NO/305', client: 'US POLO' },
  { value: 'PO/NO/302', label: 'PO/NO/302 (Servicenow)', poNo: 'PO/NO/302', client: 'Servicenow' },
  { value: 'PO/NO/301', label: 'PO/NO/301 (sdfg)', poNo: 'PO/NO/301', client: 'sdfg' },
  { value: 'PO/NO/299', label: 'PO/NO/299 (Linen club)', poNo: 'PO/NO/299', client: 'Linen club' },
  { value: 'PO/NO/297', label: 'PO/NO/297 (Servicenow)', poNo: 'PO/NO/297', client: 'Servicenow' },
  { value: 'PO/NO/293', label: 'PO/NO/293 (Linen club)', poNo: 'PO/NO/293', client: 'Linen club' },
  { value: 'PO/NO/292', label: 'PO/NO/292 (Servicenow)', poNo: 'PO/NO/292', client: 'Servicenow' },
  { value: 'PO/NO/291', label: 'PO/NO/291 (Servicenow)', poNo: 'PO/NO/291', client: 'Servicenow' },
  { value: 'PO/NO/290', label: 'PO/NO/290 (demo)', poNo: 'PO/NO/290', client: 'demo' },
  { value: 'PO/NO/289', label: 'PO/NO/289 (US POLO)', poNo: 'PO/NO/289', client: 'US POLO' },
  { value: 'PO/NO/288', label: 'PO/NO/288 (Sample)', poNo: 'PO/NO/288', client: 'Sample' },
  { value: 'PO/NO/286', label: 'PO/NO/286 (us polo)', poNo: 'PO/NO/286', client: 'us polo' },
  { value: 'PO/NO/283', label: 'PO/NO/283 (peter england)', poNo: 'PO/NO/283', client: 'peter england' },
  { value: 'PO/NO/276', label: 'PO/NO/276 (Linen club)', poNo: 'PO/NO/276', client: 'Linen club' },
  { value: 'PO/NO/273', label: 'PO/NO/273 (Claasic Polo)', poNo: 'PO/NO/273', client: 'Claasic Polo' },
  { value: 'PO/NO/272', label: 'PO/NO/272 (Linen club)', poNo: 'PO/NO/272', client: 'Linen club' },
  { value: 'PO/NO/269', label: 'PO/NO/269 (Linen club)', poNo: 'PO/NO/269', client: 'Linen club' },
  { value: 'PO/NO/267', label: 'PO/NO/267 (Linen club)', poNo: 'PO/NO/267', client: 'Linen club' },
  { value: 'PO/NO/248', label: 'PO/NO/248 (EY)', poNo: 'PO/NO/248', client: 'EY' },
  { value: 'PO/NO/246', label: 'PO/NO/246 (Aaludra)', poNo: 'PO/NO/246', client: 'Aaludra' },
  { value: 'PO/NO/245', label: 'PO/NO/245 (Cognizant)', poNo: 'PO/NO/245', client: 'Cognizant' },
  { value: 'PO/NO/242', label: 'PO/NO/242 (ABC)', poNo: 'PO/NO/242', client: 'ABC' },
  { value: 'PO/NO/240', label: 'PO/NO/240 (EY)', poNo: 'PO/NO/240', client: 'EY' },
  { value: 'PO/NO/239', label: 'PO/NO/239 (EY)', poNo: 'PO/NO/239', client: 'EY' },
  { value: 'PO/NO/228', label: 'PO/NO/228 (EY)', poNo: 'PO/NO/228', client: 'EY' },
  { value: 'PO/NO/227', label: 'PO/NO/227 (Sample)', poNo: 'PO/NO/227', client: 'Sample' },
  { value: 'PO/NO/226', label: 'PO/NO/226 (EY)', poNo: 'PO/NO/226', client: 'EY' },
  { value: 'PO/NO/225', label: 'PO/NO/225 (EY)', poNo: 'PO/NO/225', client: 'EY' },
  { value: 'PO/NO/224', label: 'PO/NO/224 (Sample)', poNo: 'PO/NO/224', client: 'Sample' },
  { value: 'PO/NO/223', label: 'PO/NO/223 (EY)', poNo: 'PO/NO/223', client: 'EY' },
  { value: 'PO/NO/222', label: 'PO/NO/222 (EY)', poNo: 'PO/NO/222', client: 'EY' },
  { value: 'PO/NO/221', label: 'PO/NO/221 (EY)', poNo: 'PO/NO/221', client: 'EY' },
  { value: 'PO/NO/220', label: 'PO/NO/220 (League Enterprise)', poNo: 'PO/NO/220', client: 'League Enterprise' },
  { value: 'PO/NO/219', label: 'PO/NO/219 (Sample)', poNo: 'PO/NO/219', client: 'Sample' },
  { value: 'PO/NO/218', label: 'PO/NO/218 (EY)', poNo: 'PO/NO/218', client: 'EY' },
  { value: 'PO/NO/212', label: 'PO/NO/212 (EY)', poNo: 'PO/NO/212', client: 'EY' },
  { value: 'PO/NO/211', label: 'PO/NO/211 (EY)', poNo: 'PO/NO/211', client: 'EY' },
  { value: 'PO/NO/210', label: 'PO/NO/210 (EY)', poNo: 'PO/NO/210', client: 'EY' },
  { value: 'PO/NO/209', label: 'PO/NO/209 (EY)', poNo: 'PO/NO/209', client: 'EY' },
  { value: 'PO/NO/208', label: 'PO/NO/208 (EY)', poNo: 'PO/NO/208', client: 'EY' },
  { value: 'PO/NO/207', label: 'PO/NO/207 (EY)', poNo: 'PO/NO/207', client: 'EY' },
  { value: 'PO/NO/206', label: 'PO/NO/206 (Justice Enterprises)', poNo: 'PO/NO/206', client: 'Justice Enterprises' },
  { value: 'PO/NO/205', label: 'PO/NO/205 (EY)', poNo: 'PO/NO/205', client: 'EY' },
  { value: 'PO/NO/204', label: 'PO/NO/204 (EY)', poNo: 'PO/NO/204', client: 'EY' },
  { value: 'PO/NO/203', label: 'PO/NO/203 (EY)', poNo: 'PO/NO/203', client: 'EY' },
  { value: 'PO/NO/202', label: 'PO/NO/202 (Justice Enterprises)', poNo: 'PO/NO/202', client: 'Justice Enterprises' },
  { value: 'PO/NO/201', label: 'PO/NO/201 (Justice Enterprises)', poNo: 'PO/NO/201', client: 'Justice Enterprises' },
  { value: 'PO/NO/199', label: 'PO/NO/199 (Justice Enterprises)', poNo: 'PO/NO/199', client: 'Justice Enterprises' },
  { value: 'PO/NO/197', label: 'PO/NO/197 (EY)', poNo: 'PO/NO/197', client: 'EY' },
  { value: 'PO/NO/178', label: 'PO/NO/178 (League Enterprise)', poNo: 'PO/NO/178', client: 'League Enterprise' },
  { value: 'PO/NO/174', label: 'PO/NO/174 (EY)', poNo: 'PO/NO/174', client: 'EY' },
  { value: 'PO/NO/173', label: 'PO/NO/173 (Google)', poNo: 'PO/NO/173', client: 'Google' },
  { value: 'PO/NO/166', label: 'PO/NO/166 (Creative Thinking)', poNo: 'PO/NO/166', client: 'Creative Thinking' },
  { value: 'PO/NO/165', label: 'PO/NO/165 (Creative Thinking)', poNo: 'PO/NO/165', client: 'Creative Thinking' },
  { value: 'PO/NO/164', label: 'PO/NO/164 (Creative Thinking)', poNo: 'PO/NO/164', client: 'Creative Thinking' },
  { value: 'PO/NO/163', label: 'PO/NO/163 (Creative Thinking)', poNo: 'PO/NO/163', client: 'Creative Thinking' },
  { value: 'PO/NO/162', label: 'PO/NO/162 (Creative Thinking)', poNo: 'PO/NO/162', client: 'Creative Thinking' },
  { value: 'PO/NO/161', label: 'PO/NO/161 (Creative Thinking)', poNo: 'PO/NO/161', client: 'Creative Thinking' },
  { value: 'PO/NO/159', label: 'PO/NO/159 (Creative Thinking)', poNo: 'PO/NO/159', client: 'Creative Thinking' },
  { value: 'PO/NO/154', label: 'PO/NO/154 (Creative Thinking)', poNo: 'PO/NO/154', client: 'Creative Thinking' },
  { value: 'PO/NO/153', label: 'PO/NO/153 (Creative Thinking)', poNo: 'PO/NO/153', client: 'Creative Thinking' },
  { value: 'PO/NO/149', label: 'PO/NO/149 (Creative Thinking)', poNo: 'PO/NO/149', client: 'Creative Thinking' },
  { value: 'PO/NO/148', label: 'PO/NO/148 (Creative Thinking)', poNo: 'PO/NO/148', client: 'Creative Thinking' },
  { value: 'PO/NO/147', label: 'PO/NO/147 (EY)', poNo: 'PO/NO/147', client: 'EY' },
  { value: 'PO/NO/141', label: 'PO/NO/141 (EY)', poNo: 'PO/NO/141', client: 'EY' },
  { value: 'PO/NO/133', label: 'PO/NO/133 (ABC)', poNo: 'PO/NO/133', client: 'ABC' },
];

const PK66_ITEMS = [
  { cartonNo: 'C-1', product: 'Custom Polo', orderQty: 101, pendingQty: 0, size3XL: 10, sizeL: 25, sizeM: 30, sizeS: 20, sizeXL: 16 },
  { cartonNo: 'C-2', product: 'Custom Polo', orderQty: 100, pendingQty: 0, size3XL: 10, sizeL: 24, sizeM: 30, sizeS: 20, sizeXL: 16 },
  { cartonNo: 'C-3', product: 'Custom Polo', orderQty: 100, pendingQty: 0, size3XL: 10, sizeL: 24, sizeM: 30, sizeS: 20, sizeXL: 16 },
];

function toIso(d) { const y=d.getFullYear(); const m=String(d.getMonth()+1).padStart(2,'0'); const day=String(d.getDate()).padStart(2,'0'); return `${y}-${m}-${day}`; }

function makePacking(selectedIds) {
  if (!selectedIds.includes('PK66')) {
    return { totalCartons: 0, totalItems: 0, totalCartonWeight: 0, totalNetProductWeight: 0, totalGrossWeight: 0, items: [] };
  }
  return {
    totalCartons: 3,
    totalItems: 301,
    totalCartonWeight: 60,
    totalNetProductWeight: 150,
    totalGrossWeight: 210,
    items: PK66_ITEMS.map((it) => ({ ...it })),
  };
}

const KNOWN_ORDER_META = {
  'PO/NO/383': { vendor: 'Tiruppur exporter', drCode: 'DR583', salesOrderNo: 'SPORD721', distributor: 'Meghan Lloyd', fulfillment: '' },
};

function makeInitialAddress() {
  return { addressLine1: '', addressLine2: '', country: '', state: '', city: '', zipcode: '' };
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Unable to read file.'));
    reader.readAsDataURL(file);
  });
}

export default function CreateShipment({ onBack, onSaved }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const savingRef = useRef(false);
  const fileRef = useRef(null);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [purchaseOrders, setPurchaseOrders] = useState([]);

  const [orderNo, setOrderNo] = useState('');
  const [inboundShipmentId, setInboundShipmentId] = useState('');
  const [carrierName, setCarrierName] = useState('');
  const [shipmentDate, setShipmentDate] = useState(() => toIso(new Date()));
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingLink, setTrackingLink] = useState('');
  const [shippingNotes, setShippingNotes] = useState('');
  const [address, setAddress] = useState(makeInitialAddress());
  const [packingIds, setPackingIds] = useState([]);
  const [packingOpen, setPackingOpen] = useState(false);
  const [packingSearch, setPackingSearch] = useState('');
  const [imageFiles, setImageFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const packingRef = useRef(null);

  useEffect(() => { setPurchaseOrders(loadPurchaseOrders()); }, []);

  useEffect(() => {
    if (!packingOpen) return undefined;
    const onDown = (e) => { if (packingRef.current && !packingRef.current.contains(e.target)) setPackingOpen(false); };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [packingOpen]);

  const selectedOrder = useMemo(() => ORDER_OPTIONS.find((o) => o.value === orderNo) || null, [orderNo]);
  const matchedPo = useMemo(() => {
    if (!selectedOrder) return null;
    return purchaseOrders.find((p) => String(p.poNumber || '').trim() === selectedOrder.poNo) || null;
  }, [purchaseOrders, selectedOrder]);

  const derived = useMemo(() => {
    const meta = (selectedOrder && KNOWN_ORDER_META[selectedOrder.poNo]) || {};
    const vendor = matchedPo?.vendor || meta.vendor || '';
    const client = selectedOrder?.client || matchedPo?.clientName || '';
    const poNo = selectedOrder?.poNo || '';
    const salesOrderNo = matchedPo?.salesOrderNo || meta.salesOrderNo || '';
    const distributor = matchedPo?.distributor || meta.distributor || '';
    const drCode = matchedPo?.drCode || matchedPo?.designRequestId || meta.drCode || '';
    const fulfillment = matchedPo?.fulfillment || meta.fulfillment || '';
    return { vendor, client, poNo, salesOrderNo, distributor, drCode, fulfillment };
  }, [selectedOrder, matchedPo]);

  const packing = useMemo(() => makePacking(packingIds), [packingIds]);

  const countryOptions = useMemo(() => QUOTE_COUNTRIES.map((c) => ({ value: c, label: c })), []);
  const stateOptions = useMemo(() => {
    const states = getQuoteStatesForCountry(address.country);
    return states.map((s) => ({ value: s, label: s }));
  }, [address.country]);
  const cityOptions = useMemo(() => {
    const cities = getQuoteCitiesForState(address.country, address.state);
    return cities.map((c) => ({ value: c, label: c }));
  }, [address.country, address.state]);

  const filteredPackingOptions = useMemo(() => {
    const q = packingSearch.trim().toLowerCase();
    if (!q) return PACKING_OPTIONS;
    return PACKING_OPTIONS.filter((o) => o.label.toLowerCase().includes(q));
  }, [packingSearch]);

  const setFieldError = (key, message) => setErrors((prev) => ({ ...prev, [key]: message }));
  const clearFieldError = (key) => setErrors((prev) => { if (!prev[key]) return prev; const next = { ...prev }; delete next[key]; return next; });

  const updateAddress = (patch) => {
    setAddress((prev) => {
      const next = { ...prev, ...patch };
      if (patch.country !== undefined && patch.country !== prev.country) { next.state = ''; next.city = ''; }
      if (patch.state !== undefined && patch.state !== prev.state) { next.city = ''; }
      return next;
    });
  };

  const togglePacking = (id) => {
    setPackingIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
    clearFieldError('packingIds');
  };
  const removePacking = (id) => { setPackingIds((prev) => prev.filter((x) => x !== id)); };

  const onFilesChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const next = [...imageFiles];
    for (const file of files) {
      if (next.length >= 5) { setFieldError('images', 'You can upload up to 5 files.'); break; }
      const name = String(file.name || '');
      const lower = name.toLowerCase();
      const okType = lower.endsWith('.pdf') || lower.endsWith('.jpg') || lower.endsWith('.jpeg') || file.type === 'application/pdf' || file.type === 'image/jpeg';
      if (!okType) { setFieldError('images', 'Only PDF or JPG files are allowed.'); continue; }
      if (file.size > 10 * 1024 * 1024) { setFieldError('images', 'Each file must be 10 MB or less.'); continue; }
      next.push(file);
      clearFieldError('images');
    }
    setImageFiles(next);
    if (fileRef.current) fileRef.current.value = '';
  };

  const removeImage = (index) => { setImageFiles((prev) => prev.filter((_, i) => i !== index)); clearFieldError('images'); };

  const validate = () => {
    const next = {};
    if (!orderNo) next.orderNo = 'Order No is required.';
    if (!inboundShipmentId) next.inboundShipmentId = 'Inbound Shipment Id is required.';
    if (!shipmentDate) next.shipmentDate = 'Shipment Date is required.';
    if (!expectedDeliveryDate) next.expectedDeliveryDate = 'Expected Delivery Date is required.';
    if (!carrierName) next.carrierName = 'Carrier Name is required.';
    if (!String(address.addressLine1 || '').trim()) next.addressLine1 = 'Address Line 1 is required.';
    if (!String(address.country || '').trim()) next.country = 'Country is required.';
    if (!String(address.state || '').trim()) next.state = 'State is required.';
    if (!String(address.city || '').trim()) next.city = 'City is required.';
    if (!String(address.zipcode || '').trim()) next.zipcode = 'Zipcode is required.';
    if (packingIds.length === 0) next.packingIds = 'Packing Lists is required.';
    // images are optional; only show error if one was already set by file validation
    if (errors.images) next.images = errors.images;

    setErrors((prev) => ({ ...prev, ...next }));
    const keys = Object.keys(next);
    if (keys.length > 0) {
      const el = document.querySelector(`[data-err="${keys[0]}"]`);
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const focusable = el?.querySelector?.('button, input, textarea, [tabindex]');
      if (focusable && focusable.focus) focusable.focus({ preventScroll: true });
    }
    return keys.length === 0;
  };

  const onCreate = async () => {
    if (savingRef.current) return;
    setSubmitError('');
    if (!validate()) return;

    savingRef.current = true;
    setSaving(true);
    try {
      const rows = loadShipments();
      const shipmentId = getNextShipmentId(rows);
      const uploadedImages = [];
      for (const file of imageFiles) {
        // store metadata + data url for local replica persistence
        let dataUrl = '';
        try { dataUrl = await fileToDataUrl(file); } catch { dataUrl = ''; }
        uploadedImages.push({ name: file.name, type: file.type, size: file.size, dataUrl });
      }

      const record = {
        shipmentId,
        type: 'OUTBOUND',
        status: 'Pending Review',
        vendor: derived.vendor || '',
        poNo: derived.poNo || '',
        drCode: derived.drCode || '',
        fulfillment: derived.fulfillment || '',
        client: derived.client || '',
        salesOrderNo: derived.salesOrderNo || '',
        distributor: derived.distributor || '',
        shippedOn: shipmentDate || '',
        shipmentDate: shipmentDate || '',
        expectedDeliveryDate: expectedDeliveryDate || '',
        carrierName: carrierName || '',
        inboundShipmentId: inboundShipmentId || '',
        orderNo: orderNo || '',
        trackingNumber: trackingNumber || '',
        trackingLink: trackingLink || '',
        shippingNotes: shippingNotes || '',
        address: { ...address },
        packing: {
          selectedIds: [...packingIds],
          totalCartons: packing.totalCartons,
          totalItems: packing.totalItems,
          totalCartonWeight: packing.totalCartonWeight,
          totalNetProductWeight: packing.totalNetProductWeight,
          totalGrossWeight: packing.totalGrossWeight,
          items: packing.items.map((it) => ({ ...it })),
        },
        images: uploadedImages,
        createdAt: new Date().toISOString(),
      };

      saveShipments([record, ...rows]);
      try { sessionStorage.setItem('loomwise-shipment-toast', 'created'); } catch { /* ignore */ }
      onSaved();
    } catch (error) {
      const message = error?.message || 'Unable to save the shipment. Please try again.';
      setSubmitError(message);
      showToast({ type: 'error', message });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="csh-page">
      <section className="csh-header-card">
        <div className="csh-breadcrumb">
          <button type="button" className="csh-breadcrumb__link" onClick={onBack}>Shipment</button>
          <span className="csh-breadcrumb__sep">›</span>
          <span className="csh-breadcrumb__current">New Outbound Shipment</span>
        </div>
      </section>

      <section className="csh-form-card">
        <h2 className="csh-section-title">Shipment Details</h2>
        <div className="csh-grid">
          <div className="csh-field" data-err="orderNo">
            <label className="csh-label">Order No<span className="csh-req">*</span></label>
            <Dropdown id="csh-order-no" label="Order No" options={ORDER_OPTIONS.map((o) => ({ value: o.value, label: o.label }))} value={orderNo} placeholder="Select Order No" onChange={(v) => { setOrderNo(v); clearFieldError('orderNo'); }} className={`csh-dd${errors.orderNo ? ' csh-dd--err' : ''}`} searchable searchPlaceholder="Search Order No" />
            {errors.orderNo && <p className="csh-error">{errors.orderNo}</p>}
          </div>

          <div className="csh-field" data-err="inboundShipmentId">
            <label className="csh-label">Inbound Shipment Id<span className="csh-req">*</span></label>
            <Dropdown id="csh-inbound" label="Inbound Shipment Id" options={INBOUND_OPTIONS} value={inboundShipmentId} placeholder="Select Inbound Shipment Id" onChange={(v) => { setInboundShipmentId(v); clearFieldError('inboundShipmentId'); }} className={`csh-dd${errors.inboundShipmentId ? ' csh-dd--err' : ''}`} searchable searchPlaceholder="Search Inbound Shipment Id" />
            {errors.inboundShipmentId && <p className="csh-error">{errors.inboundShipmentId}</p>}
          </div>

          <div className="csh-field" data-err="shipmentDate">
            <label className="csh-label">Shipment Date<span className="csh-req">*</span></label>
            <DatePicker id="csh-shipment-date" value={shipmentDate} onChange={(v) => { setShipmentDate(v); clearFieldError('shipmentDate'); }} placeholder="mm/dd/yyyy" className={errors.shipmentDate ? 'csh-input--err' : ''} />
            {errors.shipmentDate && <p className="csh-error">{errors.shipmentDate}</p>}
          </div>

          <div className="csh-field" data-err="expectedDeliveryDate">
            <label className="csh-label">Expected Delivery Date<span className="csh-req">*</span></label>
            <DatePicker id="csh-expected-delivery" value={expectedDeliveryDate} onChange={(v) => { setExpectedDeliveryDate(v); clearFieldError('expectedDeliveryDate'); }} placeholder="mm/dd/yyyy" minDate={shipmentDate || ''} className={errors.expectedDeliveryDate ? 'csh-input--err' : ''} />
            {errors.expectedDeliveryDate && <p className="csh-error">{errors.expectedDeliveryDate}</p>}
          </div>

          <div className="csh-field" data-err="carrierName">
            <label className="csh-label">Carrier Name<span className="csh-req">*</span></label>
            <Dropdown id="csh-carrier" label="Carrier Name" options={CARRIERS.map((c) => ({ value: c, label: c }))} value={carrierName} placeholder="Select Carrier Name" onChange={(v) => { setCarrierName(v); clearFieldError('carrierName'); }} className={`csh-dd${errors.carrierName ? ' csh-dd--err' : ''}`} searchable searchPlaceholder="Search Carrier Name" />
            {errors.carrierName && <p className="csh-error">{errors.carrierName}</p>}
          </div>

          <div className="csh-field">
            <label className="csh-label">Tracking Number</label>
            <input className="csh-input" value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} placeholder="Enter Tracking Number" />
          </div>

          <div className="csh-field csh-field--span-2">
            <label className="csh-label">Tracking Link</label>
            <input className="csh-input" value={trackingLink} onChange={(e) => setTrackingLink(e.target.value)} placeholder="Enter Tracking Link" />
          </div>

          <div className="csh-field csh-field--span-2">
            <label className="csh-label">Shipping Notes</label>
            <textarea className="csh-textarea" value={shippingNotes} onChange={(e) => setShippingNotes(e.target.value)} placeholder="Enter Shipping Notes" />
          </div>
        </div>

        <h2 className="csh-section-title csh-section-title--mt">Shipping Address</h2>
        <div className="csh-address-panel">
          <div className="csh-grid">
            <div className="csh-field csh-field--span-2" data-err="addressLine1">
              <label className="csh-label">Address Line 1<span className="csh-req">*</span></label>
              <input className={`csh-input${errors.addressLine1 ? ' csh-input--err' : ''}`} value={address.addressLine1} onChange={(e) => { updateAddress({ addressLine1: e.target.value }); clearFieldError('addressLine1'); }} placeholder="Enter Address Line 1" />
              {errors.addressLine1 && <p className="csh-error">{errors.addressLine1}</p>}
            </div>
            <div className="csh-field">
              <label className="csh-label">Address Line 2</label>
              <input className="csh-input" value={address.addressLine2} onChange={(e) => updateAddress({ addressLine2: e.target.value })} placeholder="Enter Address Line 2" />
            </div>

            <div className="csh-field" data-err="country">
              <label className="csh-label">Country<span className="csh-req">*</span></label>
              <Dropdown id="csh-country" label="Country" options={countryOptions} value={address.country} placeholder="Select Country" onChange={(v) => { updateAddress({ country: v }); clearFieldError('country'); }} className={`csh-dd${errors.country ? ' csh-dd--err' : ''}`} searchable searchPlaceholder="Search Country" />
              {errors.country && <p className="csh-error">{errors.country}</p>}
            </div>

            <div className="csh-field" data-err="state">
              <label className="csh-label">State<span className="csh-req">*</span></label>
              {stateOptions.length > 0 ? (
                <Dropdown id="csh-state" label="State" options={stateOptions} value={address.state} placeholder={address.country ? 'Select State' : 'Select Country first'} onChange={(v) => { updateAddress({ state: v }); clearFieldError('state'); }} className={`csh-dd${errors.state ? ' csh-dd--err' : ''}`} searchable searchPlaceholder="Search State" disabled={!address.country} />
              ) : (
                <input className={`csh-input${errors.state ? ' csh-input--err' : ''}`} value={address.state} onChange={(e) => { updateAddress({ state: e.target.value }); clearFieldError('state'); }} placeholder={address.country ? 'Enter State' : 'Select Country first'} disabled={!address.country} />
              )}
              {errors.state && <p className="csh-error">{errors.state}</p>}
            </div>

            <div className="csh-field" data-err="city">
              <label className="csh-label">City<span className="csh-req">*</span></label>
              {cityOptions.length > 0 ? (
                <Dropdown id="csh-city" label="City" options={cityOptions} value={address.city} placeholder={address.state ? 'Select City' : 'Select State first'} onChange={(v) => { updateAddress({ city: v }); clearFieldError('city'); }} className={`csh-dd${errors.city ? ' csh-dd--err' : ''}`} searchable searchPlaceholder="Search City" disabled={!address.state} />
              ) : (
                <input className={`csh-input${errors.city ? ' csh-input--err' : ''}`} value={address.city} onChange={(e) => { updateAddress({ city: e.target.value }); clearFieldError('city'); }} placeholder={address.state ? 'Enter City' : 'Select State first'} disabled={!address.state} />
              )}
              {errors.city && <p className="csh-error">{errors.city}</p>}
            </div>

            <div className="csh-field" data-err="zipcode">
              <label className="csh-label">Zipcode<span className="csh-req">*</span></label>
              <input className={`csh-input${errors.zipcode ? ' csh-input--err' : ''}`} value={address.zipcode} onChange={(e) => { updateAddress({ zipcode: e.target.value }); clearFieldError('zipcode'); }} placeholder="Enter Zipcode" />
              {errors.zipcode && <p className="csh-error">{errors.zipcode}</p>}
            </div>
          </div>
        </div>

        <h2 className="csh-section-title csh-section-title--mt">Packing Details</h2>
        <div className="csh-grid">
          <div className="csh-field csh-field--span-2" data-err="packingIds" ref={packingRef}>
            <label className="csh-label">Packing Lists<span className="csh-req">*</span></label>
            <div className={`csh-multi${errors.packingIds ? ' csh-multi--err' : ''}`}>
              <button type="button" className={`csh-multi__trigger${packingOpen ? ' csh-multi__trigger--open' : ''}`} aria-haspopup="listbox" aria-expanded={packingOpen} onClick={() => setPackingOpen((v) => !v)}>
                <span className={packingIds.length ? 'csh-multi__value' : 'csh-multi__placeholder'}>
                  {packingIds.length ? `${packingIds.length} selected` : 'Select Packing Lists'}
                </span>
                <svg className={`csh-multi__caret${packingOpen ? ' csh-multi__caret--open' : ''}`} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
              {packingOpen && (
                <div className="csh-multi__menu" role="listbox" aria-multiselectable="true">
                  <div className="csh-multi__search-wrap">
                    <input className="csh-multi__search" value={packingSearch} onChange={(e) => setPackingSearch(e.target.value)} placeholder="Search" aria-label="Search packing lists" />
                  </div>
                  <div className="csh-multi__options">
                    {filteredPackingOptions.length === 0 ? (
                      <div className="csh-multi__empty">No results</div>
                    ) : filteredPackingOptions.map((opt) => {
                      const checked = packingIds.includes(opt.value);
                      return (
                        <label key={opt.value} className={`csh-multi__option${checked ? ' csh-multi__option--checked' : ''}`}>
                          <input type="checkbox" checked={checked} onChange={() => togglePacking(opt.value)} />
                          <span className="csh-multi__check" aria-hidden="true">{checked ? '✓' : ''}</span>
                          <span className="csh-multi__option-label">{opt.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            {packingIds.length > 0 && (
              <div className="csh-chips">
                {packingIds.map((id) => (
                  <span key={id} className="csh-chip">
                    <span className="csh-chip__text">{id}</span>
                    <button type="button" className="csh-chip__remove" aria-label={`Remove ${id}`} onClick={() => removePacking(id)}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  </span>
                ))}
              </div>
            )}
            {errors.packingIds && <p className="csh-error">{errors.packingIds}</p>}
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
            <label className="csh-label">Total Carton Weight</label>
            <input className="csh-input csh-input--readonly" value={String(packing.totalCartonWeight)} readOnly />
          </div>
          <div className="csh-field">
            <label className="csh-label">Total Net Product Weight</label>
            <input className="csh-input csh-input--readonly" value={String(packing.totalNetProductWeight)} readOnly />
          </div>
          <div className="csh-field">
            <label className="csh-label">Total Gross Weight</label>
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
                <th>3XL</th>
                <th>L</th>
                <th>M</th>
                <th>S</th>
                <th>XL</th>
              </tr>
            </thead>
            <tbody>
              {packing.items.length === 0 ? (
                <tr><td colSpan={9} className="csh-pack-empty" /></tr>
              ) : packing.items.map((item, idx) => (
                <tr key={`${item.cartonNo}-${idx}`}>
                  <td>{item.cartonNo}</td>
                  <td>{item.product}</td>
                  <td>{item.orderQty}</td>
                  <td>{item.pendingQty}</td>
                  <td>{item.size3XL}</td>
                  <td>{item.sizeL}</td>
                  <td>{item.sizeM}</td>
                  <td>{item.sizeS}</td>
                  <td>{item.sizeXL}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="csh-section-title csh-section-title--mt">Shipment Images</h2>
        <div className="csh-grid">
          <div className="csh-field csh-field--span-2" data-err="images">
            <label className="csh-label">Upload Shipment Images</label>
            <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,application/pdf,image/jpeg" multiple style={{ display: 'none' }} onChange={onFilesChange} />
            <div className={`csh-filebox${errors.images ? ' csh-filebox--err' : ''}`} role="button" tabIndex={0} onClick={() => fileRef.current?.click()} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileRef.current?.click(); } }}>
              <div className="csh-filebox__left">
                <span className="csh-filebox__icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                </span>
                <span className="csh-filebox__placeholder">{imageFiles.length ? `${imageFiles.length} file(s) selected` : 'Choose File'}</span>
              </div>
              <span className="csh-filebox__upload" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              </span>
            </div>
            <p className="csh-hint">Upload up to 5 supported files. Max 10 MB per file. PDF, JPG</p>
            {imageFiles.length > 0 && (
              <div className="csh-chips">
                {imageFiles.map((file, index) => (
                  <span key={`${file.name}-${index}`} className="csh-chip">
                    <span className="csh-chip__text" title={file.name}>{file.name}</span>
                    <button type="button" className="csh-chip__remove" aria-label={`Remove ${file.name}`} onClick={() => removeImage(index)}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  </span>
                ))}
              </div>
            )}
            {errors.images && <p className="csh-error">{errors.images}</p>}
          </div>
        </div>

        <div className="csh-form-footer">
          {submitError && <p className="csh-error csh-submit-error" role="alert">{submitError}</p>}
          <button type="button" className="csh-create-btn" onClick={onCreate} disabled={saving} aria-busy={saving}>
            {saving ? <><span className="csh-spinner" aria-hidden="true" />Creating...</> : 'Create'}
          </button>
        </div>
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

import { useMemo, useRef, useState } from 'react';
import Dropdown from '../components/Dropdown';
import Toast, { useToast } from '../components/Toast';
import { loadProducts, saveProducts, getNextProductId } from '../data/products';
import '../components/FilterModal.css';
import './CreateProduct.css';

const CATEGORY_OPTIONS = ['Test', '1/4 Zipper', 'Polo', 'Hoodie', 'Others'];
const FIT_OPTIONS = ['Regular Fit', 'Slim Fit', 'Relaxed Fit'];
const SLEEVE_OPTIONS = ['Short Sleeve', 'Long Sleeve', 'Sleeveless'];
const GENDER_OPTIONS = ['Men', 'Women', 'Unisex', 'Kids'];
const UOM_OPTIONS = ['Meters', 'Kg', 'Pieces', 'Yards'];
const MATERIAL_OPTIONS = ['Cotton', 'Polyester', 'Fleece', 'Nylon', 'Spandex', 'Rayon'];
const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL'];

function money(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return '';
  return n.toFixed(2);
}

function calcFinal(price, discount) {
  const p = Number(price);
  const d = Number(discount);
  if (!Number.isFinite(p)) return '';
  const disc = Number.isFinite(d) ? d : 0;
  const val = p - (p * disc / 100);
  return val < 0 ? '0.00' : val.toFixed(2);
}

function Toggle({ checked, onChange, label, disabled = false }) {
  return (
    <label className={`cp-toggle${disabled ? ' cp-toggle--disabled' : ''}`}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className={`cp-toggle__track${checked ? ' cp-toggle__track--on' : ''}`}
        onClick={() => { if (!disabled) onChange(!checked); }}
        disabled={disabled}
      >
        <span className="cp-toggle__thumb" />
      </button>
      {label ? <span className="cp-toggle__label">{label}</span> : null}
    </label>
  );
}

function Radio({ name, value, checked, onChange, label, disabled = false }) {
  return (
    <label className={`cp-radio${disabled ? ' cp-radio--disabled' : ''}`}>
      <input type="radio" name={name} value={value} checked={checked} onChange={() => onChange(value)} disabled={disabled} />
      <span className={`cp-radio__dot${checked ? ' cp-radio__dot--checked' : ''}`} aria-hidden="true" />
      <span className="cp-radio__label">{label}</span>
    </label>
  );
}

function RichTextEditor({ value, onChange, placeholder }) {
  const ref = useRef(null);
  const exec = (cmd, arg = null) => {
    document.execCommand(cmd, false, arg);
    ref.current?.focus();
    onChange(ref.current?.innerHTML || '');
  };
  const onInput = () => onChange(ref.current?.innerHTML || '');
  const setBlock = (tag) => exec('formatBlock', tag);
  return (
    <div className="cp-rte">
      <div className="cp-rte__toolbar">
        <select className="cp-rte__select" defaultValue="P" onChange={(e) => setBlock(e.target.value)} aria-label="Text style">
          <option value="P">Normal</option>
          <option value="H1">Heading 1</option>
          <option value="H2">Heading 2</option>
          <option value="H3">Heading 3</option>
        </select>
        <span className="cp-rte__sep" />
        <label className="cp-rte__color" title="Text colour">A<input type="color" onChange={(e) => exec('foreColor', e.target.value)} aria-label="Text colour" /></label>
        <label className="cp-rte__color cp-rte__color--hl" title="Highlight"><span className="cp-rte__hl-icon">A</span><input type="color" defaultValue="#fff59d" onChange={(e) => exec('hiliteColor', e.target.value)} aria-label="Highlight" /></label>
        <span className="cp-rte__sep" />
        <button type="button" className="cp-rte__btn" onClick={() => exec('bold')} title="Bold"><strong>B</strong></button>
        <button type="button" className="cp-rte__btn" onClick={() => exec('italic')} title="Italic"><em>I</em></button>
        <button type="button" className="cp-rte__btn" onClick={() => exec('underline')} title="Underline"><u>U</u></button>
        <button type="button" className="cp-rte__btn" onClick={() => exec('strikeThrough')} title="Strike"><s>S</s></button>
        <button type="button" className="cp-rte__btn" onClick={() => exec('subscript')} title="Subscript">X<sub>2</sub></button>
        <button type="button" className="cp-rte__btn" onClick={() => exec('superscript')} title="Superscript">X<sup>2</sup></button>
        <span className="cp-rte__sep" />
        <button type="button" className="cp-rte__btn" onClick={() => { const url = window.prompt('Image URL'); if (url) exec('insertImage', url); }} title="Image" aria-label="Image">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
        </button>
        <button type="button" className="cp-rte__btn" onClick={() => exec('insertOrderedList')} title="Numbered list" aria-label="Numbered list">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></svg>
        </button>
        <button type="button" className="cp-rte__btn" onClick={() => exec('insertUnorderedList')} title="Bullet list" aria-label="Bullet list">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>
        </button>
        <button type="button" className="cp-rte__btn" onClick={() => exec('outdent')} title="Outdent" aria-label="Outdent">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="21" y1="6" x2="11" y2="6"/><line x1="21" y1="12" x2="11" y2="12"/><line x1="21" y1="18" x2="11" y2="18"/><polyline points="7 8 3 12 7 16"/></svg>
        </button>
        <button type="button" className="cp-rte__btn" onClick={() => exec('indent')} title="Indent" aria-label="Indent">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="21" y1="6" x2="11" y2="6"/><line x1="21" y1="12" x2="11" y2="12"/><line x1="21" y1="18" x2="11" y2="18"/><polyline points="3 8 7 12 3 16"/></svg>
        </button>
        <button type="button" className="cp-rte__btn" onClick={() => exec('formatBlock', 'BLOCKQUOTE')} title="Quote" aria-label="Quote">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 21c3 0 7-1 7-8V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v6c0 1.1.9 2 2 2h4c0 3-1 4-4 4.5V21z"/><path d="M14 21c3 0 7-1 7-8V5c0-1.1-.9-2-2-2h-3c-1.1 0-2 .9-2 2v6c0 1.1.9 2 2 2h4c0 3-1 4-4 4.5V21z"/></svg>
        </button>
        <button type="button" className="cp-rte__btn" onClick={() => { const url = window.prompt('Link URL'); if (url) exec('createLink', url); }} title="Link" aria-label="Link">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
        </button>
        <button type="button" className="cp-rte__btn" onClick={() => exec('removeFormat')} title="Clear format" aria-label="Clear format">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div className="cp-rte__editor-wrap">
        {!value && <span className="cp-rte__placeholder">{placeholder}</span>}
        <div
          ref={ref}
          className="cp-rte__editor"
          contentEditable
          suppressContentEditableWarning
          onInput={onInput}
          onBlur={onInput}
        />
      </div>
    </div>
  );
}

export default function CreateProduct({ onBack, onSaved }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [productId] = useState(() => getNextProductId(loadProducts()));

  // Basic info
  const [styleId, setStyleId] = useState('');
  const [hsCode, setHsCode] = useState('');
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('');
  const [fitType, setFitType] = useState('');
  const [sleeveType, setSleeveType] = useState('');
  const [sizeChart, setSizeChart] = useState(null);
  const [shippingFee, setShippingFee] = useState('');
  const [description, setDescription] = useState('');
  const [features, setFeatures] = useState('');
  const [position, setPosition] = useState('');
  const [catalogOrder, setCatalogOrder] = useState('');
  const [gender, setGender] = useState('');

  // Materials
  const [materials, setMaterials] = useState([{ material: '', uom: '', quantity: '' }]);

  // Images
  const [images, setImages] = useState([]);
  const [dragOver, setDragOver] = useState(false);

  // Pricing
  const [basePrice, setBasePrice] = useState('');
  const [specSampleCount, setSpecSampleCount] = useState('');
  const [moq, setMoq] = useState('');
  const [productUpcharge, setProductUpcharge] = useState('');
  const [manualThreshold, setManualThreshold] = useState('');
  const [tiers, setTiers] = useState([
    { name: 'Tier 1', min: '1', max: '', price: '', discount: '' },
  ]);

  // Decoration
  const [skipDecoration, setSkipDecoration] = useState(false);
  const [decorations, setDecorations] = useState([]);
  const [showDecoModal, setShowDecoModal] = useState(false);
  const [decoDraft, setDecoDraft] = useState({ type: '', moq: '', charge: '', visible: true });
  const [decoError, setDecoError] = useState('');
  const [firstDecorationFree, setFirstDecorationFree] = useState('yes');
  const [freeLogoLimit, setFreeLogoLimit] = useState('');
  const [applyUpchargeBelowMoq, setApplyUpchargeBelowMoq] = useState('yes');
  const [decorationUpcharge, setDecorationUpcharge] = useState('');

  // Sizes
  const [singleSize, setSingleSize] = useState(false);
  const [sizes, setSizes] = useState([{ size: '', upchargeApplicable: false, upchargePrice: '' }]);

  const [errors, setErrors] = useState({});
  const sizeChartRef = useRef(null);
  const imageRef = useRef(null);

  const setErr = (k, m) => setErrors((p) => ({ ...p, [k]: m }));

  const addMaterial = () => setMaterials((p) => [...p, { material: '', uom: '', quantity: '' }]);
  const removeMaterial = (idx) => setMaterials((p) => p.filter((_, i) => i !== idx));
  const updateMaterial = (idx, key, val) => setMaterials((p) => p.map((r, i) => i === idx ? { ...r, [key]: val } : r));

  const handleSizeChart = (file) => {
    if (!file) return;
    const okType = /\.(docx|pdf)$/i.test(file.name);
    if (!okType) { setErr('sizeChart', 'Accepted file format - docx, pdf (max size - 10MB)'); return; }
    if (file.size > 10 * 1024 * 1024) { setErr('sizeChart', 'File size must be 10MB or less.'); return; }
    setSizeChart(file);
    setErr('sizeChart', '');
  };

  const addImages = (files) => {
    const list = Array.from(files || []);
    const next = [];
    for (const f of list) {
      const okType = /\.(jpg|jpeg|png)$/i.test(f.name);
      if (!okType) { showToast({ type: 'warning', message: 'Accepted file format - jpg, png (max size - 16MB)' }); continue; }
      if (f.size > 16 * 1024 * 1024) { showToast({ type: 'warning', message: 'Image must be 16MB or less.' }); continue; }
      next.push({ id: `${Date.now()}-${Math.random()}`, file: f, url: URL.createObjectURL(f), name: f.name });
    }
    if (next.length) setImages((p) => [...p, ...next]);
  };
  const removeImage = (id) => setImages((p) => {
    const item = p.find((x) => x.id === id);
    if (item?.url) URL.revokeObjectURL(item.url);
    return p.filter((x) => x.id !== id);
  });

  const addTier = () => {
    setTiers((prev) => {
      const last = prev[prev.length - 1];
      const lastMax = Number(last?.max);
      const nextMin = Number.isFinite(lastMax) && lastMax >= 0 ? String(Math.floor(lastMax) + 1) : '';
      return [...prev, { name: '', min: nextMin, max: '', price: '', discount: '' }];
    });
  };
  const removeTier = (idx) => {
    setTiers((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((_, i) => i !== idx);
      // keep tier 1 fixed
      if (next[0]) { next[0] = { ...next[0], name: 'Tier 1', min: '1' }; }
      // re-chain mins
      for (let i = 1; i < next.length; i++) {
        const prevMax = Number(next[i - 1].max);
        next[i] = { ...next[i], min: Number.isFinite(prevMax) && prevMax >= 0 ? String(Math.floor(prevMax) + 1) : '' };
      }
      return next;
    });
  };
  const updateTier = (idx, key, val) => {
    setTiers((prev) => {
      const next = prev.map((t, i) => i === idx ? { ...t, [key]: val } : t);
      // if max changed, cascade mins
      if (key === 'max') {
        for (let i = idx + 1; i < next.length; i++) {
          const prevMax = Number(next[i - 1].max);
          next[i] = { ...next[i], min: Number.isFinite(prevMax) && prevMax >= 0 ? String(Math.floor(prevMax) + 1) : '' };
        }
      }
      return next;
    });
  };

  const openDecoModal = () => { setDecoDraft({ type: '', moq: '', charge: '', visible: true }); setDecoError(''); setShowDecoModal(true); };
  const saveDeco = () => {
    if (!decoDraft.type.trim()) { setDecoError('Decoration Type is required.'); return; }
    setDecorations((p) => [...p, { ...decoDraft, type: decoDraft.type.trim() }]);
    setShowDecoModal(false);
  };
  const removeDeco = (idx) => setDecorations((p) => p.filter((_, i) => i !== idx));

  const addSizeRow = () => setSizes((p) => [...p, { size: '', upchargeApplicable: false, upchargePrice: '' }]);
  const removeSizeRow = (idx) => setSizes((p) => p.filter((_, i) => i !== idx));
  const updateSizeRow = (idx, key, val) => setSizes((p) => p.map((r, i) => i === idx ? { ...r, [key]: val } : r));

  const validate = () => {
    const next = {};
    if (!styleId.trim()) next.styleId = 'Style ID is required.';
    if (!hsCode.trim()) next.hsCode = 'HS Code is required.';
    if (!productName.trim()) next.productName = 'Product Name is required.';
    if (!category) next.category = 'Category is required.';
    if (!fitType) next.fitType = 'Fit Type is required.';
    if (!sleeveType) next.sleeveType = 'Sleeve Type is required.';
    if (!sizeChart) next.sizeChart = 'Size Chart is required.';
    if (!shippingFee.trim()) next.shippingFee = 'Shipping Fee per unit is required.';
    if (!description.trim()) next.description = 'Product Description is required.';
    const featuresText = (features || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
    if (!featuresText) next.features = 'Features is required.';
    if (!position.trim()) next.position = 'Position is required.';
    if (!catalogOrder.trim()) next.catalogOrder = 'Catalog Order is required.';
    if (!gender) next.gender = 'Gender is required.';
    if (!specSampleCount.trim()) next.specSampleCount = 'No of Spec Sample is required.';
    if (!moq.trim()) next.moq = 'Product MOQ is required.';
    if (!productUpcharge.trim()) next.productUpcharge = 'Product Upcharge is required.';
    if (!manualThreshold.trim()) next.manualThreshold = 'Manual processing threshold quantity is required.';
    if (!freeLogoLimit.trim()) next.freeLogoLimit = 'Free Logo Placement Limit is required.';
    if (!decorationUpcharge.trim()) next.decorationUpcharge = 'Decoration Upcharge is required.';
    setErrors(next);
    const keys = Object.keys(next);
    if (keys.length > 0) {
      const el = document.querySelector('[data-cp-err="' + keys[0] + '"]');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    return true;
  };

  const onSave = () => {
    if (!validate()) return;
    const record = {
      productId,
      styleId: styleId.trim(),
      hsCode: hsCode.trim(),
      productName: productName.trim(),
      category,
      fitType,
      sleeveType,
      sizeChartName: sizeChart?.name || '',
      shippingFee: shippingFee.trim(),
      description: description.trim(),
      features,
      position: position.trim(),
      catalogOrder: catalogOrder.trim(),
      gender,
      materials,
      images: images.map((i) => ({ name: i.name, url: i.url })),
      basePrice: basePrice.trim(),
      specSampleCount: specSampleCount.trim(),
      moq: moq.trim(),
      productUpcharge: productUpcharge.trim(),
      manualThreshold: manualThreshold.trim(),
      tiers,
      skipDecoration,
      decorations,
      firstDecorationFree,
      freeLogoLimit: freeLogoLimit.trim(),
      applyUpchargeBelowMoq,
      decorationUpcharge: decorationUpcharge.trim(),
      singleSize,
      sizes,
      status: 'Active',
      createdAt: new Date().toISOString(),
    };
    const rows = loadProducts();
    saveProducts([record, ...rows]);
    try { sessionStorage.setItem('loomwise-product-toast', 'created'); } catch { /* ignore */ }
    onSaved();
  };

  return (
    <div className="cp-page">
      <section className="cp-header-card">
        <div className="cp-breadcrumb">
          <button type="button" className="cp-breadcrumb__link" onClick={onBack}>Products</button>
          <span className="cp-breadcrumb__sep">&gt;</span>
          <span className="cp-breadcrumb__current">New Product</span>
        </div>
      </section>

      <section className="cp-form-card">
        {/* A) Basic Information */}
        <h2 className="cp-section-title">Basic Information</h2>
        <div className="cp-grid">
          <div className="cp-field">
            <label className="cp-label">Product ID</label>
            <input className="cp-input cp-input--readonly" value={productId} readOnly />
          </div>
          <div className="cp-field" data-cp-err="styleId">
            <label className="cp-label">Style ID<span className="cp-req">*</span></label>
            <input className={`cp-input${errors.styleId ? ' cp-input--err' : ''}`} placeholder="Enter style ID" value={styleId} onChange={(e) => { setStyleId(e.target.value); setErr('styleId', ''); }} />
            {errors.styleId && <p className="cp-error">{errors.styleId}</p>}
          </div>
          <div className="cp-field" data-cp-err="hsCode">
            <label className="cp-label">HS Code<span className="cp-req">*</span></label>
            <input className={`cp-input${errors.hsCode ? ' cp-input--err' : ''}`} placeholder="Enter HS code" value={hsCode} onChange={(e) => { setHsCode(e.target.value); setErr('hsCode', ''); }} />
            {errors.hsCode && <p className="cp-error">{errors.hsCode}</p>}
          </div>

          <div className="cp-field" data-cp-err="productName">
            <label className="cp-label">Product Name<span className="cp-req">*</span></label>
            <input className={`cp-input${errors.productName ? ' cp-input--err' : ''}`} placeholder="Enter product name" value={productName} onChange={(e) => { setProductName(e.target.value); setErr('productName', ''); }} />
            {errors.productName && <p className="cp-error">{errors.productName}</p>}
          </div>
          <div className="cp-field" data-cp-err="category">
            <label className="cp-label">Category<span className="cp-req">*</span></label>
            <Dropdown id="cp-category" label="Category" options={CATEGORY_OPTIONS.map((v) => ({ value: v, label: v }))} value={category} placeholder="Select category" onChange={(v) => { setCategory(v); setErr('category', ''); }} className="cp-dd" />
            {errors.category && <p className="cp-error">{errors.category}</p>}
          </div>
          <div className="cp-field" data-cp-err="fitType">
            <label className="cp-label">Fit Type<span className="cp-req">*</span></label>
            <Dropdown id="cp-fit" label="Fit Type" options={FIT_OPTIONS.map((v) => ({ value: v, label: v }))} value={fitType} placeholder="Select fit type" onChange={(v) => { setFitType(v); setErr('fitType', ''); }} className="cp-dd" />
            {errors.fitType && <p className="cp-error">{errors.fitType}</p>}
          </div>

          <div className="cp-field" data-cp-err="sleeveType">
            <label className="cp-label">Sleeve Type<span className="cp-req">*</span></label>
            <Dropdown id="cp-sleeve" label="Sleeve Type" options={SLEEVE_OPTIONS.map((v) => ({ value: v, label: v }))} value={sleeveType} placeholder="Select sleeve type" onChange={(v) => { setSleeveType(v); setErr('sleeveType', ''); }} className="cp-dd" />
            {errors.sleeveType && <p className="cp-error">{errors.sleeveType}</p>}
          </div>
          <div className="cp-field" data-cp-err="sizeChart">
            <label className="cp-label">Size Chart<span className="cp-req">*</span></label>
            <div className={`cp-filebox${errors.sizeChart ? ' cp-filebox--err' : ''}`}>
              <span className="cp-filebox__name">{sizeChart ? sizeChart.name : 'Choose File'}</span>
              <div className="cp-filebox__actions">
                <button type="button" className="cp-filebox__iconbtn" aria-label="Choose file" onClick={() => sizeChartRef.current?.click()}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                </button>
                <button type="button" className="cp-filebox__iconbtn" aria-label="Upload file" onClick={() => sizeChartRef.current?.click()}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                </button>
              </div>
              <input ref={sizeChartRef} type="file" accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="cp-filebox__input" onChange={(e) => { handleSizeChart(e.target.files?.[0]); e.target.value = ''; }} />
            </div>
            <p className="cp-helper">Upload up to 1. Accepted file format - docx, pdf (max size - 10MB)</p>
            {errors.sizeChart && <p className="cp-error">{errors.sizeChart}</p>}
          </div>
          <div className="cp-field" data-cp-err="shippingFee">
            <label className="cp-label">Shipping Fee per unit<span className="cp-req">*</span></label>
            <div className={`cp-affix${errors.shippingFee ? ' cp-affix--err' : ''}`}>
              <span className="cp-affix__prefix">$</span>
              <input className="cp-affix__input" placeholder="Enter shipping fee per unit" value={shippingFee} onChange={(e) => { setShippingFee(e.target.value.replace(/[^0-9.]/g, '')); setErr('shippingFee', ''); }} inputMode="decimal" />
            </div>
            {errors.shippingFee && <p className="cp-error">{errors.shippingFee}</p>}
          </div>

          <div className="cp-field" data-cp-err="description">
            <label className="cp-label">Product Description<span className="cp-req">*</span></label>
            <textarea className={`cp-textarea${errors.description ? ' cp-input--err' : ''}`} placeholder="Enter product description" value={description} onChange={(e) => { setDescription(e.target.value); setErr('description', ''); }} />
            {errors.description && <p className="cp-error">{errors.description}</p>}
          </div>
          <div className="cp-field" data-cp-err="features">
            <label className="cp-label">Features<span className="cp-req">*</span></label>
            <div className={errors.features ? 'cp-rte-wrap cp-rte-wrap--err' : 'cp-rte-wrap'}>
              <RichTextEditor value={features} onChange={(v) => { setFeatures(v); setErr('features', ''); }} placeholder="Enter product features" />
            </div>
            {errors.features && <p className="cp-error">{errors.features}</p>}
          </div>
          <div className="cp-field" data-cp-err="position">
            <label className="cp-label">Position<span className="cp-req">*</span></label>
            <input className={`cp-input${errors.position ? ' cp-input--err' : ''}`} placeholder="Enter position" value={position} onChange={(e) => { setPosition(e.target.value.replace(/[^0-9]/g, '')); setErr('position', ''); }} inputMode="numeric" />
            {errors.position && <p className="cp-error">{errors.position}</p>}
          </div>

          <div className="cp-field" data-cp-err="catalogOrder">
            <label className="cp-label">Catalog Order<span className="cp-req">*</span></label>
            <input className={`cp-input${errors.catalogOrder ? ' cp-input--err' : ''}`} placeholder="Enter catalog order" value={catalogOrder} onChange={(e) => { setCatalogOrder(e.target.value.replace(/[^0-9]/g, '')); setErr('catalogOrder', ''); }} inputMode="numeric" />
            {errors.catalogOrder && <p className="cp-error">{errors.catalogOrder}</p>}
          </div>
          <div className="cp-field" data-cp-err="gender">
            <label className="cp-label">Gender<span className="cp-req">*</span></label>
            <Dropdown id="cp-gender" label="Gender" options={GENDER_OPTIONS.map((v) => ({ value: v, label: v }))} value={gender} placeholder="Select gender" onChange={(v) => { setGender(v); setErr('gender', ''); }} className="cp-dd" />
            {errors.gender && <p className="cp-error">{errors.gender}</p>}
          </div>
        </div>

        <div className="cp-divider" />

        {/* B) Materials Required */}
        <h2 className="cp-section-title">Materials Required</h2>
        <div className="cp-mat-table">
          <div className="cp-mat-head">
            <span>Material</span><span>UOM</span><span>Quantity</span><span />
          </div>
          {materials.map((row, idx) => (
            <div className="cp-mat-row" key={idx}>
              <Dropdown id={`cp-mat-${idx}`} label="Material" options={MATERIAL_OPTIONS.map((v) => ({ value: v, label: v }))} value={row.material} placeholder="Select material" onChange={(v) => updateMaterial(idx, 'material', v)} className="cp-dd cp-dd--sm" />
              <Dropdown id={`cp-uom-${idx}`} label="UOM" options={UOM_OPTIONS.map((v) => ({ value: v, label: v }))} value={row.uom} placeholder="Select UOM" onChange={(v) => updateMaterial(idx, 'uom', v)} className="cp-dd cp-dd--sm" />
              <input className="cp-input cp-input--sm" placeholder="Enter quantity" value={row.quantity} onChange={(e) => updateMaterial(idx, 'quantity', e.target.value.replace(/[^0-9.]/g, ''))} inputMode="decimal" />
              <button type="button" className="cp-icon-btn cp-icon-btn--danger" aria-label="Remove material" onClick={() => removeMaterial(idx)} disabled={materials.length === 1}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="cp-add-outline" onClick={addMaterial}>Add Material</button>

        <div className="cp-divider" />

        {/* C) Product Images */}
        <h2 className="cp-section-title">Product Images</h2>
        <div
          className={`cp-dropzone${dragOver ? ' cp-dropzone--over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); addImages(e.dataTransfer.files); }}
          onClick={() => imageRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') imageRef.current?.click(); }}
        >
          <div className="cp-dropzone__icon" aria-hidden="true">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          </div>
          <p className="cp-dropzone__text"><span className="cp-dropzone__link">Browse</span> or drag &amp; drop</p>
          <p className="cp-dropzone__hint">Accepted file format - jpg, png (max size - 16MB)</p>
          <input ref={imageRef} type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" multiple className="cp-filebox__input" onChange={(e) => { addImages(e.target.files); e.target.value = ''; }} />
        </div>
        {images.length > 0 && (
          <div className="cp-thumbs">
            {images.map((img) => (
              <div className="cp-thumb" key={img.id}>
                <img src={img.url} alt={img.name} className="cp-thumb__img" />
                <button type="button" className="cp-thumb__remove" aria-label={`Remove ${img.name}`} onClick={(e) => { e.stopPropagation(); removeImage(img.id); }}>×</button>
              </div>
            ))}
          </div>
        )}

        <div className="cp-divider" />

        {/* D) Pricing */}
        <h2 className="cp-section-title">Pricing</h2>
        <div className="cp-grid">
          <div className="cp-field">
            <label className="cp-label">Suggested Selling Price</label>
            <div className="cp-affix">
              <span className="cp-affix__prefix">$</span>
              <input className="cp-affix__input" placeholder="Enter base price" value={basePrice} onChange={(e) => setBasePrice(e.target.value.replace(/[^0-9.]/g, ''))} inputMode="decimal" />
            </div>
          </div>
          <div className="cp-field" data-cp-err="specSampleCount">
            <label className="cp-label">No of Spec Sample<span className="cp-req">*</span></label>
            <input className={`cp-input${errors.specSampleCount ? ' cp-input--err' : ''}`} type="number" min="0" placeholder="Enter number" value={specSampleCount} onChange={(e) => { setSpecSampleCount(e.target.value); setErr('specSampleCount', ''); }} />
            {errors.specSampleCount && <p className="cp-error">{errors.specSampleCount}</p>}
          </div>
          <div className="cp-field" data-cp-err="moq">
            <label className="cp-label">Product MOQ<span className="cp-req">*</span></label>
            <input className={`cp-input${errors.moq ? ' cp-input--err' : ''}`} placeholder="Enter MOQ" value={moq} onChange={(e) => { setMoq(e.target.value.replace(/[^0-9]/g, '')); setErr('moq', ''); }} inputMode="numeric" />
            {errors.moq && <p className="cp-error">{errors.moq}</p>}
          </div>

          <div className="cp-field" data-cp-err="productUpcharge">
            <label className="cp-label">Product Upcharge<span className="cp-req">*</span></label>
            <div className={`cp-affix${errors.productUpcharge ? ' cp-affix--err' : ''}`}>
              <span className="cp-affix__prefix">$</span>
              <input className="cp-affix__input" placeholder="Enter amount" value={productUpcharge} onChange={(e) => { setProductUpcharge(e.target.value.replace(/[^0-9.]/g, '')); setErr('productUpcharge', ''); }} inputMode="decimal" />
            </div>
            {errors.productUpcharge && <p className="cp-error">{errors.productUpcharge}</p>}
          </div>
          <div className="cp-field" data-cp-err="manualThreshold">
            <label className="cp-label">Manual processing threshold quantity<span className="cp-req">*</span></label>
            <input className={`cp-input${errors.manualThreshold ? ' cp-input--err' : ''}`} placeholder="Enter quantity" value={manualThreshold} onChange={(e) => { setManualThreshold(e.target.value.replace(/[^0-9]/g, '')); setErr('manualThreshold', ''); }} inputMode="numeric" />
            {errors.manualThreshold && <p className="cp-error">{errors.manualThreshold}</p>}
          </div>
        </div>

        <div className="cp-tier-wrap">
          <div className="cp-tier-head">
            <span>Tier</span><span>Range Min</span><span>Range Max</span><span>Price Per Unit</span><span>Tier Discount</span><span>Final Price per Unit</span><span />
          </div>
          {tiers.map((tier, idx) => {
            const isFirst = idx === 0;
            const final = calcFinal(tier.price, tier.discount);
            return (
              <div className="cp-tier-row" key={idx}>
                {isFirst ? (
                  <input className="cp-input cp-input--sm cp-input--readonly" value="Tier 1" readOnly />
                ) : (
                  <input className="cp-input cp-input--sm" placeholder="Enter tier name" value={tier.name} onChange={(e) => updateTier(idx, 'name', e.target.value)} />
                )}
                <input className="cp-input cp-input--sm cp-input--readonly" value={isFirst ? '1' : tier.min} readOnly />
                <input className="cp-input cp-input--sm" placeholder="Enter max" value={tier.max} onChange={(e) => updateTier(idx, 'max', e.target.value.replace(/[^0-9]/g, ''))} inputMode="numeric" />
                <div className="cp-affix cp-affix--sm">
                  <span className="cp-affix__prefix">$</span>
                  <input className="cp-affix__input" placeholder="0.00" value={tier.price} onChange={(e) => updateTier(idx, 'price', e.target.value.replace(/[^0-9.]/g, ''))} inputMode="decimal" />
                </div>
                <div className="cp-affix cp-affix--sm cp-affix--right">
                  <input className="cp-affix__input" placeholder="0" value={tier.discount} onChange={(e) => updateTier(idx, 'discount', e.target.value.replace(/[^0-9.]/g, ''))} inputMode="decimal" />
                  <span className="cp-affix__suffix">%</span>
                </div>
                <div className="cp-affix cp-affix--sm cp-affix--readonly">
                  <span className="cp-affix__prefix">$</span>
                  <input className="cp-affix__input" value={final} readOnly placeholder="0.00" />
                </div>
                <button type="button" className="cp-icon-btn cp-icon-btn--danger" aria-label="Remove tier" onClick={() => removeTier(idx)} disabled={tiers.length === 1}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                </button>
              </div>
            );
          })}
        </div>
        <button type="button" className="cp-add-outline" onClick={addTier}>Add Tier</button>

        <div className="cp-divider" />

        {/* E) Decoration Options */}
        <div className="cp-section-row">
          <h2 className="cp-section-title cp-section-title--no-mb">Decoration Options</h2>
          <button type="button" className="cp-primary-btn" onClick={openDecoModal} disabled={skipDecoration}>Add Decoration Options</button>
        </div>
        <div className="cp-toggle-row">
          <Toggle checked={skipDecoration} onChange={setSkipDecoration} />
          <span className="cp-toggle-row__text">Turn this on to skip selecting decoration options. Decoration table and MOQ-based charges will be disabled.</span>
        </div>
        <div className={`cp-deco-table${skipDecoration ? ' cp-deco-table--disabled' : ''}`}>
          <div className="cp-deco-head">
            <span>Decoration Type</span><span>MOQ</span><span>Decoration Charge</span><span>Visible To Distributor</span><span />
          </div>
          {decorations.length === 0 ? (
            <div className="cp-deco-empty">No decoration options added yet.</div>
          ) : (
            decorations.map((d, idx) => (
              <div className="cp-deco-row" key={idx}>
                <span className="cp-deco-cell">{d.type}</span>
                <span className="cp-deco-cell">{d.moq || '-'}</span>
                <span className="cp-deco-cell">{d.charge ? `$${d.charge}` : '-'}</span>
                <span className="cp-deco-cell">{d.visible ? 'Yes' : 'No'}</span>
                <button type="button" className="cp-icon-btn cp-icon-btn--danger" aria-label="Remove decoration" onClick={() => removeDeco(idx)} disabled={skipDecoration}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                </button>
              </div>
            ))
          )}
        </div>

        <div className="cp-grid cp-grid--top-gap">
          <div className="cp-field">
            <label className="cp-label">Is the first decoration/branding location free of charge?<span className="cp-req">*</span></label>
            <div className="cp-radio-group">
              <Radio name="firstFree" value="yes" checked={firstDecorationFree === 'yes'} onChange={setFirstDecorationFree} label="Yes" />
              <Radio name="firstFree" value="no" checked={firstDecorationFree === 'no'} onChange={setFirstDecorationFree} label="No" />
            </div>
          </div>
          <div className="cp-field" data-cp-err="freeLogoLimit">
            <label className="cp-label">Free Logo Placement Limit<span className="cp-req">*</span></label>
            <input className={`cp-input${errors.freeLogoLimit ? ' cp-input--err' : ''}`} placeholder="Enter limit" value={freeLogoLimit} onChange={(e) => { setFreeLogoLimit(e.target.value.replace(/[^0-9]/g, '')); setErr('freeLogoLimit', ''); }} inputMode="numeric" />
            {errors.freeLogoLimit && <p className="cp-error">{errors.freeLogoLimit}</p>}
          </div>
          <div className="cp-field" />
        </div>
        <div className="cp-grid">
          <div className="cp-field">
            <label className="cp-label">Apply additional charge if decoration quantity &lt; MOQ?<span className="cp-req">*</span></label>
            <div className="cp-radio-group">
              <Radio name="applyUpcharge" value="yes" checked={applyUpchargeBelowMoq === 'yes'} onChange={setApplyUpchargeBelowMoq} label="Yes" />
              <Radio name="applyUpcharge" value="no" checked={applyUpchargeBelowMoq === 'no'} onChange={setApplyUpchargeBelowMoq} label="No" />
            </div>
          </div>
          <div className="cp-field" data-cp-err="decorationUpcharge">
            <label className="cp-label">Decoration Upcharge<span className="cp-req">*</span></label>
            <div className={`cp-affix${errors.decorationUpcharge ? ' cp-affix--err' : ''}`}>
              <span className="cp-affix__prefix">$</span>
              <input className="cp-affix__input" placeholder="Enter amount" value={decorationUpcharge} onChange={(e) => { setDecorationUpcharge(e.target.value.replace(/[^0-9.]/g, '')); setErr('decorationUpcharge', ''); }} inputMode="decimal" />
            </div>
            <p className="cp-helper cp-helper--warn"><span className="cp-req">*</span>Free decoration placements will also have decoration upcharge based on MOQ</p>
            {errors.decorationUpcharge && <p className="cp-error">{errors.decorationUpcharge}</p>}
          </div>
          <div className="cp-field" />
        </div>

        <div className="cp-divider" />

        {/* F) Sizes & Upcharge */}
        <h2 className="cp-section-title">Sizes &amp; Upcharge</h2>
        <div className="cp-toggle-row">
          <Toggle checked={singleSize} onChange={setSingleSize} />
          <span className="cp-toggle-row__text">Turn this on if the product comes in a single size. All size-related settings will be disabled.</span>
        </div>
        <div className={`cp-size-table${singleSize ? ' cp-size-table--disabled' : ''}`}>
          <div className="cp-size-head">
            <span>Size</span><span>Upcharge Applicable</span><span>Upcharge Price</span><span />
          </div>
          {sizes.map((row, idx) => (
            <div className="cp-size-row" key={idx}>
              <Dropdown id={`cp-size-${idx}`} label="Size" options={SIZE_OPTIONS.map((v) => ({ value: v, label: v }))} value={row.size} placeholder="Select size" onChange={(v) => updateSizeRow(idx, 'size', v)} className="cp-dd cp-dd--sm" disabled={singleSize} />
              <div className="cp-size-toggle-cell">
                <Toggle checked={row.upchargeApplicable} onChange={(v) => updateSizeRow(idx, 'upchargeApplicable', v)} disabled={singleSize} />
              </div>
              <div className={`cp-affix cp-affix--sm${(!row.upchargeApplicable || singleSize) ? ' cp-affix--disabled' : ''}`}>
                <span className="cp-affix__prefix">$</span>
                <input className="cp-affix__input" placeholder="Enter upcharge price" value={row.upchargePrice} onChange={(e) => updateSizeRow(idx, 'upchargePrice', e.target.value.replace(/[^0-9.]/g, ''))} inputMode="decimal" disabled={!row.upchargeApplicable || singleSize} />
              </div>
              <button type="button" className="cp-icon-btn cp-icon-btn--danger" aria-label="Remove size" onClick={() => removeSizeRow(idx)} disabled={singleSize || sizes.length === 1}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="cp-add-outline" onClick={addSizeRow} disabled={singleSize}>Add Size</button>

        <div className="cp-divider" />
        <div className="cp-actions">
          <button type="button" className="cp-save-btn" onClick={onSave}>Save</button>
          <button type="button" className="cp-cancel-btn" onClick={onBack}>Cancel</button>
        </div>
      </section>

      {showDecoModal && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Add Decoration Option" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowDecoModal(false); }}>
          <div className="cf-modal cp-deco-modal" style={{ width: 'min(640px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title" style={{ fontSize: 28 }}>Add Decoration Options</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowDecoModal(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="cf-modal__body" style={{ maxHeight: 'none' }}>
              <div className="cp-modal-grid">
                <div className="cp-field">
                  <label className="cp-label">Decoration Type<span className="cp-req">*</span></label>
                  <input className={`cp-input${decoError ? ' cp-input--err' : ''}`} placeholder="Enter decoration type" value={decoDraft.type} onChange={(e) => { setDecoDraft((p) => ({ ...p, type: e.target.value })); setDecoError(''); }} />
                  {decoError && <p className="cp-error">{decoError}</p>}
                </div>
                <div className="cp-field">
                  <label className="cp-label">MOQ</label>
                  <input className="cp-input" placeholder="Enter MOQ" value={decoDraft.moq} onChange={(e) => setDecoDraft((p) => ({ ...p, moq: e.target.value.replace(/[^0-9]/g, '') }))} inputMode="numeric" />
                </div>
                <div className="cp-field">
                  <label className="cp-label">Decoration Charge</label>
                  <div className="cp-affix">
                    <span className="cp-affix__prefix">$</span>
                    <input className="cp-affix__input" placeholder="Enter amount" value={decoDraft.charge} onChange={(e) => setDecoDraft((p) => ({ ...p, charge: e.target.value.replace(/[^0-9.]/g, '') }))} inputMode="decimal" />
                  </div>
                </div>
                <div className="cp-field">
                  <label className="cp-label">Visible To Distributor</label>
                  <div style={{ minHeight: 48, display: 'flex', alignItems: 'center' }}>
                    <Toggle checked={decoDraft.visible} onChange={(v) => setDecoDraft((p) => ({ ...p, visible: v }))} />
                  </div>
                </div>
              </div>
            </div>
            <div className="cf-modal__footer" style={{ gap: 16 }}>
              <button type="button" className="cf-btn cf-btn--outline" onClick={() => setShowDecoModal(false)}>Cancel</button>
              <button type="button" className="cf-btn cf-btn--solid" onClick={saveDeco}>Add</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

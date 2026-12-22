import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import Dropdown from '../components/Dropdown';
import Toast, { useToast } from '../components/Toast';
import { GARMENT_CATEGORIES, GARMENTS, LOGO_PLACEMENTS } from '../data/garments';
import { fetchNextDesignRequestCode, getNextDesignRequestCode, saveDesignRequest } from '../data/designRequestsStore';
import { fetchCsExecutives, fetchDepartmentPocs, fetchDistributors, fetchProjectTypes } from '../data/designRequestOptions';
import './CreateDesignRequest.css';

function formatRequestedOn(date) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

function fileExt(name) {
  return (name.split('.').pop() || '').toLowerCase();
}

function isValidUrl(value) {
  try {
    const url = new URL(value.startsWith('http://') || value.startsWith('https://') ? value : `https://${value}`);
    return Boolean(url.hostname && url.hostname.includes('.'));
  } catch {
    return false;
  }
}

export default function CreateDesignRequest({ onBack, onSaved }) {
  const { user } = useAuth();
  const { toast, showToast, hideToast } = useToast(3000);
  const requestedBy = useMemo(() => {
    const savedName = user?.name || user?.fullName;
    if (savedName) return savedName;
    const email = user?.email || '';
    if (!email) return 'User';
    const name = email.split('@')[0] || 'User';
    return name.charAt(0).toUpperCase() + name.slice(1);
  }, [user]);

  const [form, setForm] = useState({
    requestedBy,
    requestedOn: formatRequestedOn(new Date()),
    distributorName: '',
    contactDepartmentPoc: '',
    assignedCsExecutive: '',
    designRequestCode: getNextDesignRequestCode(),
    brandName: '',
    officialWebsiteLink: '',
    industry: '',
    tagline: '',
    productsServicesOffered: '',
    estimatedOrderQuantity: '',
    additionalInfo: '',
    projectTypes: '',
    garmentStylePlacement: '',
    garmentStyleId: '',
    garmentStyle: '',
    garmentImage: '',
    logoPlacements: [],
    noLogoPlacement: false,
    referenceDesignSelection: '',
    colorPreferences: '',
  });

  const [errors, setErrors] = useState({});
  const [logoFile, setLogoFile] = useState(null);
  const [altLogoFiles, setAltLogoFiles] = useState([]);
  const [brandGuidelinesFile, setBrandGuidelinesFile] = useState(null);
  const [productImageFiles, setProductImageFiles] = useState([]);
  const [referenceDesignFile, setReferenceDesignFile] = useState(null);

  const [logoKey, setLogoKey] = useState(0);
  const [altLogoKey, setAltLogoKey] = useState(0);
  const [brandGuidelinesKey, setBrandGuidelinesKey] = useState(0);
  const [productImagesKey, setProductImagesKey] = useState(0);
  const [referenceDesignKey, setReferenceDesignKey] = useState(0);

  const [showGarmentModal, setShowGarmentModal] = useState(false);
  const [garmentPickerStep, setGarmentPickerStep] = useState(1);
  const [garmentCategory, setGarmentCategory] = useState(GARMENT_CATEGORIES[0].id);
  const [draftGarmentId, setDraftGarmentId] = useState('');
  const [draftLogoPlacements, setDraftLogoPlacements] = useState([]);
  const [draftNoLogoPlacement, setDraftNoLogoPlacement] = useState(false);
  const [showReferenceModal, setShowReferenceModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [requestCodeLoading, setRequestCodeLoading] = useState(true);
  const [initialLoadError, setInitialLoadError] = useState('');
  const [distributorOptions, setDistributorOptions] = useState([]);
  const [csExecutiveOptions, setCsExecutiveOptions] = useState([]);
  const [projectTypeOptions, setProjectTypeOptions] = useState([]);
  const [pocResult, setPocResult] = useState({ distributorId: '', options: [] });

  const selectedDistributor = distributorOptions.find((distributor) => distributor.id === form.distributorName);
  const pocLoading = Boolean(form.distributorName) && pocResult.distributorId !== form.distributorName;
  const pocOptions = pocLoading ? [] : pocResult.options;
  const selectedGarment = GARMENTS.find((garment) => garment.id === form.garmentStyleId);
  const draftGarment = GARMENTS.find((garment) => garment.id === draftGarmentId);
  const visibleGarments = GARMENTS.filter((garment) => garment.category === garmentCategory);

  useEffect(() => {
    if (!showGarmentModal) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setShowGarmentModal(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [showGarmentModal]);

  useEffect(() => {
    let active = true;
    Promise.all([fetchDistributors(), fetchCsExecutives(), fetchProjectTypes()])
      .then(([distributors, executives, projectTypes]) => {
        if (!active) return;
        setDistributorOptions(distributors);
        setCsExecutiveOptions(executives);
        setProjectTypeOptions(projectTypes);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!form.distributorName) return undefined;
    let active = true;
    fetchDepartmentPocs(form.distributorName).then((options) => {
      if (active) setPocResult({ distributorId: form.distributorName, options });
    });
    return () => { active = false; };
  }, [form.distributorName]);

  useEffect(() => {
    let active = true;
    fetchNextDesignRequestCode()
      .then((code) => {
        if (active) {
          setForm((prev) => ({ ...prev, designRequestCode: code }));
        }
      })
      .catch((error) => {
        console.error('Unable to load the next design request ID.', error);
        if (active) {
          setForm((prev) => ({ ...prev, designRequestCode: getNextDesignRequestCode() }));
          setInitialLoadError("Couldn't load the next ID. Using the local sequence.");
        }
      })
      .finally(() => {
        if (active) setRequestCodeLoading(false);
      });
    return () => { active = false; };
  }, []);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleDistributorChange = (value) => {
    setForm((prev) => ({ ...prev, distributorName: value, contactDepartmentPoc: '' }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.distributorName;
      delete next.contactDepartmentPoc;
      return next;
    });
  };

  const openGarmentPicker = () => {
    const existing = GARMENTS.find((garment) => garment.id === form.garmentStyleId);
    setGarmentCategory(existing?.category || GARMENT_CATEGORIES[0].id);
    setDraftGarmentId(existing?.id || '');
    setDraftLogoPlacements(Array.isArray(form.logoPlacements) ? form.logoPlacements : []);
    setDraftNoLogoPlacement(Boolean(form.noLogoPlacement));
    setGarmentPickerStep(existing ? 2 : 1);
    setShowGarmentModal(true);
  };

  const saveGarmentSelection = (close = false) => {
    if (!draftGarment) return;
    const placements = draftNoLogoPlacement ? [] : draftLogoPlacements;
    const placementSummary = draftNoLogoPlacement
      ? 'No Logo Placement'
      : placements.map((id) => LOGO_PLACEMENTS.find((placement) => placement.id === id)?.name).filter(Boolean).join(', ');
    const summary = `${draftGarment.name} \u2013 ${placementSummary}`;
    setForm((previous) => ({
      ...previous,
      garmentStyleId: draftGarment.id,
      garmentStyle: draftGarment.name,
      garmentImage: draftGarment.image,
      logoPlacements: placements,
      noLogoPlacement: draftNoLogoPlacement,
      garmentStylePlacement: summary,
    }));
    setErrors((previous) => {
      if (!previous.garmentStylePlacement) return previous;
      const next = { ...previous };
      delete next.garmentStylePlacement;
      return next;
    });
    if (close) setShowGarmentModal(false);
  };

  const validateSingleFile = (file, allowed, maxMb) => {
    if (!file) return '';
    const ext = fileExt(file.name);
    if (!allowed.includes(ext)) return `Accepted file format - ${allowed.join(', ')} (max size - ${maxMb}MB)`;
    if (file.size > maxMb * 1024 * 1024) return `File size must be ${maxMb}MB or less`;
    return '';
  };

  const validateMultiFiles = (files, allowed, maxMb, maxCount) => {
    if (files.length > maxCount) return `You can upload up to ${maxCount} files`;
    for (const file of files) {
      const msg = validateSingleFile(file, allowed, maxMb);
      if (msg) return msg;
    }
    return '';
  };

  const onSingleFileChange = (file, setter, key, allowed, maxMb) => {
    setter(file || null);
    const msg = file ? validateSingleFile(file, allowed, maxMb) : '';
    setErrors((prev) => {
      const next = { ...prev };
      if (msg) next[key] = msg;
      else delete next[key];
      return next;
    });
  };

  const onMultiFileChange = (incoming, existing, setter, key, allowed, maxMb, maxCount, resetKeySetter) => {
    const merged = [...existing, ...Array.from(incoming || [])];
    const limited = merged.slice(0, Math.max(maxCount, merged.length));
    const msg = validateMultiFiles(limited, allowed, maxMb, maxCount);
    setter(limited);
    if (resetKeySetter) resetKeySetter((k) => k + 1);
    setErrors((prev) => {
      const next = { ...prev };
      if (msg) next[key] = msg;
      else delete next[key];
      return next;
    });
  };

  const removeMultiFile = (index, files, setter, key, allowed, maxMb, maxCount) => {
    const nextFiles = files.filter((_, i) => i !== index);
    setter(nextFiles);
    const msg = validateMultiFiles(nextFiles, allowed, maxMb, maxCount);
    setErrors((prev) => {
      const next = { ...prev };
      if (msg) next[key] = msg;
      else delete next[key];
      return next;
    });
  };

  const validate = () => {
    const e = {};
    if (!form.distributorName) e.distributorName = 'Required';
    if (!form.contactDepartmentPoc) e.contactDepartmentPoc = 'Required';
    if (!form.assignedCsExecutive) e.assignedCsExecutive = 'Required';
    if (!form.brandName.trim()) e.brandName = 'Required';
    if (!form.officialWebsiteLink.trim()) e.officialWebsiteLink = 'Required';
    else if (!isValidUrl(form.officialWebsiteLink.trim())) e.officialWebsiteLink = 'Enter a valid URL';

    if (!logoFile) e.logoFile = 'Required';
    else {
      const msg = validateSingleFile(logoFile, ['svg', 'ai', 'eps', 'tiff', 'pdf'], 20);
      if (msg) e.logoFile = msg;
    }

    const altMsg = validateMultiFiles(altLogoFiles, ['svg', 'ai', 'eps', 'tiff', 'pdf'], 20, 5);
    if (altMsg) e.altLogoFiles = altMsg;

    const brandMsg = brandGuidelinesFile ? validateSingleFile(brandGuidelinesFile, ['png', 'jpeg', 'jpg', 'ai', 'svg', 'eps', 'tiff', 'docx', 'pdf'], 20) : '';
    if (brandMsg) e.brandGuidelinesFile = brandMsg;

    const prodMsg = validateMultiFiles(productImageFiles, ['jpeg', 'jpg', 'pdf'], 20, 5);
    if (productImageFiles.length === 0) e.productImageFiles = 'Required';
    else if (prodMsg) e.productImageFiles = prodMsg;

    const refMsg = referenceDesignFile ? validateSingleFile(referenceDesignFile, ['png', 'jpeg', 'jpg', 'docx', 'pdf', 'svg', 'ai'], 20) : '';
    if (!referenceDesignFile && !form.referenceDesignSelection) e.referenceDesignFile = 'Required';
    else if (refMsg) e.referenceDesignFile = refMsg;

    if (!form.garmentStyleId || (!form.noLogoPlacement && form.logoPlacements.length === 0)) {
      e.garmentStylePlacement = 'Required';
    }
    if (!form.colorPreferences.trim()) e.colorPreferences = 'Required';

    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const first = Object.keys(nextErrors)[0];
      const el = document.querySelector(`[data-error-key="${first}"]`);
      if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setSubmitting(true);
    try {
      const saved = await saveDesignRequest({
        designRequestId: form.designRequestCode,
        contactId: '',
        brandName: form.brandName.trim(),
        distributorName: selectedDistributor?.name || form.distributorName,
        distributorId: selectedDistributor?.id || '',
        distributorEmail: selectedDistributor?.email || '',
        requestedBy: form.requestedBy || requestedBy,
        assignedTo: csExecutiveOptions.find((option) => option.value === form.assignedCsExecutive)?.name || form.assignedCsExecutive,
        assignedCsExecutiveEmail: form.assignedCsExecutive,
        primaryContact: form.contactDepartmentPoc,
        status: 'New',
        createdAt: formatRequestedOn(new Date()),
        requestedOn: form.requestedOn,
        contactDepartmentPoc: form.contactDepartmentPoc,
        officialWebsiteLink: form.officialWebsiteLink.trim(),
        industry: form.industry.trim(),
        tagline: form.tagline.trim(),
        productsServicesOffered: form.productsServicesOffered.trim(),
        estimatedOrderQuantity: form.estimatedOrderQuantity.trim(),
        additionalInfo: form.additionalInfo.trim(),
        projectTypes: form.projectTypes,
        garmentStylePlacement: form.garmentStylePlacement,
        garmentStyleId: form.garmentStyleId,
        garmentStyle: form.garmentStyle,
        garmentImage: form.garmentImage,
        logoPlacements: form.logoPlacements,
        noLogoPlacement: form.noLogoPlacement,
        referenceDesignSelection: form.referenceDesignSelection,
        colorPreferences: form.colorPreferences.trim(),
        logoFileName: logoFile?.name || '',
        altLogoFileNames: altLogoFiles.map((f) => f.name),
        brandGuidelinesFileName: brandGuidelinesFile?.name || '',
        productImageFileNames: productImageFiles.map((f) => f.name),
        referenceDesignFileName: referenceDesignFile?.name || '',
      }, {
        logoFile,
        altLogoFiles,
        brandGuidelinesFile,
        productImageFiles,
        referenceDesignFile,
      });
      setSubmitted(true);
      showToast({ type: 'success', message: 'Design request created' });
      window.setTimeout(() => onSaved?.(saved), 1200);
    } catch (error) {
      setSubmitted(false);
      console.error('Unable to create design request.', error);
      showToast({ type: 'error', message: "Couldn't create design request." });
    } finally {
      setSubmitting(false);
    }
  };

  const err = (key) => (errors[key] ? <span className="cdr-error" data-error-key={key}>{errors[key]}</span> : null);
  const inputClass = (key, extra = '') => `cdr-input${errors[key] ? ' cdr-input--error' : ''}${extra ? ` ${extra}` : ''}`;

  return (
    <div className="cdr-page">
      {initialLoadError && <p className="cdr-api-error" role="status">{initialLoadError}</p>}
      <section className="cdr-header-card">
        <nav className="cdr-breadcrumb" aria-label="Breadcrumb">
          <button type="button" className="cdr-breadcrumb__link" onClick={onBack}>Design Request</button>
          <span className="cdr-breadcrumb__sep" aria-hidden="true">&gt;</span>
          <span className="cdr-breadcrumb__current">New Design Request</span>
        </nav>
        <div className="cdr-tabs" aria-label="Design request form sections">
          <span className="cdr-tab cdr-tab--active">Basic Info</span>
        </div>
      </section>

      <form className="cdr-form-card" onSubmit={handleSubmit} noValidate>
        <div className="cdr-section">
          <h2 className="cdr-section__title">Distributor information</h2>
          <div className="cdr-grid">
            <div className="cdr-field">
              <label className="cdr-label" htmlFor="requestedBy">Requested by</label>
              <input id="requestedBy" className="cdr-input cdr-input--readonly" value={form.requestedBy || requestedBy} readOnly disabled />
            </div>
            <div className="cdr-field">
              <label className="cdr-label" htmlFor="requestedOn">Requested On</label>
              <div className="cdr-input-icon-wrap">
                <input id="requestedOn" className="cdr-input cdr-input--readonly cdr-input--with-icon" value={form.requestedOn} readOnly disabled />
                <span className="cdr-input-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
                </span>
              </div>
            </div>
            <div className="cdr-field" data-error-key={errors.distributorName ? 'distributorName' : undefined}>
              <label className="cdr-label" htmlFor="distributorName">Distributor Name<span className="cdr-required">*</span></label>
              <Dropdown
                id="distributorName"
                label="Distributor Name"
                options={distributorOptions}
                value={form.distributorName}
                placeholder="Select Distributor"
                emptyMessage="No options"
                onChange={handleDistributorChange}
                className={`cdr-dropdown${errors.distributorName ? ' cdr-dropdown--error' : ''}`}
                menuClassName="cdr-dropdown-menu"
                searchable
                searchPlaceholder="Search..."
                showRadio
                checkInRadio
                flipChevron
                menuMaxHeight={320}
              />
              {err('distributorName')}
            </div>

            <div className="cdr-field" data-error-key={errors.contactDepartmentPoc ? 'contactDepartmentPoc' : undefined}>
              <label className="cdr-label" htmlFor="contactDepartmentPoc">Contact Department POC<span className="cdr-required">*</span></label>
              <div className="cdr-select-wrap">
                <select id="contactDepartmentPoc" className={inputClass('contactDepartmentPoc', 'cdr-select')} value={form.contactDepartmentPoc} onChange={(e) => setField('contactDepartmentPoc', e.target.value)} disabled={!form.distributorName || pocLoading}>
                  <option value="">{!form.distributorName ? 'Select Distributor first' : pocLoading ? 'Loading...' : pocOptions.length ? 'Select Department POC' : 'No options'}</option>
                  {pocOptions.map((poc) => <option key={poc.value} value={poc.value}>{poc.label}</option>)}
                </select>
                {form.distributorName && !pocLoading && <span className="cdr-select-chevron" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg></span>}
              </div>
              {err('contactDepartmentPoc')}
            </div>
            <div className="cdr-field" data-error-key={errors.assignedCsExecutive ? 'assignedCsExecutive' : undefined}>
              <label className="cdr-label" htmlFor="assignedCsExecutive">Assigned CS Executive<span className="cdr-required">*</span></label>
              <Dropdown
                id="assignedCsExecutive"
                label="Assigned CS Executive"
                options={csExecutiveOptions}
                value={form.assignedCsExecutive}
                placeholder="Select CS Executive"
                emptyMessage="No options"
                onChange={(value) => setField('assignedCsExecutive', value)}
                className={`cdr-dropdown${errors.assignedCsExecutive ? ' cdr-dropdown--error' : ''}`}
                menuClassName="cdr-dropdown-menu"
                searchable
                searchPlaceholder="Search..."
                showRadio
                checkInRadio
                flipChevron
                menuMaxHeight={320}
              />
              {err('assignedCsExecutive')}
            </div>
            <div className="cdr-field" />
          </div>
        </div>
        <div className="cdr-section">
          <h2 className="cdr-section__title">Client&apos;s brand information</h2>
          <div className="cdr-grid">
            <div className="cdr-field">
              <label className="cdr-label" htmlFor="designRequestCode">Design Request Code</label>
              <input id="designRequestCode" className="cdr-input cdr-input--readonly" value={form.designRequestCode} readOnly disabled />
            </div>
            <div className="cdr-field" data-error-key={errors.brandName ? 'brandName' : undefined}>
              <label className="cdr-label" htmlFor="brandName">Brand Name<span className="cdr-required">*</span></label>
              <input id="brandName" className={inputClass('brandName')} placeholder="Enter your Brand Name" value={form.brandName} onChange={(e) => setField('brandName', e.target.value)} />
              {err('brandName')}
            </div>
            <div className="cdr-field" data-error-key={errors.officialWebsiteLink ? 'officialWebsiteLink' : undefined}>
              <label className="cdr-label" htmlFor="officialWebsiteLink">Official Website Link<span className="cdr-required">*</span></label>
              <input id="officialWebsiteLink" className={inputClass('officialWebsiteLink')} placeholder="Enter website URL (e.g., www.brand.com)" value={form.officialWebsiteLink} onChange={(e) => setField('officialWebsiteLink', e.target.value)} />
              {err('officialWebsiteLink')}
            </div>

            <div className="cdr-field">
              <label className="cdr-label" htmlFor="industry">Industry</label>
              <input id="industry" className="cdr-input" placeholder="Enter industry type (e.g., Apparel, Food, Tech)" value={form.industry} onChange={(e) => setField('industry', e.target.value)} />
            </div>
            <div className="cdr-field">
              <label className="cdr-label" htmlFor="tagline">Tagline / Slogan</label>
              <input id="tagline" className="cdr-input" placeholder="Enter tagline" value={form.tagline} onChange={(e) => setField('tagline', e.target.value)} />
            </div>
            <div className="cdr-field">
              <label className="cdr-label" htmlFor="productsServicesOffered">Products / Services Offered</label>
              <input id="productsServicesOffered" className="cdr-input" placeholder="Enter list of products/services" value={form.productsServicesOffered} onChange={(e) => setField('productsServicesOffered', e.target.value)} />
            </div>

            <div className="cdr-field">
              <label className="cdr-label" htmlFor="estimatedOrderQuantity">Estimated Order Quantity</label>
              <input id="estimatedOrderQuantity" className="cdr-input" placeholder="Enter the Estimated Order Quantity" value={form.estimatedOrderQuantity} onChange={(e) => setField('estimatedOrderQuantity', e.target.value.replace(/[^0-9]/g, ''))} inputMode="numeric" />
            </div>
            <div className="cdr-field cdr-field--span2">
              <label className="cdr-label" htmlFor="additionalInfo">Additional information about this project</label>
              <textarea id="additionalInfo" className="cdr-textarea" rows={4} placeholder="Enter Additional Information about this project (e.g., for staff uniforms, events, promotions, or giveaways)." value={form.additionalInfo} onChange={(e) => setField('additionalInfo', e.target.value)} />
            </div>

            <div className="cdr-field cdr-field--span2">
              <label className="cdr-label" htmlFor="projectTypes">What Project(s) Are You Working On?</label>
              <Dropdown
                id="projectTypes"
                label="What Project(s) Are You Working On?"
                options={projectTypeOptions}
                value={form.projectTypes}
                placeholder="Select the type of projects"
                emptyMessage="No options"
                onChange={(value) => setField('projectTypes', value)}
                className="cdr-dropdown"
                menuClassName="cdr-dropdown-menu"
                searchable
                searchPlaceholder="Search..."
                showRadio
                checkInRadio
                flipChevron
                menuMaxHeight={320}
              />
            </div>
          </div>
        </div>

        <div className="cdr-section">
          <h2 className="cdr-section__title">Logo &amp; Visual Assets</h2>
          <div className="cdr-grid">
            <div className="cdr-field" data-error-key={errors.logoFile ? 'logoFile' : undefined}>
              <label className="cdr-label">Upload Logo<span className="cdr-required">*</span></label>
              <div className={`cdr-file-box${errors.logoFile ? ' cdr-file-box--error' : ''}`}>
                <span className="cdr-file-box__icon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></span>
                <span className={`cdr-file-box__text${logoFile ? ' cdr-file-box__text--value' : ''}`}>{logoFile ? logoFile.name : 'Upload logo file (SVG, AI, EPS, TIFF, PDF)'}</span>
                <input key={logoKey} type="file" className="cdr-file-box__input" accept=".svg,.ai,.eps,.tiff,.pdf" aria-label="Upload Logo" onChange={(e) => { onSingleFileChange(e.target.files?.[0] || null, setLogoFile, 'logoFile', ['svg','ai','eps','tiff','pdf'], 20); }} />
                <span className="cdr-file-box__icon cdr-file-box__icon--right" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg></span>
              </div>
              {logoFile && <div className="cdr-file-meta"><span className="cdr-file-meta__name">{logoFile.name}</span><button type="button" className="cdr-file-remove" aria-label="Remove logo file" onClick={() => { setLogoFile(null); setLogoKey((k) => k + 1); setErrors((p) => { const n = { ...p }; delete n.logoFile; return n; }); }}>×</button></div>}
              <p className="cdr-help">Accepted file format - svg, ai, eps, tiff, pdf (max size - 20MB)</p>
              {err('logoFile')}
            </div>

            <div className="cdr-field" data-error-key={errors.altLogoFiles ? 'altLogoFiles' : undefined}>
              <label className="cdr-label">Upload Alternate Logos / Variations</label>
              <div className={`cdr-file-box${errors.altLogoFiles ? ' cdr-file-box--error' : ''}`}>
                <span className="cdr-file-box__icon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></span>
                <span className="cdr-file-box__text">Upload logo file (SVG, AI, EPS, TIFF, PDF)</span>
                <input key={altLogoKey} type="file" multiple className="cdr-file-box__input" accept=".svg,.ai,.eps,.tiff,.pdf" aria-label="Upload Alternate Logos / Variations" onChange={(e) => onMultiFileChange(e.target.files, altLogoFiles, setAltLogoFiles, 'altLogoFiles', ['svg','ai','eps','tiff','pdf'], 20, 5, setAltLogoKey)} />
                <span className="cdr-file-box__icon cdr-file-box__icon--right" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg></span>
              </div>
              {altLogoFiles.length > 0 && <div className="cdr-file-list">{altLogoFiles.map((f, i) => <div className="cdr-file-meta" key={`${f.name}-${i}`}><span className="cdr-file-meta__name">{f.name}</span><button type="button" className="cdr-file-remove" aria-label={`Remove ${f.name}`} onClick={() => removeMultiFile(i, altLogoFiles, setAltLogoFiles, 'altLogoFiles', ['svg','ai','eps','tiff','pdf'], 20, 5)}>×</button></div>)}</div>}
              <p className="cdr-help">Upload upto 5 Accepted file format - svg, ai, eps, tiff, pdf (max size - 20MB)</p>
              {err('altLogoFiles')}
            </div>

            <div className="cdr-field" data-error-key={errors.brandGuidelinesFile ? 'brandGuidelinesFile' : undefined}>
              <label className="cdr-label">Upload Brand Guidelines</label>
              <div className={`cdr-file-box${errors.brandGuidelinesFile ? ' cdr-file-box--error' : ''}`}>
                <span className="cdr-file-box__icon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></span>
                <span className={`cdr-file-box__text${brandGuidelinesFile ? ' cdr-file-box__text--value' : ''}`}>{brandGuidelinesFile ? brandGuidelinesFile.name : 'Upload brand guidelines file (PNG, JPEG, JPG, AI, SVG, EPS, TIFF, DOCX, PDF)'}</span>
                <input key={brandGuidelinesKey} type="file" className="cdr-file-box__input" accept=".png,.jpeg,.jpg,.ai,.svg,.eps,.tiff,.docx,.pdf" aria-label="Upload Brand Guidelines" onChange={(e) => onSingleFileChange(e.target.files?.[0] || null, setBrandGuidelinesFile, 'brandGuidelinesFile', ['png','jpeg','jpg','ai','svg','eps','tiff','docx','pdf'], 20)} />
                <span className="cdr-file-box__icon cdr-file-box__icon--right" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg></span>
              </div>
              {brandGuidelinesFile && <div className="cdr-file-meta"><span className="cdr-file-meta__name">{brandGuidelinesFile.name}</span><button type="button" className="cdr-file-remove" aria-label="Remove brand guidelines file" onClick={() => { setBrandGuidelinesFile(null); setBrandGuidelinesKey((k) => k + 1); setErrors((p) => { const n = { ...p }; delete n.brandGuidelinesFile; return n; }); }}>×</button></div>}
              <p className="cdr-help">Accepted file format - png, jpeg, jpg, ai, svg, eps, tiff, docx, pdf (max size - 20MB)</p>
              {err('brandGuidelinesFile')}
            </div>

            <div className="cdr-field" data-error-key={errors.productImageFiles ? 'productImageFiles' : undefined}>
              <label className="cdr-label">Upload Product Images<span className="cdr-required">*</span></label>
              <div className={`cdr-file-box${errors.productImageFiles ? ' cdr-file-box--error' : ''}`}>
                <span className="cdr-file-box__icon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></span>
                <span className="cdr-file-box__text">Upload product images (JPEG, JPG, PDF)</span>
                <input key={productImagesKey} type="file" multiple className="cdr-file-box__input" accept=".jpeg,.jpg,.pdf" aria-label="Upload Product Images" onChange={(e) => onMultiFileChange(e.target.files, productImageFiles, setProductImageFiles, 'productImageFiles', ['jpeg','jpg','pdf'], 20, 5, setProductImagesKey)} />
                <span className="cdr-file-box__icon cdr-file-box__icon--right" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg></span>
              </div>
              {productImageFiles.length > 0 && <div className="cdr-file-list">{productImageFiles.map((f, i) => <div className="cdr-file-meta" key={`${f.name}-${i}`}><span className="cdr-file-meta__name">{f.name}</span><button type="button" className="cdr-file-remove" aria-label={`Remove ${f.name}`} onClick={() => removeMultiFile(i, productImageFiles, setProductImageFiles, 'productImageFiles', ['jpeg','jpg','pdf'], 20, 5)}>×</button></div>)}</div>}
              <p className="cdr-help">Upload upto 5 Accepted file format - jpeg, pdf (max size - 20MB)</p>
              {err('productImageFiles')}
            </div>
            <div className="cdr-field" />
          </div>
        </div>
        <div className="cdr-section">
          <h2 className="cdr-section__title">Design Preferences</h2>
          <div className="cdr-grid">
            <div className="cdr-field" data-error-key={errors.garmentStylePlacement ? 'garmentStylePlacement' : undefined}>
              <label className="cdr-label">Select Garment Style and Logo Placement<span className="cdr-required">*</span></label>
              <button type="button" className={`cdr-picker-btn cdr-picker-btn--primary${errors.garmentStylePlacement ? ' cdr-picker-btn--error' : ''}`} onClick={openGarmentPicker}>
                {selectedGarment && <img className="cdr-garment-selection__thumb" src={selectedGarment.image} alt="" />}
                <span className="cdr-picker-btn__text">{form.garmentStylePlacement || 'Select Garment Style and Logo Placement'}</span>
                <span className="cdr-picker-btn__chevron" aria-hidden="true">&gt;</span>
              </button>
              {err('garmentStylePlacement')}
            </div>

            <div className="cdr-field">
              <label className="cdr-label">Choose Reference Design</label>
              <button type="button" className="cdr-picker-btn cdr-picker-btn--secondary" onClick={() => setShowReferenceModal(true)}>
                <span className="cdr-picker-btn__text">{form.referenceDesignSelection || 'Choose Reference Design'}</span>
                <span className="cdr-picker-btn__chevron" aria-hidden="true">&gt;</span>
              </button>
            </div>

            <div className="cdr-field" data-error-key={errors.referenceDesignFile ? 'referenceDesignFile' : undefined}>
              <label className="cdr-label">Reference Design<span className="cdr-required">*</span></label>
              <div className={`cdr-file-box${errors.referenceDesignFile ? ' cdr-file-box--error' : ''}`}>
                <span className="cdr-file-box__icon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></span>
                <span className={`cdr-file-box__text${referenceDesignFile ? ' cdr-file-box__text--value' : ''}`}>{referenceDesignFile ? referenceDesignFile.name : 'Choose reference design file (PNG, JPEG, JPG, DOCX, PDF, SVG, AI)'}</span>
                <input key={referenceDesignKey} type="file" className="cdr-file-box__input" accept=".png,.jpeg,.jpg,.docx,.pdf,.svg,.ai" aria-label="Reference Design" onChange={(e) => onSingleFileChange(e.target.files?.[0] || null, setReferenceDesignFile, 'referenceDesignFile', ['png','jpeg','jpg','docx','pdf','svg','ai'], 20)} />
                <span className="cdr-file-box__icon cdr-file-box__icon--right" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg></span>
              </div>
              {referenceDesignFile && <div className="cdr-file-meta"><span className="cdr-file-meta__name">{referenceDesignFile.name}</span><button type="button" className="cdr-file-remove" aria-label="Remove reference design file" onClick={() => { setReferenceDesignFile(null); setReferenceDesignKey((k) => k + 1); setErrors((p) => { const n = { ...p }; delete n.referenceDesignFile; return n; }); }}>×</button></div>}
              <p className="cdr-help">Accepted file format - png, jpeg, jpg, docx, pdf, svg, ai (max size - 20MB)</p>
              {err('referenceDesignFile')}
            </div>

            <div className="cdr-field cdr-field--span2" data-error-key={errors.colorPreferences ? 'colorPreferences' : undefined}>
              <label className="cdr-label" htmlFor="colorPreferences">Color Preferences<span className="cdr-required">*</span></label>
              <input id="colorPreferences" className={inputClass('colorPreferences')} placeholder="Enter preferred color palette or Pantone codes" value={form.colorPreferences} onChange={(e) => setField('colorPreferences', e.target.value)} />
              {err('colorPreferences')}
            </div>
          </div>
        </div>

        <div className="cdr-footer">
          <button type="submit" className="cdr-btn cdr-btn--primary" disabled={submitting || submitted || requestCodeLoading}>
            {requestCodeLoading ? 'Loading...' : submitting ? 'Creating...' : 'Create'}
          </button>
          <button type="button" className="cdr-btn cdr-btn--outline" onClick={onBack}>Cancel</button>
        </div>
      </form>

      {showGarmentModal && createPortal(
        <div
          className="cdr-garment-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowGarmentModal(false);
          }}
        >
          <section className="cdr-garment-modal" role="dialog" aria-modal="true" aria-labelledby="cdr-garment-title">
            <header className="cdr-garment-modal__header">
              <h2 id="cdr-garment-title">Select Garment Style and Logo Placement</h2>
              <button type="button" className="cdr-modal__close" aria-label="Close" onClick={() => setShowGarmentModal(false)}>×</button>
            </header>

            <div className="cdr-garment-modal__tabs" role="tablist" aria-label="Garment categories">
              {GARMENT_CATEGORIES.map((category) => (
                <button
                  type="button"
                  key={category.id}
                  role="tab"
                  aria-selected={garmentCategory === category.id}
                  className={`cdr-garment-tab${garmentCategory === category.id ? ' cdr-garment-tab--active' : ''}`}
                  onClick={() => {
                    if (garmentCategory === category.id) return;
                    setGarmentCategory(category.id);
                    setDraftGarmentId('');
                    setDraftLogoPlacements([]);
                    setDraftNoLogoPlacement(false);
                    setGarmentPickerStep(1);
                  }}
                >
                  {category.label}
                </button>
              ))}
            </div>

            {garmentPickerStep === 2 && draftGarment && (
              <div className="cdr-garment-breadcrumb">
                <strong>{draftGarment.name}</strong>
                <span aria-hidden="true">›</span>
                <span>Logo Placement</span>
                <span className="cdr-garment-count">{draftLogoPlacements.length} Placement{draftLogoPlacements.length === 1 ? '' : 's'} Selected</span>
              </div>
            )}

            <div className="cdr-garment-modal__body">
              {garmentPickerStep === 1 ? (
                <div className="cdr-garment-grid">
                  {visibleGarments.map((garment) => (
                    <button
                      type="button"
                      key={garment.id}
                      className={`cdr-garment-card${draftGarmentId === garment.id ? ' cdr-garment-card--selected' : ''}`}
                      aria-pressed={draftGarmentId === garment.id}
                      onClick={() => {
                        if (draftGarmentId !== garment.id) {
                          setDraftLogoPlacements([]);
                          setDraftNoLogoPlacement(false);
                        }
                        setDraftGarmentId(garment.id);
                      }}
                    >
                      <span className="cdr-garment-card__image-wrap">
                        <img src={garment.image} alt={garment.name} />
                        {draftGarmentId === garment.id && <span className="cdr-garment-card__selected-mark" aria-hidden="true">✓</span>}
                      </span>
                      <span className="cdr-garment-card__name">{garment.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <>
                  <div className={`cdr-placement-grid${draftNoLogoPlacement ? ' cdr-placement-grid--disabled' : ''}`}>
                    {LOGO_PLACEMENTS.map((placement) => (
                      <label
                        key={placement.id}
                        className={`cdr-placement-card${draftLogoPlacements.includes(placement.id) ? ' cdr-placement-card--selected' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={draftLogoPlacements.includes(placement.id)}
                          disabled={draftNoLogoPlacement}
                          onChange={() => {
                            setDraftLogoPlacements((previous) => previous.includes(placement.id)
                              ? previous.filter((id) => id !== placement.id)
                              : [...previous, placement.id]);
                          }}
                        />
                        <span className="cdr-placement-card__visual">
                          <img src={draftGarment.image} alt="" />
                          <span
                            className="cdr-placement-card__marker"
                            style={{ left: `${placement.x}%`, top: `${placement.y}%` }}
                            aria-hidden="true"
                          />
                        </span>
                        <span className="cdr-placement-card__name">{placement.name}</span>
                      </label>
                    ))}
                  </div>
                  <label className="cdr-no-logo">
                    <input
                      type="checkbox"
                      checked={draftNoLogoPlacement}
                      onChange={(event) => {
                        const checked = event.target.checked;
                        setDraftNoLogoPlacement(checked);
                        if (checked) setDraftLogoPlacements([]);
                      }}
                    />
                    <span>If you do not require any logo placement, please select &apos;No Logo Placement&apos;</span>
                  </label>
                </>
              )}
            </div>

            <footer className="cdr-garment-modal__footer">
              {garmentPickerStep === 1 ? (
                <button
                  type="button"
                  className="cdr-btn cdr-btn--primary"
                  disabled={!draftGarment}
                  onClick={() => setGarmentPickerStep(2)}
                >
                  Confirm &amp; Proceed
                </button>
              ) : (
                <>
                  <button type="button" className="cdr-btn cdr-btn--back" onClick={() => setGarmentPickerStep(1)}>Back</button>
                  <button
                    type="button"
                    className="cdr-btn cdr-btn--outline"
                    disabled={!draftNoLogoPlacement && draftLogoPlacements.length === 0}
                    onClick={() => saveGarmentSelection()}
                  >
                    Save Selection
                  </button>
                  <button
                    type="button"
                    className="cdr-btn cdr-btn--primary"
                    disabled={!draftNoLogoPlacement && draftLogoPlacements.length === 0}
                    onClick={() => saveGarmentSelection(true)}
                  >
                    Confirm &amp; Proceed
                  </button>
                </>
              )}
            </footer>
          </section>
        </div>,
        document.body,
      )}

      {showReferenceModal && (
        <div className="cdr-modal-overlay" role="dialog" aria-modal="true" aria-label="Choose Reference Design" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowReferenceModal(false); }}>
          <div className="cdr-modal">
            <div className="cdr-modal__header">
              <h2 className="cdr-modal__title">Choose Reference Design</h2>
              <button type="button" className="cdr-modal__close" aria-label="Close" onClick={() => setShowReferenceModal(false)}>×</button>
            </div>
            <div className="cdr-modal__body">
              <p className="cdr-modal__placeholder">Coming soon</p>
            </div>
            <div className="cdr-modal__footer">
              <button type="button" className="cdr-btn cdr-btn--primary" onClick={() => { if (!form.referenceDesignSelection) setField('referenceDesignSelection', 'Selected'); setShowReferenceModal(false); }}>Done</button>
            </div>
          </div>
        </div>
      )}
      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

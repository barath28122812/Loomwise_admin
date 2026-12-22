import { useEffect, useMemo, useRef, useState } from 'react';
import { getNextVendorId, saveVendor, updateVendor } from '../data/vendorsStore';
import Toast, { useToast } from '../components/Toast';
import Dropdown from '../components/Dropdown';
import CountryCodePicker from '../components/CountryCodePicker';
import { COUNTRY_CODES } from '../data/countryCodes';
import { COUNTRY_STATES, getCitiesForState, getStatesForCountry } from '../data/locationData';
import './CreateVendor.css';

const BRANCH_OPTIONS = [
  { value: 'UK', label: 'UK' },
  { value: 'EUR', label: 'EUR' },
];

const PROCUREMENT_OPTIONS = [
  ['test admin', 'ezhilarasi@ooynib.com'],
  ['Joshamee Gibbs', 'joshamee.gibbs-pro@sparkpolo.com'],
  ['Adams John', 'ragul.g@aaludra.com'],
  ['Harikrishnan RD', 'harikrishnan.r@aaludra.com'],
  ['Aaludra Support', 'support@aaludra.com'],
  ['Indrazith M', 'indrazith.m@aaludra.com'],
].map(([name, email]) => ({ value: name, label: `${name} (${email})` }));

const CS_EXECUTIVE_OPTIONS = [
  ['Sale Rep', 'salesrep@yzcalo.com'],
  ['Ajith CJ', 'ajith.cj@aaludra.com'],
  ['emailtest CS', 'csexecutive@olipii.com'],
  ['test admin', 'ezhilarasi@ooynib.com'],
  ['New CS', 'newcs@gmaill.com'],
  ['Jack Sparrow', 'jack.sparrow-cs@sparkpolo.com'],
  ['Adams John', 'ragul.g@aaludra.com'],
  ['Bharath A', 'bharath@ozsaip.com'],
  ['Harikrishnan RD', 'harikrishnan.r@aaludra.com'],
  ['Aaludra Support', 'support@aaludra.com'],
  ['Indrazith M', 'indrazith.m@aaludra.com'],
].map(([name, email]) => ({ value: name, label: `${name} (${email})` }));

const FINANCE_EXECUTIVE_OPTIONS = [
  ['Shivaji R', 'shivaji@yzcalo.com'],
  ['test admin', 'ezhilarasi@ooynib.com'],
  ['Suganya Babu', 'suganyababu1110@gmail.com'],
  ['Will Turner', 'will.turner-fi@sparkpolo.com'],
  ['Adams John', 'ragul.g@aaludra.com'],
  ['Design Lead', 'designlead@ozsaip.com'],
  ['Finance Admin', 'finance@ozsaip.com'],
  ['Harikrishnan RD', 'harikrishnan.r@aaludra.com'],
  ['Aaludra Support', 'support@aaludra.com'],
  ['Indrazith M', 'indrazith.m@aaludra.com'],
].map(([name, email]) => ({ value: name, label: `${name} (${email})` }));

const LOCATION_DATA = {
  'United States': {
    California: ['Los Angeles', 'San Francisco', 'San Diego'],
    Texas: ['Houston', 'Dallas', 'Austin'],
    'New York': ['New York City', 'Buffalo', 'Rochester'],
  },
  'United Kingdom': {
    England: ['London', 'Manchester', 'Birmingham'],
    Scotland: ['Edinburgh', 'Glasgow', 'Aberdeen'],
    Wales: ['Cardiff', 'Swansea', 'Newport'],
  },
  Canada: {
    Ontario: ['Toronto', 'Ottawa', 'Mississauga'],
    Quebec: ['Montreal', 'Quebec City', 'Laval'],
    BritishColumbia: ['Vancouver', 'Victoria', 'Surrey'],
  },
  India: {
    Maharashtra: ['Mumbai', 'Pune', 'Nagpur'],
    Karnataka: ['Bengaluru', 'Mysuru', 'Mangaluru'],
    Delhi: ['New Delhi', 'Dwarka', 'Rohini'],
  },
  Australia: {
    'New South Wales': ['Sydney', 'Newcastle', 'Wollongong'],
    Victoria: ['Melbourne', 'Geelong', 'Ballarat'],
    Queensland: ['Brisbane', 'Gold Coast', 'Cairns'],
  },
};

const COUNTRY_OPTIONS = [
  'United States',
  'India',
  ...COUNTRY_CODES.map((country) => country.name).filter((name) => name !== 'United States' && name !== 'India'),
];
const ADDRESS_COUNTRY_OPTIONS = COUNTRY_OPTIONS.map((country) => ({ value: country, label: country }));

function getVendorStates(country) {
  const states = LOCATION_DATA[country] || COUNTRY_STATES[country];
  return states ? Object.keys(states) : getStatesForCountry(country);
}

function getVendorCities(country, state) {
  const states = LOCATION_DATA[country] || COUNTRY_STATES[country];
  if (states) return states[state] || [];
  return getCitiesForState(country, state);
}

function includeCurrentOption(options, value) {
  if (!value || options.some((option) => option.value === value)) return options;
  return [{ value, label: value }, ...options];
}

function todayDDMMYYYY() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
}

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const initialForm = (vendor = null) => {
  const defaults = {
  onboardingDate: todayDDMMYYYY(),
  vendorId: getNextVendorId(),
  associatedBranch: '',
  procurementContact: '',
  csExecutive: '',
  financeExecutive: '',
  legalBusinessName: '',
  businessRegistrationNumber: '',
  primaryContactEmail: '',
  primaryContactFirstName: '',
  primaryContactLastName: '',
  primaryContactPhoneCountryIso2: 'us',
  primaryContactPhoneCode: '+1',
  primaryContactPhoneNumber: '',
  billingCountry: '',
  billingState: '',
  billingCity: '',
  billingAddressLine1: '',
  billingAddressLine2: '',
  billingZipcode: '',
  manufacturingSameAsBilling: false,
  manufacturingCountry: '',
  manufacturingState: '',
  manufacturingCity: '',
  manufacturingAddressLine1: '',
  manufacturingAddressLine2: '',
  manufacturingZipcode: '',
  users: [{ firstName: '', lastName: '', email: '' }],
  hasThirdPartyAudit: 'No',
  };
  if (!vendor) return defaults;
  return {
    ...defaults,
    ...vendor,
    legalBusinessName: vendor.legalBusinessName || vendor.legalName || '',
    primaryContactEmail: vendor.primaryContactEmail || vendor.email || '',
    primaryContactPhoneCountryIso2: vendor.primaryContactPhoneCountryIso2
      || COUNTRY_CODES.find((country) => country.dialCode === vendor.primaryContactPhoneCode)?.iso2
      || 'us',
    primaryContactPhoneNumber: vendor.primaryContactPhoneNumber || '',
    onboardingDate: vendor.onboardingDate || defaults.onboardingDate,
    vendorId: vendor.vendorId || defaults.vendorId,
  };
};

export default function CreateVendor({ onBack, onCancel, onSaved, publicOnboarding = false, mode = 'create', vendor = null }) {
  const [form, setForm] = useState(() => initialForm(vendor));
  const [activeTab, setActiveTab] = useState('Basic Info');
  const [errors, setErrors] = useState({});
  const [thirdPartyFile, setThirdPartyFile] = useState(null);
  const [selfAuditFile, setSelfAuditFile] = useState(null);
  const [thirdPartyFileKey, setThirdPartyFileKey] = useState(0);
  const [selfAuditFileKey, setSelfAuditFileKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const thirdPartyInputRef = useRef(null);
  const selfAuditInputRef = useRef(null);
  const { toast, showToast, hideToast } = useToast();
  const isReadOnly = mode === 'view';
  const isEditing = mode === 'edit';

  useEffect(() => {
    const stored = sessionStorage.getItem('loomwise-vendor-toast');
    if (!stored) return;
    sessionStorage.removeItem('loomwise-vendor-toast');
    try {
      showToast(JSON.parse(stored));
    } catch {
      showToast({ type: 'success', message: stored });
    }
  }, [showToast]);

  const billingStates = useMemo(() => {
    return getVendorStates(form.billingCountry);
  }, [form.billingCountry]);

  const billingCities = useMemo(() => {
    return getVendorCities(form.billingCountry, form.billingState);
  }, [form.billingCountry, form.billingState]);

  const mfgStates = useMemo(() => {
    return getVendorStates(form.manufacturingCountry);
  }, [form.manufacturingCountry]);

  const mfgCities = useMemo(() => {
    return getVendorCities(form.manufacturingCountry, form.manufacturingState);
  }, [form.manufacturingCountry, form.manufacturingState]);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleBranchChange = (value) => {
    setForm((prev) => ({
      ...prev,
      associatedBranch: value,
      procurementContact: '',
      csExecutive: '',
      financeExecutive: '',
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.associatedBranch;
      delete next.procurementContact;
      delete next.csExecutive;
      delete next.financeExecutive;
      return next;
    });
  };

  const handleBillingCountryChange = (value) => {
    setForm((prev) => {
      const next = { ...prev, billingCountry: value, billingState: '', billingCity: '' };
      if (prev.manufacturingSameAsBilling) {
        next.manufacturingCountry = value;
        next.manufacturingState = '';
        next.manufacturingCity = '';
      }
      return next;
    });
    clearBillingErrors(['billingCountry', 'billingState', 'billingCity']);
  };

  const handleBillingStateChange = (value) => {
    setForm((prev) => {
      const next = { ...prev, billingState: value, billingCity: '' };
      if (prev.manufacturingSameAsBilling) {
        next.manufacturingState = value;
        next.manufacturingCity = '';
      }
      return next;
    });
    clearBillingErrors(['billingState', 'billingCity']);
  };

  const handleBillingCityChange = (value) => {
    setForm((prev) => {
      const next = { ...prev, billingCity: value };
      if (prev.manufacturingSameAsBilling) next.manufacturingCity = value;
      return next;
    });
    clearBillingErrors(['billingCity']);
  };

  const handleBillingFieldChange = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (prev.manufacturingSameAsBilling) {
        const map = {
          billingAddressLine1: 'manufacturingAddressLine1',
          billingAddressLine2: 'manufacturingAddressLine2',
          billingZipcode: 'manufacturingZipcode',
        };
        if (map[key]) next[map[key]] = value;
      }
      return next;
    });
    clearBillingErrors([key]);
  };

  const clearBillingErrors = (keys) => {
    setErrors((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const k of keys) {
        if (next[k]) { delete next[k]; changed = true; }
        const mfgKey = k.replace('billing', 'manufacturing');
        if (mfgKey !== k && next[mfgKey]) { delete next[mfgKey]; changed = true; }
      }
      return changed ? next : prev;
    });
  };

  const handleManufacturingSameAsBilling = (checked) => {
    setForm((prev) => {
      if (checked) {
        return {
          ...prev,
          manufacturingSameAsBilling: true,
          manufacturingCountry: prev.billingCountry,
          manufacturingState: prev.billingState,
          manufacturingCity: prev.billingCity,
          manufacturingAddressLine1: prev.billingAddressLine1,
          manufacturingAddressLine2: prev.billingAddressLine2,
          manufacturingZipcode: prev.billingZipcode,
        };
      }
      return { ...prev, manufacturingSameAsBilling: false };
    });
    if (checked) {
      setErrors((prev) => {
        const next = { ...prev };
        for (const k of ['manufacturingCountry', 'manufacturingState', 'manufacturingCity', 'manufacturingAddressLine1', 'manufacturingZipcode']) {
          delete next[k];
        }
        return next;
      });
    }
  };

  const handleMfgCountryChange = (value) => {
    setForm((prev) => ({ ...prev, manufacturingCountry: value, manufacturingState: '', manufacturingCity: '' }));
    setErrors((prev) => { const n = { ...prev }; delete n.manufacturingCountry; delete n.manufacturingState; delete n.manufacturingCity; return n; });
  };
  const handleMfgStateChange = (value) => {
    setForm((prev) => ({ ...prev, manufacturingState: value, manufacturingCity: '' }));
    setErrors((prev) => { const n = { ...prev }; delete n.manufacturingState; delete n.manufacturingCity; return n; });
  };
  const handleMfgCityChange = (value) => {
    setForm((prev) => ({ ...prev, manufacturingCity: value }));
    setErrors((prev) => { const n = { ...prev }; delete n.manufacturingCity; return n; });
  };

  const handleUserChange = (index, key, value) => {
    setForm((prev) => {
      const users = prev.users.map((u, i) => (i === index ? { ...u, [key]: value } : u));
      return { ...prev, users };
    });
    setErrors((prev) => {
      const errKey = `user_${index}_${key}`;
      if (!prev[errKey]) return prev;
      const next = { ...prev };
      delete next[errKey];
      return next;
    });
  };

  const addUser = () => {
    setForm((prev) => ({ ...prev, users: [...prev.users, { firstName: '', lastName: '', email: '' }] }));
  };

  const removeUser = (index) => {
    setForm((prev) => ({ ...prev, users: prev.users.filter((_, i) => i !== index) }));
    setErrors((prev) => {
      const next = {};
      for (const [k, v] of Object.entries(prev)) {
        const m = k.match(/^user_(\d+)_(firstName|lastName|email)$/);
        if (m) {
          const idx = Number(m[1]);
          if (idx === index) continue;
          const newIdx = idx > index ? idx - 1 : idx;
          next[`user_${newIdx}_${m[2]}`] = v;
        } else {
          next[k] = v;
        }
      }
      return next;
    });
  };

  const validateFile = (file, allowedExts, maxMB) => {
    if (!file) return '';
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!allowedExts.includes(ext)) return `Accepted file format - ${allowedExts.join(', ')} (max size - ${maxMB}MB)`;
    if (file.size > maxMB * 1024 * 1024) return `File size must be ${maxMB}MB or less`;
    return '';
  };

  const handleThirdPartyFile = (file) => {
    setThirdPartyFile(file || null);
    const msg = file ? validateFile(file, ['pdf', 'doc', 'docx'], 5) : '';
    setErrors((prev) => {
      const next = { ...prev };
      if (msg) next.thirdPartyFile = msg;
      else delete next.thirdPartyFile;
      return next;
    });
  };

  const handleSelfAuditFile = (file) => {
    setSelfAuditFile(file || null);
    const msg = file ? validateFile(file, ['pdf', 'doc', 'docx'], 20) : '';
    setErrors((prev) => {
      const next = { ...prev };
      if (msg) next.selfAuditFile = msg;
      else delete next.selfAuditFile;
      return next;
    });
  };

  const clearThirdPartyFile = () => {
    setThirdPartyFile(null);
    setThirdPartyFileKey((k) => k + 1);
    setErrors((prev) => { const n = { ...prev }; delete n.thirdPartyFile; return n; });
  };

  const clearSelfAuditFile = () => {
    setSelfAuditFile(null);
    setSelfAuditFileKey((k) => k + 1);
    setErrors((prev) => { const n = { ...prev }; delete n.selfAuditFile; return n; });
  };

  const validate = () => {
    const e = {};
    if (!publicOnboarding) {
      if (!form.associatedBranch) e.associatedBranch = 'Required';
      if (!form.procurementContact) e.procurementContact = 'Required';
      if (!form.csExecutive) e.csExecutive = 'Required';
      if (!form.financeExecutive) e.financeExecutive = 'Required';
    }
    if (!form.legalBusinessName.trim()) e.legalBusinessName = 'Required';
    if (!form.businessRegistrationNumber.trim()) e.businessRegistrationNumber = 'Required';
    if (!form.primaryContactEmail.trim()) e.primaryContactEmail = 'Required';
    else if (!EMAIL_RE.test(form.primaryContactEmail.trim())) e.primaryContactEmail = 'Enter a valid email';
    if (!form.primaryContactFirstName.trim()) e.primaryContactFirstName = 'Required';
    if (!form.primaryContactLastName.trim()) e.primaryContactLastName = 'Required';
    if (!form.primaryContactPhoneNumber.trim()) e.primaryContactPhoneNumber = 'Required';
    else if (!/^\d+$/.test(form.primaryContactPhoneNumber.trim())) e.primaryContactPhoneNumber = 'Enter digits only';

    if (!form.billingCountry) e.billingCountry = 'Required';
    if (!form.billingState) e.billingState = 'Required';
    if (!form.billingCity) e.billingCity = 'Required';
    if (!form.billingAddressLine1.trim()) e.billingAddressLine1 = 'Required';
    if (!form.billingZipcode.trim()) e.billingZipcode = 'Required';

    if (!form.manufacturingCountry) e.manufacturingCountry = 'Required';
    if (!form.manufacturingState) e.manufacturingState = 'Required';
    if (!form.manufacturingCity) e.manufacturingCity = 'Required';
    if (!form.manufacturingAddressLine1.trim()) e.manufacturingAddressLine1 = 'Required';
    if (!form.manufacturingZipcode.trim()) e.manufacturingZipcode = 'Required';

    form.users.forEach((u, idx) => {
      if (!u.firstName.trim()) e[`user_${idx}_firstName`] = 'Required';
      if (!u.lastName.trim()) e[`user_${idx}_lastName`] = 'Required';
      if (!u.email.trim()) e[`user_${idx}_email`] = 'Required';
      else if (!EMAIL_RE.test(u.email.trim())) e[`user_${idx}_email`] = 'Enter a valid email';
    });

    if (form.hasThirdPartyAudit === 'Yes' && !thirdPartyFile) {
      e.thirdPartyFile = 'Required';
    }
    if (thirdPartyFile) {
      const msg = validateFile(thirdPartyFile, ['pdf', 'doc', 'docx'], 5);
      if (msg) e.thirdPartyFile = msg;
    }
    if (selfAuditFile) {
      const msg = validateFile(selfAuditFile, ['pdf', 'doc', 'docx'], 20);
      if (msg) e.selfAuditFile = msg;
    }

    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const firstKey = Object.keys(nextErrors)[0];
      const el = document.querySelector(`[data-error-key="${firstKey}"]`);
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }
    setSubmitting(true);
    try {
      const vendorData = {
        vendorId: form.vendorId,
        legalName: form.legalBusinessName.trim(),
        legalBusinessName: form.legalBusinessName.trim(),
        email: form.primaryContactEmail.trim(),
        onboardingDate: form.onboardingDate,
        ...(!publicOnboarding && {
          associatedBranch: form.associatedBranch,
          procurementContact: form.procurementContact,
          csExecutive: form.csExecutive,
          financeExecutive: form.financeExecutive,
        }),
        businessRegistrationNumber: form.businessRegistrationNumber.trim(),
        primaryContactFirstName: form.primaryContactFirstName.trim(),
        primaryContactLastName: form.primaryContactLastName.trim(),
        primaryContactPhoneCountryIso2: form.primaryContactPhoneCountryIso2,
        primaryContactPhoneCode: form.primaryContactPhoneCode,
        primaryContactPhoneNumber: form.primaryContactPhoneNumber.trim(),
        billingCountry: form.billingCountry,
        billingState: form.billingState,
        billingCity: form.billingCity,
        billingAddressLine1: form.billingAddressLine1.trim(),
        billingAddressLine2: form.billingAddressLine2.trim(),
        billingZipcode: form.billingZipcode.trim(),
        manufacturingSameAsBilling: form.manufacturingSameAsBilling,
        manufacturingCountry: form.manufacturingCountry,
        manufacturingState: form.manufacturingState,
        manufacturingCity: form.manufacturingCity,
        manufacturingAddressLine1: form.manufacturingAddressLine1.trim(),
        manufacturingAddressLine2: form.manufacturingAddressLine2.trim(),
        manufacturingZipcode: form.manufacturingZipcode.trim(),
        users: form.users.map((u) => ({ firstName: u.firstName.trim(), lastName: u.lastName.trim(), email: u.email.trim() })),
        hasThirdPartyAudit: form.hasThirdPartyAudit,
        thirdPartyAuditCertificateName: thirdPartyFile ? thirdPartyFile.name : (vendor?.thirdPartyAuditCertificateName || ''),
        selfAuditFormName: selfAuditFile ? selfAuditFile.name : (vendor?.selfAuditFormName || ''),
        status: vendor?.status || 'Pending Onboard',
      };
      const saved = isEditing
        ? await updateVendor(form.vendorId, vendorData)
        : await saveVendor(vendorData);
      if (!publicOnboarding) {
        const notification = {
          type: 'success',
          message: isEditing
            ? 'Vendor changes saved successfully.'
            : 'Vendor created successfully. Confirmation email delivery is not configured.',
        };
        try {
          sessionStorage.setItem('loomwise-vendor-toast', JSON.stringify(notification));
        } catch {
          showToast(notification);
        }
        onSaved?.(saved);
      } else {
        onBack?.();
      }
    } catch (error) {
      showToast({ type: 'error', message: error?.message || 'Unable to save vendor changes.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadForm = () => {
    const content = [
      'Loomwise Vendor Self Audit Form',
      '',
      'Vendor ID: __________________________',
      'Legal Business Name: __________________________',
      'Date: __________________________',
      '',
      '1. Quality management processes in place?  [ ] Yes  [ ] No',
      '2. Compliance with applicable regulations?  [ ] Yes  [ ] No',
      '3. Health and safety procedures documented? [ ] Yes  [ ] No',
      '4. Traceability of materials maintained?    [ ] Yes  [ ] No',
      '',
      'Signature: __________________________',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Loomwise-Self-Audit-Form.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const renderError = (key) => errors[key] ? <span className="nv-error" data-error-key={key}>{errors[key]}</span> : null;

  const inputClass = (key, extra = '') => `nv-input${errors[key] ? ' nv-input--error' : ''}${extra ? ` ${extra}` : ''}`;

  return (
    <div className={`new-vendor-page${publicOnboarding ? ' new-vendor-page--public' : ''}`}>
      <section className="nv-header-card">
        {publicOnboarding ? (
          <h1 className="nv-public-title">New Vendor</h1>
        ) : (
          <>
            <div className="nv-detail-heading">
              <nav className="nv-breadcrumb" aria-label="Breadcrumb">
                <button type="button" className="nv-breadcrumb__link" onClick={onBack}>Vendors</button>
                <span className="nv-breadcrumb__sep" aria-hidden="true">&gt;</span>
                <span className="nv-breadcrumb__current">
                  {isReadOnly ? 'View Vendor' : isEditing ? 'Edit Vendor' : 'New Vendor'}
                  {(isReadOnly || isEditing) && ` (${form.vendorId})`}
                </span>
              </nav>
              {(isReadOnly || isEditing) && <span className={`nv-status nv-status--${String(vendor?.status || 'Pending Onboard').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>{vendor?.status || 'Pending Onboard'}</span>}
            </div>
            <div className="nv-tabs" role="tablist" aria-label="Vendor sections">
              {(isReadOnly || isEditing ? ['Basic Info', 'Users', 'PO Data Setup', 'Inventory', 'Documents'] : ['Basic Info']).map((tab) => (
                <button key={tab} type="button" role="tab" aria-selected={activeTab === tab} className={`nv-tab${activeTab === tab ? ' nv-tab--active' : ''}`} onClick={() => setActiveTab(tab)}>{tab}</button>
              ))}
            </div>
          </>
        )}
      </section>

      <form className="nv-form-card" onSubmit={handleSubmit} noValidate>
        <fieldset className="nv-fields" disabled={isReadOnly}>
        {!publicOnboarding && (
          <div className={`nv-section${activeTab !== 'Basic Info' && mode !== 'create' ? ' nv-section--hidden' : ''}`}>
            <h2 className="nv-section__title">Internal Tracking</h2>
          <div className="nv-grid">
            <div className="nv-field">
              <label className="nv-label" htmlFor="onboardingDate">Onboarding Date<span className="nv-required">*</span></label>
              <input id="onboardingDate" className="nv-input nv-input--readonly" value={form.onboardingDate} readOnly disabled />
            </div>
            <div className="nv-field">
              <label className="nv-label" htmlFor="vendorId">Vendor ID</label>
              <input id="vendorId" className="nv-input nv-input--readonly" value={form.vendorId} readOnly disabled />
            </div>
            <div className="nv-field" data-error-key={errors.associatedBranch ? 'associatedBranch' : undefined}>
              <label className="nv-label" htmlFor="associatedBranch">Associated Branch<span className="nv-required">*</span></label>
              <Dropdown
                id="associatedBranch"
                label="Associated Branch"
                options={includeCurrentOption(BRANCH_OPTIONS, form.associatedBranch)}
                value={form.associatedBranch}
                placeholder="Select Associated Branch"
                onChange={handleBranchChange}
                searchable
                searchPlaceholder="Search..."
                showRadio
                className={`nv-vendor-dropdown${errors.associatedBranch ? ' nv-vendor-dropdown--error' : ''}`}
                menuClassName="nv-vendor-dropdown-menu"
              />
              {renderError('associatedBranch')}
            </div>

            <div className="nv-field" data-error-key={errors.procurementContact ? 'procurementContact' : undefined}>
              <label className="nv-label" htmlFor="procurementContact">Assigned Procurement Contact<span className="nv-required">*</span></label>
              <Dropdown
                id="procurementContact"
                label="Assigned Procurement Contact"
                options={includeCurrentOption(PROCUREMENT_OPTIONS, form.procurementContact)}
                value={form.procurementContact}
                placeholder={form.associatedBranch ? 'Select Procurement Contact' : 'Select Associated Branch first'}
                onChange={(value) => setField('procurementContact', value)}
                disabled={!form.associatedBranch}
                searchable
                searchPlaceholder="Search..."
                showRadio
                className={`nv-vendor-dropdown${errors.procurementContact ? ' nv-vendor-dropdown--error' : ''}`}
                menuClassName="nv-vendor-dropdown-menu"
              />
              {renderError('procurementContact')}
            </div>
            <div className="nv-field" data-error-key={errors.csExecutive ? 'csExecutive' : undefined}>
              <label className="nv-label" htmlFor="csExecutive">Assigned CS Executive<span className="nv-required">*</span></label>
              <Dropdown
                id="csExecutive"
                label="Assigned CS Executive"
                options={includeCurrentOption(CS_EXECUTIVE_OPTIONS, form.csExecutive)}
                value={form.csExecutive}
                placeholder={form.associatedBranch ? 'Select CS Executive' : 'Select Associated Branch first'}
                onChange={(value) => setField('csExecutive', value)}
                disabled={!form.associatedBranch}
                searchable
                searchPlaceholder="Search..."
                showRadio
                className={`nv-vendor-dropdown${errors.csExecutive ? ' nv-vendor-dropdown--error' : ''}`}
                menuClassName="nv-vendor-dropdown-menu"
              />
              {renderError('csExecutive')}
            </div>
            <div className="nv-field" data-error-key={errors.financeExecutive ? 'financeExecutive' : undefined}>
              <label className="nv-label" htmlFor="financeExecutive">Assigned Finance Executive<span className="nv-required">*</span></label>
              <Dropdown
                id="financeExecutive"
                label="Assigned Finance Executive"
                options={includeCurrentOption(FINANCE_EXECUTIVE_OPTIONS, form.financeExecutive)}
                value={form.financeExecutive}
                placeholder={form.associatedBranch ? 'Select Finance Executive' : 'Select Associated Branch first'}
                onChange={(value) => setField('financeExecutive', value)}
                disabled={!form.associatedBranch}
                searchable
                searchPlaceholder="Search..."
                showRadio
                className={`nv-vendor-dropdown${errors.financeExecutive ? ' nv-vendor-dropdown--error' : ''}`}
                menuClassName="nv-vendor-dropdown-menu"
              />
              {renderError('financeExecutive')}
            </div>
          </div>
          </div>
        )}
        {/* Company Information */}
        <div className={`nv-section${activeTab !== 'Basic Info' && mode !== 'create' ? ' nv-section--hidden' : ''}`}>
          <h2 className="nv-section__title">Company Information</h2>
          <div className="nv-grid">
            <div className="nv-field" data-error-key={errors.legalBusinessName ? 'legalBusinessName' : undefined}>
              <label className="nv-label" htmlFor="legalBusinessName">Legal Business Name<span className="nv-required">*</span></label>
              <input id="legalBusinessName" className={inputClass('legalBusinessName')} placeholder="Enter Legal Business Name" value={form.legalBusinessName} onChange={(e) => setField('legalBusinessName', e.target.value)} />
              {renderError('legalBusinessName')}
            </div>
            <div className="nv-field" data-error-key={errors.businessRegistrationNumber ? 'businessRegistrationNumber' : undefined}>
              <label className="nv-label" htmlFor="businessRegistrationNumber">Business Registration Number<span className="nv-required">*</span></label>
              <input id="businessRegistrationNumber" className={inputClass('businessRegistrationNumber')} placeholder="Enter Business Registration Number" value={form.businessRegistrationNumber} onChange={(e) => setField('businessRegistrationNumber', e.target.value)} />
              {renderError('businessRegistrationNumber')}
            </div>
            <div className="nv-field" data-error-key={errors.primaryContactEmail ? 'primaryContactEmail' : undefined}>
              <label className="nv-label" htmlFor="primaryContactEmail">Primary Contact Email<span className="nv-required">*</span></label>
              <input id="primaryContactEmail" type="email" className={inputClass('primaryContactEmail')} placeholder="Enter Primary Contact Email" value={form.primaryContactEmail} onChange={(e) => setField('primaryContactEmail', e.target.value)} />
              {renderError('primaryContactEmail')}
            </div>

            <div className="nv-field" data-error-key={errors.primaryContactFirstName ? 'primaryContactFirstName' : undefined}>
              <label className="nv-label" htmlFor="primaryContactFirstName">Primary Contact First Name<span className="nv-required">*</span></label>
              <input id="primaryContactFirstName" className={inputClass('primaryContactFirstName')} placeholder="Enter Primary Contact First Name" value={form.primaryContactFirstName} onChange={(e) => setField('primaryContactFirstName', e.target.value)} />
              {renderError('primaryContactFirstName')}
            </div>
            <div className="nv-field" data-error-key={errors.primaryContactLastName ? 'primaryContactLastName' : undefined}>
              <label className="nv-label" htmlFor="primaryContactLastName">Primary Contact Last Name<span className="nv-required">*</span></label>
              <input id="primaryContactLastName" className={inputClass('primaryContactLastName')} placeholder="Enter Primary Contact Last Name" value={form.primaryContactLastName} onChange={(e) => setField('primaryContactLastName', e.target.value)} />
              {renderError('primaryContactLastName')}
            </div>
            <div className="nv-field" data-error-key={errors.primaryContactPhoneNumber ? 'primaryContactPhoneNumber' : undefined}>
              <label className="nv-label" htmlFor="primaryContactPhoneNumber">Primary Contact Phone Number<span className="nv-required">*</span></label>
              <div className={`nv-phone${errors.primaryContactPhoneNumber ? ' nv-phone--error' : ''}`}>
                <div className="nv-phone__code-wrap">
                  <CountryCodePicker
                    valueIso2={form.primaryContactPhoneCountryIso2}
                    ariaLabel="Primary Contact Phone Country Code"
                    className="nv-phone-country-trigger"
                    menuClassName="nv-phone-country-menu"
                    dialCodeOnRight
                    showParentheses
                    onChange={(country) => {
                      setField('primaryContactPhoneCountryIso2', country.iso2);
                      setField('primaryContactPhoneCode', country.dialCode);
                    }}
                  />
                </div>
                <input id="primaryContactPhoneNumber" className="nv-phone__number" placeholder="Enter phone number" value={form.primaryContactPhoneNumber} onChange={(e) => setField('primaryContactPhoneNumber', e.target.value)} />
              </div>
              {renderError('primaryContactPhoneNumber')}
            </div>
          </div>
        </div>

        {/* Billing Address */}
        <div className={`nv-section${activeTab !== 'Basic Info' && mode !== 'create' ? ' nv-section--hidden' : ''}`}>
          <h2 className="nv-section__title">Billing Address</h2>
          <div className="nv-grid">
            <div className="nv-field" data-error-key={errors.billingCountry ? 'billingCountry' : undefined}>
              <label className="nv-label" htmlFor="billingCountry">Country<span className="nv-required">*</span></label>
              <Dropdown
                id="billingCountry"
                label="Country"
                options={ADDRESS_COUNTRY_OPTIONS}
                value={form.billingCountry}
                placeholder="Select Country"
                onChange={handleBillingCountryChange}
                searchable
                searchPlaceholder="Search..."
                showRadio
                className={`nv-vendor-dropdown${errors.billingCountry ? ' nv-vendor-dropdown--error' : ''}`}
                menuClassName="nv-vendor-dropdown-menu"
              />
              {renderError('billingCountry')}
            </div>
            <div className="nv-field" data-error-key={errors.billingState ? 'billingState' : undefined}>
              <label className="nv-label" htmlFor="billingState">State<span className="nv-required">*</span></label>
              <div className="nv-select-wrap">
                <select id="billingState" className={inputClass('billingState', 'nv-select')} value={form.billingState} onChange={(e) => handleBillingStateChange(e.target.value)} disabled={!form.billingCountry}>
                  <option value="">Select State</option>
                  {billingStates.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                {form.billingCountry && <span className="nv-select-chevron" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg></span>}
              </div>
              {renderError('billingState')}
            </div>
            <div className="nv-field" data-error-key={errors.billingCity ? 'billingCity' : undefined}>
              <label className="nv-label" htmlFor="billingCity">City<span className="nv-required">*</span></label>
              <div className="nv-select-wrap">
                <select id="billingCity" className={inputClass('billingCity', 'nv-select')} value={form.billingCity} onChange={(e) => handleBillingCityChange(e.target.value)} disabled={!form.billingState}>
                  <option value="">Select City</option>
                  {billingCities.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                {form.billingState && <span className="nv-select-chevron" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg></span>}
              </div>
              {renderError('billingCity')}
            </div>

            <div className="nv-field" data-error-key={errors.billingAddressLine1 ? 'billingAddressLine1' : undefined}>
              <label className="nv-label" htmlFor="billingAddressLine1">Address Line 1<span className="nv-required">*</span></label>
              <input id="billingAddressLine1" className={inputClass('billingAddressLine1')} placeholder="Enter Address Line 1" value={form.billingAddressLine1} onChange={(e) => handleBillingFieldChange('billingAddressLine1', e.target.value)} />
              {renderError('billingAddressLine1')}
            </div>
            <div className="nv-field">
              <label className="nv-label" htmlFor="billingAddressLine2">Address Line 2</label>
              <input id="billingAddressLine2" className="nv-input" placeholder="Enter Address Line 2" value={form.billingAddressLine2} onChange={(e) => handleBillingFieldChange('billingAddressLine2', e.target.value)} />
            </div>
            <div className="nv-field" data-error-key={errors.billingZipcode ? 'billingZipcode' : undefined}>
              <label className="nv-label" htmlFor="billingZipcode">Zipcode<span className="nv-required">*</span></label>
              <input id="billingZipcode" className={inputClass('billingZipcode')} placeholder="Enter Zipcode" value={form.billingZipcode} onChange={(e) => handleBillingFieldChange('billingZipcode', e.target.value)} />
              {renderError('billingZipcode')}
            </div>
          </div>
        </div>
        {/* Manufacturing Site Address */}
        <div className={`nv-section${activeTab !== 'Basic Info' && mode !== 'create' ? ' nv-section--hidden' : ''}`}>
          <h2 className="nv-section__title">Manufacturing Site Address</h2>
          <label className="nv-checkbox-row">
            <input type="checkbox" className="nv-checkbox" checked={form.manufacturingSameAsBilling} onChange={(e) => handleManufacturingSameAsBilling(e.target.checked)} />
            <span className="nv-checkbox-label">Manufacturing Site Address as same as Billing Address</span>
          </label>
          <div className="nv-grid">
            <div className="nv-field" data-error-key={errors.manufacturingCountry ? 'manufacturingCountry' : undefined}>
              <label className="nv-label" htmlFor="manufacturingCountry">Country<span className="nv-required">*</span></label>
              <Dropdown
                id="manufacturingCountry"
                label="Country"
                options={ADDRESS_COUNTRY_OPTIONS}
                value={form.manufacturingCountry}
                placeholder="Select Country"
                onChange={handleMfgCountryChange}
                disabled={form.manufacturingSameAsBilling}
                searchable
                searchPlaceholder="Search..."
                showRadio
                className={`nv-vendor-dropdown${errors.manufacturingCountry ? ' nv-vendor-dropdown--error' : ''}`}
                menuClassName="nv-vendor-dropdown-menu"
              />
              {renderError('manufacturingCountry')}
            </div>
            <div className="nv-field" data-error-key={errors.manufacturingState ? 'manufacturingState' : undefined}>
              <label className="nv-label" htmlFor="manufacturingState">State<span className="nv-required">*</span></label>
              <div className="nv-select-wrap">
                <select id="manufacturingState" className={inputClass('manufacturingState', 'nv-select')} value={form.manufacturingState} onChange={(e) => handleMfgStateChange(e.target.value)} disabled={form.manufacturingSameAsBilling || !form.manufacturingCountry}>
                  <option value="">Select State</option>
                  {mfgStates.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                {!form.manufacturingSameAsBilling && form.manufacturingCountry && <span className="nv-select-chevron" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg></span>}
              </div>
              {renderError('manufacturingState')}
            </div>
            <div className="nv-field" data-error-key={errors.manufacturingCity ? 'manufacturingCity' : undefined}>
              <label className="nv-label" htmlFor="manufacturingCity">City<span className="nv-required">*</span></label>
              <div className="nv-select-wrap">
                <select id="manufacturingCity" className={inputClass('manufacturingCity', 'nv-select')} value={form.manufacturingCity} onChange={(e) => handleMfgCityChange(e.target.value)} disabled={form.manufacturingSameAsBilling || !form.manufacturingState}>
                  <option value="">Select City</option>
                  {mfgCities.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                {!form.manufacturingSameAsBilling && form.manufacturingState && <span className="nv-select-chevron" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg></span>}
              </div>
              {renderError('manufacturingCity')}
            </div>

            <div className="nv-field" data-error-key={errors.manufacturingAddressLine1 ? 'manufacturingAddressLine1' : undefined}>
              <label className="nv-label" htmlFor="manufacturingAddressLine1">Address Line 1<span className="nv-required">*</span></label>
              <input id="manufacturingAddressLine1" className={inputClass('manufacturingAddressLine1', form.manufacturingSameAsBilling ? 'nv-input--readonly' : '')} placeholder="Enter Address Line 1" value={form.manufacturingAddressLine1} onChange={(e) => { setField('manufacturingAddressLine1', e.target.value); }} disabled={form.manufacturingSameAsBilling} />
              {renderError('manufacturingAddressLine1')}
            </div>
            <div className="nv-field">
              <label className="nv-label" htmlFor="manufacturingAddressLine2">Address Line 2</label>
              <input id="manufacturingAddressLine2" className={`nv-input${form.manufacturingSameAsBilling ? ' nv-input--readonly' : ''}`} placeholder="Enter Address Line 2" value={form.manufacturingAddressLine2} onChange={(e) => setField('manufacturingAddressLine2', e.target.value)} disabled={form.manufacturingSameAsBilling} />
            </div>
            <div className="nv-field" data-error-key={errors.manufacturingZipcode ? 'manufacturingZipcode' : undefined}>
              <label className="nv-label" htmlFor="manufacturingZipcode">Zipcode<span className="nv-required">*</span></label>
              <input id="manufacturingZipcode" className={inputClass('manufacturingZipcode', form.manufacturingSameAsBilling ? 'nv-input--readonly' : '')} placeholder="Enter Zipcode" value={form.manufacturingZipcode} onChange={(e) => setField('manufacturingZipcode', e.target.value)} disabled={form.manufacturingSameAsBilling} />
              {renderError('manufacturingZipcode')}
            </div>
          </div>
        </div>

        {/* Portal User Access Information */}
        <div className={`nv-section${mode !== 'create' && activeTab !== 'Users' ? ' nv-section--hidden' : ''}`}>
          <h2 className="nv-section__title">Portal User Access Information</h2>
          {form.users.map((user, index) => (
            <div className="nv-user-block" key={index}>
              <div className="nv-user-block__header">
                <span className="nv-user-block__title">User {index + 1}</span>
                {form.users.length > 1 && (
                  <button type="button" className="nv-user-remove" aria-label={`Remove User ${index + 1}`} onClick={() => removeUser(index)}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                )}
              </div>
              <div className="nv-grid">
                <div className="nv-field" data-error-key={errors[`user_${index}_firstName`] ? `user_${index}_firstName` : undefined}>
                  <label className="nv-label" htmlFor={`user_${index}_firstName`}>First Name<span className="nv-required">*</span></label>
                  <input id={`user_${index}_firstName`} className={inputClass(`user_${index}_firstName`)} placeholder="Enter first name" value={user.firstName} onChange={(e) => handleUserChange(index, 'firstName', e.target.value)} />
                  {renderError(`user_${index}_firstName`)}
                </div>
                <div className="nv-field" data-error-key={errors[`user_${index}_lastName`] ? `user_${index}_lastName` : undefined}>
                  <label className="nv-label" htmlFor={`user_${index}_lastName`}>Last Name<span className="nv-required">*</span></label>
                  <input id={`user_${index}_lastName`} className={inputClass(`user_${index}_lastName`)} placeholder="Enter last name" value={user.lastName} onChange={(e) => handleUserChange(index, 'lastName', e.target.value)} />
                  {renderError(`user_${index}_lastName`)}
                </div>
                <div className="nv-field" data-error-key={errors[`user_${index}_email`] ? `user_${index}_email` : undefined}>
                  <label className="nv-label" htmlFor={`user_${index}_email`}>Email<span className="nv-required">*</span></label>
                  <input id={`user_${index}_email`} type="email" className={inputClass(`user_${index}_email`)} placeholder="user@company.com" value={user.email} onChange={(e) => handleUserChange(index, 'email', e.target.value)} />
                  {renderError(`user_${index}_email`)}
                </div>
              </div>
            </div>
          ))}
          <div>
            <button type="button" className="nv-btn nv-btn--outline nv-btn--add" onClick={addUser}>+ Add User</button>
          </div>
        </div>

        {/* Documents */}
        <div className={`nv-section${mode !== 'create' && activeTab !== 'Documents' ? ' nv-section--hidden' : ''}`}>
          <h2 className="nv-section__title">Documents</h2>
          <div className="nv-field nv-field--full">
            <span className="nv-label">Do you have a third-party Audit Certificate?<span className="nv-required">*</span></span>
            <div className="nv-radio-row">
              <label className="nv-radio">
                <input type="radio" name="hasThirdPartyAudit" value="Yes" checked={form.hasThirdPartyAudit === 'Yes'} onChange={(e) => setField('hasThirdPartyAudit', e.target.value)} />
                <span>Yes</span>
              </label>
              <label className="nv-radio">
                <input type="radio" name="hasThirdPartyAudit" value="No" checked={form.hasThirdPartyAudit === 'No'} onChange={(e) => { setField('hasThirdPartyAudit', e.target.value); if (e.target.value === 'No') { clearThirdPartyFile(); } }} />
                <span>No</span>
              </label>
            </div>
          </div>

          <div className="nv-docs-grid">
            <div className="nv-field" data-error-key={errors.thirdPartyFile ? 'thirdPartyFile' : undefined}>
              <span className="nv-label">Third Party Audit Certificate</span>
              <div className={`nv-file-box${errors.thirdPartyFile ? ' nv-file-box--error' : ''}`}>
                <span className="nv-file-box__icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                </span>
                <span className={`nv-file-box__text${thirdPartyFile || (isReadOnly && vendor?.thirdPartyAuditCertificateName) ? ' nv-file-box__text--value' : ''}`}>{thirdPartyFile ? thirdPartyFile.name : isReadOnly ? (vendor?.thirdPartyAuditCertificateName || 'No document uploaded') : 'Choose File'}</span>
                <input key={thirdPartyFileKey} ref={thirdPartyInputRef} type="file" className="nv-file-box__input" accept=".pdf,.doc,.docx" aria-label="Third Party Audit Certificate" onChange={(e) => handleThirdPartyFile(e.target.files && e.target.files[0])} />
                <span className="nv-file-box__icon nv-file-box__icon--upload" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                </span>
              </div>
              {thirdPartyFile && (
                <div className="nv-file-meta">
                  <span className="nv-file-meta__name">{thirdPartyFile.name} ({formatBytes(thirdPartyFile.size)})</span>
                  <button type="button" className="nv-file-remove" aria-label="Remove Third Party Audit Certificate" onClick={clearThirdPartyFile}>&times;</button>
                </div>
              )}
              <p className="nv-help">Accepted file format - pdf, doc, docx (max size - 5MB)</p>
              {renderError('thirdPartyFile')}
            </div>

            <div className="nv-field" data-error-key={errors.selfAuditFile ? 'selfAuditFile' : undefined}>
              <div className="nv-label-row">
                <span className="nv-label">Self Audit Form</span>
                <button type="button" className="nv-download-link" onClick={handleDownloadForm}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                  <span>Download Form</span>
                </button>
              </div>
              <div className={`nv-file-box${errors.selfAuditFile ? ' nv-file-box--error' : ''}`}>
                <span className="nv-file-box__icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                </span>
                <span className={`nv-file-box__text${selfAuditFile || (isReadOnly && vendor?.selfAuditFormName) ? ' nv-file-box__text--value' : ''}`}>{selfAuditFile ? selfAuditFile.name : isReadOnly ? (vendor?.selfAuditFormName || 'No document uploaded') : 'Choose File'}</span>
                <input key={selfAuditFileKey} ref={selfAuditInputRef} type="file" className="nv-file-box__input" accept=".pdf,.doc,.docx" aria-label="Self Audit Form" onChange={(e) => handleSelfAuditFile(e.target.files && e.target.files[0])} />
                <span className="nv-file-box__icon nv-file-box__icon--upload" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                </span>
              </div>
              {selfAuditFile && (
                <div className="nv-file-meta">
                  <span className="nv-file-meta__name">{selfAuditFile.name} ({formatBytes(selfAuditFile.size)})</span>
                  <button type="button" className="nv-file-remove" aria-label="Remove Self Audit Form" onClick={clearSelfAuditFile}>&times;</button>
                </div>
              )}
              <p className="nv-help">Accepted file format - pdf, doc, docx (max size - 20MB)</p>
              {renderError('selfAuditFile')}
            </div>
          </div>
        </div>
        {(mode !== 'create' && (activeTab === 'PO Data Setup' || activeTab === 'Inventory')) && (
          <div className="nv-tab-placeholder">{activeTab} information is not available for this vendor yet.</div>
        )}
        </fieldset>

        {!isReadOnly && (
          <div className="nv-footer">
            {!publicOnboarding && <button type="button" className="nv-btn nv-btn--outline" onClick={onCancel || onBack}>Cancel</button>}
            <button type="submit" className="nv-btn nv-btn--primary" disabled={submitting}>
              {publicOnboarding ? 'Submit Vendor Information' : isEditing ? 'Save Changes' : 'Create & Send for Confirmation'}
            </button>
          </div>
        )}
      </form>
      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

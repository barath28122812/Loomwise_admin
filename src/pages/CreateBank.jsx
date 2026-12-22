import { useMemo, useState } from 'react';
import Dropdown from '../components/Dropdown';
import MultiSelectDropdown from '../components/MultiSelectDropdown';
import Toast, { useToast } from '../components/Toast';
import { useAuth } from '../auth/AuthContext.jsx';
import { COUNTRY_CODES } from '../data/countryCodes';
import { getStatesForCountry, getCitiesForState } from '../data/locationData';
import { loadBanks, saveBanks, getNextBankId } from '../data/banks';
import { loadBranches } from '../data/branches';
import './CreateBank.css';

const ACCOUNT_TYPES = ['Checking', 'Savings', 'Current'];

export default function CreateBank({ onBack, onSaved }) {
  const { user } = useAuth() || {};
  const { toast, showToast, hideToast } = useToast(2800);
  const [bankId] = useState(() => getNextBankId(loadBanks()));
  const [bankName, setBankName] = useState('');
  const [routingAch, setRoutingAch] = useState('');
  const [routingWire, setRoutingWire] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [swiftBic, setSwiftBic] = useState('');
  const [accountType, setAccountType] = useState('');
  const [branches, setBranches] = useState([]);
  const [country, setCountry] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [address1, setAddress1] = useState('');
  const [address2, setAddress2] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [errors, setErrors] = useState({});

  const branchOptions = useMemo(() => {
    const rows = loadBranches();
    return rows.map((b) => {
      const name = String(b.branchName || b.name || b.id || '').trim();
      return { value: name, label: name };
    }).filter((o) => o.value);
  }, []);

  const countryOptions = useMemo(() => COUNTRY_CODES.map((c) => ({ value: c.name, label: c.name })), []);
  const stateOptions = useMemo(() => getStatesForCountry(country).map((s) => ({ value: s, label: s })), [country]);
  const cityOptions = useMemo(() => getCitiesForState(country, state).map((c) => ({ value: c, label: c })), [country, state]);

  const setErr = (k, m) => setErrors((p) => ({ ...p, [k]: m }));

  const onCountryChange = (v) => {
    setCountry(v); setState(''); setCity('');
    setErr('country', ''); setErr('state', ''); setErr('city', '');
  };
  const onStateChange = (v) => {
    setState(v); setCity('');
    setErr('state', ''); setErr('city', '');
  };

  const validate = () => {
    const next = {};
    if (!bankName.trim()) next.bankName = 'Bank Name is required.';
    if (!routingAch.trim()) next.routingAch = 'Routing Number (ACH) is required.';
    else if (!/^[0-9]+$/.test(routingAch.trim())) next.routingAch = 'Enter a valid routing number.';
    if (!routingWire.trim()) next.routingWire = 'Routing Number (Wire Transfer) is required.';
    else if (!/^[0-9]+$/.test(routingWire.trim())) next.routingWire = 'Enter a valid routing number.';
    if (!accountNumber.trim()) next.accountNumber = 'Account Number/IBAN is required.';
    if (!accountType) next.accountType = 'Account Type is required.';
    if (!branches.length) next.branches = 'Branches is required.';
    if (!country) next.country = 'Country is required.';
    if (!state) next.state = 'State is required.';
    if (!city) next.city = 'City is required.';
    if (!address1.trim()) next.address1 = 'Address Line 1 is required.';
    if (!zipCode.trim()) next.zipCode = 'Zip Code is required.';

    if (bankName.trim()) {
      const rows = loadBanks();
      const exists = rows.some((r) => String(r.bankName || '').trim().toLowerCase() === bankName.trim().toLowerCase());
      if (exists) next.bankName = 'Bank Name already exists.';
    }
    setErrors(next);
    const keys = Object.keys(next);
    if (keys.length > 0) {
      const el = document.querySelector('[data-cbank-err="' + keys[0] + '"]');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return keys.length === 0;
  };

  const onCreate = () => {
    if (!validate()) return;
    const now = new Date().toISOString();
    const record = {
      bankId,
      bankName: bankName.trim(),
      routingAch: routingAch.trim(),
      routingWire: routingWire.trim(),
      accountNumber: accountNumber.trim(),
      swiftBic: swiftBic.trim(),
      accountType,
      branches,
      country,
      state,
      city,
      address1: address1.trim(),
      address2: address2.trim(),
      zipCode: zipCode.trim(),
      status: 'Active',
      updatedBy: user?.email || 'Admin',
      updatedAt: now,
      createdAt: now,
    };
    const rows = loadBanks();
    saveBanks([record, ...rows]);
    try { sessionStorage.setItem('loomwise-bank-toast', 'created'); } catch { /* ignore */ }
    onSaved();
  };

  return (
    <div className="cbank-page">
      <section className="cbank-header-card">
        <div className="cbank-breadcrumb">
          <button type="button" className="cbank-breadcrumb__link" onClick={onBack}>Bank</button>
          <span className="cbank-breadcrumb__sep">&gt;</span>
          <span className="cbank-breadcrumb__current">New Bank</span>
        </div>
      </section>

      <section className="cbank-form-card">
        <div className="cbank-tabs">
          <span className="cbank-tab cbank-tab--active">Basic Info</span>
        </div>
        <h2 className="cbank-section-title">Basic Details</h2>

        <div className="cbank-grid">
          <div className="cbank-field">
            <label className="cbank-label">Bank ID</label>
            <input className="cbank-input cbank-input--readonly" value={bankId} readOnly />
          </div>
          <div className="cbank-field" data-cbank-err="bankName">
            <label className="cbank-label">Bank Name<span className="cbank-req">*</span></label>
            <input className={`cbank-input${errors.bankName ? ' cbank-input--err' : ''}`} placeholder="Enter Bank Name" value={bankName} onChange={(e) => { setBankName(e.target.value); setErr('bankName', ''); }} />
            {errors.bankName && <p className="cbank-error">{errors.bankName}</p>}
          </div>
          <div className="cbank-field" data-cbank-err="routingAch">
            <label className="cbank-label">Routing Number (ACH)<span className="cbank-req">*</span></label>
            <input className={`cbank-input${errors.routingAch ? ' cbank-input--err' : ''}`} placeholder="Enter Routing Number (ACH)" value={routingAch} onChange={(e) => { setRoutingAch(e.target.value.replace(/[^0-9]/g, '')); setErr('routingAch', ''); }} inputMode="numeric" />
            {errors.routingAch && <p className="cbank-error">{errors.routingAch}</p>}
          </div>

          <div className="cbank-field" data-cbank-err="routingWire">
            <label className="cbank-label">Routing Number (Wire Transfer)<span className="cbank-req">*</span></label>
            <input className={`cbank-input${errors.routingWire ? ' cbank-input--err' : ''}`} placeholder="Enter Routing Number (Wire)" value={routingWire} onChange={(e) => { setRoutingWire(e.target.value.replace(/[^0-9]/g, '')); setErr('routingWire', ''); }} inputMode="numeric" />
            {errors.routingWire && <p className="cbank-error">{errors.routingWire}</p>}
          </div>
          <div className="cbank-field" data-cbank-err="accountNumber">
            <label className="cbank-label">Account Number/IBAN<span className="cbank-req">*</span></label>
            <input className={`cbank-input${errors.accountNumber ? ' cbank-input--err' : ''}`} placeholder="Enter Account Number/IBAN" value={accountNumber} onChange={(e) => { setAccountNumber(e.target.value); setErr('accountNumber', ''); }} />
            {errors.accountNumber && <p className="cbank-error">{errors.accountNumber}</p>}
          </div>
          <div className="cbank-field">
            <label className="cbank-label">SWIFT/BIC</label>
            <input className="cbank-input" placeholder="Enter SWIFT/BIC" value={swiftBic} onChange={(e) => setSwiftBic(e.target.value)} />
          </div>

          <div className="cbank-field" data-cbank-err="accountType">
            <label className="cbank-label">Account Type<span className="cbank-req">*</span></label>
            <Dropdown id="cbank-account-type" label="Account Type" options={ACCOUNT_TYPES.map((v) => ({ value: v, label: v }))} value={accountType} placeholder="Select Account Type" onChange={(v) => { setAccountType(v); setErr('accountType', ''); }} className="cbank-dd" />
            {errors.accountType && <p className="cbank-error">{errors.accountType}</p>}
          </div>
          <div className="cbank-field" data-cbank-err="branches">
            <label className="cbank-label">Branches<span className="cbank-req">*</span></label>
            <MultiSelectDropdown id="cbank-branches" label="Branches" options={branchOptions} value={branches} placeholder="Select Branches" onChange={(v) => { setBranches(v); setErr('branches', ''); }} searchable={true} searchPlaceholder="Search..." />
            {errors.branches && <p className="cbank-error">{errors.branches}</p>}
          </div>
          <div className="cbank-field" data-cbank-err="country">
            <label className="cbank-label">Country<span className="cbank-req">*</span></label>
            <Dropdown id="cbank-country" label="Country" options={countryOptions} value={country} placeholder="Select Country" onChange={onCountryChange} className="cbank-dd" searchable={true} searchPlaceholder="Search Country" />
            {errors.country && <p className="cbank-error">{errors.country}</p>}
          </div>

          <div className="cbank-field" data-cbank-err="state">
            <label className="cbank-label">State<span className="cbank-req">*</span></label>
            <div className={!country ? 'cbank-disabled-wrap' : ''}>
              <Dropdown id="cbank-state" label="State" options={stateOptions} value={state} placeholder="Select State" onChange={onStateChange} className="cbank-dd" disabled={!country} />
            </div>
            {errors.state && <p className="cbank-error">{errors.state}</p>}
          </div>
          <div className="cbank-field" data-cbank-err="city">
            <label className="cbank-label">City<span className="cbank-req">*</span></label>
            <div className={!state ? 'cbank-disabled-wrap' : ''}>
              <Dropdown id="cbank-city" label="City" options={cityOptions} value={city} placeholder="Select City" onChange={(v) => { setCity(v); setErr('city', ''); }} className="cbank-dd" disabled={!state} />
            </div>
            {errors.city && <p className="cbank-error">{errors.city}</p>}
          </div>
          <div className="cbank-field" data-cbank-err="address1">
            <label className="cbank-label">Address Line 1<span className="cbank-req">*</span></label>
            <input className={`cbank-input${errors.address1 ? ' cbank-input--err' : ''}`} placeholder="Enter Address" value={address1} onChange={(e) => { setAddress1(e.target.value); setErr('address1', ''); }} />
            {errors.address1 && <p className="cbank-error">{errors.address1}</p>}
          </div>

          <div className="cbank-field">
            <label className="cbank-label">Address Line 2</label>
            <input className="cbank-input" placeholder="Enter Address" value={address2} onChange={(e) => setAddress2(e.target.value)} />
          </div>
          <div className="cbank-field" data-cbank-err="zipCode">
            <label className="cbank-label">Zip Code<span className="cbank-req">*</span></label>
            <input className={`cbank-input${errors.zipCode ? ' cbank-input--err' : ''}`} placeholder="Enter Zip Code" value={zipCode} onChange={(e) => { setZipCode(e.target.value); setErr('zipCode', ''); }} />
            {errors.zipCode && <p className="cbank-error">{errors.zipCode}</p>}
          </div>
        </div>

        <div className="cbank-divider" />
        <div className="cbank-actions">
          <button type="button" className="cbank-create-btn" onClick={onCreate}>Create</button>
          <button type="button" className="cbank-cancel-btn" onClick={onBack}>Cancel</button>
        </div>
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

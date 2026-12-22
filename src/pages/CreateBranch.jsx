import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Dropdown from '../components/Dropdown';
import Toast, { useToast } from '../components/Toast';
import { useAuth } from '../auth/AuthContext.jsx';
import { COUNTRY_CODES, DEFAULT_COUNTRY_CODE } from '../data/countryCodes';
import { getStatesForCountry, getCitiesForState } from '../data/locationData';
import { loadBranches, saveBranches, getNextBranchCode } from '../data/branches';
import './CreateBranch.css';

function UpDown() {
  return (
    <svg width="14" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="7 15 12 20 17 15" />
      <polyline points="7 9 12 4 17 9" />
    </svg>
  );
}

function PhoneCountryPicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [pos, setPos] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchRef = useRef(null);

  const selected = value || DEFAULT_COUNTRY_CODE;
  const filtered = COUNTRY_CODES.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return c.name.toLowerCase().includes(q) || c.code.includes(q) || `${c.name} (${c.code})`.toLowerCase().includes(q);
  });

  const updatePos = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const desired = 340;
    const below = window.innerHeight - rect.bottom - 8;
    const above = rect.top - 8;
    const openAbove = below < desired && above > below;
    const maxH = Math.max(180, Math.min(desired, openAbove ? above : below));
    setPos({ left: rect.left, top: openAbove ? Math.max(8, rect.top - maxH - 8) : rect.bottom + 8, width: Math.max(320, rect.width), maxHeight: maxH });
  };

  useEffect(() => {
    if (!open) return undefined;
    updatePos();
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    return () => { window.removeEventListener('resize', updatePos); window.removeEventListener('scroll', updatePos, true); };
  }, [open]);

  useEffect(() => { if (open) searchRef.current?.focus(); }, [open]);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  const menu = open && pos && (
    <div className="cbranch-phone-menu" ref={menuRef} style={{ left: pos.left, top: pos.top, width: pos.width, maxHeight: pos.maxHeight }}>
      <div className="cbranch-phone-menu__search-wrap">
        <input ref={searchRef} className="cbranch-phone-menu__search" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="cbranch-phone-menu__options">
        {filtered.map((c) => {
          const isSel = selected.name === c.name && selected.code === c.code;
          return (
            <button type="button" key={`${c.name}-${c.code}`} className={`cbranch-phone-menu__option${isSel ? ' cbranch-phone-menu__option--selected' : ''}`} onClick={() => { onChange(c); setOpen(false); }}>
              <span className="cbranch-phone-menu__flag" aria-hidden="true">{c.flag}</span>
              <span className="cbranch-phone-menu__name">{c.name}</span>
              <span className="cbranch-phone-menu__code">({c.code})</span>
            </button>
          );
        })}
        {filtered.length === 0 && <div className="cbranch-phone-menu__empty">No results</div>}
      </div>
    </div>
  );

  return (
    <>
      <button type="button" ref={triggerRef} className={`cbranch-phone-trigger${open ? ' cbranch-phone-trigger--open' : ''}`} onClick={() => { setSearch(''); setOpen((p) => !p); }} aria-label="Country code" aria-haspopup="listbox" aria-expanded={open}>
        <span className="cbranch-phone-trigger__flag" aria-hidden="true">{selected.flag}</span>
        <span className="cbranch-phone-trigger__code">{selected.code}</span>
        <span className="cbranch-phone-trigger__chev"><UpDown /></span>
      </button>
      {typeof document !== 'undefined' && menu ? createPortal(menu, document.body) : null}
    </>
  );
}

export default function CreateBranch({ onBack, onSaved }) {
  const { user } = useAuth() || {};
  const { toast, showToast, hideToast } = useToast(2800);
  const [activeTab, setActiveTab] = useState('basic');
  const [branchCode] = useState(() => getNextBranchCode(loadBranches()));
  const [branchName, setBranchName] = useState('');
  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY_CODE);
  const [phone, setPhone] = useState('');
  const [ext, setExt] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [country, setCountry] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [address, setAddress] = useState('');
  const [errors, setErrors] = useState({});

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
    if (!branchName.trim()) next.branchName = 'Branch Name is required.';
    if (!contactPerson.trim()) next.contactPerson = 'Branch Contact Person is required.';
    if (!country) next.country = 'Country is required.';
    if (!state) next.state = 'State is required.';
    if (!city) next.city = 'City is required.';
    if (!zipCode.trim()) next.zipCode = 'Zip Code is required.';
    if (!address.trim()) next.address = 'Address is required.';

    if (branchName.trim()) {
      const rows = loadBranches();
      const exists = rows.some((r) => String(r.branchName || '').trim().toLowerCase() === branchName.trim().toLowerCase());
      if (exists) next.branchName = 'Branch Name already exists.';
    }
    setErrors(next);
    const keys = Object.keys(next);
    if (keys.length > 0) {
      setActiveTab('basic');
      setTimeout(() => {
        const el = document.querySelector('[data-cbranch-err="' + keys[0] + '"]');
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 0);
    }
    return keys.length === 0;
  };

  const onCreate = () => {
    if (!validate()) return;
    const now = new Date().toISOString();
    const actor = user?.email || 'Admin';
    const record = {
      branchCode,
      branchName: branchName.trim(),
      phoneCountry: countryCode.code,
      phoneCountryName: countryCode.name,
      phone: phone.trim(),
      ext: ext.trim(),
      contactPerson: contactPerson.trim(),
      country,
      state,
      city,
      zipCode: zipCode.trim(),
      address: address.trim(),
      status: 'Active',
      updatedBy: actor,
      updatedAt: now,
      createdAt: now,
      history: [
        { at: now, by: actor, action: 'Branch created' },
      ],
    };
    const rows = loadBranches();
    saveBranches([record, ...rows]);
    try { sessionStorage.setItem('loomwise-branch-toast', 'created'); } catch { /* ignore */ }
    onSaved();
  };

  return (
    <div className="cbranch-page">
      <section className="cbranch-header-card">
        <div className="cbranch-breadcrumb">
          <button type="button" className="cbranch-breadcrumb__link" onClick={onBack}>Branch</button>
          <span className="cbranch-breadcrumb__sep">&gt;</span>
          <span className="cbranch-breadcrumb__current">New Branch</span>
        </div>
      </section>

      <section className="cbranch-form-card">
        <div className="cbranch-tabs" role="tablist" aria-label="Branch form tabs">
          <button type="button" role="tab" aria-selected={activeTab === 'basic'} className={`cbranch-tab${activeTab === 'basic' ? ' cbranch-tab--active' : ''}`} onClick={() => setActiveTab('basic')}>Basic Info</button>
          <button type="button" role="tab" aria-selected={activeTab === 'history'} className={`cbranch-tab${activeTab === 'history' ? ' cbranch-tab--active' : ''}`} onClick={() => setActiveTab('history')}>History</button>
        </div>

        {activeTab === 'basic' && (
          <>
            <h2 className="cbranch-section-title">Basic Details</h2>
            <div className="cbranch-grid">
              <div className="cbranch-field" data-cbranch-err="branchName">
                <label className="cbranch-label">Branch Name<span className="cbranch-req">*</span></label>
                <input className={`cbranch-input${errors.branchName ? ' cbranch-input--err' : ''}`} placeholder="Enter Branch Name" value={branchName} onChange={(e) => { setBranchName(e.target.value); setErr('branchName', ''); }} />
                {errors.branchName && <p className="cbranch-error">{errors.branchName}</p>}
              </div>
              <div className="cbranch-field">
                <label className="cbranch-label">Branch Code</label>
                <input className="cbranch-input cbranch-input--readonly" value={branchCode} readOnly />
              </div>
              <div className="cbranch-field">
                <label className="cbranch-label">Phone</label>
                <div className="cbranch-phone-row">
                  <div className="cbranch-phone">
                    <PhoneCountryPicker value={countryCode} onChange={(c) => setCountryCode(c)} />
                    <input className="cbranch-phone__input" placeholder="Enter phone number" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^0-9\s-]/g, ''))} inputMode="numeric" />
                  </div>
                  <input className="cbranch-ext" placeholder="Ext" value={ext} onChange={(e) => setExt(e.target.value.replace(/[^0-9]/g, ''))} inputMode="numeric" aria-label="Extension" />
                </div>
              </div>

              <div className="cbranch-field" data-cbranch-err="contactPerson">
                <label className="cbranch-label">Branch Contact Person<span className="cbranch-req">*</span></label>
                <input className={`cbranch-input${errors.contactPerson ? ' cbranch-input--err' : ''}`} placeholder="Enter Branch Contact Person" value={contactPerson} onChange={(e) => { setContactPerson(e.target.value); setErr('contactPerson', ''); }} />
                {errors.contactPerson && <p className="cbranch-error">{errors.contactPerson}</p>}
              </div>
              <div className="cbranch-field" data-cbranch-err="country">
                <label className="cbranch-label">Country<span className="cbranch-req">*</span></label>
                <Dropdown id="cbranch-country" label="Country" options={countryOptions} value={country} placeholder="Select Country" onChange={onCountryChange} className="cbranch-dd" searchable={true} searchPlaceholder="Search Country" />
                {errors.country && <p className="cbranch-error">{errors.country}</p>}
              </div>
              <div className="cbranch-field" data-cbranch-err="state">
                <label className="cbranch-label">State<span className="cbranch-req">*</span></label>
                <div className={!country ? 'cbranch-disabled-wrap' : ''}>
                  <Dropdown id="cbranch-state" label="State" options={stateOptions} value={state} placeholder="Select State" onChange={onStateChange} className="cbranch-dd" disabled={!country} />
                </div>
                {errors.state && <p className="cbranch-error">{errors.state}</p>}
              </div>

              <div className="cbranch-field" data-cbranch-err="city">
                <label className="cbranch-label">City<span className="cbranch-req">*</span></label>
                <div className={!state ? 'cbranch-disabled-wrap' : ''}>
                  <Dropdown id="cbranch-city" label="City" options={cityOptions} value={city} placeholder="Select City" onChange={(v) => { setCity(v); setErr('city', ''); }} className="cbranch-dd" disabled={!state} />
                </div>
                {errors.city && <p className="cbranch-error">{errors.city}</p>}
              </div>
              <div className="cbranch-field" data-cbranch-err="zipCode">
                <label className="cbranch-label">Zip Code<span className="cbranch-req">*</span></label>
                <input className={`cbranch-input${errors.zipCode ? ' cbranch-input--err' : ''}`} placeholder="Enter Zip Code" value={zipCode} onChange={(e) => { setZipCode(e.target.value); setErr('zipCode', ''); }} />
                {errors.zipCode && <p className="cbranch-error">{errors.zipCode}</p>}
              </div>
              <div className="cbranch-field" data-cbranch-err="address">
                <label className="cbranch-label">Address<span className="cbranch-req">*</span></label>
                <input className={`cbranch-input${errors.address ? ' cbranch-input--err' : ''}`} placeholder="Enter Address" value={address} onChange={(e) => { setAddress(e.target.value); setErr('address', ''); }} />
                {errors.address && <p className="cbranch-error">{errors.address}</p>}
              </div>
            </div>

            <div className="cbranch-divider" />
            <div className="cbranch-actions">
              <button type="button" className="cbranch-create-btn" onClick={onCreate}>Create</button>
              <button type="button" className="cbranch-cancel-btn" onClick={onBack}>Cancel</button>
            </div>
          </>
        )}

        {activeTab === 'history' && (
          <div className="cbranch-history-empty">
            <p className="cbranch-history-empty__text">No history available for new branch.</p>
          </div>
        )}
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Dropdown from '../components/Dropdown';
import Toast, { useToast } from '../components/Toast';
import { useAuth } from '../auth/AuthContext.jsx';
import { COUNTRY_CODES, DEFAULT_COUNTRY_CODE } from '../data/countryCodes';
import { getStatesForCountry, getCitiesForState } from '../data/locationData';
import { formatBranchUpdatedBy, getBranchByCode, getNextBranchCode, isBranchCodeTaken, isBranchNameTaken, loadBranches, saveBranches } from '../data/branches';
import './CreateBranch.css';
import './BranchForm.css';

const CURRENCY_OPTIONS = [
  { value: 'USD', label: 'USD - US Dollar ($)' },
  { value: 'EUR', label: 'EUR - Euro (€)' },
  { value: 'INR', label: 'INR - Indian Rupee (₹)' },
  { value: 'GBP', label: 'GBP - British Pound (£)' },
];

function getTimezoneOptions() {
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.supportedValuesOf === 'function') {
      return Intl.supportedValuesOf('timeZone').map((tz) => ({ value: tz, label: tz }));
    }
  } catch {}
  return ['UTC','Europe/London','Europe/Berlin','America/New_York','America/Chicago','America/Denver','America/Los_Angeles','Asia/Kolkata','Asia/Dubai','Asia/Singapore','Asia/Tokyo','Australia/Sydney'].map((tz) => ({ value: tz, label: tz }));
}

function UpDown() {
  return (
    <svg width="14" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="7 15 12 20 17 15" />
      <polyline points="7 9 12 4 17 9" />
    </svg>
  );
}
function norm(v) { return String(v || '').trim().replace(/\s+/g, ' '); }

function Field({ label, required, error, children, fieldKey }) {
  return (
    <div className="cbranch-field" data-cbranch-err={fieldKey || undefined}>
      <label className="cbranch-label">{label}{required ? <span className="cbranch-req">*</span> : null}</label>
      {children}
      {error ? <p className="cbranch-error">{error}</p> : null}
    </div>
  );
}
function ReadValue({ value, multiline }) {
  const v = String(value ?? '').trim();
  if (multiline) return <div className="cbranch-input cbranch-input--readonly bf-read bf-read--multiline">{v || '-'}</div>;
  return <div className="cbranch-input cbranch-input--readonly bf-read">{v || '-'}</div>;
}

function PhoneCountryPicker({ value, onChange, disabled }) {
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
    const desired = 340; const below = window.innerHeight - rect.bottom - 8; const above = rect.top - 8;
    const openAbove = below < desired && above > below; const maxH = Math.max(180, Math.min(desired, openAbove ? above : below));
    setPos({ left: rect.left, top: openAbove ? Math.max(8, rect.top - maxH - 8) : rect.bottom + 8, width: Math.max(320, rect.width), maxHeight: maxH });
  };
  useEffect(() => { if (!open) return undefined; updatePos(); window.addEventListener('resize', updatePos); window.addEventListener('scroll', updatePos, true); return () => { window.removeEventListener('resize', updatePos); window.removeEventListener('scroll', updatePos, true); }; }, [open]);
  useEffect(() => { if (open) searchRef.current?.focus(); }, [open]);
  useEffect(() => { if (!open) return undefined; const onDown = (e) => { if (triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return; setOpen(false); }; document.addEventListener('pointerdown', onDown); return () => document.removeEventListener('pointerdown', onDown); }, [open]);
  const menu = open && pos && !disabled && (
    <div className="cbranch-phone-menu" ref={menuRef} style={{ left: pos.left, top: pos.top, width: pos.width, maxHeight: pos.maxHeight }}>
      <div className="cbranch-phone-menu__search-wrap"><input ref={searchRef} className="cbranch-phone-menu__search" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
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
      <button type="button" ref={triggerRef} className={`cbranch-phone-trigger${open ? ' cbranch-phone-trigger--open' : ''}`} onClick={() => { if (disabled) return; setSearch(''); setOpen((p) => !p); }} aria-label="Country code" aria-haspopup="listbox" aria-expanded={open} disabled={disabled}>
        <span className="cbranch-phone-trigger__flag" aria-hidden="true">{selected.flag}</span>
        <span className="cbranch-phone-trigger__code">{selected.code}</span>
        <span className="cbranch-phone-trigger__chev"><UpDown /></span>
      </button>
      {typeof document !== 'undefined' && menu ? createPortal(menu, document.body) : null}
    </>
  );
}

function CurrencyDropdown({ value, onChange, disabled, error }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapRef = useRef(null);
  useEffect(() => { if (!open) return undefined; const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); }; document.addEventListener('mousedown', onDown); return () => document.removeEventListener('mousedown', onDown); }, [open]);
  const selected = CURRENCY_OPTIONS.find((o) => o.value === value) || CURRENCY_OPTIONS[0];
  const filtered = CURRENCY_OPTIONS.filter((o) => o.label.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <div className={`bf-currency${error ? ' bf-currency--err' : ''}${disabled ? ' bf-currency--disabled' : ''}`} ref={wrapRef}>
      <button type="button" className="bf-currency__trigger" onClick={() => { if (disabled) return; setSearch(''); setOpen((p) => !p); }} aria-haspopup="listbox" aria-expanded={open} disabled={disabled}>
        <span className="bf-currency__value">{selected?.label || 'Select currency'}</span>
        <span className="bf-currency__chev"><UpDown /></span>
      </button>
      {open && !disabled && (
        <div className="bf-currency__menu" role="listbox">
          <div className="bf-currency__search-wrap">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><line x1="20" y1="20" x2="16.65" y2="16.65" /></svg>
            <input className="bf-currency__search" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="bf-currency__options">
            {filtered.map((o) => {
              const sel = o.value === value;
              return (
                <button type="button" key={o.value} className={`bf-currency__option${sel ? ' bf-currency__option--selected' : ''}`} onClick={() => { onChange(o.value); setOpen(false); }}>
                  <span className={`bf-currency__radio${sel ? ' bf-currency__radio--selected' : ''}`} aria-hidden="true">{sel && <span className="bf-currency__radio-dot" />}</span>
                  <span>{o.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function normalizeInitial(branch) {
  const code = branch?.phoneCountry || DEFAULT_COUNTRY_CODE.code;
  const name = branch?.phoneCountryName || '';
  const cc = COUNTRY_CODES.find((c) => c.code === code && (!name || c.name === name)) || COUNTRY_CODES.find((c) => c.code === code) || DEFAULT_COUNTRY_CODE;
  return {
    branchName: branch?.branchName || '',
    branchCode: branch?.branchCode || '',
    countryCode: cc,
    phone: String(branch?.phone ?? ''),
    ext: String(branch?.ext ?? ''),
    contactPerson: branch?.contactPerson || '',
    country: branch?.country || '',
    state: branch?.state || '',
    city: branch?.city || '',
    zipCode: String(branch?.zipCode ?? ''),
    address: String(branch?.address ?? ''),
    timezone: branch?.timezone || '',
    defaultCurrency: branch?.defaultCurrency || 'USD',
    status: branch?.status === 'Inactive' ? 'Inactive' : 'Active',
    history: Array.isArray(branch?.history) ? branch.history : [],
  };
}
export default function BranchForm({ mode, branchCode: routeCode, onBack, onSaved }) {
  const { user } = useAuth() || {};
  const { toast, showToast, hideToast } = useToast(2800);
  const isView = mode === 'view';
  const isEdit = mode === 'edit';
  const isCreate = mode === 'create';
  const existing = useMemo(() => (isCreate ? null : getBranchByCode(routeCode)), [isCreate, routeCode]);
  const [form, setForm] = useState(() => isCreate ? normalizeInitial({ branchCode: getNextBranchCode(loadBranches()), defaultCurrency: 'USD', status: 'Active' }) : normalizeInitial(existing || {}));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [activeTab, setActiveTab] = useState('basic');
  const timezoneOptions = useMemo(() => getTimezoneOptions(), []);
  const countryOptions = useMemo(() => COUNTRY_CODES.map((c) => ({ value: c.name, label: c.name })), []);
  const stateOptions = useMemo(() => getStatesForCountry(form.country).map((s) => ({ value: s, label: s })), [form.country]);
  const cityOptions = useMemo(() => getCitiesForState(form.country, form.state).map((c) => ({ value: c, label: c })), [form.country, form.state]);
  const hasStateData = stateOptions.length > 0;
  const hasCityData = cityOptions.length > 0;
  const set = (k, v) => { setForm((p) => ({ ...p, [k]: v })); setErrors((p) => ({ ...p, [k]: '' })); };
  const onCountryChange = (v) => { setForm((p) => ({ ...p, country: v, state: '', city: '' })); setErrors((p) => ({ ...p, country: '', state: '', city: '' })); };
  const onStateChange = (v) => { setForm((p) => ({ ...p, state: v, city: '' })); setErrors((p) => ({ ...p, state: '', city: '' })); };

  useEffect(() => {
    try {
      const flag = sessionStorage.getItem('loomwise-branch-toast');
      if (flag === 'updated') { sessionStorage.removeItem('loomwise-branch-toast'); showToast({ type: 'success', message: 'Branch updated successfully' }); }
    } catch {}
  }, [showToast]);

  if (!isCreate && !existing) {
    return (
      <div className="cbranch-page">
        <section className="cbranch-header-card">
          <div className="cbranch-breadcrumb">
            <button type="button" className="cbranch-breadcrumb__link" onClick={onBack}>Branch</button>
            <span className="cbranch-breadcrumb__sep">&gt;</span>
            <span className="cbranch-breadcrumb__current">{isView ? 'View Branch' : 'Edit Branch'}</span>
          </div>
        </section>
        <section className="cbranch-form-card">
          <h2 className="cbranch-section-title">Branch not found</h2>
          <p className="bf-muted">The branch you are looking for does not exist or was removed.</p>
          <div style={{ marginTop: 16 }}><button type="button" className="cbranch-cancel-btn" onClick={onBack}>Back to Branch</button></div>
        </section>
      </div>
    );
  }

  const title = isCreate ? 'New Branch' : isView ? 'View Branch' : 'Edit Branch';
  const scrollToFirst = (errs) => {
    const keys = ['branchName','branchCode','phone','contactPerson','country','state','city','zipCode','status','address','timezone','defaultCurrency'];
    const first = keys.find((k) => errs[k]);
    if (first) { setActiveTab('basic'); setTimeout(() => { const el = document.querySelector('[data-cbranch-err="' + first + '"]'); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 0); }
  };

  const validate = () => {
    const next = {};
    if (!norm(form.branchName)) next.branchName = 'Branch Name is required.';
    if (!norm(form.branchCode)) next.branchCode = 'Branch Code is required.';
    if (!norm(form.contactPerson)) next.contactPerson = 'Branch Contact Person is required.';
    if (!norm(form.country)) next.country = 'Country is required.';
    if (!norm(form.state)) next.state = 'State is required.';
    if (!norm(form.city)) next.city = 'City is required.';
    if (!String(form.zipCode || '').trim()) next.zipCode = 'Zip Code is required.';
    if (!String(form.address || '').trim()) next.address = 'Address is required.';
    if (!norm(form.timezone)) next.timezone = 'Time zone is required.';
    if (!norm(form.defaultCurrency)) next.defaultCurrency = 'Default currency is required.';
    const phone = String(form.phone || '').trim();
    if (phone && !/^[0-9\s-]+$/.test(phone)) next.phone = 'Phone may contain only digits, spaces and dashes.';
    const exclude = isEdit ? existing.branchCode : null;
    if (!next.branchName && isBranchNameTaken(form.branchName, exclude)) next.branchName = 'Branch Name already exists.';
    if (!next.branchCode && isBranchCodeTaken(form.branchCode, exclude)) next.branchCode = 'Branch Code already exists.';
    if (isEdit && form.status === 'Inactive') {
      const selectedRegion = localStorage.getItem('loomwise-region') || '';
      const oldName = existing.branchName || '';
      const oldCode = existing.branchCode || '';
      if (selectedRegion && (selectedRegion === oldName || selectedRegion === oldCode)) {
        next.status = 'This branch is currently selected in the top bar and cannot be set to Inactive.';
      }
    }
    return next;
  };

  const propagateRename = (oldName, newName, oldCode, newCode, newTimezone) => {
    try {
      const raw = localStorage.getItem('loomwise-banks');
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          let changed = false;
          const next = arr.map((b) => {
            if (!b || typeof b !== 'object') return b;
            const branches = Array.isArray(b.branches) ? b.branches.map((n) => (n === oldName || n === oldCode) ? newName : n) : b.branches;
            if (JSON.stringify(branches) !== JSON.stringify(b.branches)) { changed = true; return { ...b, branches }; }
            return b;
          });
          if (changed) localStorage.setItem('loomwise-banks', JSON.stringify(next));
        }
      }
    } catch {}
    try {
      const raw = localStorage.getItem('loomwise-users');
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          let changed = false;
          const next = arr.map((u) => {
            if (!u || typeof u !== 'object') return u;
            if (u.branch === oldName || u.branch === oldCode) { changed = true; return { ...u, branch: newName, timezone: newTimezone ? (newName + ' - ' + newTimezone) : (u.timezone || '') }; }
            return u;
          });
          if (changed) localStorage.setItem('loomwise-users', JSON.stringify(next));
        }
      }
    } catch {}
    try {
      const selected = localStorage.getItem('loomwise-region');
      if (selected && (selected === oldName || selected === oldCode)) localStorage.setItem('loomwise-region', newName);
    } catch {}
  };

  const onCreate = () => {
    if (savingRef.current) return;
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) { scrollToFirst(nextErrors); return; }
    savingRef.current = true; setSaving(true);
    const now = new Date().toISOString();
    const actor = user?.email || user?.name || 'Admin';
    const rows = loadBranches();
    const code = norm(form.branchCode);
    const name = norm(form.branchName);
    if (rows.some((r) => String(r.branchCode || '').trim().toLowerCase() === code.toLowerCase())) { savingRef.current=false; setSaving(false); setErrors({ branchCode: 'Branch Code already exists.' }); scrollToFirst({branchCode:true}); return; }
    if (rows.some((r) => String(r.branchName || '').trim().toLowerCase() === name.toLowerCase())) { savingRef.current=false; setSaving(false); setErrors({ branchName: 'Branch Name already exists.' }); scrollToFirst({branchName:true}); return; }
    const record = {
      branchCode: code,
      branchName: name,
      phoneCountry: form.countryCode?.code || DEFAULT_COUNTRY_CODE.code,
      phoneCountryName: form.countryCode?.name || DEFAULT_COUNTRY_CODE.name,
      phone: String(form.phone || '').trim(),
      ext: String(form.ext || '').trim(),
      contactPerson: norm(form.contactPerson),
      country: norm(form.country),
      state: norm(form.state),
      city: norm(form.city),
      zipCode: String(form.zipCode || '').trim(),
      address: String(form.address || '').trim(),
      timezone: norm(form.timezone),
      defaultCurrency: norm(form.defaultCurrency) || 'USD',
      status: 'Active',
      createdBy: actor,
      createdAt: now,
      updatedBy: actor,
      updatedAt: now,
      history: [{ at: now, by: actor, field: 'Branch', oldValue: '', newValue: 'Created', action: 'Branch created' }],
    };
    saveBranches([record, ...rows]);
    try { sessionStorage.setItem('loomwise-branch-toast', 'created'); } catch {}
    onSaved();
  };

  const onUpdate = () => {
    if (savingRef.current) return;
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) { scrollToFirst(nextErrors); return; }
    savingRef.current = true; setSaving(true);
    const now = new Date().toISOString();
    const actor = user?.email || user?.name || 'Admin';
    const rows = loadBranches();
    const code = norm(form.branchCode);
    const name = norm(form.branchName);
    const oldCodeKey = String(existing.branchCode || '').trim().toLowerCase();
    if (rows.some((r) => String(r.branchCode || '').trim().toLowerCase() === code.toLowerCase() && String(r.branchCode || '').trim().toLowerCase() !== oldCodeKey)) { savingRef.current=false; setSaving(false); setErrors({ branchCode: 'Branch Code already exists.' }); scrollToFirst({branchCode:true}); return; }
    if (rows.some((r) => String(r.branchName || '').trim().toLowerCase() === name.toLowerCase() && String(r.branchCode || '').trim().toLowerCase() !== oldCodeKey)) { savingRef.current=false; setSaving(false); setErrors({ branchName: 'Branch Name already exists.' }); scrollToFirst({branchName:true}); return; }
    const before = normalizeInitial(existing);
    const after = { ...form, branchCode: code, branchName: name, phone: String(form.phone || '').trim(), ext: String(form.ext || '').trim(), contactPerson: norm(form.contactPerson), country: norm(form.country), state: norm(form.state), city: norm(form.city), zipCode: String(form.zipCode || '').trim(), address: String(form.address || '').trim(), timezone: norm(form.timezone), defaultCurrency: norm(form.defaultCurrency) || 'USD', status: form.status === 'Inactive' ? 'Inactive' : 'Active' };
    const changes = [];
    const add = (field, oldValue, newValue) => { const o = String(oldValue ?? ''); const n = String(newValue ?? ''); if (o !== n) changes.push({ at: now, by: actor, field, oldValue: o, newValue: n, action: '' }); };
    add('Branch Name', before.branchName, after.branchName);
    add('Branch Code', before.branchCode, after.branchCode);
    add('Phone', (before.countryCode?.code || '') + ' ' + before.phone + (before.ext ? ' ext ' + before.ext : ''), (after.countryCode?.code || '') + ' ' + after.phone + (after.ext ? ' ext ' + after.ext : ''));
    add('Branch Contact Person', before.contactPerson, after.contactPerson);
    add('Country', before.country, after.country);
    add('State', before.state, after.state);
    add('City', before.city, after.city);
    add('Zip Code', before.zipCode, after.zipCode);
    add('Address', before.address, after.address);
    add('Time zone', before.timezone, after.timezone);
    add('Default currency', before.defaultCurrency, after.defaultCurrency);
    add('Status', before.status, after.status);
    const updated = rows.map((r) => {
      if (String(r.branchCode || '').trim().toLowerCase() !== oldCodeKey) return r;
      return { ...r, branchCode: after.branchCode, branchName: after.branchName, phoneCountry: after.countryCode?.code || DEFAULT_COUNTRY_CODE.code, phoneCountryName: after.countryCode?.name || DEFAULT_COUNTRY_CODE.name, phone: after.phone, ext: after.ext, contactPerson: after.contactPerson, country: after.country, state: after.state, city: after.city, zipCode: after.zipCode, address: after.address, timezone: after.timezone, defaultCurrency: after.defaultCurrency, status: after.status, updatedBy: actor, updatedAt: now, history: [...(Array.isArray(r.history) ? r.history : []), ...changes] };
    });
    saveBranches(updated);
    if (before.branchName !== after.branchName || before.branchCode !== after.branchCode || before.timezone !== after.timezone) propagateRename(existing.branchName, after.branchName, existing.branchCode, after.branchCode, after.timezone);
    try { sessionStorage.setItem('loomwise-branch-toast', 'updated'); } catch {}
    onSaved();
  };

  const history = (Array.isArray(form.history) ? form.history : []).slice().reverse();

  const renderState = () => {
    if (isView) return <ReadValue value={form.state} />;
    if (!form.country || !hasStateData) return <input className={`cbranch-input${errors.state ? ' cbranch-input--err' : ''}`} placeholder={form.country ? 'Enter State' : 'Select State'} value={form.state} disabled={!form.country} onChange={(e) => set('state', e.target.value)} />;
    return <Dropdown id="cbranch-state" label="State" options={stateOptions} value={form.state} placeholder="Select State" onChange={onStateChange} className="cbranch-dd" searchable={true} searchPlaceholder="Search..." />;
  };
  const renderCity = () => {
    if (isView) return <ReadValue value={form.city} />;
    if (!form.state || !hasCityData) return <input className={`cbranch-input${errors.city ? ' cbranch-input--err' : ''}`} placeholder={form.state ? 'Enter City' : 'Select City'} value={form.city} disabled={!form.state} onChange={(e) => set('city', e.target.value)} />;
    return <Dropdown id="cbranch-city" label="City" options={cityOptions} value={form.city} placeholder="Select City" onChange={(v) => set('city', v)} className="cbranch-dd" searchable={true} searchPlaceholder="Search..." />;
  };

  const phoneBlock = isView ? (
    <ReadValue value={[form.countryCode?.code, form.phone].filter(Boolean).join(' ') + (form.ext ? ` (Ext ${form.ext})` : '')} />
  ) : (
    <div className="cbranch-phone-row">
      <div className="cbranch-phone">
        <PhoneCountryPicker value={form.countryCode} onChange={(c) => set('countryCode', c)} disabled={false} />
        <input className={`cbranch-phone__input${errors.phone ? ' cbranch-phone__input--err' : ''}`} placeholder="Enter phone number" value={form.phone} onChange={(e) => set('phone', e.target.value.replace(/[^0-9\s-]/g, ''))} inputMode="numeric" />
      </div>
      <input className="cbranch-ext" placeholder="Ext" value={form.ext} onChange={(e) => set('ext', e.target.value.replace(/[^0-9]/g, ''))} inputMode="numeric" aria-label="Extension" />
    </div>
  );

  const statusBlock = isView ? (
    <div className="bf-radios" role="radiogroup" aria-label="Status">
      <label className="bf-radio"><input type="radio" name="branch-status" checked={form.status === 'Active'} readOnly disabled /><span className="bf-radio__dot" aria-hidden="true" /><span>Active</span></label>
      <label className="bf-radio"><input type="radio" name="branch-status" checked={form.status === 'Inactive'} readOnly disabled /><span className="bf-radio__dot" aria-hidden="true" /><span>Inactive</span></label>
    </div>
  ) : (isEdit ? (
    <div className="bf-radios" role="radiogroup" aria-label="Status">
      <label className="bf-radio"><input type="radio" name="branch-status" checked={form.status === 'Active'} onChange={() => set('status', 'Active')} /><span className="bf-radio__dot" aria-hidden="true" /><span>Active</span></label>
      <label className="bf-radio"><input type="radio" name="branch-status" checked={form.status === 'Inactive'} onChange={() => set('status', 'Inactive')} /><span className="bf-radio__dot" aria-hidden="true" /><span>Inactive</span></label>
    </div>
  ) : null);

  return (
    <div className="cbranch-page">
      <section className="cbranch-header-card">
        <div className="cbranch-breadcrumb">
          <button type="button" className="cbranch-breadcrumb__link" onClick={onBack}>Branch</button>
          <span className="cbranch-breadcrumb__sep">&gt;</span>
          <span className="cbranch-breadcrumb__current">{title}</span>
        </div>
      </section>

      <section className="cbranch-form-card">
        {(isEdit || isView) && (
          <div className="cbranch-tabs" role="tablist" aria-label="Branch form tabs">
            <button type="button" role="tab" aria-selected={activeTab === 'basic'} className={`cbranch-tab${activeTab === 'basic' ? ' cbranch-tab--active' : ''}`} onClick={() => setActiveTab('basic')}>Basic Info</button>
            <button type="button" role="tab" aria-selected={activeTab === 'history'} className={`cbranch-tab${activeTab === 'history' ? ' cbranch-tab--active' : ''}`} onClick={() => setActiveTab('history')}>History</button>
          </div>
        )}

        {(!isEdit && !isView) || activeTab === 'basic' ? (
          <>
            <h2 className="cbranch-section-title">Basic Details</h2>
            <div className="cbranch-grid">
              <Field label="Branch Name" required={!isView} error={errors.branchName} fieldKey="branchName">
                {isView ? <ReadValue value={form.branchName} /> : <input className={`cbranch-input${errors.branchName ? ' cbranch-input--err' : ''}`} placeholder="Enter Branch Name" value={form.branchName} onChange={(e) => set('branchName', e.target.value)} />}
              </Field>
              <Field label="Branch Code" required={!isView} error={errors.branchCode} fieldKey="branchCode">
                {isView ? <ReadValue value={form.branchCode} /> : <input className={`cbranch-input${errors.branchCode ? ' cbranch-input--err' : ''}`} placeholder="Enter Branch Code" value={form.branchCode} onChange={(e) => set('branchCode', e.target.value)} />}
              </Field>
              <Field label="Phone" required={false} error={errors.phone} fieldKey="phone">
                {phoneBlock}
              </Field>

              <Field label="Branch Contact Person" required={!isView} error={errors.contactPerson} fieldKey="contactPerson">
                {isView ? <ReadValue value={form.contactPerson} /> : <input className={`cbranch-input${errors.contactPerson ? ' cbranch-input--err' : ''}`} placeholder="Enter Branch Contact Person" value={form.contactPerson} onChange={(e) => set('contactPerson', e.target.value)} />}
              </Field>
              <Field label="Country" required={!isView} error={errors.country} fieldKey="country">
                {isView ? <ReadValue value={form.country} /> : <Dropdown id="cbranch-country" label="Country" options={countryOptions} value={form.country} placeholder="Select Country" onChange={onCountryChange} className="cbranch-dd" searchable={true} searchPlaceholder="Search..." />}
              </Field>
              <Field label="State" required={!isView} error={errors.state} fieldKey="state">
                {renderState()}
              </Field>

              <Field label="City" required={!isView} error={errors.city} fieldKey="city">
                {renderCity()}
              </Field>
              <Field label="Zip Code" required={!isView} error={errors.zipCode} fieldKey="zipCode">
                {isView ? <ReadValue value={form.zipCode} /> : <input className={`cbranch-input${errors.zipCode ? ' cbranch-input--err' : ''}`} placeholder="Enter Zip Code" value={form.zipCode} onChange={(e) => set('zipCode', e.target.value)} />}
              </Field>
              {(isView || isEdit) ? (
                <Field label="Status" required={isEdit} error={errors.status} fieldKey="status">
                  {statusBlock}
                </Field>
              ) : (
                <Field label="Address" required={!isView} error={errors.address} fieldKey="address">
                  <textarea className={`cbranch-input bf-textarea${errors.address ? ' cbranch-input--err' : ''}`} placeholder="Enter Address" value={form.address} onChange={(e) => set('address', e.target.value)} rows={3} />
                </Field>
              )}

              {(isView || isEdit) ? (
                <Field label="Address" required={!isView} error={errors.address} fieldKey="address">
                  {isView ? <ReadValue value={form.address} multiline /> : <textarea className={`cbranch-input bf-textarea${errors.address ? ' cbranch-input--err' : ''}`} placeholder="Enter Address" value={form.address} onChange={(e) => set('address', e.target.value)} rows={3} />}
                </Field>
              ) : null}
            </div>

            <h2 className="cbranch-section-title bf-section-gap">Settings</h2>
            <div className="cbranch-grid">
              <Field label="Time zone" required={!isView} error={errors.timezone} fieldKey="timezone">
                {isView ? <ReadValue value={form.timezone} /> : <Dropdown id="cbranch-timezone" label="Time zone" options={timezoneOptions} value={form.timezone} placeholder="Select timezone" onChange={(v) => set('timezone', v)} className="cbranch-dd" searchable={true} searchPlaceholder="Search timezone" />}
              </Field>
              <Field label="Default currency" required={!isView} error={errors.defaultCurrency} fieldKey="defaultCurrency">
                {isView ? <ReadValue value={(CURRENCY_OPTIONS.find((o) => o.value === form.defaultCurrency) || {}).label || form.defaultCurrency} /> : <CurrencyDropdown value={form.defaultCurrency} onChange={(v) => set('defaultCurrency', v)} disabled={false} error={errors.defaultCurrency} />}
              </Field>
            </div>

            {!isView && (
              <>
                <div className="cbranch-divider" />
                <div className="cbranch-actions">
                  <button type="button" className="cbranch-create-btn" onClick={isCreate ? onCreate : onUpdate} disabled={saving}>{isCreate ? (saving ? 'Creating...' : 'Create') : (saving ? 'Updating...' : 'Update')}</button>
                  <button type="button" className="cbranch-cancel-btn" onClick={onBack} disabled={saving}>Cancel</button>
                </div>
              </>
            )}
          </>
        ) : (
          <div className="bf-history">
            {history.length === 0 ? (
              <div className="cbranch-history-empty"><p className="cbranch-history-empty__text">No history yet</p></div>
            ) : (
              <div className="bf-history-list">
                {history.map((h, i) => (
                  <div className="bf-history-item" key={`${h.at}-${i}`}>
                    <div className="bf-history-meta">
                      <span className="bf-history-time">{formatBranchUpdatedBy(h.by, h.at)}</span>
                    </div>
                    <div className="bf-history-body">
                      <span className="bf-history-field">{h.field || h.action || 'Change'}</span>
                      {h.field ? <span className="bf-history-change">: <span className="bf-history-old">{h.oldValue || '-'}</span> <span className="bf-history-arrow">→</span> <span className="bf-history-new">{h.newValue || '-'}</span></span> : null}
                      {!h.field && h.action ? <span className="bf-history-change">: {h.action}</span> : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}


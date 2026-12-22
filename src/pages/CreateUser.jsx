import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Dropdown from '../components/Dropdown';
import Toast, { useToast } from '../components/Toast';
import { COUNTRY_CODES, DEFAULT_COUNTRY_CODE } from '../data/countryCodes';
import { loadUsers, saveUsers, getNextUserId } from '../data/users';
import { loadBranches } from '../data/branches';
import './CreateUser.css';

const ROLE_OPTIONS = ['QA Admin', 'new1', 'new', 'vendor cs', 'designer 1', 'Purchase', 'Designer', 'Sales', 'Finance', 'Client Success', 'Admin'];
const DEPARTMENT_OPTIONS = ['Sales'];
const TIMEZONE_OPTIONS = [
  'UTC', 'GMT (UTC+0)', 'CET (UTC+1)', 'EET (UTC+2)', 'IST (UTC+5:30)', 'SGT (UTC+8)', 'JST (UTC+9)',
  'AEST (UTC+10)', 'PST (UTC-8)', 'MST (UTC-7)', 'CST (UTC-6)', 'EST (UTC-5)',
];

function Chevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="6 9 12 15 18 9" />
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
    <div className="cuser-phone-menu" ref={menuRef} style={{ left: pos.left, top: pos.top, width: pos.width, maxHeight: pos.maxHeight }}>
      <div className="cuser-phone-menu__search-wrap">
        <input ref={searchRef} className="cuser-phone-menu__search" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="cuser-phone-menu__options">
        {filtered.map((c) => {
          const isSel = selected.name === c.name && selected.code === c.code;
          return (
            <button type="button" key={`${c.name}-${c.code}`} className={`cuser-phone-menu__option${isSel ? ' cuser-phone-menu__option--selected' : ''}`} onClick={() => { onChange(c); setOpen(false); }}>
              <span className="cuser-phone-menu__flag" aria-hidden="true">{c.flag}</span>
              <span className="cuser-phone-menu__name">{c.name}</span>
              <span className="cuser-phone-menu__code">({c.code})</span>
            </button>
          );
        })}
        {filtered.length === 0 && <div className="cuser-phone-menu__empty">No results</div>}
      </div>
    </div>
  );

  return (
    <>
      <button type="button" ref={triggerRef} className={`cuser-phone-trigger${open ? ' cuser-phone-trigger--open' : ''}`} onClick={() => { setSearch(''); setOpen((p) => !p); }} aria-label="Country code" aria-haspopup="listbox" aria-expanded={open}>
        <span className="cuser-phone-trigger__flag" aria-hidden="true">{selected.flag}</span>
        <span className="cuser-phone-trigger__code">{selected.code}</span>
        <span className="cuser-phone-trigger__chev"><Chevron /></span>
      </button>
      {typeof document !== 'undefined' && menu ? createPortal(menu, document.body) : null}
    </>
  );
}

export default function CreateUser({ onBack, onSaved }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState(DEFAULT_COUNTRY_CODE);
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('');
  const [department, setDepartment] = useState('');
  const [branch, setBranch] = useState('');
  const [timezone, setTimezone] = useState('');
  const [errors, setErrors] = useState({});

  const branchOptions = useMemo(() => {
    return loadBranches()
      .map((b) => String(b.branchName || b.name || b.id || '').trim())
      .filter(Boolean)
      .map((name) => ({ value: name, label: name }));
  }, []);

  const setErr = (k, m) => setErrors((p) => ({ ...p, [k]: m }));

  const validate = () => {
    const next = {};
    if (!firstName.trim()) next.firstName = 'First Name is required.';
    if (!lastName.trim()) next.lastName = 'Last Name is required.';
    if (!email.trim()) next.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email.';
    if (!phone.trim()) next.phone = 'Phone is required.';
    else if (!/^[0-9\s-]{6,20}$/.test(phone.trim())) next.phone = 'Enter a valid phone number.';
    if (!role) next.role = 'Role is required.';
    if (!department) next.department = 'Department is required.';
    if (!branch) next.branch = 'Branch is required.';
    if (!timezone) next.timezone = 'Timezone is required.';
    setErrors(next);
    const keys = Object.keys(next);
    if (keys.length > 0) {
      const el = document.querySelector('[data-cuser-err="' + keys[0] + '"]');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return keys.length === 0;
  };

  const onCreate = () => {
    if (!validate()) return;
    const rows = loadUsers();
    const record = {
      userId: getNextUserId(rows),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phoneCountry: country.code,
      phoneCountryName: country.name,
      phone: phone.trim(),
      role,
      department,
      branch: branch.trim(),
      timezone,
      status: 'Active',
      updatedBy: 'Admin',
      createdAt: new Date().toISOString(),
    };
    saveUsers([record, ...rows]);
    try { sessionStorage.setItem('loomwise-user-toast', 'created'); } catch { /* ignore */ }
    onSaved();
  };

  return (
    <div className="cuser-page">
      <section className="cuser-header-card">
        <div className="cuser-breadcrumb">
          <button type="button" className="cuser-breadcrumb__link" onClick={onBack}>Users</button>
          <span className="cuser-breadcrumb__sep">&gt;</span>
          <span className="cuser-breadcrumb__current">New User</span>
        </div>
      </section>

      <section className="cuser-form-card">
        <h2 className="cuser-section-title">Basic Details</h2>
        <div className="cuser-grid">
          <div className="cuser-field" data-cuser-err="firstName">
            <label className="cuser-label">First Name<span className="cuser-req">*</span></label>
            <input className={`cuser-input${errors.firstName ? ' cuser-input--err' : ''}`} placeholder="Enter First Name" value={firstName} onChange={(e) => { setFirstName(e.target.value); setErr('firstName', ''); }} />
            {errors.firstName && <p className="cuser-error">{errors.firstName}</p>}
          </div>
          <div className="cuser-field" data-cuser-err="lastName">
            <label className="cuser-label">Last Name<span className="cuser-req">*</span></label>
            <input className={`cuser-input${errors.lastName ? ' cuser-input--err' : ''}`} placeholder="Enter Last Name" value={lastName} onChange={(e) => { setLastName(e.target.value); setErr('lastName', ''); }} />
            {errors.lastName && <p className="cuser-error">{errors.lastName}</p>}
          </div>
          <div className="cuser-field" data-cuser-err="email">
            <label className="cuser-label">Email<span className="cuser-req">*</span></label>
            <input className={`cuser-input${errors.email ? ' cuser-input--err' : ''}`} placeholder="Enter Email" value={email} onChange={(e) => { setEmail(e.target.value); setErr('email', ''); }} />
            {errors.email && <p className="cuser-error">{errors.email}</p>}
          </div>

          <div className="cuser-field" data-cuser-err="phone">
            <label className="cuser-label">Phone<span className="cuser-req">*</span></label>
            <div className={`cuser-phone${errors.phone ? ' cuser-phone--err' : ''}`}>
              <PhoneCountryPicker value={country} onChange={(c) => setCountry(c)} />
              <input className="cuser-phone__input" placeholder="Enter Phone Number" value={phone} onChange={(e) => { setPhone(e.target.value.replace(/[^0-9\s-]/g, '')); setErr('phone', ''); }} inputMode="numeric" />
            </div>
            {errors.phone && <p className="cuser-error">{errors.phone}</p>}
          </div>
          <div className="cuser-field" data-cuser-err="role">
            <label className="cuser-label">Role<span className="cuser-req">*</span></label>
            <Dropdown id="cuser-role" label="Role" options={ROLE_OPTIONS.map((v) => ({ value: v, label: v }))} value={role} placeholder="Select Role" onChange={(v) => { setRole(v); setErr('role', ''); }} className="cuser-dd" />
            {errors.role && <p className="cuser-error">{errors.role}</p>}
          </div>
          <div className="cuser-field" data-cuser-err="department">
            <label className="cuser-label">Department<span className="cuser-req">*</span></label>
            <Dropdown id="cuser-dept" label="Department" options={DEPARTMENT_OPTIONS.map((v) => ({ value: v, label: v }))} value={department} placeholder="Select Department" onChange={(v) => { setDepartment(v); setErr('department', ''); }} className="cuser-dd" />
            {errors.department && <p className="cuser-error">{errors.department}</p>}
          </div>

          <div className="cuser-field" data-cuser-err="branch">
            <label className="cuser-label">Branch<span className="cuser-req">*</span></label>
            <Dropdown id="cuser-branch" label="Branch" options={branchOptions} value={branch} placeholder="Select Branch" onChange={(v) => { setBranch(v); setErr('branch', ''); }} className="cuser-dd" />
            {errors.branch && <p className="cuser-error">{errors.branch}</p>}
          </div>
          <div className="cuser-field" data-cuser-err="timezone">
            <label className="cuser-label">Timezone<span className="cuser-req">*</span></label>
            <Dropdown id="cuser-timezone" label="Timezone" options={TIMEZONE_OPTIONS.map((v) => ({ value: v, label: v }))} value={timezone} placeholder="Select Timezone" onChange={(v) => { setTimezone(v); setErr('timezone', ''); }} className="cuser-dd" />
            {errors.timezone && <p className="cuser-error">{errors.timezone}</p>}
          </div>
        </div>

        <div className="cuser-form-footer">
          <button type="button" className="cuser-create-btn" onClick={onCreate}>Create</button>
        </div>
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

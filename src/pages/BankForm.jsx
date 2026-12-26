
import { useEffect, useMemo, useRef, useState } from 'react';
import Dropdown from '../components/Dropdown';
import MultiSelectDropdown from '../components/MultiSelectDropdown';
import Toast, { useToast } from '../components/Toast';
import { useAuth } from '../auth/AuthContext.jsx';
import { COUNTRY_CODES } from '../data/countryCodes';
import { getStatesForCountry, getCitiesForState } from '../data/locationData';
import { loadBranches } from '../data/branches';
import { getBankById, getNextBankId, loadBanks, saveBanks, validateBankForm } from '../data/banks';
import './CreateBank.css';
import './BankForm.css';

const ACCOUNT_TYPES = ['Saving', 'Checking', 'Current'];

function Field({ label, required, error, htmlFor, children, fieldKey }) {
  return (
    <div className="cbank-field" data-cbank-err={fieldKey || undefined}>
      <label className="cbank-label" htmlFor={htmlFor}>{label}{required ? <span className="cbank-req">*</span> : null}</label>
      {children}
      {error ? <p className="cbank-error">{error}</p> : null}
    </div>
  );
}

function ReadValue({ value }) {
  const v = String(value ?? '').trim();
  return <div className="cbank-input cbank-input--readonly bf-read">{v || '-'}</div>;
}

function ChipList({ values }) {
  const list = Array.isArray(values) ? values.filter(Boolean) : [];
  if (!list.length) return <div className="cbank-input cbank-input--readonly bf-read">-</div>;
  return (
    <div className="cbank-input cbank-input--readonly bf-read bf-chipwrap">
      {list.map((v) => <span key={v} className="bf-chip">{v}</span>)}
    </div>
  );
}

function normalizeInitial(bank) {
  return {
    bankId: bank?.bankId || '',
    bankName: bank?.bankName || '',
    routingAch: bank?.routingAch || '',
    routingWire: bank?.routingWire || '',
    accountNumber: bank?.accountNumber || '',
    swiftBic: bank?.swiftBic || '',
    accountType: bank?.accountType || '',
    branches: Array.isArray(bank?.branches) ? bank.branches : [],
    country: bank?.country || '',
    state: bank?.state || '',
    city: bank?.city || '',
    address1: bank?.address1 || '',
    address2: bank?.address2 || '',
    zipCode: bank?.zipCode || '',
    status: bank?.status === 'Inactive' ? 'Inactive' : 'Active',
  };
}

export default function BankForm({ mode, bankId, onBack, onSaved }) {
  const { user } = useAuth() || {};
  const { toast, showToast, hideToast } = useToast(2800);
  const isView = mode === 'view';
  const isEdit = mode === 'edit';
  const isCreate = mode === 'create';
  const existing = useMemo(() => (isCreate ? null : getBankById(bankId)), [isCreate, bankId]);
  const [form, setForm] = useState(() => {
    if (isCreate) return normalizeInitial({ bankId: getNextBankId(loadBanks()) });
    return normalizeInitial(existing || {});
  });
  const [errors, setErrors] = useState({});
  const savingRef = useRef(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    try {
      const flag = sessionStorage.getItem('loomwise-bank-toast');
      if (flag === 'updated') { sessionStorage.removeItem('loomwise-bank-toast'); showToast({ type: 'success', message: 'Bank updated successfully' }); }
    } catch {}
  }, [showToast]);

  const branchOptions = useMemo(() => {
    const rows = loadBranches();
    const opts = rows
      .filter((b) => b.status !== 'Inactive')
      .map((b) => {
        const name = String(b.branchName || b.name || b.id || '').trim();
        return name ? { value: name, label: name } : null;
      })
      .filter(Boolean);
    // keep already-selected names visible (inactive or legacy)
    for (const sel of (Array.isArray(form.branches) ? form.branches : [])) {
      const name = String(sel || '').trim();
      if (name && !opts.some((o) => o.value === name)) opts.push({ value: name, label: name });
    }
    return opts;
  }, [form.branches]);

  const countryOptions = useMemo(() => COUNTRY_CODES.map((c) => ({ value: c.name, label: c.name })), []);
  const stateOptions = useMemo(() => getStatesForCountry(form.country).map((s) => ({ value: s, label: s })), [form.country]);
  const cityOptions = useMemo(() => getCitiesForState(form.country, form.state).map((c) => ({ value: c, label: c })), [form.country, form.state]);
  const hasStateData = stateOptions.length > 0;
  const hasCityData = cityOptions.length > 0;

  const set = (k, v) => { setForm((p) => ({ ...p, [k]: v })); setErrors((p) => ({ ...p, [k]: '' })); };

  const onCountryChange = (v) => {
    setForm((p) => ({ ...p, country: v, state: '', city: '' }));
    setErrors((p) => ({ ...p, country: '', state: '', city: '' }));
  };
  const onStateChange = (v) => {
    setForm((p) => ({ ...p, state: v, city: '' }));
    setErrors((p) => ({ ...p, state: '', city: '' }));
  };

  if (!isCreate && !existing) {
    return (
      <div className="cbank-page">
        <section className="cbank-header-card">
          <div className="cbank-breadcrumb">
            <button type="button" className="cbank-breadcrumb__link" onClick={onBack}>Bank</button>
            <span className="cbank-breadcrumb__sep">&gt;</span>
            <span className="cbank-breadcrumb__current">{isView ? 'View Bank' : 'Edit Bank'}</span>
          </div>
        </section>
        <section className="cbank-form-card">
          <h2 className="cbank-section-title">Bank not found</h2>
          <p className="bf-muted">The bank you are looking for does not exist or was removed.</p>
          <div style={{ marginTop: 16 }}><button type="button" className="cbank-cancel-btn" onClick={onBack}>Back to Bank</button></div>
        </section>
      </div>
    );
  }

  const title = isCreate ? 'New Bank' : isView ? 'View Bank' : 'Edit Bank';

  const scrollToFirst = (errs) => {
    const keys = ['bankName','routingAch','routingWire','accountNumber','swiftBic','accountType','branches','country','state','city','address1','address2','zipCode','status'];
    const first = keys.find((k) => errs[k]);
    if (!first) return;
    const el = document.querySelector(`[data-cbank-err="${first}"]`);
    if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const submit = () => {
    if (savingRef.current || isView) return;
    const errs = validateBankForm(form, { excludeBankId: isEdit ? existing.bankId : null });
    setErrors(errs);
    if (Object.keys(errs).length) { scrollToFirst(errs); return; }
    savingRef.current = true; setSaving(true);
    const now = new Date().toISOString();
    const actor = user?.email || user?.name || 'Admin';
    const rows = loadBanks();
    if (isCreate) {
      const record = {
        bankId: getNextBankId(rows),
        bankName: String(form.bankName).trim().replace(/\s+/g, ' '),
        routingAch: String(form.routingAch).trim(),
        routingWire: String(form.routingWire).trim(),
        accountNumber: String(form.accountNumber).trim(),
        swiftBic: String(form.swiftBic).trim(),
        accountType: form.accountType,
        branches: [...form.branches],
        country: form.country,
        state: String(form.state).trim(),
        city: String(form.city).trim(),
        address1: String(form.address1).trim(),
        address2: String(form.address2).trim(),
        zipCode: String(form.zipCode).trim(),
        status: 'Active',
        createdBy: actor,
        createdAt: now,
        updatedBy: actor,
        updatedAt: now,
      };
      saveBanks([record, ...rows]);
      try { sessionStorage.setItem('loomwise-bank-toast', 'created'); } catch {}
      onSaved();
      return;
    }
    // edit
    const next = rows.map((r) => r.bankId === existing.bankId ? {
      ...r,
      bankName: String(form.bankName).trim().replace(/\s+/g, ' '),
      routingAch: String(form.routingAch).trim(),
      routingWire: String(form.routingWire).trim(),
      accountNumber: String(form.accountNumber).trim(),
      swiftBic: String(form.swiftBic).trim(),
      accountType: form.accountType,
      branches: [...form.branches],
      country: form.country,
      state: String(form.state).trim(),
      city: String(form.city).trim(),
      address1: String(form.address1).trim(),
      address2: String(form.address2).trim(),
      zipCode: String(form.zipCode).trim(),
      status: form.status === 'Inactive' ? 'Inactive' : 'Active',
      updatedBy: actor,
      updatedAt: now,
    } : r);
    saveBanks(next);
    try { sessionStorage.setItem('loomwise-bank-toast', 'updated'); } catch {}
    onSaved();
  };

  const renderState = () => {
    if (isView) return <ReadValue value={form.state} />;
    if (!form.country || !hasStateData) {
      return <input className={`cbank-input${errors.state ? ' cbank-input--err' : ''}`} placeholder={form.country ? 'Enter State' : 'Select State'} value={form.state} disabled={!form.country} onChange={(e) => set('state', e.target.value)} />;
    }
    return <Dropdown id="bank-state" label="State" options={stateOptions} value={form.state} placeholder="Select State" onChange={onStateChange} className="cbank-dd" searchable={true} searchPlaceholder="Search..." />;
  };
  const renderCity = () => {
    if (isView) return <ReadValue value={form.city} />;
    if (!form.state || !hasCityData) {
      return <input className={`cbank-input${errors.city ? ' cbank-input--err' : ''}`} placeholder={form.state ? 'Enter City' : 'Select City'} value={form.city} disabled={!form.state} onChange={(e) => set('city', e.target.value)} />;
    }
    return <Dropdown id="bank-city" label="City" options={cityOptions} value={form.city} placeholder="Select City" onChange={(v) => set('city', v)} className="cbank-dd" searchable={true} searchPlaceholder="Search..." />;
  };

  return (
    <div className="cbank-page">
      <section className="cbank-header-card">
        <div className="cbank-breadcrumb">
          <button type="button" className="cbank-breadcrumb__link" onClick={onBack}>Bank</button>
          <span className="cbank-breadcrumb__sep">&gt;</span>
          <span className="cbank-breadcrumb__current">{title}</span>
        </div>
      </section>

      <section className="cbank-form-card">
        {(isEdit || isView) && (
          <div className="cbank-tabs">
            <span className="cbank-tab cbank-tab--active">Basic Info</span>
          </div>
        )}
        <h2 className="cbank-section-title">Basic Details</h2>

        <div className="cbank-grid">
          <Field label="Bank ID" required={!isView} htmlFor="bank-id" fieldKey="bankId">
            <input id="bank-id" className="cbank-input cbank-input--readonly" value={form.bankId} readOnly />
          </Field>

          <Field label="Bank Name" required={!isView} error={errors.bankName} htmlFor="bank-name" fieldKey="bankName">
            {isView ? <ReadValue value={form.bankName} /> : <input id="bank-name" className={`cbank-input${errors.bankName ? ' cbank-input--err' : ''}`} placeholder="Enter Bank Name" value={form.bankName} onChange={(e) => set('bankName', e.target.value)} />}
          </Field>

          <Field label="Routing Number (ACH)" required={!isView} error={errors.routingAch} htmlFor="bank-ach" fieldKey="routingAch">
            {isView ? <ReadValue value={form.routingAch} /> : <input id="bank-ach" className={`cbank-input${errors.routingAch ? ' cbank-input--err' : ''}`} placeholder="Enter Routing Number (ACH)" value={form.routingAch} onChange={(e) => set('routingAch', e.target.value.replace(/[^0-9]/g, ''))} inputMode="numeric" />}
          </Field>

          <Field label="Routing Number (Wire Transfer)" required={!isView} error={errors.routingWire} htmlFor="bank-wire" fieldKey="routingWire">
            {isView ? <ReadValue value={form.routingWire} /> : <input id="bank-wire" className={`cbank-input${errors.routingWire ? ' cbank-input--err' : ''}`} placeholder="Enter Routing Number (Wire)" value={form.routingWire} onChange={(e) => set('routingWire', e.target.value.replace(/[^0-9]/g, ''))} inputMode="numeric" />}
          </Field>

          <Field label="Account Number/IBAN" required={!isView} error={errors.accountNumber} htmlFor="bank-acct" fieldKey="accountNumber">
            {isView ? <ReadValue value={form.accountNumber} /> : <input id="bank-acct" className={`cbank-input${errors.accountNumber ? ' cbank-input--err' : ''}`} placeholder="Enter Account Number/IBAN" value={form.accountNumber} onChange={(e) => set('accountNumber', e.target.value.replace(/[^a-zA-Z0-9]/g, ''))} />}
          </Field>

          <Field label="SWIFT/BIC" required={false} error={errors.swiftBic} htmlFor="bank-swift" fieldKey="swiftBic">
            {isView ? <ReadValue value={form.swiftBic} /> : <input id="bank-swift" className={`cbank-input${errors.swiftBic ? ' cbank-input--err' : ''}`} placeholder="Enter SWIFT/BIC" value={form.swiftBic} onChange={(e) => set('swiftBic', e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())} />}
          </Field>

          <Field label="Account Type" required={!isView} error={errors.accountType} htmlFor="bank-acct-type" fieldKey="accountType">
            {isView ? <ReadValue value={form.accountType} /> : <Dropdown id="bank-acct-type" label="Account Type" options={ACCOUNT_TYPES.map((v) => ({ value: v, label: v }))} value={form.accountType} placeholder="Select Account Type" onChange={(v) => set('accountType', v)} className="cbank-dd" />}
          </Field>

          <Field label="Branches" required={!isView} error={errors.branches} htmlFor="bank-branches" fieldKey="branches">
            {isView ? <ChipList values={form.branches} /> : <MultiSelectDropdown id="bank-branches" label="Branches" options={branchOptions} value={form.branches} placeholder="Select Branches" onChange={(v) => set('branches', v)} searchable={true} searchPlaceholder="Search..." />}
          </Field>

          <Field label="Country" required={!isView} error={errors.country} htmlFor="bank-country" fieldKey="country">
            {isView ? <ReadValue value={form.country} /> : <Dropdown id="bank-country" label="Country" options={countryOptions} value={form.country} placeholder="Select Country" onChange={onCountryChange} className="cbank-dd" searchable={true} searchPlaceholder="Search..." />}
          </Field>

          <Field label="State" required={!isView} error={errors.state} htmlFor="bank-state" fieldKey="state">
            {renderState()}
          </Field>

          <Field label="City" required={!isView} error={errors.city} htmlFor="bank-city" fieldKey="city">
            {renderCity()}
          </Field>

          <Field label="Address Line 1" required={!isView} error={errors.address1} htmlFor="bank-addr1" fieldKey="address1">
            {isView ? <ReadValue value={form.address1} /> : <input id="bank-addr1" className={`cbank-input${errors.address1 ? ' cbank-input--err' : ''}`} placeholder="Enter Address" value={form.address1} onChange={(e) => set('address1', e.target.value)} />}
          </Field>

          <Field label="Address Line 2" required={false} error={errors.address2} htmlFor="bank-addr2" fieldKey="address2">
            {isView ? <ReadValue value={form.address2} /> : <input id="bank-addr2" className="cbank-input" placeholder="Enter Address" value={form.address2} onChange={(e) => set('address2', e.target.value)} />}
          </Field>

          <Field label="Zip Code" required={!isView} error={errors.zipCode} htmlFor="bank-zip" fieldKey="zipCode">
            {isView ? <ReadValue value={form.zipCode} /> : <input id="bank-zip" className={`cbank-input${errors.zipCode ? ' cbank-input--err' : ''}`} placeholder="Enter Zip Code" value={form.zipCode} onChange={(e) => set('zipCode', e.target.value)} />}
          </Field>

          {isEdit && (
            <Field label="Status" required={true} error={errors.status} htmlFor="bank-status" fieldKey="status">
              <div className="bf-radios" role="radiogroup" aria-label="Status">
                <label className="bf-radio"><input type="radio" name="bank-status" checked={form.status === 'Active'} onChange={() => set('status', 'Active')} /><span className="bf-radio__dot" aria-hidden="true" /><span>Active</span></label>
                <label className="bf-radio"><input type="radio" name="bank-status" checked={form.status === 'Inactive'} onChange={() => set('status', 'Inactive')} /><span className="bf-radio__dot" aria-hidden="true" /><span>Inactive</span></label>
              </div>
            </Field>
          )}
        </div>

        {!isView && (
          <>
            <div className="cbank-divider" />
            <div className="cbank-actions">
              <button type="button" className="cbank-create-btn" onClick={submit} disabled={saving}>{isCreate ? (saving ? 'Creating...' : 'Create') : (saving ? 'Updating...' : 'Update')}</button>
              <button type="button" className="cbank-cancel-btn" onClick={onBack} disabled={saving}>Cancel</button>
            </div>
          </>
        )}
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

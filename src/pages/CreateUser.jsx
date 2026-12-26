import { useRef, useState } from 'react';
import CountryCodePicker from '../components/CountryCodePicker';
import Dropdown from '../components/Dropdown';
import MultiSelectDropdown from '../components/MultiSelectDropdown';
import Toast, { useToast } from '../components/Toast';
import { DEFAULT_PHONE_COUNTRY, PHONE_COUNTRIES, getPhoneCountry } from '../data/phoneCountries';
import { getBranchTimezoneLabel } from '../data/topbarBranches';
import { USER_DEPARTMENT_OPTIONS, getUserRoleOptions } from '../data/userOptions';
import { formatUserPhone, isValidUserPhone } from '../data/userPhone';
import { createUser, getNextUserId, isEmailTaken, updateUser } from '../data/users';
import '../components/UserControls.css';
import './CreateUser.css';

const TITLES = { create: 'New User', view: 'View User', edit: 'Edit User' };
const EMAIL_PATTERN = /^[^\s@,;:<>()"]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;
const FIELD_ORDER = ['firstName', 'email', 'phone', 'role', 'departments'];

const isValidEmail = (email) => EMAIL_PATTERN.test(email) && !/^\.|\.\.|\.@/.test(email);

function initialForm(user) {
  const phoneCountryIso = user?.phoneCountryIso || DEFAULT_PHONE_COUNTRY;
  return {
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    phoneCountryIso,
    phone: formatUserPhone(user?.phone, phoneCountryIso),
    extension: user?.extension || '',
    role: user?.role || '',
    departments: user?.departments || [],
  };
}

function Field({ name, label, htmlFor, required, error, children }) {
  return (
    <div className="cuser-field" data-cuser-field={name}>
      <label className="cuser-label" htmlFor={htmlFor}>{label}{required && <span className="cuser-req"> *</span>}</label>
      {children}
      {error && <p className="cuser-error" role="alert">{error}</p>}
    </div>
  );
}

function ReadOnlyInput({ id, value, muted }) {
  return <input id={id} className={`cuser-input cuser-input--readonly${muted ? ' cuser-input--muted' : ''}`} value={value || '-'} readOnly />;
}

function formatHistoryDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
}

function UserHistory({ history }) {
  if (history.length === 0) return <p className="cuser-empty">No history found</p>;
  return (
    <div className="cuser-history-wrap">
      <table className="cuser-history">
        <thead><tr><th>Date</th><th>Field</th><th>Old Value</th><th>New Value</th></tr></thead>
        <tbody>
          {history.map((entry, index) => (
            <tr key={`${entry.date}-${entry.field}-${index}`}>
              <td>{formatHistoryDate(entry.date)}</td>
              <td>{entry.field}</td>
              <td>{entry.oldValue || '-'}</td>
              <td>{entry.newValue || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function CreateUser({ mode = 'create', user = null, branch = '', onBack, onSaved }) {
  const { toast, showToast, hideToast } = useToast(5000);
  const [form, setForm] = useState(() => initialForm(user));
  const [userId, setUserId] = useState(() => user?.userId || getNextUserId());
  const [errors, setErrors] = useState({});
  const [activeTab, setActiveTab] = useState('info');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const isCreate = mode === 'create';
  const isView = mode === 'view';
  const required = !isView;

  const breadcrumb = (
    <div className="cuser-breadcrumb">
      <button type="button" className="cuser-breadcrumb__link" onClick={onBack}>Users</button>
      <svg className="cuser-breadcrumb__sep" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18" /></svg>
      <span className="cuser-breadcrumb__current">{TITLES[mode]}</span>
    </div>
  );

  if (!isCreate && !user) {
    return (
      <div className="cuser-page">
        <section className="cuser-header-card">{breadcrumb}</section>
        <section className="cuser-form-card">
          <p className="cuser-empty">User not found</p>
          <button type="button" className="cuser-back-link" onClick={onBack}>Back to Users</button>
        </section>
      </div>
    );
  }

  const branchName = isCreate ? branch : user.branch;
  const branchTimezone = isCreate ? getBranchTimezoneLabel(branch) : user.timezone;
  const country = getPhoneCountry(form.phoneCountryIso);
  const roleOptions = (() => {
    const opts = getUserRoleOptions();
    if (form.role && !opts.some((o) => o.value === form.role)) {
      return [{ value: form.role, label: form.role }, ...opts];
    }
    return opts;
  })();

  const update = (patch, errorKey) => {
    setForm((prev) => ({ ...prev, ...patch }));
    if (errorKey) setErrors((prev) => ({ ...prev, [errorKey]: '' }));
  };

  const showErrors = (next) => {
    setErrors(next);
    const first = FIELD_ORDER.find((name) => next[name]);
    const field = first && document.querySelector(`[data-cuser-field="${first}"]`);
    if (!field) return;
    field.scrollIntoView({ behavior: 'smooth', block: 'center' });
    field.querySelector(first === 'phone' ? '.cuser-phone__input' : 'input, button')?.focus({ preventScroll: true });
  };

  const validate = () => {
    const next = {};
    const email = form.email.trim();
    if (!form.firstName.trim()) next.firstName = 'First Name is required.';
    if (isCreate) {
      if (!email) next.email = 'Email is required.';
      else if (!isValidEmail(email)) next.email = 'Enter a valid email address.';
      else if (isEmailTaken(email)) next.email = 'This email is already used by another user.';
    }
    if (form.phone.trim() && !isValidUserPhone(form.phone, form.phoneCountryIso)) next.phone = `Enter a valid phone number for ${country.name}.`;
    else if (!form.phone.trim() && form.extension) next.phone = 'Enter the phone number for this extension.';
    if (!form.role) next.role = 'Role is required.';
    if (form.departments.length === 0) next.departments = 'Department is required.';
    return next;
  };

  const save = async (event) => {
    event.preventDefault();
    if (isView || savingRef.current) return;
    const invalid = validate();
    showErrors(invalid);
    if (Object.keys(invalid).length > 0) return;

    savingRef.current = true;
    setSaving(true);
    const fields = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      phoneCountryIso: form.phoneCountryIso,
      phoneCountry: country.dialCode,
      phoneCountryName: country.name,
      phone: formatUserPhone(form.phone, form.phoneCountryIso),
      extension: form.extension,
      role: form.role,
      departments: form.departments,
    };
    try {
      if (isCreate) await createUser(userId, { ...fields, email: form.email.trim(), branch: branchName, timezone: branchTimezone });
      else await updateUser(user.id, fields);
      try { sessionStorage.setItem('loomwise-user-toast', isCreate ? 'created' : 'updated'); } catch { /* the save itself succeeded */ }
      onSaved();
    } catch (error) {
      savingRef.current = false;
      setSaving(false);
      if (error.field === 'email') showErrors({ email: error.message });
      if (error.field === 'userId') setUserId(getNextUserId());
      showToast({ type: 'error', message: error.message || 'The user could not be saved. Please try again.' });
    }
  };

  const phoneControl = (
    <div className="cuser-phone-row">
      <div className={`cuser-phone${errors.phone ? ' cuser-phone--err' : ''}${isView ? ' cuser-phone--readonly' : ''}`}>
        <CountryCodePicker
          className="cuser-phone__picker"
          menuClassName="user-menu"
          countries={PHONE_COUNTRIES}
          valueIso2={country.iso2}
          onChange={(next) => update({ phoneCountryIso: next.iso2.toUpperCase() }, 'phone')}
          searchPlaceholder="Search..."
          showParentheses
          upDownChevron
          closeOnEscape
          flip
          disabled={isView}
        />
        <input
          id="cuser-phone"
          className="cuser-phone__input"
          type="tel"
          placeholder={isView ? '-' : 'Enter phone number'}
          value={form.phone}
          readOnly={isView}
          onChange={(e) => update({ phone: e.target.value.replace(/[^0-9+()\s.-]/g, '') }, 'phone')}
          onBlur={() => update({ phone: formatUserPhone(form.phone, form.phoneCountryIso) })}
        />
      </div>
      <input
        className="cuser-input cuser-ext"
        aria-label="Extension"
        title="Extension"
        placeholder="Ext"
        inputMode="numeric"
        maxLength={10}
        value={form.extension}
        readOnly={isView}
        onChange={(e) => update({ extension: e.target.value.replace(/\D/g, '') }, 'phone')}
      />
    </div>
  );

  return (
    <div className="cuser-page">
      <section className={`cuser-header-card${isCreate ? '' : ' cuser-header-card--nav'}`}>
        {breadcrumb}
        {!isCreate && (
          <div className="cuser-tabs" role="tablist">
            {[['info', 'Basic Info'], ['history', 'History']].map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={activeTab === key} className={`cuser-tab${activeTab === key ? ' cuser-tab--active' : ''}`} onClick={() => setActiveTab(key)}>{label}</button>
            ))}
          </div>
        )}
      </section>

      {activeTab === 'history' ? (
        <section className="cuser-form-card">
          <h2 className="cuser-section-title">History</h2>
          <UserHistory history={user.history} />
        </section>
      ) : (
        <form className="cuser-form-card" noValidate onSubmit={save} aria-busy={saving}>
          <h2 className="cuser-section-title">Basic Details</h2>
          <fieldset className="cuser-fieldset" disabled={saving}>
            <div className="cuser-grid">
              <Field label={isCreate ? 'User Id' : 'User ID'} htmlFor="cuser-id">
                <ReadOnlyInput id="cuser-id" value={userId} muted={isCreate} />
              </Field>
              <Field name="firstName" label={isView ? 'Name' : 'First Name'} htmlFor="cuser-first" required={required} error={errors.firstName}>
                {isView ? <ReadOnlyInput id="cuser-first" value={form.firstName} /> : (
                  <input id="cuser-first" className={`cuser-input${errors.firstName ? ' cuser-input--err' : ''}`} placeholder="Enter Name" value={form.firstName} onChange={(e) => update({ firstName: e.target.value }, 'firstName')} />
                )}
              </Field>
              <Field label="Last Name" htmlFor="cuser-last">
                {isView ? <ReadOnlyInput id="cuser-last" value={form.lastName} /> : (
                  <input id="cuser-last" className="cuser-input" placeholder="Enter Last Name" value={form.lastName} onChange={(e) => update({ lastName: e.target.value })} />
                )}
              </Field>

              <Field name="email" label="Email" htmlFor="cuser-email" required={isCreate} error={errors.email}>
                {isCreate ? (
                  <input id="cuser-email" type="email" className={`cuser-input${errors.email ? ' cuser-input--err' : ''}`} placeholder="Enter Email" value={form.email} onChange={(e) => update({ email: e.target.value }, 'email')} />
                ) : <ReadOnlyInput id="cuser-email" value={form.email} />}
              </Field>
              <Field name="phone" label="Phone" htmlFor="cuser-phone" error={errors.phone}>{phoneControl}</Field>
              <Field name="role" label="Role" htmlFor="cuser-role" required={required} error={errors.role}>
                {isView ? <ReadOnlyInput id="cuser-role" value={form.role} /> : (
                  <Dropdown
                    id="cuser-role"
                    label="Role"
                    options={roleOptions}
                    value={form.role}
                    placeholder="Enter Role"
                    onChange={(role) => update({ role }, 'role')}
                    className={`user-select${errors.role ? ' user-select--err' : ''}`}
                    menuClassName="user-menu"
                    searchable
                    searchPlaceholder="Search..."
                    closeOnEscape
                  />
                )}
              </Field>

              <Field name="departments" label="Department" htmlFor="cuser-dept" required={required} error={errors.departments}>
                {isView ? (
                  <div className="cuser-input cuser-input--readonly cuser-chips">
                    {form.departments.length > 0 ? form.departments.map((name) => <span key={name} className="cuser-chip">{name}</span>) : '-'}
                  </div>
                ) : (
                  <MultiSelectDropdown
                    id="cuser-dept"
                    label="Department"
                    options={USER_DEPARTMENT_OPTIONS}
                    value={form.departments}
                    placeholder="Select departments"
                    onChange={(departments) => update({ departments }, 'departments')}
                    className={`user-select${errors.departments ? ' user-select--err' : ''}`}
                    menuClassName="user-menu"
                    closeOnEscape
                  />
                )}
              </Field>
              <Field label="Branch" htmlFor="cuser-branch"><ReadOnlyInput id="cuser-branch" value={branchName} /></Field>
              <Field label="Branch Timezone" htmlFor="cuser-timezone"><ReadOnlyInput id="cuser-timezone" value={branchTimezone} /></Field>
            </div>
          </fieldset>

          {!isView && (
            <div className="cuser-form-footer">
              <button type="submit" className="cuser-create-btn" disabled={saving}>
                {saving && <span className="cuser-spinner" aria-hidden="true" />}
                {isCreate ? (saving ? 'Creating...' : 'Create') : (saving ? 'Updating...' : 'Update')}
              </button>
              <button type="button" className="cuser-cancel-btn" onClick={onBack} disabled={saving}>Cancel</button>
            </div>
          )}
        </form>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}


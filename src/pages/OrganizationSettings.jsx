import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Dropdown from '../components/Dropdown';
import MultiSelectDropdown from '../components/MultiSelectDropdown';
import Toast, { useToast } from '../components/Toast';
import { useAuth } from '../auth/AuthContext.jsx';
import { COUNTRY_CODES, DEFAULT_COUNTRY_CODE } from '../data/countryCodes';
import { loadOrgSettings, saveOrgSettings, DEFAULT_ORG_SETTINGS } from '../data/orgSettings';
import './OrganizationSettings.css';

const DATE_FORMATS = ['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD'];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR'];
const YES_NO = ['Yes', 'No'];

function isValidEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
function isValidUrl(v) { try { const u = new URL(v); return u.protocol === 'http:' || u.protocol === 'https:'; } catch { return false; } }
function isValidIpv4(v) {
  const m = v.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  return m.slice(1).every((p) => Number(p) >= 0 && Number(p) <= 255);
}
function fmtDateTime(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yyyy = d.getFullYear();
  let h = d.getHours(); const ampm = h >= 12 ? 'PM' : 'AM'; h = h % 12; if (h === 0) h = 12;
  return `${mm}/${dd}/${yyyy} ${String(h).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')} ${ampm}`;
}
function display(v) { return v && String(v).trim() ? v : '-'; }

function UpDown() {
  return (<svg width="14" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="7 15 12 20 17 15"/><polyline points="7 9 12 4 17 9"/></svg>);
}
function EyeIcon() {
  return (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>);
}
function ExtLinkIcon() {
  return (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>);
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
    return c.name.toLowerCase().includes(q) || c.code.includes(q);
  });
  const updatePos = () => {
    const rect = triggerRef.current?.getBoundingClientRect(); if (!rect) return;
    const desired = 320; const below = window.innerHeight - rect.bottom - 8; const above = rect.top - 8;
    const openAbove = below < desired && above > below;
    const maxH = Math.max(180, Math.min(desired, openAbove ? above : below));
    setPos({ left: rect.left, top: openAbove ? Math.max(8, rect.top - maxH - 8) : rect.bottom + 8, width: Math.max(320, rect.width), maxHeight: maxH });
  };
  useEffect(() => { if (!open) return undefined; updatePos(); window.addEventListener('resize', updatePos); window.addEventListener('scroll', updatePos, true); return () => { window.removeEventListener('resize', updatePos); window.removeEventListener('scroll', updatePos, true); }; }, [open]);
  useEffect(() => { if (open) searchRef.current?.focus(); }, [open]);
  useEffect(() => { if (!open) return undefined; const onDown = (e) => { if (triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return; setOpen(false); }; document.addEventListener('pointerdown', onDown); return () => document.removeEventListener('pointerdown', onDown); }, [open]);
  const menu = open && pos && !disabled && (
    <div className="os-phone-menu" ref={menuRef} style={{ left: pos.left, top: pos.top, width: pos.width, maxHeight: pos.maxHeight }}>
      <div className="os-phone-menu__search-wrap"><input ref={searchRef} className="os-phone-menu__search" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      <div className="os-phone-menu__options">
        {filtered.map((c) => {
          const isSel = selected.name === c.name && selected.code === c.code;
          return (<button type="button" key={`${c.name}-${c.code}`} className={`os-phone-menu__option${isSel ? ' os-phone-menu__option--selected' : ''}`} onClick={() => { onChange(c); setOpen(false); }}><span className="os-phone-menu__flag" aria-hidden="true">{c.flag}</span><span className="os-phone-menu__name">{c.name}</span><span className="os-phone-menu__code">({c.code})</span></button>);
        })}
        {filtered.length === 0 && <div className="os-phone-menu__empty">No results</div>}
      </div>
    </div>
  );
  return (<>
    <button type="button" ref={triggerRef} className={`os-phone-trigger${open ? ' os-phone-trigger--open' : ''}`} onClick={() => { if (disabled) return; setSearch(''); setOpen((p) => !p); }} aria-label="Country code" aria-haspopup="listbox" aria-expanded={open} disabled={disabled}>
      <span className="os-phone-trigger__flag" aria-hidden="true">{selected.flag}</span>
      <span className="os-phone-trigger__code">({selected.code})</span>
      <span className="os-phone-trigger__chev"><UpDown /></span>
    </button>
    {typeof document !== 'undefined' && menu ? createPortal(menu, document.body) : null}
  </>);
}

export default function OrganizationSettings() {
  const { user } = useAuth() || {};
  const { toast, showToast, hideToast } = useToast(2800);
  const [activeTab, setActiveTab] = useState('basic');
  const [mode, setMode] = useState('view'); // view | edit
  const [saved, setSaved] = useState(() => loadOrgSettings());
  const [draft, setDraft] = useState(() => loadOrgSettings());
  const [errors, setErrors] = useState({});
  const [preview, setPreview] = useState(null); // { title, url, name }
  const logoRef = useRef(null);
  const favRef = useRef(null);
  const wmRef = useRef(null);

  useEffect(() => { saveOrgSettings(saved); }, [saved]);

  const data = mode === 'edit' ? draft : saved;
  const setDraftField = (key, value) => setDraft((p) => ({ ...p, [key]: value }));

  const startEdit = () => { setDraft(JSON.parse(JSON.stringify(saved))); setErrors({}); setMode('edit'); setActiveTab('basic'); };
  const cancelEdit = () => { setDraft(JSON.parse(JSON.stringify(saved))); setErrors({}); setMode('edit') ? setMode('view') : null; setMode('view'); };

  const validate = () => {
    const next = {};
    if (draft.primaryEmail.trim() && !isValidEmail(draft.primaryEmail.trim())) next.primaryEmail = 'Enter a valid email.';
    if (draft.website.trim() && !isValidUrl(draft.website.trim())) next.website = 'Enter a valid URL (include http/https).';
    for (const field of ['instagram', 'facebook', 'twitter', 'linkedin', 'youtube']) {
      if (draft[field] && draft[field].trim() && !isValidUrl(draft[field].trim())) next[field] = 'Enter a valid URL (include http/https).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const buildHistory = (before, after) => {
    const actor = user?.email || 'Admin';
    const at = new Date().toISOString();
    const changes = [];
    const add = (field, from, to) => { if (String(from ?? '') !== String(to ?? '')) changes.push({ field, from: from ?? '', to: to ?? '' }); };
    add('Company name', before.companyName, after.companyName);
    add('Primary Email', before.primaryEmail, after.primaryEmail);
    add('Primary Phone number', `${(before.phoneCountry?.code)||''} ${before.phone||''} ${before.phoneExt?('Ext '+before.phoneExt):''}`.trim(), `${(after.phoneCountry?.code)||''} ${after.phone||''} ${after.phoneExt?('Ext '+after.phoneExt):''}`.trim());
    add('Website', before.website, after.website);
    add('Logo', before.logoName, after.logoName);
    add('Fav Icon', before.favIconName, after.favIconName);
    add('Watermark logo', before.watermarkName, after.watermarkName);
    add('Date format', before.dateFormat, after.dateFormat);
    add('Default currency', before.defaultCurrency, after.defaultCurrency);
    add('Supported Currencies', (before.supportedCurrencies||[]).join(', '), (after.supportedCurrencies||[]).join(', '));
    add('Multiple branch', before.multipleBranch, after.multipleBranch);
    add('IP Restrictions', (before.ipRestrictions||[]).join(', '), (after.ipRestrictions||[]).join(', '));
    add('Blocked Domains', (before.blockedDomains||[]).join(', '), (after.blockedDomains||[]).join(', '));
    add('Enable Chatbot', before.enableChatbot ? 'On' : 'Off', after.enableChatbot ? 'On' : 'Off');
    add('Instagram', before.instagram, after.instagram);
    add('Facebook', before.facebook, after.facebook);
    add('Twitter', before.twitter, after.twitter);
    add('LinkedIn', before.linkedin, after.linkedin);
    add('YouTube', before.youtube, after.youtube);
    if (changes.length === 0) return before.history || [];
    return [{ at, by: actor, changes }, ...(before.history || [])];
  };

  const onSave = () => {
    if (!validate()) return;
    const next = { ...draft, history: buildHistory(saved, draft) };
    setSaved(next);
    setDraft(next);
    setMode('view');
    showToast({ type: 'success', message: 'Organization settings saved successfully' });
  };

  const onPickFile = (keyName, keyData, file) => {
    if (!file) return;
    const ok = /\.(png|jpe?g|svg|ico)$/i.test(file.name);
    if (!ok) { showToast({ type: 'warning', message: 'Accepted file format - png, jpg, svg, ico (max size - 5MB)' }); return; }
    if (file.size > 5 * 1024 * 1024) { showToast({ type: 'warning', message: 'File size must be 5MB or less.' }); return; }
    const reader = new FileReader();
    reader.onload = () => {
      setDraft((p) => ({ ...p, [keyName]: file.name, [keyData]: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const addChip = (key, value) => {
    const v = String(value || '').trim();
    if (!v) return;
    if (key === 'ipRestrictions' && !isValidIpv4(v)) { setErrors((p) => ({ ...p, ipRestrictions: 'Enter a valid IPv4 address.' })); return; }
    setDraft((p) => {
      const list = Array.isArray(p[key]) ? p[key] : [];
      if (list.includes(v)) return p;
      return { ...p, [key]: [...list, v] };
    });
    if (key === 'ipRestrictions') setErrors((p) => ({ ...p, ipRestrictions: '' }));
  };
  const removeChip = (key, idx) => setDraft((p) => ({ ...p, [key]: (p[key] || []).filter((_, i) => i !== idx) }));

  const ChipInput = ({ label, fieldKey, placeholder }) => {
    const [val, setVal] = useState('');
    const items = (mode === 'edit' ? draft[fieldKey] : saved[fieldKey]) || [];
    return (
      <div className="os-field">
        <label className="os-label">{label}</label>
        {mode === 'edit' ? (
          <div className={`os-chipbox${errors[fieldKey] ? ' os-chipbox--err' : ''}`}>
            <div className="os-chipbox__chips">
              {items.map((it, idx) => (
                <span className="os-chip" key={`${it}-${idx}`}>
                  <span className="os-chip__text">{it}</span>
                  <button type="button" className="os-chip__x" aria-label={`Remove ${it}`} onClick={() => removeChip(fieldKey, idx)}>×</button>
                </span>
              ))}
              <input className="os-chipbox__input" value={val} placeholder={items.length ? '' : placeholder} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addChip(fieldKey, val); setVal(''); } }} />
            </div>
          </div>
        ) : (
          <div className="os-view-box os-view-box--chips">
            {items.length ? items.map((it, idx) => <span className="os-chip os-chip--view" key={`${it}-${idx}`}>{it}</span>) : <span className="os-view-box__text">-</span>}
          </div>
        )}
        {mode === 'edit' && errors[fieldKey] && <p className="os-error">{errors[fieldKey]}</p>}
      </div>
    );
  };

  const ViewText = ({ value }) => <div className="os-view-box"><span className="os-view-box__text" title={value || ''}>{display(value)}</span></div>;
  const ViewUrl = ({ value }) => (
    <div className="os-view-box os-view-box--link">
      <span className="os-view-box__text os-view-box__text--truncate" title={value || ''}>{display(value)}</span>
      {value ? <a className="os-link-icon" href={value} target="_blank" rel="noreferrer" aria-label="Open link"><ExtLinkIcon /></a> : null}
    </div>
  );
  const ViewFile = ({ name, dataUrl, label }) => (
    <div className="os-view-box os-view-box--link">
      <span className="os-view-box__text os-view-box__text--truncate" title={name || ''}>{display(name)}</span>
      {name && dataUrl ? <button type="button" className="os-link-icon os-link-icon--btn" aria-label={`Preview ${label}`} onClick={() => setPreview({ title: label, url: dataUrl, name })}><EyeIcon /></button> : null}
    </div>
  );

  const renderField = ({ label, key, type = 'text', placeholder = '', options = [] }) => {
    const val = data[key] ?? '';
    return (
      <div className="os-field">
        <label className="os-label">{label}</label>
        {mode === 'edit' ? (
          type === 'select' ? (
            <Dropdown id={`os-${key}`} label={label} options={options.map((v) => ({ value: v, label: v }))} value={draft[key] || ''} placeholder={placeholder} onChange={(v) => setDraftField(key, v)} className="os-dd" />
          ) : (
            <input className={`os-input${errors[key] ? ' os-input--err' : ''}`} placeholder={placeholder} value={draft[key] || ''} onChange={(e) => { setDraftField(key, e.target.value); setErrors((p) => ({ ...p, [key]: '' })); }} />
          )
        ) : (
          <ViewText value={val} />
        )}
        {mode === 'edit' && errors[key] && <p className="os-error">{errors[key]}</p>}
      </div>
    );
  };

  const renderUrlField = (label, key, placeholder) => {
    const val = data[key] ?? '';
    return (
      <div className="os-field">
        <label className="os-label">{label}</label>
        {mode === 'edit' ? (
          <input className={`os-input${errors[key] ? ' os-input--err' : ''}`} placeholder={placeholder} value={draft[key] || ''} onChange={(e) => { setDraftField(key, e.target.value); setErrors((p) => ({ ...p, [key]: '' })); }} />
        ) : (
          <ViewUrl value={val} />
        )}
        {mode === 'edit' && errors[key] && <p className="os-error">{errors[key]}</p>}
      </div>
    );
  };

  const renderFileField = (label, nameKey, dataKey, ref) => (
    <div className="os-field">
      <label className="os-label">{label}</label>
      {mode === 'edit' ? (
        <div className="os-filebox">
          <span className="os-filebox__name">{draft[nameKey] || 'Choose File'}</span>
          <div className="os-filebox__actions">
            {draft[dataKey] ? <button type="button" className="os-filebox__iconbtn" aria-label={`Preview ${label}`} onClick={() => setPreview({ title: label, url: draft[dataKey], name: draft[nameKey] })}><EyeIcon /></button> : null}
            <button type="button" className="os-filebox__iconbtn" aria-label={`Choose ${label}`} onClick={() => ref.current?.click()}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            </button>
          </div>
          <input ref={ref} type="file" accept=".png,.jpg,.jpeg,.svg,.ico,image/png,image/jpeg,image/svg+xml,image/x-icon,image/vnd.microsoft.icon" className="os-filebox__input" onChange={(e) => { onPickFile(nameKey, dataKey, e.target.files?.[0]); e.target.value = ''; }} />
        </div>
      ) : (
        <ViewFile name={saved[nameKey]} dataUrl={saved[dataKey]} label={label} />
      )}
      {mode === 'edit' && <p className="os-helper">Accepted file format - png, jpg, svg, ico (max size - 5MB)</p>}
    </div>
  );

  const phoneCountry = data.phoneCountry || DEFAULT_COUNTRY_CODE;

  return (
    <div className="os-page">
      <section className="os-header-card">
        <h1 className="os-title">Organization settings</h1>
        <div className="os-tabs" role="tablist" aria-label="Organization settings tabs">
          <button type="button" role="tab" aria-selected={activeTab === 'basic'} className={`os-tab${activeTab === 'basic' ? ' os-tab--active' : ''}`} onClick={() => setActiveTab('basic')}>Basic Info</button>
          <button type="button" role="tab" aria-selected={activeTab === 'history'} className={`os-tab${activeTab === 'history' ? ' os-tab--active' : ''}`} onClick={() => setActiveTab('history')}>History</button>
        </div>
      </section>

      {activeTab === 'basic' && (
        <section className="os-card">
          <h2 className="os-section-title">Basic Details</h2>
          <div className="os-grid">
            {renderField({ label: 'Company name', key: 'companyName', placeholder: 'Enter company name' })}
            <div className="os-field">
              <label className="os-label">Primary Email</label>
              {mode === 'edit' ? (
                <input className={`os-input${errors.primaryEmail ? ' os-input--err' : ''}`} placeholder="Enter email" value={draft.primaryEmail} onChange={(e) => { setDraftField('primaryEmail', e.target.value); setErrors((p) => ({ ...p, primaryEmail: '' })); }} />
              ) : <ViewText value={saved.primaryEmail} />}
              {mode === 'edit' && errors.primaryEmail && <p className="os-error">{errors.primaryEmail}</p>}
            </div>
            <div className="os-field">
              <label className="os-label">Primary Phone number</label>
              {mode === 'edit' ? (
                <div className="os-phone-row">
                  <div className="os-phone">
                    <PhoneCountryPicker value={draft.phoneCountry || DEFAULT_COUNTRY_CODE} onChange={(c) => setDraftField('phoneCountry', c)} disabled={false} />
                    <input className="os-phone__input" placeholder="Enter phone number" value={draft.phone} onChange={(e) => setDraftField('phone', e.target.value.replace(/[^0-9\s-]/g, ''))} />
                  </div>
                  <input className="os-ext" placeholder="Ext" value={draft.phoneExt} onChange={(e) => setDraftField('phoneExt', e.target.value.replace(/[^0-9]/g, ''))} aria-label="Extension" />
                </div>
              ) : (
                <div className="os-phone-row">
                  <div className="os-view-box os-view-box--phone">
                    {(saved.phone || saved.phoneExt) ? (
                      <>
                        <span className="os-view-phone-flag" aria-hidden="true">{(phoneCountry.flag) || ''}</span>
                        <span className="os-view-phone-code">{`(${(phoneCountry.code) || '+1'})`}</span>
                        <span className="os-view-box__text" title={saved.phone || ''}>{display(saved.phone || '')}</span>
                      </>
                    ) : (
                      <span className="os-view-box__text">-</span>
                    )}
                  </div>
                  <div className="os-view-box os-view-box--ext"><span className="os-view-box__text">{saved.phoneExt || '-'}</span></div>
                </div>
              )}
            </div>

            {renderUrlField('Website', 'website', 'Enter website URL')}
            {renderFileField('Logo', 'logoName', 'logoDataUrl', logoRef)}
            {renderFileField('Fav Icon', 'favIconName', 'favIconDataUrl', favRef)}

            {renderFileField('Watermark logo', 'watermarkName', 'watermarkDataUrl', wmRef)}
          </div>

          <h2 className="os-section-title os-section-title--mt">Settings</h2>
          <div className="os-grid">
            <div className="os-field">
              <label className="os-label">Date format</label>
              {mode === 'edit' ? (
                <Dropdown id="os-date-format" label="Date format" options={DATE_FORMATS.map((v) => ({ value: v, label: v }))} value={draft.dateFormat} placeholder="Select date format" onChange={(v) => setDraftField('dateFormat', v)} className="os-dd" />
              ) : <ViewText value={saved.dateFormat} />}
            </div>
            <div className="os-field">
              <label className="os-label">Default currency</label>
              {mode === 'edit' ? (
                <Dropdown id="os-default-currency" label="Default currency" options={CURRENCIES.map((v) => ({ value: v, label: v }))} value={draft.defaultCurrency} placeholder="Select currency" onChange={(v) => setDraftField('defaultCurrency', v)} className="os-dd" />
              ) : <ViewText value={saved.defaultCurrency} />}
            </div>
            <div className="os-field">
              <label className="os-label">Supported Currencies</label>
              {mode === 'edit' ? (
                <MultiSelectDropdown id="os-supported-currencies" label="Supported Currencies" options={CURRENCIES.map((v) => ({ value: v, label: v }))} value={draft.supportedCurrencies || []} placeholder="Select currencies" onChange={(v) => setDraftField('supportedCurrencies', v)} searchable={true} searchPlaceholder="Search..." />
              ) : <ViewText value={(saved.supportedCurrencies || []).join(', ')} />}
            </div>

            <div className="os-field">
              <label className="os-label">Multiple branch</label>
              {mode === 'edit' ? (
                <Dropdown id="os-multiple-branch" label="Multiple branch" options={YES_NO.map((v) => ({ value: v, label: v }))} value={draft.multipleBranch} placeholder="Select" onChange={(v) => setDraftField('multipleBranch', v)} className="os-dd" />
              ) : <ViewText value={saved.multipleBranch} />}
            </div>
            <ChipInput label="IP Restrictions" fieldKey="ipRestrictions" placeholder="Type IP and press Enter" />
            <ChipInput label="Blocked Domains" fieldKey="blockedDomains" placeholder="Type domain and press Enter" />

            <div className="os-field os-field--toggle">
              <label className="os-label os-label--inline">Enable Chatbot</label>
              <div className="os-toggle-row">
                <button type="button" role="switch" aria-checked={!!data.enableChatbot} className={`os-toggle__track${data.enableChatbot ? ' os-toggle__track--on' : ''}`} onClick={() => { if (mode === 'edit') setDraftField('enableChatbot', !draft.enableChatbot); }} disabled={mode !== 'edit'}>
                  <span className="os-toggle__thumb" />
                </button>
              </div>
            </div>
          </div>

          <h2 className="os-section-title os-section-title--mt">Social links</h2>
          <div className="os-grid">
            {renderUrlField('Instagram', 'instagram', 'Enter Instagram URL')}
            {renderUrlField('Facebook', 'facebook', 'Enter Facebook URL')}
            {renderUrlField('Twitter', 'twitter', 'Enter Twitter URL')}
            {renderUrlField('LinkedIn', 'linkedin', 'Enter LinkedIn URL')}
            {renderUrlField('YouTube', 'youtube', 'Enter YouTube URL')}
          </div>

          <div className="os-divider" />
          <div className="os-actions">
            {mode === 'view' ? (
              <button type="button" className="os-primary-btn" onClick={startEdit}>Edit</button>
            ) : (
              <>
                <button type="button" className="os-primary-btn" onClick={onSave}>Save</button>
                <button type="button" className="os-outline-btn" onClick={cancelEdit}>Cancel</button>
              </>
            )}
          </div>
        </section>
      )}

      {activeTab === 'history' && (
        <section className="os-card">
          {(saved.history || []).length === 0 ? (
            <div className="os-history-empty">
              <div className="os-history-empty__art" aria-hidden="true">
                <svg width="140" height="120" viewBox="0 0 140 120" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M20 38C20 31.3726 25.3726 26 32 26H58L66 36H108C114.627 36 120 41.3726 120 48V90C120 96.6274 114.627 102 108 102H32C25.3726 102 20 96.6274 20 90V38Z" fill="#FFEDD5" stroke="#FDBA74" strokeWidth="2"/>
                  <path d="M20 48H120" stroke="#FDBA74" strokeWidth="2"/>
                  <circle cx="74" cy="68" r="16" fill="#FFF7ED" stroke="#F97316" strokeWidth="2.5"/>
                  <circle cx="74" cy="68" r="7" stroke="#FB923C" strokeWidth="2"/>
                  <line x1="86" y1="80" x2="98" y2="92" stroke="#F97316" strokeWidth="3" strokeLinecap="round"/>
                </svg>
              </div>
              <p className="os-history-empty__text">No History Available</p>
            </div>
          ) : (
            <div className="os-history-list">
              {(saved.history || []).map((entry, idx) => (
                <div className="os-history-item" key={idx}>
                  <div className="os-history-item__meta">
                    <span className="os-history-item__by">{entry.by || 'Admin'}</span>
                    <span className="os-history-item__at">{fmtDateTime(entry.at)}</span>
                  </div>
                  <ul className="os-history-item__changes">
                    {(entry.changes || []).map((c, i) => (
                      <li key={i}><span className="os-history-item__field">{c.field}:</span> <span className="os-history-item__old">{display(c.from)}</span> <span className="os-history-item__arrow">→</span> <span className="os-history-item__new">{display(c.to)}</span></li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {preview && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Preview" onMouseDown={(e) => { if (e.target === e.currentTarget) setPreview(null); }}>
          <div className="cf-modal" style={{ width: 'min(640px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title" style={{ fontSize: 24 }}>{preview.title}</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setPreview(null)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="cf-modal__body" style={{ maxHeight: '70vh' }}>
              <p style={{ margin: '0 0 12px 0', color: '#6B7280', fontSize: 14 }}>{preview.name}</p>
              <div style={{ display: 'flex', justifyContent: 'center', padding: 16, background: '#F9FAFB', borderRadius: 12, border: '1px solid #E5E7EB' }}>
                <img src={preview.url} alt={preview.name} style={{ maxWidth: '100%', maxHeight: 360, objectFit: 'contain' }} />
              </div>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

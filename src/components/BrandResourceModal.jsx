import { useEffect, useRef, useState } from 'react';
import FilterModal from './FilterModal';
import Dropdown from './Dropdown';
import { BRAND_FILE_EXTENSIONS, MAX_BRAND_FILE_BYTES, isBrandResourceNameTaken, normalizeLink, saveBrandResource } from '../data/brandResources';

const TITLES = { add: 'Add Brand Resources', view: 'View Brand Resources', edit: 'Edit Brand Resources' };
const STATUS_OPTIONS = ['Active', 'Inactive'].map((value) => ({ value, label: value }));
const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled):not([type="file"]):not([type="radio"]), input[type="radio"]:checked:not(:disabled)';

export default function BrandResourceModal({ mode, record, actor, onClose, onSaved, onDownload }) {
  const isView = mode === 'view';
  const isEdit = mode === 'edit';
  const [type, setType] = useState(record?.type === 'FILE' ? 'FILE' : 'LINK');
  const [name, setName] = useState(record?.name || '');
  const [link, setLink] = useState(record?.link || '');
  const [file, setFile] = useState(null);
  const [savedFileName, setSavedFileName] = useState(record?.fileName || '');
  const [status, setStatus] = useState(record?.status === 'Inactive' ? 'Inactive' : 'Active');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const contentRef = useRef(null);
  const fileRef = useRef(null);
  const fileName = file?.name || savedFileName;
  const required = isView ? null : <span className="ds-req">*</span>;

  // Keep keyboard focus inside the popup and give it back when the popup closes.
  useEffect(() => {
    const opener = document.activeElement;
    const dialog = contentRef.current.closest('[role="dialog"]');
    const first = dialog.querySelector(isView ? '.cf-modal__footer button' : '#br-name');
    first?.focus();
    const onKeyDown = (event) => {
      if (event.key !== 'Tab') return;
      const items = [...dialog.querySelectorAll(FOCUSABLE)];
      const index = items.indexOf(document.activeElement);
      const atEdge = index < 0 || index === (event.shiftKey ? 0 : items.length - 1);
      if (!atEdge || !items.length) return;
      event.preventDefault();
      items[event.shiftKey ? items.length - 1 : 0].focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (opener?.isConnected) opener.focus();
    };
  }, [isView]);

  const close = () => { if (!savingRef.current) onClose(); };
  const clearError = (key) => setErrors((prev) => ({ ...prev, [key]: '', form: '' }));
  const changeType = (next) => { setType(next); setErrors({}); };

  const pickFile = (picked) => {
    if (!picked) return;
    const extension = picked.name.includes('.') ? picked.name.split('.').pop().toLowerCase() : '';
    let message = '';
    if (!BRAND_FILE_EXTENSIONS.includes(extension)) message = `"${picked.name}" was not added. Accepted files: ${BRAND_FILE_EXTENSIONS.join(', ')}.`;
    else if (picked.size > MAX_BRAND_FILE_BYTES) message = `"${picked.name}" was not added. The file must be 10MB or smaller.`;
    else if (picked.size === 0) message = `"${picked.name}" was not added. The file is empty.`;
    else setFile(picked);
    setErrors((prev) => ({ ...prev, file: message }));
  };

  const removeFile = () => { setFile(null); setSavedFileName(''); clearError('file'); };

  const save = async () => {
    if (savingRef.current) return;
    const next = {};
    const savedLink = type === 'LINK' ? normalizeLink(link) : '';
    if (!name.trim()) next.name = 'Resource Name is required.';
    else if (isBrandResourceNameTaken(name, record?.id)) next.name = 'Resource Name already exists.';
    if (type === 'LINK' && !link.trim()) next.link = 'Resource Link is required.';
    else if (type === 'LINK' && !savedLink) next.link = 'Enter a valid web address, such as https://example.com.';
    if (type === 'FILE' && !fileName) next.file = 'Resource File is required.';
    setErrors(next);
    const firstWrong = ['name', 'link', 'file'].find((key) => next[key]);
    if (firstWrong) {
      document.getElementById(`br-${firstWrong}`)?.focus();
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      await saveBrandResource({ id: record?.id, name, type, link: savedLink, file, status, actor });
      onSaved(isEdit ? 'updated' : 'added');
    } catch (error) {
      console.error('Brand resource save failed', error);
      savingRef.current = false;
      setSaving(false);
      setErrors({ form: 'Could not save the brand resource. Your entries are still here, please try again.' });
    }
  };

  const footer = isView ? (
    <button type="button" className="cf-btn cf-btn--outline" onClick={close}>Close</button>
  ) : (
    <>
      <button type="button" className="cf-btn cf-btn--solid" onClick={save} aria-disabled={saving}>{saving ? 'Saving...' : isEdit ? 'Update' : 'Save'}</button>
      <button type="button" className="cf-btn cf-btn--outline" onClick={close} aria-disabled={saving}>Cancel</button>
    </>
  );

  return (
    <FilterModal title={TITLES[mode]} onClose={close} width={500} bodyMaxHeight={0} footerGap={12} className="ds-add-modal" footer={footer}>
      <div ref={contentRef}>
        <div className="ds-radio-row" role="radiogroup" aria-label="Resource type">
          {[['LINK', 'Link'], ['FILE', 'File']].map(([value, label]) => (
            <label className="ds-radio" key={value}>
              <input type="radio" name="br-type" value={value} checked={type === value} disabled={isView} onChange={() => changeType(value)} />
              <span className={`ds-radio__dot${type === value ? ' ds-radio__dot--checked' : ''}`} aria-hidden="true" />
              <span className="ds-radio__label">{label}</span>
            </label>
          ))}
        </div>

        <div className="ds-field">
          <label className="ds-label" htmlFor="br-name">Resource Name{required}</label>
          <input id="br-name" className={`ds-input${errors.name ? ' ds-input--err' : ''}`} placeholder={isView ? '' : 'Loomwise Flipbook'} value={name} readOnly={isView} aria-invalid={Boolean(errors.name)} onChange={(e) => { setName(e.target.value); clearError('name'); }} />
          {errors.name && <p className="ds-error" role="alert">{errors.name}</p>}
        </div>

        {type === 'LINK' ? (
          <div className="ds-field">
            <label className="ds-label" htmlFor="br-link">Resource Link{required}</label>
            <input id="br-link" className={`ds-input${errors.link ? ' ds-input--err' : ''}`} placeholder={isView ? '' : 'Enter resource link'} value={link} readOnly={isView} inputMode="url" aria-invalid={Boolean(errors.link)} onChange={(e) => { setLink(e.target.value); clearError('link'); }} />
            {errors.link && <p className="ds-error" role="alert">{errors.link}</p>}
          </div>
        ) : (
          <div className="ds-field">
            <label className="ds-label" htmlFor="br-file">Resource File{required}</label>
            <div className={`ds-filebox${errors.file ? ' ds-filebox--err' : ''}`}>
              <button type="button" id="br-file" className="ds-filebox__pick" title={isView ? 'Download' : fileName || undefined} onClick={() => (isView ? onDownload(record) : fileRef.current?.click())}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
                <span className="ds-filebox__name">{fileName || (isView ? '' : 'Choose File')}</span>
              </button>
              {!isView && fileName && (
                <button type="button" className="ds-filebox__iconbtn" aria-label="Remove file" title="Remove" onClick={removeFile}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              )}
              {!isView && <input ref={fileRef} type="file" accept={BRAND_FILE_EXTENSIONS.map((item) => `.${item}`).join(',')} className="ds-filebox__input" onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ''; }} />}
            </div>
            {!isView && <p className="ds-helper">Accepted: {BRAND_FILE_EXTENSIONS.join(', ')} (max size - 10MB)</p>}
            {errors.file && <p className="ds-error" role="alert">{errors.file}</p>}
          </div>
        )}

        {isEdit && (
          <div className="ds-field">
            <label className="ds-label" htmlFor="br-status">Status</label>
            <Dropdown id="br-status" label="Status" options={STATUS_OPTIONS} value={status} onChange={setStatus} focusOptions={true} placement="below" menuClassName="ds-modal-menu" />
          </div>
        )}
        {errors.form && <p className="ds-error" role="alert">{errors.form}</p>}
      </div>
    </FilterModal>
  );
}

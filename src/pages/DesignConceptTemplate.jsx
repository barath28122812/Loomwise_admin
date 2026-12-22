import { useEffect, useMemo, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import Toast, { useToast } from '../components/Toast';
import './DesignConceptTemplate.css';

const STORAGE_KEY = 'loomwise-design-concept-template';
const SHARED_KEY_PREFIX = 'loomwise-design-concept-template:';
const LEGAL_NOTE = "All designs remain the property of Loomwise Ltd. Mockups are for visual reference only; actual garments may vary in fit, color, pattern placement, scale, and construction. Logo placements shown are not to scale. Repeating patterns may vary from garment to garment and may not be identical. Minor detail loss may occur during knitting, dyeing, printing, or sublimation processes. Color variations may occur between digital previews and final products. Loomwise Ltd retains rights to original design concepts and layout structures, which may be adapted for future use. Client logos, trademarks, and intellectual property remain the exclusive property of their respective owners. All logos used are provided by the client, who confirms ownership or proper authorization for use. Physical or spec samples are strongly recommended prior to final approval if there are any concerns regarding the final product.";

const IMAGE_ACCEPT = '.png,.jpg,.jpeg,.svg,.webp';
const LOGO_ACCEPT = '.svg,.ai,.eps,.tiff,.tif,.pdf';
const IMAGE_EXTS = ['.png', '.jpg', '.jpeg', '.svg', '.webp'];
const LOGO_EXTS = ['.svg', '.ai', '.eps', '.tiff', '.tif', '.pdf'];
const MAX_BYTES = 20 * 1024 * 1024;

function extOf(name) {
  const i = String(name || '').lastIndexOf('.');
  return i >= 0 ? String(name).slice(i).toLowerCase() : '';
}
function isAllowed(file, exts) {
  return exts.includes(extOf(file?.name));
}
function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('read failed'));
    reader.readAsDataURL(file);
  });
}
function isPreviewableLogo(name) {
  const ext = extOf(name);
  return ext === '.svg' || ext === '.png';
}
function safeFileName(name) {
  const base = String(name || '').trim() || 'design-concept';
  return base.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'design-concept';
}
function loadSaved(id) {
  try {
    const raw = localStorage.getItem(id ? SHARED_KEY_PREFIX + id : STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}
function saveCurrent(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* ignore quota */ }
}
function saveShared(id, data) {
  try { localStorage.setItem(SHARED_KEY_PREFIX + id, JSON.stringify(data)); } catch { /* ignore quota */ }
}

function UploadIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}
function FileIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

export default function DesignConceptTemplate({ templateId }) {
  const { toast, showToast, hideToast } = useToast(3000);
  const initial = useMemo(() => loadSaved(templateId) || loadSaved(null) || {}, [templateId]);

  const [frontImage, setFrontImage] = useState(initial.frontImage || null); // {name,dataUrl}
  const [backImage, setBackImage] = useState(initial.backImage || null);
  const [smallImage, setSmallImage] = useState(initial.smallImage || null);
  const [clientLogo, setClientLogo] = useState(initial.clientLogo || null);
  const [mockupName, setMockupName] = useState(initial.mockupName || '');
  const [colors, setColors] = useState(Array.isArray(initial.colors) ? initial.colors : []);
  const [colorInput, setColorInput] = useState('');

  const [errors, setErrors] = useState({});
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [capturing, setCapturing] = useState(false);

  const frontRef = useRef(null);
  const backRef = useRef(null);
  const smallRef = useRef(null);
  const logoRef = useRef(null);
  const templateRef = useRef(null);
  const logoFieldRef = useRef(null);
  const colorsFieldRef = useRef(null);

  useEffect(() => {
    saveCurrent({ frontImage, backImage, smallImage, clientLogo, mockupName, colors });
  }, [frontImage, backImage, smallImage, clientLogo, mockupName, colors]);

  useEffect(() => {
    if (!templateId) return;
    const shared = loadSaved(templateId);
    if (shared) {
      setFrontImage(shared.frontImage || null);
      setBackImage(shared.backImage || null);
      setSmallImage(shared.smallImage || null);
      setClientLogo(shared.clientLogo || null);
      setMockupName(shared.mockupName || '');
      setColors(Array.isArray(shared.colors) ? shared.colors : []);
    }
  }, [templateId]);

  const clearError = (key) => setErrors((p) => ({ ...p, [key]: '' }));

  const handlePick = async (file, { kind, exts, setValue, errorKey }) => {
    if (!file) return;
    if (!isAllowed(file, exts)) {
      setErrors((p) => ({ ...p, [errorKey]: 'File not supported. Please choose an accepted format.' }));
      showToast({ type: 'warning', message: 'File not supported' });
      return;
    }
    if (file.size > MAX_BYTES) {
      setErrors((p) => ({ ...p, [errorKey]: 'File size must be 20MB or less.' }));
      showToast({ type: 'warning', message: 'File not supported' });
      return;
    }
    try {
      const dataUrl = await readAsDataUrl(file);
      setValue({ name: file.name, dataUrl, type: file.type || '' });
      clearError(errorKey);
    } catch {
      setErrors((p) => ({ ...p, [errorKey]: 'Could not read the selected file.' }));
      showToast({ type: 'warning', message: 'File not supported' });
    }
  };

  const onInputChange = async (e, config) => {
    const file = e.target.files?.[0];
    await handlePick(file, config);
    e.target.value = '';
  };

  const removeImage = (setter, key) => {
    setter(null);
    clearError(key);
  };

  const addColor = (raw) => {
    const value = String(raw || '').trim().replace(/,$/, '').trim();
    if (!value) return;
    const exists = colors.some((c) => c.toLowerCase() === value.toLowerCase());
    if (exists) {
      setColorInput('');
      return;
    }
    setColors((prev) => [...prev, value]);
    setColorInput('');
    clearError('colors');
  };

  const onColorKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addColor(colorInput);
    } else if (e.key === 'Backspace' && !colorInput && colors.length) {
      setColors((prev) => prev.slice(0, -1));
    }
  };

  const removeColor = (idx) => {
    setColors((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleReset = () => {
    const ok = window.confirm('Reset all uploads and fields?');
    if (!ok) return;
    setFrontImage(null);
    setBackImage(null);
    setSmallImage(null);
    setClientLogo(null);
    setMockupName('');
    setColors([]);
    setColorInput('');
    setErrors({});
    if (frontRef.current) frontRef.current.value = '';
    if (backRef.current) backRef.current.value = '';
    if (smallRef.current) smallRef.current.value = '';
    if (logoRef.current) logoRef.current.value = '';
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    showToast({ type: 'success', message: 'Template reset' });
  };

  const scrollToField = (ref) => {
    ref?.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const validateForDownload = () => {
    const next = {};
    if (!clientLogo?.dataUrl) next.clientLogo = 'Client Logo is required.';
    if (colors.length === 0) next.colors = 'At least one colour is required.';
    setErrors((p) => ({ ...p, ...next }));
    if (next.clientLogo) { scrollToField(logoFieldRef); return false; }
    if (next.colors) { scrollToField(colorsFieldRef); return false; }
    return true;
  };

  const triggerDownload = (href, filename) => {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownload = async () => {
    if (downloading) return;
    if (!validateForDownload()) return;
    const node = templateRef.current;
    if (!node) return;
    setDownloading(true);
    setCapturing(true);
    // allow DOM to hide controls before capture
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    try {
      const canvas = await html2canvas(node, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });
      const pngData = canvas.toDataURL('image/png');
      const base = safeFileName(mockupName);
      triggerDownload(pngData, `${base}-template.png`);

      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 10;
      const maxW = pageW - margin * 2;
      const maxH = pageH - margin * 2;
      const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
      const imgW = canvas.width * ratio;
      const imgH = canvas.height * ratio;
      const x = (pageW - imgW) / 2;
      const y = (pageH - imgH) / 2;
      pdf.addImage(pngData, 'PNG', x, y, imgW, imgH);
      pdf.save(`${base}-template.pdf`);

      showToast({ type: 'success', message: 'Template downloaded' });
    } catch (err) {
      console.error('Template download failed', err);
      showToast({ type: 'error', message: 'Could not download template' });
    } finally {
      setCapturing(false);
      setDownloading(false);
    }
  };

  const handleCopyLink = async () => {
    const id = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const data = { frontImage, backImage, smallImage, clientLogo, mockupName, colors };
    saveShared(id, data);
    const url = `${window.location.origin}/design/design-concept-template/${id}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    showToast({ type: 'success', message: 'Link copied to clipboard' });
    window.setTimeout(() => setCopied(false), 2000);
  };
  const hasFront = !!frontImage?.dataUrl;
  const hasBack = !!backImage?.dataUrl;
  const hasSmall = !!smallImage?.dataUrl;
  const logoPreviewable = clientLogo?.dataUrl && isPreviewableLogo(clientLogo.name);

  return (
    <div className="dct-page">
      <section className="dct-header-card">
        <h1 className="dct-title">Design Concept Template</h1>
      </section>

      <section className="dct-main-card">
        <div className="dct-layout">
          <div className="dct-preview-col">
            <div className="dct-template" id="concept-template" ref={templateRef}>
              <div className="dct-template__top">
                <div className="dct-slot">
                  <div className="dct-slot__label">Front</div>
                  <div className="dct-slot__panel dct-slot__panel--tall">
                    {hasFront ? (
                      <>
                        <img src={frontImage.dataUrl} alt="Front design" className="dct-slot__image" />
                        {!capturing && (
                          <button type="button" className="dct-slot__remove" aria-label="Remove front image" onClick={() => removeImage(setFrontImage, 'frontImage')}>
                            ×
                          </button>
                        )}
                      </>
                    ) : (
                      <div className="dct-slot__empty">
                        {!capturing && (
                          <button type="button" className="dct-upload-pill" onClick={() => frontRef.current?.click()}>
                            <UploadIcon />
                            <span>Upload Front Image</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  {!capturing && hasFront && (
                    <button type="button" className="dct-change-btn" onClick={() => frontRef.current?.click()}>Change</button>
                  )}
                  <input ref={frontRef} type="file" accept={IMAGE_ACCEPT} className="dct-file-input" onChange={(e) => onInputChange(e, { kind: 'front', exts: IMAGE_EXTS, setValue: setFrontImage, errorKey: 'frontImage' })} />
                  {errors.frontImage && <p className="dct-error dct-error--slot">{errors.frontImage}</p>}
                </div>

                <div className="dct-slot dct-slot--middle">
                  <div className="dct-slot__label">2"</div>
                  <div className="dct-middle-arrow" aria-hidden="true">
                    <span className="dct-middle-arrow__line" />
                    <span className="dct-middle-arrow__head dct-middle-arrow__head--left" />
                    <span className="dct-middle-arrow__head dct-middle-arrow__head--right" />
                  </div>
                  <div className="dct-slot__panel dct-slot__panel--small">
                    {hasSmall ? (
                      <>
                        <img src={smallImage.dataUrl} alt='2" design' className="dct-slot__image" />
                        {!capturing && (
                          <button type="button" className="dct-slot__remove" aria-label='Remove 2" image' onClick={() => removeImage(setSmallImage, 'smallImage')}>
                            ×
                          </button>
                        )}
                      </>
                    ) : (
                      <div className="dct-slot__empty dct-slot__empty--small" />
                    )}
                  </div>
                  {!capturing && (
                    hasSmall ? (
                      <button type="button" className="dct-change-btn" onClick={() => smallRef.current?.click()}>Change</button>
                    ) : (
                      <button type="button" className="dct-upload-pill dct-upload-pill--small" onClick={() => smallRef.current?.click()}>
                        <UploadIcon />
                        <span>Upload 2" Image</span>
                      </button>
                    )
                  )}
                  <input ref={smallRef} type="file" accept={IMAGE_ACCEPT} className="dct-file-input" onChange={(e) => onInputChange(e, { kind: 'small', exts: IMAGE_EXTS, setValue: setSmallImage, errorKey: 'smallImage' })} />
                  {errors.smallImage && <p className="dct-error dct-error--slot">{errors.smallImage}</p>}
                </div>

                <div className="dct-slot">
                  <div className="dct-slot__label">Back</div>
                  <div className="dct-slot__panel dct-slot__panel--tall">
                    {hasBack ? (
                      <>
                        <img src={backImage.dataUrl} alt="Back design" className="dct-slot__image" />
                        {!capturing && (
                          <button type="button" className="dct-slot__remove" aria-label="Remove back image" onClick={() => removeImage(setBackImage, 'backImage')}>
                            ×
                          </button>
                        )}
                      </>
                    ) : (
                      <div className="dct-slot__empty">
                        {!capturing && (
                          <button type="button" className="dct-upload-pill" onClick={() => backRef.current?.click()}>
                            <UploadIcon />
                            <span>Upload Back Image</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  {!capturing && hasBack && (
                    <button type="button" className="dct-change-btn" onClick={() => backRef.current?.click()}>Change</button>
                  )}
                  <input ref={backRef} type="file" accept={IMAGE_ACCEPT} className="dct-file-input" onChange={(e) => onInputChange(e, { kind: 'back', exts: IMAGE_EXTS, setValue: setBackImage, errorKey: 'backImage' })} />
                  {errors.backImage && <p className="dct-error dct-error--slot">{errors.backImage}</p>}
                </div>
              </div>

              <div className="dct-template__bottom">
                <div className="dct-meta">
                  <div className="dct-meta__col">
                    <div className="dct-meta__label">Client:</div>
                    <div className="dct-meta__value dct-meta__value--logo">
                      {clientLogo?.dataUrl ? (
                        logoPreviewable ? (
                          <img src={clientLogo.dataUrl} alt="Client logo" className="dct-meta__logo" />
                        ) : (
                          <div className="dct-meta__file">
                            <FileIcon />
                            <span className="dct-meta__file-name" title={clientLogo.name}>{clientLogo.name}</span>
                          </div>
                        )
                      ) : (
                        <span className="dct-meta__placeholder">No logo uploaded</span>
                      )}
                    </div>
                  </div>
                  <div className="dct-meta__col">
                    <div className="dct-meta__label">Style:</div>
                    <div className="dct-meta__value dct-meta__value--style">
                      {mockupName ? (
                        <span className="dct-meta__style-name">{mockupName}</span>
                      ) : (
                        <span className="dct-meta__watermark" aria-label="Loomwise">
                          <svg viewBox="0 0 320 72" xmlns="http://www.w3.org/2000/svg" className="dct-meta__watermark-svg" role="img" aria-hidden="true">
                            <text x="0" y="50" fontFamily="Georgia, 'Times New Roman', serif" fontSize="56" fontWeight="700" fill="#9CA3AF">Loomwise</text>
                          </svg>
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="dct-meta__col dct-meta__col--colors">
                    <div className="dct-meta__label">Colors CMYK:</div>
                    <div className="dct-meta__value">
                      <div className="dct-colors-box">
                        {colors.length > 0 ? (
                          <div className="dct-color-chips">
                            {colors.map((c, i) => (
                              <span key={`${c}-${i}`} className="dct-color-chip">{c}</span>
                            ))}
                          </div>
                        ) : (
                          <span className="dct-meta__placeholder">No colors specified</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="dct-template__note">{LEGAL_NOTE}</div>
              </div>
            </div>

            <div className="dct-preview-actions">
              <button type="button" className="dct-action-btn" onClick={handleDownload} disabled={downloading}>
                {downloading ? (
                  <span className="dct-spinner" aria-hidden="true" />
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                )}
                <span>{downloading ? 'Downloading...' : 'Download Template'}</span>
              </button>
              <button type="button" className="dct-action-btn" onClick={handleCopyLink}>
                {copied ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                )}
                <span>{copied ? 'Copied!' : 'Copy Template Link'}</span>
              </button>
            </div>
          </div>

          <div className="dct-form-col">
            <div className="dct-form-header">
              <h2 className="dct-form-title">Template Details</h2>
              <button type="button" className="dct-reset-btn" onClick={handleReset}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="23 4 23 10 17 10" />
                  <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                </svg>
                <span>Reset</span>
              </button>
            </div>

            <div className="dct-field" ref={logoFieldRef}>
              <label className="dct-label">Client Logo <span className="dct-required">*</span></label>
              <div className={`dct-upload-box${errors.clientLogo ? ' dct-upload-box--error' : ''}`} onClick={() => logoRef.current?.click()} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); logoRef.current?.click(); } }} role="button" tabIndex={0}>
                <div className="dct-upload-box__left">
                  <span className="dct-upload-box__file-icon"><FileIcon /></span>
                  <span className={`dct-upload-box__name${clientLogo?.name ? ' dct-upload-box__name--filled' : ''}`}>{clientLogo?.name || 'Choose File'}</span>
                </div>
                <span className="dct-upload-box__action" aria-hidden="true"><UploadIcon /></span>
                <input ref={logoRef} type="file" accept={LOGO_ACCEPT} className="dct-file-input" onChange={(e) => onInputChange(e, { kind: 'logo', exts: LOGO_EXTS, setValue: setClientLogo, errorKey: 'clientLogo' })} />
              </div>
              <p className="dct-hint">Upload upto 1 Accepted file format - svg, ai, eps, tiff, pdf (max size - 20MB)</p>
              {errors.clientLogo && <p className="dct-error">{errors.clientLogo}</p>}
            </div>

            <div className="dct-field">
              <label className="dct-label" htmlFor="dct-mockup-name">Mockup File Name</label>
              <input id="dct-mockup-name" className="dct-input" type="text" placeholder="Enter mockup file name" value={mockupName} onChange={(e) => setMockupName(e.target.value)} />
            </div>

            <div className="dct-field" ref={colorsFieldRef}>
              <label className="dct-label" htmlFor="dct-colors">Colors <span className="dct-required">*</span></label>
              <div className={`dct-colors-input${errors.colors ? ' dct-colors-input--error' : ''}`} onClick={() => document.getElementById('dct-colors')?.focus()}>
                {colors.map((color, idx) => (
                  <span key={`${color}-${idx}`} className="dct-tag">
                    <span className="dct-tag__label">{color}</span>
                    <button type="button" className="dct-tag__remove" aria-label={`Remove ${color}`} onClick={(e) => { e.stopPropagation(); removeColor(idx); }}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  </span>
                ))}
                <input
                  id="dct-colors"
                  className="dct-colors-input__field"
                  type="text"
                  placeholder={colors.length ? '' : 'Type and press Enter or ,'}
                  value={colorInput}
                  onChange={(e) => setColorInput(e.target.value)}
                  onKeyDown={onColorKeyDown}
                  onBlur={() => { if (colorInput.trim()) addColor(colorInput); }}
                />
              </div>
              {errors.colors && <p className="dct-error">{errors.colors}</p>}
            </div>
          </div>
        </div>
      </section>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

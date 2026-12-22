import { useMemo, useState } from 'react';
import Toast, { useToast } from '../components/Toast';
import { loadPaymentConfig, savePaymentConfig, maskSecret } from '../data/paymentConfig';
import './PaymentConfiguration.css';

function isConfigured(env) {
  return Boolean(env?.configured && env?.publishableKey && env?.secretKeyMasked && env?.webhookSecret);
}

export default function PaymentConfiguration() {
  const { toast, showToast, hideToast } = useToast(3200);
  const [config, setConfig] = useState(() => loadPaymentConfig());
  const [activeTab, setActiveTab] = useState('test'); // 'test' | 'live'

  // Form drafts per env. Secret field may represent a masked saved value.
  const [draft, setDraft] = useState(() => {
    const c = loadPaymentConfig();
    return {
      test: {
        publishableKey: c.test.publishableKey || '',
        secretKey: c.test.secretKeyMasked || '',
        secretMaskedSaved: Boolean(c.test.configured && c.test.secretKeyMasked),
        webhookSecret: c.test.webhookSecret || '',
        showSecret: false,
      },
      live: {
        publishableKey: c.live.publishableKey || '',
        secretKey: c.live.secretKeyMasked || '',
        secretMaskedSaved: Boolean(c.live.configured && c.live.secretKeyMasked),
        webhookSecret: c.live.webhookSecret || '',
        showSecret: false,
      },
    };
  });
  const [errors, setErrors] = useState({ test: {}, live: {} });

  const testConfigured = isConfigured(config.test);
  const liveConfigured = isConfigured(config.live);
  const activeMode = config.activeMode;

  const envStatus = (mode) => {
    const configured = mode === 'test' ? testConfigured : liveConfigured;
    if (configured && activeMode === mode) return 'active';
    if (configured) return 'configured';
    return 'not';
  };

  const current = draft[activeTab];
  const currentErrors = errors[activeTab] || {};

  const setField = (mode, field, value) => {
    setDraft((prev) => ({
      ...prev,
      [mode]: { ...prev[mode], [field]: value, ...(field === 'secretKey' ? { secretMaskedSaved: false } : {}) },
    }));
    setErrors((prev) => ({ ...prev, [mode]: { ...prev[mode], [field]: '' } }));
  };

  const toggleShowSecret = (mode) => {
    setDraft((prev) => ({ ...prev, [mode]: { ...prev[mode], showSecret: !prev[mode].showSecret } }));
  };

  const validate = (mode) => {
    const d = draft[mode];
    const next = {};
    const pub = d.publishableKey.trim();
    const sec = d.secretKey.trim();
    const wh = d.webhookSecret.trim();
    const pubPrefix = mode === 'test' ? 'pk_test_' : 'pk_live_';
    const secPrefix = mode === 'test' ? 'sk_test_' : 'sk_live_';
    const label = mode === 'test' ? 'Test' : 'Live';

    if (!pub) next.publishableKey = `${label} Publishable Key is required.`;
    else if (!pub.startsWith(pubPrefix)) next.publishableKey = `${label} Publishable Key must start with ${pubPrefix}.`;

    if (!sec) next.secretKey = `${label} Secret Key is required.`;
    else if (!d.secretMaskedSaved && !sec.startsWith(secPrefix)) next.secretKey = `${label} Secret Key must start with ${secPrefix}.`;

    if (!wh) next.webhookSecret = `${label} Webhook Signing Secret is required.`;
    else if (!wh.startsWith('whsec_')) next.webhookSecret = `${label} Webhook Signing Secret must start with whsec_.`;

    setErrors((prev) => ({ ...prev, [mode]: next }));
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    const mode = activeTab;
    if (!validate(mode)) return;
    const d = draft[mode];
    // Security: never hard-code keys. Send to backend to store encrypted (simulated here).
    const secretMasked = d.secretMaskedSaved ? d.secretKey : maskSecret(d.secretKey.trim());
    const nextConfig = {
      ...config,
      [mode]: {
        publishableKey: d.publishableKey.trim(),
        secretKeyMasked: secretMasked,
        webhookSecret: d.webhookSecret.trim(),
        configured: true,
      },
    };
    // If saving live/test doesn't affect activeMode; keep as is.
    setConfig(nextConfig);
    savePaymentConfig(nextConfig);
    setDraft((prev) => ({
      ...prev,
      [mode]: {
        ...prev[mode],
        publishableKey: d.publishableKey.trim(),
        secretKey: secretMasked,
        secretMaskedSaved: true,
        webhookSecret: d.webhookSecret.trim(),
        showSecret: false,
      },
    }));
    showToast({ type: 'success', message: 'Configuration saved successfully' });
  };

  const switchMode = (mode) => {
    if (mode === activeMode) return;
    if (mode === 'live' && !isConfigured({ ...config.live, configured: config.live.configured })) {
      showToast({ type: 'error', message: 'Configure Live keys before switching to Live Mode' });
      return;
    }
    const label = mode === 'live' ? 'Live Mode' : 'Test Mode';
    const ok = window.confirm(`Switch active transactions environment to ${label}?`);
    if (!ok) return;
    const next = { ...config, activeMode: mode };
    setConfig(next);
    savePaymentConfig(next);
    showToast({ type: 'success', message: `Switched to ${label}` });
  };

  const statusPill = (mode) => {
    const st = envStatus(mode);
    if (st === 'active') return <span className="pc-pill pc-pill--active"><span className="pc-pill__check" aria-hidden="true">✓</span>Configured &amp; Active</span>;
    if (st === 'configured') return <span className="pc-pill pc-pill--configured">Configured</span>;
    return <span className="pc-pill pc-pill--not">Not Configured</span>;
  };

  const envRowPill = (mode) => {
    const st = envStatus(mode);
    if (st === 'active') return <span className="pc-envpill pc-envpill--active"><span className="pc-envpill__dot" aria-hidden="true" />ACTIVE</span>;
    if (st === 'configured') return <span className="pc-envpill pc-envpill--configured">Configured</span>;
    return <span className="pc-envpill pc-envpill--not"><span className="pc-envpill__dot pc-envpill__dot--grey" aria-hidden="true" />Not Configured</span>;
  };

  const labelPrefix = activeTab === 'test' ? 'Test' : 'Live';
  const pkPlaceholder = activeTab === 'test' ? 'pk_test_...' : 'pk_live_...';
  const whPlaceholder = 'whsec_...';

  return (
    <div className="pc-page">
      <section className="pc-hero">
        <div className="pc-hero__left">
          <div className="pc-hero__eyebrow">
            <span className="pc-hero__lock" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            </span>
            <span className="pc-hero__eyebrow-text">GATEWAY SETUP</span>
          </div>
          <h1 className="pc-hero__title">Payment Configuration</h1>
          <p className="pc-hero__desc">Connect and manage your Stripe API integration credentials. Swap between Sandbox and Live settings to facilitate payment transactions.</p>
        </div>
        <div className="pc-hero__right">
          <div className="pc-hero__provider">
            <span className="pc-hero__provider-label">Global Provider</span>
            <span className="pc-hero__provider-name">STRIPE INTEGRATION</span>
          </div>
        </div>
      </section>

      <section className="pc-card pc-env">
        <div className="pc-env__left">
          <h2 className="pc-env__title">Active Transactions Environment</h2>
          <p className="pc-env__desc">Select the Stripe configuration environment currently active for checkout payments.</p>
        </div>
        <div className="pc-env__right">
          <div className="pc-seg" role="radiogroup" aria-label="Active transactions environment">
            <button type="button" role="radio" aria-checked={activeMode === 'test'} className={`pc-seg__btn${activeMode === 'test' ? ' pc-seg__btn--active' : ''}`} onClick={() => switchMode('test')}>Test Mode</button>
            <button type="button" role="radio" aria-checked={activeMode === 'live'} className={`pc-seg__btn${activeMode === 'live' ? ' pc-seg__btn--active' : ''}`} onClick={() => switchMode('live')}>Live Mode</button>
          </div>
        </div>
      </section>

      <div className="pc-main">
        <section className="pc-card pc-creds">
          <div className="pc-tabs">
            <button type="button" className={`pc-tab${activeTab === 'test' ? ' pc-tab--active' : ''}`} onClick={() => setActiveTab('test')}>
              <span className={`pc-tab__dot${activeTab === 'test' ? ' pc-tab__dot--active' : ''}`} aria-hidden="true" />
              <span>Test / Sandbox Environment</span>
            </button>
            <button type="button" className={`pc-tab${activeTab === 'live' ? ' pc-tab--active' : ''}`} onClick={() => setActiveTab('live')}>
              <span className={`pc-tab__dot${activeTab === 'live' ? ' pc-tab__dot--active' : ''}`} aria-hidden="true" />
              <span>Live Production Environment</span>
            </button>
          </div>

          <div className="pc-statusbox">
            <span className="pc-statusbox__label">Status:</span>
            {statusPill(activeTab)}
          </div>

          <div className="pc-fields">
            <div className="pc-field">
              <label className="pc-label" htmlFor="pc-pub">{labelPrefix} Publishable Key <span className="pc-req">*</span></label>
              <input id="pc-pub" className={`pc-input${currentErrors.publishableKey ? ' pc-input--err' : ''}`} placeholder={pkPlaceholder} value={current.publishableKey} onChange={(e) => setField(activeTab, 'publishableKey', e.target.value)} autoComplete="off" />
              <p className="pc-helper"><span className="pc-helper__icon" aria-hidden="true">i</span><span>Public key used to authenticate on your frontend application.</span></p>
              {currentErrors.publishableKey && <p className="pc-error">{currentErrors.publishableKey}</p>}
            </div>

            <div className="pc-field">
              <label className="pc-label" htmlFor="pc-secret">{labelPrefix} Secret Key <span className="pc-req">*</span></label>
              <div className={`pc-input-wrap${currentErrors.secretKey ? ' pc-input-wrap--err' : ''}`}>
                <input id="pc-secret" className="pc-input pc-input--inner" type={current.showSecret ? 'text' : 'password'} placeholder={activeTab === 'test' ? 'sk_test_...' : 'sk_live_...'} value={current.secretKey} onChange={(e) => setField(activeTab, 'secretKey', e.target.value)} autoComplete="off" />
                <button type="button" className="pc-eye" aria-label={current.showSecret ? 'Hide secret key' : 'Show secret key'} onClick={() => toggleShowSecret(activeTab)}>
                  {current.showSecret ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  )}
                </button>
              </div>
              <p className="pc-helper"><span className="pc-helper__icon" aria-hidden="true">i</span><span>Highly restricted secret key. Never share this key or expose it on frontend clients.</span></p>
              {currentErrors.secretKey && <p className="pc-error">{currentErrors.secretKey}</p>}
            </div>

            <div className="pc-field">
              <label className="pc-label" htmlFor="pc-wh">{labelPrefix} Webhook Signing Secret <span className="pc-req">*</span></label>
              <input id="pc-wh" className={`pc-input${currentErrors.webhookSecret ? ' pc-input--err' : ''}`} placeholder={whPlaceholder} value={current.webhookSecret} onChange={(e) => setField(activeTab, 'webhookSecret', e.target.value)} autoComplete="off" />
              <p className="pc-helper"><span className="pc-helper__icon" aria-hidden="true">i</span><span>Stripe Webhook signature key used to verify payloads sent from Stripe (e.g. whsec_...).</span></p>
              {currentErrors.webhookSecret && <p className="pc-error">{currentErrors.webhookSecret}</p>}
            </div>
          </div>

          <div className="pc-divider" />
          <div className="pc-actions">
            <button type="button" className="pc-save" onClick={handleSave}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
              <span>Save Configuration</span>
            </button>
          </div>
        </section>

        <aside className="pc-card pc-side">
          <h2 className="pc-side__title">Environment Status</h2>
          <div className="pc-side__rows">
            <div className="pc-envrow">
              <div className="pc-envrow__left">
                <span className={`pc-envrow__dot${activeMode === 'test' ? ' pc-envrow__dot--active' : ''}`} aria-hidden="true" />
                <span className="pc-envrow__name">Sandbox (TEST)</span>
              </div>
              {envRowPill('test')}
            </div>
            <div className="pc-envrow">
              <div className="pc-envrow__left">
                <span className={`pc-envrow__dot${activeMode === 'live' ? ' pc-envrow__dot--active' : ''}`} aria-hidden="true" />
                <span className="pc-envrow__name">Production (LIVE)</span>
              </div>
              {envRowPill('live')}
            </div>
          </div>
        </aside>
      </div>

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

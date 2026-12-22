export const PAYMENT_CONFIG_STORAGE_KEY = 'loomwise-payment-config';

const EMPTY = {
  activeMode: 'test', // 'test' | 'live'
  test: { publishableKey: '', secretKeyMasked: '', webhookSecret: '', configured: false },
  live: { publishableKey: '', secretKeyMasked: '', webhookSecret: '', configured: false },
};

export function loadPaymentConfig() {
  try {
    const raw = localStorage.getItem(PAYMENT_CONFIG_STORAGE_KEY);
    if (!raw) return structuredClone(EMPTY);
    const parsed = JSON.parse(raw);
    const normalize = (v) => ({
      publishableKey: String(v?.publishableKey || ''),
      secretKeyMasked: String(v?.secretKeyMasked || ''),
      webhookSecret: String(v?.webhookSecret || ''),
      configured: Boolean(v?.configured),
    });
    return {
      activeMode: parsed?.activeMode === 'live' ? 'live' : 'test',
      test: normalize(parsed?.test),
      live: normalize(parsed?.live),
    };
  } catch {
    return structuredClone(EMPTY);
  }
}

export function savePaymentConfig(config) {
  // Frontend demo persistence. In production these keys must be sent to the backend and stored encrypted.
  localStorage.setItem(PAYMENT_CONFIG_STORAGE_KEY, JSON.stringify(config));
}

export function maskSecret(value) {
  const v = String(value || '');
  if (!v) return '';
  const last4 = v.slice(-4);
  return `••••••••••••${last4}`;
}

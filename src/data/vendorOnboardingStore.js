const TOKEN_STORAGE_PREFIX = 'loomwise-vendor-onboarding:';
const TOKEN_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

export function createVendorOnboardingToken() {
  const token = window.crypto?.randomUUID?.();
  if (!token) throw new Error('Secure token generation is unavailable in this browser.');

  const expiresAt = Date.now() + TOKEN_LIFETIME_MS;
  window.localStorage.setItem(`${TOKEN_STORAGE_PREFIX}${token}`, JSON.stringify({ expiresAt }));
  return { token, expiresAt };
}

export function getVendorOnboardingExpiry(token) {
  try {
    const stored = window.localStorage.getItem(`${TOKEN_STORAGE_PREFIX}${token}`);
    if (!stored) return null;
    const record = JSON.parse(stored);
    const expiresAt = Number(record.expiresAt);
    return Number.isFinite(expiresAt) && expiresAt > Date.now() ? expiresAt : null;
  } catch {
    return null;
  }
}

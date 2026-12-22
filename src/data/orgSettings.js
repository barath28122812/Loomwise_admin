export const ORG_SETTINGS_STORAGE_KEY = 'loomwise-org-settings';

export const DEFAULT_ORG_SETTINGS = {
  companyName: '',
  primaryEmail: '',
  phoneCountry: { name: 'United States', code: '+1', flag: '🇺🇸' },
  phone: '',
  phoneExt: '',
  website: '',
  logoName: '',
  logoDataUrl: '',
  favIconName: '',
  favIconDataUrl: '',
  watermarkName: '',
  watermarkDataUrl: '',
  dateFormat: '',
  defaultCurrency: '',
  supportedCurrencies: [],
  multipleBranch: '',
  ipRestrictions: [],
  blockedDomains: [],
  enableChatbot: false,
  instagram: '',
  facebook: '',
  twitter: '',
  linkedin: '',
  youtube: '',
  history: [],
};

export function loadOrgSettings() {
  try {
    const raw = localStorage.getItem(ORG_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ORG_SETTINGS };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_ORG_SETTINGS };
    return { ...DEFAULT_ORG_SETTINGS, ...parsed, history: Array.isArray(parsed.history) ? parsed.history : [] };
  } catch {
    return { ...DEFAULT_ORG_SETTINGS };
  }
}

export function saveOrgSettings(settings) {
  localStorage.setItem(ORG_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

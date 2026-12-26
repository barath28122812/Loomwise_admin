import { parsePhoneNumberFromString } from 'libphonenumber-js/max';
import { getPhoneCountry } from './phoneCountries';

function parseForCountry(phone, iso) {
  const country = String(iso || '').toUpperCase();
  const parsed = parsePhoneNumberFromString(String(phone || ''), { defaultCountry: country, extract: false });
  if (!parsed || `+${parsed.countryCallingCode}` !== getPhoneCountry(country).dialCode) return null;
  // Several countries share a dial code, so check against the selected one, not the detected one.
  parsed.country = country;
  return parsed.isValid() ? parsed : null;
}

export function isValidUserPhone(phone, iso) {
  return Boolean(parseForCountry(phone, iso));
}

// National format, e.g. (234) 567-8955. Text that is not a valid number is returned unchanged.
export function formatUserPhone(phone, iso) {
  const text = String(phone || '').trim();
  return parseForCountry(text, iso)?.formatNational() || text;
}

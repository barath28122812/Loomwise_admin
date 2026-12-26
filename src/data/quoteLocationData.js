import { COUNTRY_STATES } from './locationData';

// Extends the shared location data with the countries previously offered on
// the quote form, plus spelling aliases used by the quote country list.
export const QUOTE_COUNTRY_STATES = {
  ...COUNTRY_STATES,
  India: {
    'Tamil Nadu': ['Coimbatore', 'Chennai', 'Tiruppur'],
    Karnataka: ['Bengaluru', 'Mysuru'],
    Maharashtra: ['Mumbai', 'Pune'],
  },
  'United Kingdom': {
    England: ['London', 'Manchester'],
    Scotland: ['Edinburgh', 'Glasgow'],
  },
  'Aland Islands': COUNTRY_STATES['Åland Islands'],
  'Antigua And Barbuda': COUNTRY_STATES['Antigua and Barbuda'],
};

export function getQuoteStatesForCountry(country) {
  const map = QUOTE_COUNTRY_STATES[country];
  return map ? Object.keys(map) : [];
}

export function getQuoteCitiesForState(country, state) {
  const cities = QUOTE_COUNTRY_STATES[country]?.[state];
  return Array.isArray(cities) ? cities : [];
}

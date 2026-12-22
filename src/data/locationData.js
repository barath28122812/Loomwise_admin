export const COUNTRY_STATES = {
  'United States': {
    'California': ['Los Angeles', 'San Francisco', 'San Diego', 'San Jose'],
    'New York': ['New York City', 'Buffalo', 'Rochester', 'Albany'],
    'Texas': ['Houston', 'Dallas', 'Austin', 'San Antonio'],
    'Florida': ['Miami', 'Orlando', 'Tampa', 'Jacksonville'],
    'Illinois': ['Chicago', 'Springfield', 'Naperville'],
  },
  'Afghanistan': {
    'Kabul': ['Kabul'],
    'Herat': ['Herat'],
    'Balkh': ['Mazar-i-Sharif'],
  },
  'Åland Islands': {
    'Mariehamn': ['Mariehamn'],
    'Jomala': ['Jomala'],
  },
  'Albania': {
    'Tirana': ['Tirana'],
    'Durrës': ['Durrës'],
    'Vlorë': ['Vlorë'],
  },
  'Algeria': {
    'Algiers': ['Algiers'],
    'Oran': ['Oran'],
    'Constantine': ['Constantine'],
  },
  'American Samoa': {
    'Tutuila': ['Pago Pago'],
    'Manuʻa': ['Taʻū'],
  },
  'Andorra': {
    'Andorra la Vella': ['Andorra la Vella'],
    'Escaldes-Engordany': ['Escaldes-Engordany'],
  },
  'Angola': {
    'Luanda': ['Luanda'],
    'Benguela': ['Benguela'],
    'Huíla': ['Lubango'],
  },
  'Anguilla': {
    'The Valley': ['The Valley'],
  },
  'Antigua and Barbuda': {
    'Saint John': ["St. John's"],
    'Saint George': ['Piggotts'],
  },
  'Argentina': {
    'Buenos Aires': ['Buenos Aires', 'La Plata', 'Mar del Plata'],
    'Córdoba': ['Córdoba'],
    'Santa Fe': ['Rosario', 'Santa Fe'],
  },
  'Armenia': {
    'Yerevan': ['Yerevan'],
    'Shirak': ['Gyumri'],
    'Lori': ['Vanadzor'],
  },
};

export function getStatesForCountry(countryName) {
  const map = COUNTRY_STATES[countryName];
  if (!map) return [];
  return Object.keys(map);
}

export function getCitiesForState(countryName, stateName) {
  const map = COUNTRY_STATES[countryName];
  if (!map) return [];
  const cities = map[stateName];
  return Array.isArray(cities) ? cities : [];
}

/**
 * Punto de referencia de cada país africano (por ISO alpha-2), dentro de su
 * territorio: ahí vuela la cámara al seleccionarlo y ahí se coloca el marcador
 * de los estados insulares (ISLAND_ISOS).
 */

/**
 * Estados insulares: tienen polígono (public/geo/countries.geojson, escala 1:10m),
 * pero a escala continental son casi invisibles, así que además llevan un marcador
 * pulsable (punto → bandera) y la cámara se acerca más al seleccionarlos.
 */
export const ISLAND_ISOS = new Set(["CV", "KM", "MU", "SC", "ST"]);
export const COUNTRY_CENTROIDS = {
  DZ: { lat: 28.0, lng: 2.6 },     // Algeria
  AO: { lat: -12.3, lng: 17.5 },   // Angola
  BJ: { lat: 9.6, lng: 2.3 },      // Benin
  BW: { lat: -22.2, lng: 24.0 },   // Botswana
  BF: { lat: 12.3, lng: -1.6 },    // Burkina Faso
  BI: { lat: -3.4, lng: 29.9 },    // Burundi
  CV: { lat: 16.0, lng: -24.0 },   // Cabo Verde
  CM: { lat: 5.7, lng: 12.7 },     // Cameroon
  CF: { lat: 6.6, lng: 20.9 },     // Central African Republic
  TD: { lat: 15.5, lng: 18.7 },    // Chad
  KM: { lat: -11.9, lng: 43.9 },   // Comoros
  CG: { lat: -0.7, lng: 15.2 },    // Congo
  CD: { lat: -2.9, lng: 23.6 },    // DR Congo
  CI: { lat: 7.6, lng: -5.5 },     // Côte d'Ivoire
  DJ: { lat: 11.8, lng: 42.6 },    // Djibouti
  EG: { lat: 26.5, lng: 29.9 },    // Egypt
  GQ: { lat: 1.6, lng: 10.4 },     // Equatorial Guinea
  ER: { lat: 15.3, lng: 38.8 },    // Eritrea
  SZ: { lat: -26.5, lng: 31.5 },   // Eswatini
  ET: { lat: 8.6, lng: 39.6 },     // Ethiopia
  GA: { lat: -0.6, lng: 11.6 },    // Gabon
  GM: { lat: 13.45, lng: -15.4 },  // Gambia
  GH: { lat: 7.9, lng: -1.0 },     // Ghana
  GN: { lat: 10.4, lng: -10.9 },   // Guinea
  GW: { lat: 12.0, lng: -15.0 },   // Guinea-Bissau
  KE: { lat: 0.5, lng: 37.9 },     // Kenya
  LS: { lat: -29.6, lng: 28.2 },   // Lesotho
  LR: { lat: 6.4, lng: -9.4 },     // Liberia
  LY: { lat: 27.0, lng: 17.2 },    // Libya
  MG: { lat: -19.4, lng: 46.7 },   // Madagascar
  MW: { lat: -13.2, lng: 34.3 },   // Malawi
  ML: { lat: 17.6, lng: -4.0 },    // Mali
  MR: { lat: 20.3, lng: -10.4 },   // Mauritania
  MU: { lat: -20.3, lng: 57.6 },   // Mauritius
  MA: { lat: 31.8, lng: -6.8 },    // Morocco
  MZ: { lat: -18.5, lng: 35.0 },   // Mozambique
  NA: { lat: -22.0, lng: 17.2 },   // Namibia
  NE: { lat: 17.4, lng: 9.4 },     // Niger
  NG: { lat: 9.1, lng: 8.0 },      // Nigeria
  RW: { lat: -2.0, lng: 29.9 },    // Rwanda
  ST: { lat: 0.3, lng: 6.6 },      // São Tomé and Príncipe
  SN: { lat: 14.4, lng: -14.5 },   // Senegal
  SC: { lat: -4.7, lng: 55.5 },    // Seychelles
  SL: { lat: 8.6, lng: -11.8 },    // Sierra Leone
  SO: { lat: 4.0, lng: 45.6 },     // Somalia
  ZA: { lat: -29.0, lng: 24.7 },   // South Africa
  SS: { lat: 7.3, lng: 30.0 },     // South Sudan
  SD: { lat: 15.5, lng: 30.0 },    // Sudan
  TZ: { lat: -6.3, lng: 34.9 },    // Tanzania
  TG: { lat: 8.6, lng: 1.0 },      // Togo
  TN: { lat: 34.0, lng: 9.5 },     // Tunisia
  UG: { lat: 1.3, lng: 32.4 },     // Uganda
  ZM: { lat: -13.5, lng: 27.8 },   // Zambia
  ZW: { lat: -19.0, lng: 29.8 },   // Zimbabwe
};

/** URL de la bandera de un país (PNG 80px servido desde /public/flags). */
export const flagUrl = (iso) => `${import.meta.env.BASE_URL}flags/${String(iso).toLowerCase()}.png`;

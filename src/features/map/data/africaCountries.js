/**
 * Los 54 países africanos reconocidos por la ONU, indexados por su código ISO
 * 3166-1 alpha-2 (en MAYÚSCULA — el mismo `isoCode` que devuelve la API).
 *
 * Este dataset es el *fallback* del mapa: cuando `continentMap` (la fuente real
 * de clubs/jugadores/divisiones) no está disponible, la UI sigue mostrando los
 * 54 países, su bandera, su slug de navegación y unos contadores de referencia.
 * Cuando la API responde, sus valores (`totalClubs/Players/Divisions`) tienen
 * prioridad — ver `useAfricaCountries`.
 *
 * `slug` es el identificador de ruta usado por `/country/:slug`.
 */
export const AFRICA_COUNTRIES = {
  DZ: { iso: "DZ", slug: "algeria", name: "Algeria", flag: "🇩🇿", clubs: 18, players: 460, divisions: 3 },
  AO: { iso: "AO", slug: "angola", name: "Angola", flag: "🇦🇴", clubs: 10, players: 250, divisions: 2 },
  BJ: { iso: "BJ", slug: "benin", name: "Benin", flag: "🇧🇯", clubs: 8, players: 190, divisions: 2 },
  BW: { iso: "BW", slug: "botswana", name: "Botswana", flag: "🇧🇼", clubs: 8, players: 200, divisions: 2 },
  BF: { iso: "BF", slug: "burkina-faso", name: "Burkina Faso", flag: "🇧🇫", clubs: 10, players: 240, divisions: 2 },
  BI: { iso: "BI", slug: "burundi", name: "Burundi", flag: "🇧🇮", clubs: 6, players: 150, divisions: 1 },
  CV: { iso: "CV", slug: "cape-verde", name: "Cabo Verde", flag: "🇨🇻", clubs: 8, players: 170, divisions: 2 },
  CM: { iso: "CM", slug: "cameroon", name: "Cameroon", flag: "🇨🇲", clubs: 16, players: 420, divisions: 4 },
  CF: { iso: "CF", slug: "car", name: "Central African Republic", flag: "🇨🇫", clubs: 6, players: 140, divisions: 1 },
  TD: { iso: "TD", slug: "chad", name: "Chad", flag: "🇹🇩", clubs: 6, players: 150, divisions: 1 },
  KM: { iso: "KM", slug: "comoros", name: "Comoros", flag: "🇰🇲", clubs: 6, players: 130, divisions: 1 },
  CG: { iso: "CG", slug: "congo", name: "Congo", flag: "🇨🇬", clubs: 8, players: 200, divisions: 2 },
  CD: { iso: "CD", slug: "drc", name: "DR Congo", flag: "🇨🇩", clubs: 14, players: 360, divisions: 3 },
  CI: { iso: "CI", slug: "ivory-coast", name: "Côte d'Ivoire", flag: "🇨🇮", clubs: 14, players: 350, divisions: 3 },
  DJ: { iso: "DJ", slug: "djibouti", name: "Djibouti", flag: "🇩🇯", clubs: 4, players: 100, divisions: 1 },
  EG: { iso: "EG", slug: "egypt", name: "Egypt", flag: "🇪🇬", clubs: 20, players: 520, divisions: 4 },
  GQ: { iso: "GQ", slug: "equatorial-guinea", name: "Equatorial Guinea", flag: "🇬🇶", clubs: 6, players: 140, divisions: 1 },
  ER: { iso: "ER", slug: "eritrea", name: "Eritrea", flag: "🇪🇷", clubs: 4, players: 90, divisions: 1 },
  SZ: { iso: "SZ", slug: "eswatini", name: "Eswatini", flag: "🇸🇿", clubs: 6, players: 150, divisions: 1 },
  ET: { iso: "ET", slug: "ethiopia", name: "Ethiopia", flag: "🇪🇹", clubs: 10, players: 260, divisions: 2 },
  GA: { iso: "GA", slug: "gabon", name: "Gabon", flag: "🇬🇦", clubs: 8, players: 200, divisions: 2 },
  GM: { iso: "GM", slug: "gambia", name: "Gambia", flag: "🇬🇲", clubs: 8, players: 180, divisions: 2 },
  GH: { iso: "GH", slug: "ghana", name: "Ghana", flag: "🇬🇭", clubs: 10, players: 300, divisions: 3 },
  GN: { iso: "GN", slug: "guinea", name: "Guinea", flag: "🇬🇳", clubs: 8, players: 210, divisions: 2 },
  GW: { iso: "GW", slug: "guinea-bissau", name: "Guinea-Bissau", flag: "🇬🇼", clubs: 6, players: 130, divisions: 1 },
  KE: { iso: "KE", slug: "kenya", name: "Kenya", flag: "🇰🇪", clubs: 12, players: 320, divisions: 3 },
  LS: { iso: "LS", slug: "lesotho", name: "Lesotho", flag: "🇱🇸", clubs: 6, players: 140, divisions: 1 },
  LR: { iso: "LR", slug: "liberia", name: "Liberia", flag: "🇱🇷", clubs: 6, players: 150, divisions: 1 },
  LY: { iso: "LY", slug: "libya", name: "Libya", flag: "🇱🇾", clubs: 12, players: 300, divisions: 2 },
  MG: { iso: "MG", slug: "madagascar", name: "Madagascar", flag: "🇲🇬", clubs: 8, players: 210, divisions: 2 },
  MW: { iso: "MW", slug: "malawi", name: "Malawi", flag: "🇲🇼", clubs: 8, players: 190, divisions: 2 },
  ML: { iso: "ML", slug: "mali", name: "Mali", flag: "🇲🇱", clubs: 10, players: 260, divisions: 2 },
  MR: { iso: "MR", slug: "mauritania", name: "Mauritania", flag: "🇲🇷", clubs: 8, players: 170, divisions: 2 },
  MU: { iso: "MU", slug: "mauritius", name: "Mauritius", flag: "🇲🇺", clubs: 8, players: 160, divisions: 2 },
  MA: { iso: "MA", slug: "morocco", name: "Morocco", flag: "🇲🇦", clubs: 16, players: 440, divisions: 4 },
  MZ: { iso: "MZ", slug: "mozambique", name: "Mozambique", flag: "🇲🇿", clubs: 8, players: 200, divisions: 2 },
  NA: { iso: "NA", slug: "namibia", name: "Namibia", flag: "🇳🇦", clubs: 6, players: 160, divisions: 1 },
  NE: { iso: "NE", slug: "niger", name: "Niger", flag: "🇳🇪", clubs: 8, players: 180, divisions: 2 },
  NG: { iso: "NG", slug: "nigeria", name: "Nigeria", flag: "🇳🇬", clubs: 20, players: 540, divisions: 4 },
  RW: { iso: "RW", slug: "rwanda", name: "Rwanda", flag: "🇷🇼", clubs: 8, players: 200, divisions: 2 },
  ST: { iso: "ST", slug: "sao-tome-and-principe", name: "São Tomé and Príncipe", flag: "🇸🇹", clubs: 4, players: 90, divisions: 1 },
  SN: { iso: "SN", slug: "senegal", name: "Senegal", flag: "🇸🇳", clubs: 14, players: 360, divisions: 3 },
  SC: { iso: "SC", slug: "seychelles", name: "Seychelles", flag: "🇸🇨", clubs: 6, players: 110, divisions: 1 },
  SL: { iso: "SL", slug: "sierra-leone", name: "Sierra Leone", flag: "🇸🇱", clubs: 6, players: 150, divisions: 1 },
  SO: { iso: "SO", slug: "somalia", name: "Somalia", flag: "🇸🇴", clubs: 6, players: 140, divisions: 1 },
  ZA: { iso: "ZA", slug: "south-africa", name: "South Africa", flag: "🇿🇦", clubs: 18, players: 480, divisions: 4 },
  SS: { iso: "SS", slug: "south-sudan", name: "South Sudan", flag: "🇸🇸", clubs: 6, players: 130, divisions: 1 },
  SD: { iso: "SD", slug: "sudan", name: "Sudan", flag: "🇸🇩", clubs: 10, players: 240, divisions: 2 },
  TZ: { iso: "TZ", slug: "tanzania", name: "Tanzania", flag: "🇹🇿", clubs: 10, players: 260, divisions: 2 },
  TG: { iso: "TG", slug: "togo", name: "Togo", flag: "🇹🇬", clubs: 8, players: 180, divisions: 2 },
  TN: { iso: "TN", slug: "tunisia", name: "Tunisia", flag: "🇹🇳", clubs: 14, players: 360, divisions: 3 },
  UG: { iso: "UG", slug: "uganda", name: "Uganda", flag: "🇺🇬", clubs: 10, players: 250, divisions: 2 },
  ZM: { iso: "ZM", slug: "zambia", name: "Zambia", flag: "🇿🇲", clubs: 10, players: 240, divisions: 2 },
  ZW: { iso: "ZW", slug: "zimbabwe", name: "Zimbabwe", flag: "🇿🇼", clubs: 8, players: 200, divisions: 2 },
};

/** Lista de los 54 países (útil para búsqueda / iteración). */
export const AFRICA_COUNTRY_LIST = Object.values(AFRICA_COUNTRIES);

/** Índice slug → país, para resolver rutas `/country/:slug`. */
export const AFRICA_BY_SLUG = AFRICA_COUNTRY_LIST.reduce((acc, c) => {
  acc[c.slug] = c;
  return acc;
}, {});

import { FIFA_CODES } from "../features/country/data/fifaCodes.js";

/*
 * Nombre del país de una nacionalidad tal como viene en las plantillas: código
 * FIFA (EGY, ALG, RSA), ISO de 3 letras (NGA, ZAF) o nombre en inglés
 * (France). Se traduce al idioma de la web con Intl.DisplayNames
 * ("EGY" → "Egipto" en español, "Egypt" en inglés).
 */
const TO_ISO2 = {
  ...Object.fromEntries(Object.entries(FIFA_CODES).map(([iso, code]) => [code, iso])),
  // Africanos: ISO 3 y variantes que aparecen en las fuentes
  NGA: "NG", ZAF: "ZA", MRT: "MR", SDN: "SD", SUD: "SD", DRC: "CD", COD: "CD", COG: "CG", CGO: "CG", SYC: "SC", SEY: "SC",
  MDG: "MG", MAD: "MG", BUR: "BF", TZA: "TZ", TAN: "TZ", GIN: "GN", GUI: "GN", CAF: "CF", CTA: "CF", TCD: "TD", CHA: "TD",
  SWZ: "SZ", ESW: "SZ", BOT: "BW", ZIM: "ZW", MWI: "MW", NIG: "NE", MTN: "MR", RSA: "ZA", ZAM: "ZM", ANG: "AO", ALG: "DZ",
  // Resto del mundo
  JAM: "JM", FRA: "FR", BRA: "BR", POR: "PT", PLE: "PS", PSE: "PS", JOR: "JO", SUR: "SR", NED: "NL", COL: "CO", NZL: "NZ",
  HON: "HN", PHL: "PH", NOR: "NO", LCA: "LC", TRI: "TT", SVN: "SI", IRQ: "IQ", LBN: "LB", HAI: "HT", DEN: "DK", BOL: "BO",
  USA: "US", MYS: "MY", CHI: "CL", ARG: "AR", URU: "UY", ESP: "ES", GER: "DE", BEL: "BE", ITA: "IT", SUI: "CH", SWE: "SE",
  KSA: "SA", QAT: "QA", UAE: "AE", TUR: "TR", IRN: "IR", YEM: "YE", TGA: "TO",
  // Nombres en inglés
  France: "FR", Netherlands: "NL", Spain: "ES", Germany: "DE", Iran: "IR", Tonga: "TO", Portugal: "PT", Yemen: "YE", Brazil: "BR",
};
const HOME_NATIONS = { ENG: "England", SCO: "Scotland", WAL: "Wales", NIR: "Northern Ireland" };

const cache = new Map();
/** Nombre del país de una nacionalidad en el idioma `lang`; si no se conoce, el valor tal cual. */
export const nationalityName = (code, lang = "en") => {
  if (!code) return null;
  if (HOME_NATIONS[code]) return HOME_NATIONS[code];
  const iso = TO_ISO2[code] ?? (/^[A-Z]{2}$/.test(code) ? code : null);
  if (!iso) return code;
  const key = `${lang}|${iso}`;
  if (!cache.has(key)) {
    let name;
    try { name = new Intl.DisplayNames([lang], { type: "region" }).of(iso); } catch { name = null; }
    cache.set(key, name && name !== iso ? name : code);
  }
  return cache.get(key);
};

/** Código ISO 3166-1 alfa-2 de una nacionalidad (FIFA, ISO 3, ISO 2 o nombre en inglés); null si no se conoce. */
export const nationalityIso2 = (code) => (code ? TO_ISO2[code] ?? (/^[A-Z]{2}$/.test(code) ? code : null) : null);

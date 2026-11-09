/*
 * País del club de cada convocado (campo `clubNat` de nationalSquads.json:
 * código FIFA, a veces ISO 3 o el nombre en inglés) → país (ISO 2, o la
 * nación británica) y región del mundo de su liga. Los de África no cuentan
 * como "en el extranjero" (tampoco Reunión y Mayotte, que juegan en ligas
 * africanas regionales).
 */

/** Región de cada país anfitrión: europe | asia | north-america | south-america | australia (Oceanía). */
const BY_REGION = {
  europe: "ENG SCO WAL NIR GB FR PT IT TR DE BE ES CH NL SE DK GR CZ BG SK AZ FI RO NO RU PL CY MT HR RS AM AT IL MD UA BY EE IE SI MK AD AL HU LV LU KZ ME XK BA IS MC GE LT",
  asia: "SA AE IQ QA CN ID SG JP TH IR VN PH OM IN KW BH JO LB KR MY UZ",
  "north-america": "US CA MX CR HN GT SV PA JM TT HT",
  "south-america": "BR CL AR CO UY PE EC PY BO VE",
  australia: "AU NZ",
};
const REGION_OF = Object.fromEntries(Object.entries(BY_REGION).flatMap(([r, list]) => list.split(" ").map((iso) => [iso, r])));
export const REGIONS = Object.keys(BY_REGION);

/** Código de la fuente → ISO 2 (o ENG/SCO/WAL/NIR). */
const CODE = {
  FRA: "FR", ENG: "ENG", SCO: "SCO", WAL: "WAL", NIR: "NIR", POR: "PT", Portugal: "PT", ITA: "IT", TUR: "TR", GER: "DE", BEL: "BE",
  KSA: "SA", ESP: "ES", SPA: "ES", USA: "US", SUI: "CH", NED: "NL", Holland: "NL", SWE: "SE", UAE: "AE", DEN: "DK", DNK: "DK",
  GRE: "GR", CZE: "CZ", BUL: "BG", SVK: "SK", AZE: "AZ", FIN: "FI", ROU: "RO", ROM: "RO", NOR: "NO", RUS: "RU", POL: "PL", Poland: "PL",
  CYP: "CY", "Northern Cyprus": "CY", MLT: "MT", CAN: "CA", IRQ: "IQ", CRO: "HR", SRB: "RS", ARM: "AM", QAT: "QA", AUS: "AU",
  Australia: "AU", AUT: "AT", ISR: "IL", MDA: "MD", UKR: "UA", BLR: "BY", EST: "EE", CHN: "CN", IDN: "ID", IRL: "IE", BRA: "BR",
  SVN: "SI", SLO: "SI", MKD: "MK", AND: "AD", SGP: "SG", ALB: "AL", JPN: "JP", THA: "TH", CHI: "CL", HUN: "HU", IRN: "IR",
  VIE: "VN", PHI: "PH", OMA: "OM", LAT: "LV", LUX: "LU", KAZ: "KZ", IND: "IN", MNE: "ME", KOS: "XK", BIH: "BA", MEX: "MX",
  ISL: "IS", MON: "MC",
};
/** Naciones británicas (no son regiones ISO): nombre por idioma. */
const BRITISH = {
  ENG: { en: "England", es: "Inglaterra", fr: "Angleterre", pt: "Inglaterra", ar: "إنجلترا" },
  SCO: { en: "Scotland", es: "Escocia", fr: "Écosse", pt: "Escócia", ar: "اسكتلندا" },
  WAL: { en: "Wales", es: "Gales", fr: "Pays de Galles", pt: "País de Gales", ar: "ويلز" },
  NIR: { en: "Northern Ireland", es: "Irlanda del Norte", fr: "Irlande du Nord", pt: "Irlanda do Norte", ar: "أيرلندا الشمالية" },
};

const names = new Map();
/** Nombre del país anfitrión en el idioma de la web. */
export const hostName = (iso, lang = "en") => {
  if (BRITISH[iso]) return BRITISH[iso][String(lang).slice(0, 2)] ?? BRITISH[iso].en;
  const key = `${lang}|${iso}`;
  if (!names.has(key)) {
    let n = iso;
    try { n = new Intl.DisplayNames([lang], { type: "region" }).of(iso) ?? iso; } catch { /* idioma no soportado */ }
    names.set(key, n);
  }
  return names.get(key);
};

/** Bandera del país anfitrión (public/flags, `pnpm data:abroad`). */
export const hostFlagUrl = (iso) => `${import.meta.env.BASE_URL}flags/${({ ENG: "gb-eng", SCO: "gb-sct", WAL: "gb-wls", NIR: "gb-nir" })[iso] ?? String(iso).toLowerCase()}.png`;

/** { iso, region } del país del club, o null si es África o desconocido. */
export const hostOf = (code) => {
  const iso = CODE[code];
  return iso && REGION_OF[iso] ? { iso, region: REGION_OF[iso] } : null;
};

/** Todos los países anfitriones conocidos (para descargar sus banderas). */
export const HOST_ISOS = [...new Set(Object.values(CODE))];

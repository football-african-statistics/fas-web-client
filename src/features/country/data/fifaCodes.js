/**
 * Códigos FIFA de los 54 países africanos (por ISO alpha-2). Las nacionalidades
 * de jugadores, entrenadores y árbitros llegan como código FIFA ("NGA"), ISO
 * ("NG") o nombre ("Nigeria"); `matchesCountry` acepta las tres formas.
 */
export const FIFA_CODES = {
  DZ: "ALG", AO: "ANG", BJ: "BEN", BW: "BOT", BF: "BFA", BI: "BDI", CV: "CPV", CM: "CMR", CF: "CTA", TD: "CHA",
  KM: "COM", CG: "CGO", CD: "COD", CI: "CIV", DJ: "DJI", EG: "EGY", GQ: "EQG", ER: "ERI", SZ: "SWZ", ET: "ETH",
  GA: "GAB", GM: "GAM", GH: "GHA", GN: "GUI", GW: "GNB", KE: "KEN", LS: "LES", LR: "LBR", LY: "LBY", MG: "MAD",
  MW: "MWI", ML: "MLI", MR: "MTN", MU: "MRI", MA: "MAR", MZ: "MOZ", NA: "NAM", NE: "NIG", NG: "NGA", RW: "RWA",
  ST: "STP", SN: "SEN", SC: "SEY", SL: "SLE", SO: "SOM", ZA: "RSA", SS: "SSD", SD: "SDN", TZ: "TAN", TG: "TOG",
  TN: "TUN", UG: "UGA", ZM: "ZAM", ZW: "ZIM",
};

/** ¿La nacionalidad `nat` corresponde al país (ISO alpha-2 + nombre)? */
export const matchesCountry = (nat, iso, name) => {
  if (!nat || !iso) return false;
  const v = String(nat).trim().toLowerCase();
  return v === iso.toLowerCase() || v === FIFA_CODES[iso]?.toLowerCase() || (name && v === String(name).toLowerCase());
};

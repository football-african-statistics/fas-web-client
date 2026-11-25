import IDENTITY from "./clubIdentity.json";
import { clubSlug, isWomenClub } from "./countryLeagues";
import { getApiCountry } from "../../apiData/data/apiRegistry";

/*
 * Identidad de los clubes de las ligas nacionales (`pnpm data:club-identity`):
 * nombre completo, apodo, fundación, presidente, estadio, capacidad, web,
 * dirección, colores de las equipaciones y edad media de la plantilla.
 *
 * Edad media, valor de la plantilla, web y dirección: si no hay dato real se
 * usa un valor de ejemplo determinista (mismo club → mismo valor), que la UI
 * marca con asterisco y nota "Datos de ejemplo".
 */

/** Datos reales de un club o {}. */
export const identityOf = (iso, name) => (iso && name ? IDENTITY[String(iso).toUpperCase()]?.[clubSlug(name)] ?? {} : {});

/** Hash estable de un texto → [0, 1). */
const unit = (s, salt) => {
  let h = 2166136261;
  for (const ch of `${salt}:${s}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h >>> 0) % 10000) / 10000;
};

/** Valores de ejemplo de un club (edad media, valor, web, dirección). */
export const mockProfile = (name, { city, country }) => {
  const slug = clubSlug(name);
  return {
    avgAge: Math.round((24 + unit(slug, "age") * 4.5) * 10) / 10,
    squadValue: Math.round((0.4 + unit(slug, "value") ** 2 * 11.6) * 10) / 10 * 1e6,
    // dominio reservado .example: nunca apunta a un sitio real
    website: `www.${slug.replace(/-/g, "")}.example`,
    address: [city, country].filter(Boolean).join(", "),
  };
};

/** "€5.1M" / "€850K". */
export const formatEuros = (v) => (v >= 1e9 ? `€${(v / 1e9).toFixed(2).replace(/\.?0+$/, "")}B` : v >= 1e6 ? `€${(v / 1e6).toFixed(1).replace(/\.0$/, "")}M` : `€${Math.round(v / 1e3)}K`);

/** Edad media real (si la hay). */
export const realAvgAge = (identity) => identity.age?.avg ?? null;

// Colores con nombre (para "Rojo / Blanco"); el más cercano en RGB.
const PALETTE = {
  black: [0, 0, 0], white: [255, 255, 255], grey: [128, 128, 128], red: [220, 20, 30], maroon: [128, 0, 32],
  orange: [255, 140, 0], yellow: [255, 220, 0], gold: [212, 175, 55], green: [0, 150, 60], darkGreen: [0, 90, 40],
  lightBlue: [100, 180, 240], blue: [0, 80, 220], navy: [0, 0, 110], purple: [110, 40, 150], pink: [240, 120, 170], brown: [120, 70, 30],
};
const rgb = (hex) => {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
};
/** Clave de color (`colors.<clave>`) más cercana a un hex. */
export const colorKey = (hex) => {
  if (!hex) return null;
  const [r, g, b] = rgb(hex);
  let best = null, dist = Infinity;
  for (const [k, [R, G, B]] of Object.entries(PALETTE)) {
    const d = 2 * (r - R) ** 2 + 4 * (g - G) ** 2 + 3 * (b - B) ** 2;
    if (d < dist) { dist = d; best = k; }
  }
  return best;
};

// Nivel económico aproximado de cada liga (multiplica el valor de los jugadores).
const LEAGUE_LEVEL = { EG: 1.7, MA: 1.7, ZA: 1.6, TN: 1.4, DZ: 1.4, NG: 0.9, GH: 0.9, CI: 0.9, SN: 0.9, CM: 0.8, AO: 0.8, CD: 0.8, TZ: 0.8, LY: 0.7, SD: 0.6, KE: 0.6, ZM: 0.6, UG: 0.5, ZW: 0.5, ML: 0.5, BF: 0.5 };
const POS_LEVEL = { GK: 0.7, DF: 0.9, MF: 1, FW: 1.2 };

/**
 * Valor de mercado de ejemplo de un jugador (no hay fuente reutilizable):
 * determinista por club y nombre, según el nivel de la liga y la posición.
 */
export const playerValue = (iso, club, player) => {
  // Jugador de la API con valor de mercado: el real.
  const real = getApiCountry(iso)?.players?.[clubSlug(club)]?.[clubSlug(player.name)]?.marketValue;
  if (real) return real;
  const u = unit(`${club}|${player.name}`, "player-value");
  const level = (LEAGUE_LEVEL[String(iso).toUpperCase()] ?? 0.4) * (POS_LEVEL[player.pos] ?? 0.9) * (player.role === "captain" ? 1.25 : 1);
  // El mercado del fútbol femenino africano es mucho menor (miles de euros, no millones).
  if (isWomenClub(iso, club)) return Math.round((5e3 + u ** 2.2 * 1.6e5 * level) / 5e3) * 5e3;
  const v = 50e3 + u ** 2.2 * 2.2e6 * level;
  return v >= 1e6 ? Math.round(v / 1e5) * 1e5 : Math.round(v / 25e3) * 25e3;
};

/** Valor de la plantilla: suma de los valores de sus jugadores. */
export const squadValueOf = (iso, club, players) => players.reduce((s, p) => s + playerValue(iso, club, p), 0);

/** Prefijo telefónico internacional de cada país. */
const DIAL = {
  DZ: 213, AO: 244, BJ: 229, BW: 267, BF: 226, BI: 257, CV: 238, CM: 237, CF: 236, TD: 235, KM: 269, CG: 242, CD: 243, CI: 225,
  DJ: 253, EG: 20, GQ: 240, ER: 291, SZ: 268, ET: 251, GA: 241, GM: 220, GH: 233, GN: 224, GW: 245, KE: 254, LS: 266, LR: 231,
  LY: 218, MG: 261, MW: 265, ML: 223, MR: 222, MU: 230, MA: 212, MZ: 258, NA: 264, NE: 227, NG: 234, RW: 250, ST: 239, SN: 221,
  SC: 248, SL: 232, SO: 252, ZA: 27, SS: 211, SD: 249, TZ: 255, TG: 228, TN: 216, UG: 256, ZM: 260, ZW: 263,
};

/**
 * Contacto de ejemplo del club (no hay fuente pública): email en el dominio
 * reservado .example y teléfono con el prefijo real del país y el resto en
 * ceros, para que nunca sea el de alguien.
 */
export const clubContact = (iso, name) => ({
  email: `info@${clubSlug(name).replace(/-/g, "")}.example`,
  phone: `+${DIAL[String(iso).toUpperCase()] ?? "000"} 000 000 000`,
});

export const STAFF_ROLES = ["director", "assistant", "fitness", "goalkeeping", "physio", "kitman", "groundsman"];

/**
 * Director general y cuerpo técnico del club (generados, deterministas): nombres
 * que combinan nombres y apellidos reales del país (`pool`: [{ name }]) sin
 * coincidir con ninguna persona real ni repetirse en el club.
 * Devuelve { role: nombre }.
 */
export const clubStaff = (club, pool) => {
  const real = new Set(pool.map((p) => p.name));
  const parts = pool.map((p) => p.name.split(" ")).filter((w) => w.length >= 2);
  const firsts = [...new Set(parts.map((w) => w[0]))], lasts = [...new Set(parts.map((w) => w.at(-1)))]; // nombre + un apellido
  const out = {};
  if (firsts.length < 3 || lasts.length < 3) return out;
  const used = new Set();
  STAFF_ROLES.forEach((role) => {
    for (let k = 0; k < 40 && !out[role]; k++) {
      const n = `${firsts[Math.floor(unit(`${club}|${role}|f${k}`, "staff") * firsts.length)]} ${lasts[Math.floor(unit(`${club}|${role}|l${k}`, "staff") * lasts.length)]}`;
      if (!real.has(n) && !used.has(n)) { out[role] = n; used.add(n); }
    }
  });
  return out;
};

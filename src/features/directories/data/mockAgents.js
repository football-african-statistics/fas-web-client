import FIFA_REFEREES from "./fifaReferees.json";
import { COUNTRY_LEAGUES } from "../../country/data/countryLeagues";
import { AFRICA_COUNTRY_LIST } from "../../map/data/africaCountries";
import { rngOf } from "../../country/data/clubMatches";
import { displayName } from "./refereeProfile";
import { buildPerf } from "../../../lib/profilePerf";

/*
 * Agentes FIFA por país. No hay fuente pública reutilizable (el registro de
 * FIFA exige cuenta), así que se generan, deterministas y sin repetir:
 * nombres combinados (nombre + apellido) de personas reales del país (lista
 * FIFA de árbitros) sin coincidir con ninguna, agencias, licencias, idiomas y
 * una cartera de jugadores reales de la liga del país (cada jugador con un
 * solo agente).
 */

const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const shuffle = (r, arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

const FR = ["DZ", "MA", "TN", "BJ", "BF", "BI", "CF", "TD", "KM", "CG", "CD", "CI", "DJ", "GA", "GN", "MG", "ML", "MR", "NE", "SN", "TG", "CM", "RW"];
const PT = ["AO", "CV", "GW", "MZ", "ST"];
const AR = ["EG", "LY", "SD", "DZ", "MA", "TN", "MR", "SO", "DJ", "KM"];
const SW = ["KE", "TZ", "UG"];
const languagesOf = (iso) => [
  ...(AR.includes(iso) ? ["Arabic"] : []),
  ...(FR.includes(iso) ? ["French"] : []),
  ...(PT.includes(iso) ? ["Portuguese"] : []),
  ...(iso === "GQ" ? ["Spanish"] : []),
  ...(SW.includes(iso) ? ["Swahili"] : []),
  "English",
];
const AGENCY = ["{last} Sports Management", "{city} Football Agency", "{last} & Partners Sports", "Africa Talent {last}", "{last} Football Consulting", "{city} Pro Sports", "Elite {city} Management", "{last} Global Football"];
const SPECIALTIES = ["transfers", "contracts", "youth", "image", "abroad", "women"];

const cities = (iso) => [...new Set((COUNTRY_LEAGUES[iso]?.leagues ?? []).flatMap((l) => l.teams.map(([, c]) => c)).filter(Boolean))];

/** Agentes generados de un país. */
export const agentsOf = (iso) => {
  iso = String(iso).toUpperCase();
  const country = AFRICA_COUNTRY_LIST.find((c) => c.iso === iso);
  if (!country) return [];
  const r = rngOf(`agents:${iso}`);
  const int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  const people = (FIFA_REFEREES[iso]?.officials ?? []).map(([n]) => displayName(n).split(" ")).filter((w) => w.length >= 2);
  const real = new Set(people.map((w) => w.join(" ")));
  const firsts = shuffle(r, [...new Set(people.map((w) => w[0]))]);
  const lasts = shuffle(r, [...new Set(people.map((w) => w.at(-1)))]);
  const clubs = (COUNTRY_LEAGUES[iso]?.leagues ?? []).reduce((n, l) => n + l.teams.length, 0);
  const n = Math.max(3, Math.min(7, Math.round(clubs / 3)));
  const cs = cities(iso);
  const out = [];
  const used = new Set();
  for (let k = 0; out.length < n && k < 200 && firsts.length && lasts.length; k++) {
    const first = firsts[k % firsts.length], last = lasts[(k * 3 + 1) % lasts.length];
    const name = `${first} ${last}`;
    if (first === last || real.has(name) || used.has(name)) continue;
    used.add(name);
    const city = cs.length ? cs[int(0, cs.length - 1)] : country.name;
    const agency = AGENCY[(out.length + int(0, 3)) % AGENCY.length].replace("{last}", last).replace("{city}", city);
    const since = int(2023, 2026);
    out.push({
      id: slug(name),
      name, iso, city, agency,
      licence: `FIFA-${since}-${iso}-${String(int(1000, 9999))}`,
      licensedSince: since,
      experienceSince: int(2006, 2021),
      languages: languagesOf(iso),
      specialties: shuffle(r, SPECIALTIES).slice(0, 2),
      email: `${slug(first)}.${slug(last)}@${slug(agency).replace(/-/g, "")}.example`,
      clients: int(3, 8),
    });
  }
  return out;
};

export const agentPath = (iso, id) => `/agents/${String(iso).toLowerCase()}/${id}`;
export const findAgent = (iso, id) => agentsOf(iso).find((a) => a.id === id) ?? null;
export const agentCounts = Object.fromEntries(AFRICA_COUNTRY_LIST.map((c) => [c.iso, agentsOf(c.iso).length]));

/**
 * Cartera de cada agente del país: jugadores reales de la liga repartidos sin
 * repetir. `players`: [{ name, pos, nat, club }]. Devuelve { agentId: [jugador] }.
 */
export const assignClients = (iso, players) => {
  const r = rngOf(`clients:${iso}`);
  const pool = shuffle(r, players);
  const out = {};
  let i = 0;
  for (const a of agentsOf(iso)) { out[a.id] = pool.slice(i, i + a.clients); i += a.clients; }
  return out;
};

/** Operaciones recientes de un agente con sus clientes (traspasos y renovaciones). */
export const agentDeals = (agent, clients, clubs) => {
  const r = rngOf(`deals:${agent.iso}:${agent.id}`);
  const int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  return clients.slice(0, int(2, 4)).map((p, i) => {
    const renewal = r() < 0.45 || clubs.length < 2;
    const from = renewal ? p.club : shuffle(r, clubs.filter((c) => c !== p.club))[0];
    return {
      player: p, type: renewal ? "renewal" : "transfer", from, to: p.club,
      date: `${2026 - (i > 1 ? 1 : 0)}-${String(int(1, 9)).padStart(2, "0")}-${String(int(1, 28)).padStart(2, "0")}`,
      years: int(1, 4),
    };
  });
};

/**
 * Perfil de un agente frente a los demás agentes de su país (lib/profilePerf):
 * clientes, valor de la cartera y medio por cliente, operaciones, años con
 * licencia y como representante, idiomas. `clientsOf`: { agentId: [jugador] }
 * (assignClients), `valueOf(jugador)` → valor, `clubs`: clubes del país.
 */
export const agentPerformance = (agent, clientsOf, valueOf, clubs) => {
  const group = agentsOf(agent.iso).map((a) => {
    const cl = clientsOf[a.id] ?? [];
    const value = cl.reduce((s, p) => s + valueOf(p), 0);
    return { a, clients: cl.length, value, avg: cl.length ? value / cl.length : 0, deals: agentDeals(a, cl, clubs).length };
  });
  const me = group.find((x) => x.a.id === agent.id);
  if (!me) return null;
  return buildPerf(group, me, [
    { key: "clients", better: "high", of: (x) => x.clients },
    { key: "portfolio", better: "high", of: (x) => x.value / 1e3 },
    { key: "avgValue", better: "high", of: (x) => x.avg / 1e3 },
    { key: "deals", better: "high", of: (x) => x.deals },
    { key: "licensed", better: "high", of: (x) => 2026 - x.a.licensedSince },
    { key: "experience", better: "high", of: (x) => 2026 - x.a.experienceSince },
    { key: "languages", better: "high", of: (x) => x.a.languages.length },
  ]);
};

/** Agente (generado) que representa a un jugador de la liga, según el mismo reparto de `assignClients`; null si no tiene. */
export const agentOfPlayer = (iso, players, name, club) => {
  const byAgent = assignClients(iso, players);
  return agentsOf(iso).find((a) => byAgent[a.id]?.some((p) => p.name === name && p.club === club)) ?? null;
};

import { rngOf } from "../../country/data/clubMatches";
import { clubContact } from "../../country/data/clubProfile";
import { clubSlug } from "../../country/data/countryLeagues";
import { ageFromDob } from "../../../lib/entityFormat";

/*
 * Caja "Perfil" de un convocado de selección (mismos campos que el jugador de
 * liga, PlayerProfileCard). Reales: nombre, nacimiento, posición, dorsal y
 * partidos con la absoluta (su convocatoria) y, si juega en un club de
 * nuestras ligas con artículo en Wikipedia/Wikidata, lugar de nacimiento,
 * nombre y apellido, otras nacionalidades, altura, peso, clubes anteriores,
 * estado civil e hijos (`real`, de leaguePlayers.json). Generados y
 * deterministas: altura, peso, pie, contrato, email y móvil. Sin fuente,
 * "—": segunda nacionalidad, internacionalidades juveniles, estado civil,
 * hijos y clubes anteriores no se inventan.
 */
const HEIGHT = { GK: [184, 196], DF: [176, 192], MF: [168, 184], FW: [170, 190] };

export const nationalPlayerProfile = ({ p, iso, gender, real = null, now = new Date("2026-10-04") }) => {
  const r = rngOf(`national-player:${iso}:${gender}:${p.name}`);
  const int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  const words = String(p.name).trim().split(/\s+/);
  const [lo, hi] = HEIGHT[p.pos] ?? [170, 188];
  const w = gender === "women" ? 12 : 0;
  const height = real?.height ?? int(lo - w, hi - w);
  const weight = real?.weight ?? Math.round((21.5 + r() * 3) * (height / 100) ** 2);
  const foot = r() < 0.74 ? "right" : r() < 0.9 ? "left" : "both";
  const contractUntil = now.getFullYear() + int(1, 4);
  const firstName = real?.givenName ?? words[0] ?? null;
  const lastName = real?.familyName ?? (words.length > 1 ? words.slice(1).join(" ") : null);
  const club = p.african?.name ?? p.club ?? null;
  const current = (real?.clubs ?? []).filter(([, , to]) => to == null).at(-1)?.[0];
  const previousClubs = [...new Set((real?.clubs ?? []).filter(([c, , to]) => to != null && c !== club && c !== current).reverse().map(([c]) => c))];
  return {
    firstName, lastName,
    born: p.born ?? real?.born ?? null,
    age: ageFromDob(p.born ?? real?.born),
    birthPlace: real?.birthPlace ?? null,
    nat: iso,
    otherNats: (real?.nats ?? []).filter((c) => c !== iso),
    seniorCaps: p.caps ?? null,
    youthCaps: null,
    pos: p.pos ?? null,
    no: p.no ?? null,
    height, weight, foot, contractUntil,
    married: real?.married ?? false,
    children: real?.children ?? null,
    previousClubs,
    email: club ? `${clubSlug(firstName ?? "player")}${lastName ? "." + clubSlug(lastName) : ""}@${clubSlug(club).replace(/-/g, "")}.example` : null,
    phone: clubContact(iso, club ?? iso).phone,
    mock: [...(real?.height ? [] : ["height"]), ...(real?.weight ? [] : ["weight"]), "foot", "contractUntil", "email", "phone"],
  };
};

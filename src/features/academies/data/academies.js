import { buildPerf } from "../../../lib/profilePerf";
/**
 * Academias de fútbol africanas reales (academies.json), mientras la API no
 * tenga la entidad academia. Fuente: Wikipedia (artículo de cada academia),
 * extraídas el 2026-10-04: sede, año de fundación, fundador, web y sexo de sus
 * jugadores cuando el artículo lo indica (`gender`: "M" | "F" | "mixed" | null).
 *
 * Forma: { id, name, iso, city, founded, founder, website, gender, leagues[], ageGroups[] (edades U..),
 *   squad[[dorsal, pos, nac, nombre]], club ({ league, leagueName, club, clubName } | null), description, wiki, revised }
 * `leagues` = competiciones del infobox; `ageGroups` = categorías por edad citadas en el artículo
 * (sin las referidas a selecciones o torneos internacionales); `club` = equipo con el mismo nombre en
 * la liga nacional del país (data/countryLeagues.js).
 */
import data from "./academies.json";
import { completeAcademies } from "./mockAcademies";

/** Academias reales (con los huecos rellenados) + generadas en los países con pocas (mockAcademies.js). */
export const ACADEMIES = completeAcademies(data);

export const findAcademy = (id) => ACADEMIES.find((a) => a.id === id) ?? null;

/** Nombre para ordenar y filtrar por inicial (sin "FC", "AS"… delante). */
export const sortName = (a) => a.name.replace(/^(FC|AS|ASC|JS)\s+/i, "");

/** Segmentos de sexo para filtrar (null = la fuente no lo indica). */
export const GENDERS = ["M", "F", "mixed", "unknown"];
export const genderOf = (a) => a.gender ?? "unknown";

/** Color del badge de cada segmento de sexo. */
export const GENDER_VARIANT = { M: "blue", F: "gold", mixed: "green", unknown: "dim" };

/** Categorías por edad presentes en alguna academia (para el filtro). */
export const AGE_GROUPS = [...new Set(ACADEMIES.flatMap((a) => a.ageGroups))].sort((a, b) => a - b);

/**
 * Perfil de una academia frente a las demás (lib/profilePerf): años de
 * actividad, nº de categorías, categoría más joven (menos es mejor) y más
 * mayor, competiciones, primer equipo en la liga del país y plantilla real.
 */
export const academyPerformance = (id, now = 2026) => {
  const me = ACADEMIES.find((a) => a.id === id);
  if (!me) return null;
  const metrics = [
    { key: "years", better: "high", of: (a) => (a.founded ? now - Number(a.founded) : null) },
    { key: "ageGroups", better: "high", of: (a) => a.ageGroups.length },
    { key: "youngest", better: "low", of: (a) => (a.ageGroups.length ? Math.min(...a.ageGroups) : null) },
    { key: "oldest", better: "high", of: (a) => (a.ageGroups.length ? Math.max(...a.ageGroups) : null) },
    { key: "competitions", better: "high", of: (a) => (a.club ? 1 : 0) + a.leagues.filter((l) => l !== a.club?.leagueName).length },
    { key: "seniorTeam", better: "high", of: (a) => (a.club ? 1 : 0) },
    { key: "squad", better: "high", of: (a) => a.squad.length },
  ];
  return buildPerf(ACADEMIES, me, metrics);
};

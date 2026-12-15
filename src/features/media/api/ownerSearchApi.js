import { formatDayMonthYear } from "../../../lib/dateTime";
/**
 * Estrategias de selección de entidad dueña para la subida de media.
 *
 * Cada ownerType declara:
 *   - filters: lista de filtros en cascada que la UI renderiza (dropdown de
 *     opciones cargadas del backend, o input de texto para `name`). Un filtro
 *     puede depender del valor de otro anterior (p.ej. competición depende de
 *     la temporada elegida).
 *   - list(values): dada la selección de filtros + término de texto, devuelve
 *     los candidatos finales como [{ id, label }].
 *
 * Objetivo: elegir cualquier entidad sin pegar UUIDs. Los tipos sin backend
 * (ACADEMY, AGENT) no se registran aquí y la UI no los ofrece.
 */
import { graphqlRequest } from "../../../lib/graphqlClient";

/* ─────────────── helpers de carga de opciones (para dropdowns) ─────────────── */

async function loadSeasons(signal) {
  const q = `query { seasons(limit: 100) { items { id name } } }`;
  const d = await graphqlRequest(q, {}, { signal });
  return (d?.seasons?.items ?? []).map((s) => ({ value: s.id, label: s.name }));
}

async function loadCompetitions({ seasonId } = {}, signal) {
  const q = `query Comps($seasonId: ID) { competitions(seasonId: $seasonId, limit: 100) { items { id name } } }`;
  const d = await graphqlRequest(q, { seasonId: seasonId || undefined }, { signal });
  return (d?.competitions?.items ?? []).map((c) => ({ value: c.id, label: c.name }));
}

async function loadTeams(_values, signal, term) {
  const q = `query Teams($name: String) { teams(name: $name, limit: 50) { items { id name } } }`;
  const d = await graphqlRequest(q, { name: term || undefined }, { signal });
  return (d?.teams?.items ?? []).map((t) => ({ value: t.id, label: t.name }));
}

/* ─────────────── listadores finales (devuelven [{id,label}]) ─────────────── */

const fmtDate = (iso) => {
  if (!iso) return "";
  try { return formatDayMonthYear(iso) ?? iso; } catch { return iso; }
};

function listByName(query, root, label) {
  return async (values, term, signal) => {
    const d = await graphqlRequest(query, { name: term || undefined }, { signal });
    return (d?.[root]?.items ?? []).map((i) => ({ id: i.id, label: label(i) }));
  };
}

/* ─────────────── registro de estrategias ─────────────── */

export const OWNER_STRATEGIES = {
  TEAM: {
    searchable: true,
    filters: [
      { key: "isNationalTeam", label: "Category", type: "select", options: [
        { value: "", label: "All" },
        { value: "false", label: "Clubs" },
        { value: "true", label: "National teams" },
      ] },
    ],
    list: async (values, term, signal) => {
      const q = `query Teams($name: String, $isNationalTeam: Boolean) {
        teams(name: $name, isNationalTeam: $isNationalTeam, limit: 50) { items { id name isNationalTeam } }
      }`;
      const isNat = values.isNationalTeam === "" || values.isNationalTeam == null
        ? undefined
        : values.isNationalTeam === "true";
      const d = await graphqlRequest(q, { name: term || undefined, isNationalTeam: isNat }, { signal });
      return (d?.teams?.items ?? []).map((t) => ({ id: t.id, label: t.name }));
    },
  },

  PLAYER: {
    searchable: true,
    filters: [
      { key: "teamId", label: "Team", type: "async-select", loadOptions: loadTeams, searchable: true },
      { key: "position", label: "Position", type: "select", options: [
        { value: "", label: "All" },
        { value: "GOALKEEPER", label: "Goalkeeper" },
        { value: "DEFENDER", label: "Defender" },
        { value: "MIDFIELDER", label: "Midfielder" },
        { value: "FORWARD", label: "Forward" },
      ] },
    ],
    list: async (values, term, signal) => {
      const q = `query Players($name: String, $teamId: ID, $position: String) {
        players(name: $name, teamId: $teamId, position: $position, limit: 50) {
          items { id firstName lastName }
        }
      }`;
      const d = await graphqlRequest(q, {
        name: term || undefined,
        teamId: values.teamId || undefined,
        position: values.position || undefined,
      }, { signal });
      return (d?.players?.items ?? []).map((p) => ({ id: p.id, label: `${p.firstName} ${p.lastName}`.trim() }));
    },
  },

  COACH: {
    searchable: true,
    filters: [{ key: "nationality", label: "Nationality (ISO)", type: "text" }],
    list: async (values, term, signal) => {
      const q = `query Coaches($name: String, $nationality: String) {
        coaches(name: $name, nationality: $nationality, limit: 50) { items { id firstName lastName } }
      }`;
      const d = await graphqlRequest(q, { name: term || undefined, nationality: values.nationality || undefined }, { signal });
      return (d?.coaches?.items ?? []).map((c) => ({ id: c.id, label: `${c.firstName ?? ""} ${c.lastName ?? ""}`.trim() || c.id }));
    },
  },

  REFEREE: {
    searchable: true,
    filters: [{ key: "nationality", label: "Nationality (ISO)", type: "text" }],
    list: async (values, term, signal) => {
      const q = `query Referees($name: String, $nationality: String) {
        referees(name: $name, nationality: $nationality, limit: 50) { items { id firstName lastName } }
      }`;
      const d = await graphqlRequest(q, { name: term || undefined, nationality: values.nationality || undefined }, { signal });
      return (d?.referees?.items ?? []).map((r) => ({ id: r.id, label: `${r.firstName} ${r.lastName}`.trim() }));
    },
  },

  COMPETITION: {
    searchable: true,
    filters: [{ key: "seasonId", label: "Season", type: "async-select", loadOptions: (_v, s) => loadSeasons(s) }],
    list: async (values, term, signal) => {
      const q = `query Comps($name: String, $seasonId: ID) {
        competitions(name: $name, seasonId: $seasonId, limit: 50) { items { id name } }
      }`;
      const d = await graphqlRequest(q, { name: term || undefined, seasonId: values.seasonId || undefined }, { signal });
      return (d?.competitions?.items ?? []).map((c) => ({ id: c.id, label: c.name }));
    },
  },

  MATCH: {
    searchable: false,
    filters: [
      { key: "seasonId", label: "Season", type: "async-select", loadOptions: (_v, s) => loadSeasons(s) },
      { key: "competitionId", label: "Competition", type: "async-select", dependsOn: "seasonId", required: true,
        loadOptions: (values, s) => loadCompetitions({ seasonId: values.seasonId }, s) },
      { key: "teamId", label: "Team (optional)", type: "async-select", loadOptions: loadTeams, searchable: true },
    ],
    list: async (values, _term, signal) => {
      if (!values.competitionId && !values.teamId) return [];
      const q = `query Matches($competitionId: ID, $teamId: ID) {
        matches(competitionId: $competitionId, teamId: $teamId, limit: 100) {
          items { id kickOff homeTeam { name } awayTeam { name } }
        }
      }`;
      const d = await graphqlRequest(q, {
        competitionId: values.competitionId || undefined,
        teamId: values.teamId || undefined,
      }, { signal });
      return (d?.matches?.items ?? []).map((m) => ({
        id: m.id,
        label: `${m.homeTeam?.name ?? "?"} vs ${m.awayTeam?.name ?? "?"} · ${fmtDate(m.kickOff)}`,
      }));
    },
  },

  MATCH_EVENT: {
    searchable: false,
    filters: [
      { key: "seasonId", label: "Season", type: "async-select", loadOptions: (_v, s) => loadSeasons(s) },
      { key: "competitionId", label: "Competition", type: "async-select", dependsOn: "seasonId",
        loadOptions: (values, s) => loadCompetitions({ seasonId: values.seasonId }, s) },
      { key: "matchId", label: "Match", type: "async-select", dependsOn: "competitionId", required: true,
        loadOptions: async (values, s) => {
          if (!values.competitionId) return [];
          const q = `query M($competitionId: ID) { matches(competitionId: $competitionId, limit: 100) {
            items { id kickOff homeTeam { name } awayTeam { name } } } }`;
          const d = await graphqlRequest(q, { competitionId: values.competitionId }, { signal: s });
          return (d?.matches?.items ?? []).map((m) => ({
            value: m.id, label: `${m.homeTeam?.name ?? "?"} vs ${m.awayTeam?.name ?? "?"} · ${fmtDate(m.kickOff)}`,
          }));
        } },
    ],
    list: async (values, _term, signal) => {
      if (!values.matchId) return [];
      // `matchEvents(matchId:)` responde BAD_REQUEST en dev (nov. 2026): se
      // piden todos y se filtra por partido aquí.
      const q = `query Events {
        matchEvents(page: 1, limit: 1000) { items { id matchId minute eventType playerId } }
      }`;
      const d = await graphqlRequest(q, {}, { signal });
      return (d?.matchEvents?.items ?? []).filter((e) => e.matchId === values.matchId).map((e) => ({
        id: e.id, label: `${e.minute ?? "?"}' · ${e.eventType ?? "event"}`,
      }));
    },
  },

  FEDERATION: {
    searchable: true,
    filters: [],
    list: listByName(
      `query Feds($name: String) { federations(name: $name, limit: 50) { items { id name } } }`,
      "federations", (i) => i.name,
    ),
  },

  STADIUM: {
    searchable: true,
    filters: [],
    list: listByName(
      `query Stadiums($name: String) { stadiums(name: $name, limit: 50) { items { id name city { name } } } }`,
      "stadiums", (i) => i.city?.name ? `${i.name} (${i.city.name})` : i.name,
    ),
  },

  NEWS: {
    searchable: true,
    filters: [
      { key: "status", label: "Status", type: "select", options: [
        { value: "", label: "All" },
        { value: "DRAFT", label: "Draft" },
        { value: "PUBLISHED", label: "Published" },
      ] },
    ],
    list: async (values, term, signal) => {
      const q = `query News($name: String, $status: String) {
        news(name: $name, status: $status, limit: 50) { items { id title } }
      }`;
      const d = await graphqlRequest(q, { name: term || undefined, status: values.status || undefined }, { signal });
      return (d?.news?.items ?? []).map((n) => ({ id: n.id, label: n.title }));
    },
  },
};

/** ownerTypes que el picker ofrece (los que tienen estrategia/backend), ordenados alfabéticamente. */
export const SELECTABLE_OWNER_TYPES = Object.keys(OWNER_STRATEGIES).sort((a, b) => a.localeCompare(b));

export function getStrategy(ownerType) {
  return OWNER_STRATEGIES[ownerType] ?? null;
}

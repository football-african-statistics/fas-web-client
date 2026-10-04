/**
 * Acceso a equipos, equipos destacados y plantilla de selecciones de la API GraphQL.
 * Documentos GraphQL + funciones de request (sin React).
 *
 * Relaciones: Team -> Federation; FeaturedTeam -> Team + Confederation.
 * Las mutations CRUD requieren Bearer token (auth: true) y rol SUPER_ADMIN.
 */
import { graphqlRequest } from "../../../lib/graphqlClient";

/* ─────────────── Fragmentos de campos ─────────────── */

const TEAM_FIELDS = `
  id
  name
  federationId
  logoUrl
  isNationalTeam
  fifaRanking
  teamGender
  userId
  createdAt
`;

const FEATURED_TEAM_FIELDS = `
  id
  teamId
  confederationId
  featuredReason
  startDate
  endDate
  isActive
  createdAt
`;

const META_FIELDS = `total page limit totalPages hasNextPage hasPreviousPage`;

/* ─────────────── Equipos ─────────────── */

const TEAMS_QUERY = `
  query Teams($page: Int, $limit: Int) {
    teams(page: $page, limit: $limit) {
      items { ${TEAM_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const TEAM_QUERY = `
  query Team($id: ID!) {
    team(id: $id) { ${TEAM_FIELDS} }
  }
`;

const TEAM_CREATE = `
  mutation TeamCreate($input: CreateTeamInput!) {
    teamCreate(input: $input) { ${TEAM_FIELDS} }
  }
`;

const TEAM_UPDATE = `
  mutation TeamUpdate($input: UpdateTeamInput!) {
    teamUpdate(input: $input) { ${TEAM_FIELDS} }
  }
`;

const TEAM_DELETE = `
  mutation TeamDelete($id: ID!) {
    teamDelete(id: $id)
  }
`;

/** Lista paginada de equipos. Devuelve { items, meta }. */
export async function fetchTeams({ page = 1, limit = 20, signal } = {}) {
  const data = await graphqlRequest(TEAMS_QUERY, { page, limit }, { signal });
  return data.teams;
}

/** Un equipo por id. */
export async function fetchTeam(id, { signal } = {}) {
  const data = await graphqlRequest(TEAM_QUERY, { id }, { signal });
  return data.team;
}

/**
 * Crea un equipo.
 * @param {{name: string, federationId: string, logoUrl?: string, isNationalTeam?: boolean, teamGender?: string}} input
 * `name` y `federationId` obligatorios (`federationId` es el id de una federación existente).
 */
export async function createTeam(input) {
  const data = await graphqlRequest(TEAM_CREATE, { input }, { auth: true });
  return data.teamCreate;
}

/**
 * Actualiza un equipo (campos opcionales; el id va dentro de
 * input, como exige UpdateTeamInput).
 * @param {{name?: string, federationId?: string, logoUrl?: string, isNationalTeam?: boolean, teamGender?: string}} input
 */
export async function updateTeam(id, input) {
  const data = await graphqlRequest(
    TEAM_UPDATE,
    { input: { id, ...input } },
    { auth: true },
  );
  return data.teamUpdate;
}

/** Elimina un equipo. Devuelve Boolean. */
export async function deleteTeam(id) {
  const data = await graphqlRequest(TEAM_DELETE, { id }, { auth: true });
  return data.teamDelete;
}

/* ─────────────── Vínculo cuenta ↔ equipo ─────────────── */

const MY_TEAMS_QUERY = `
  query MyTeams {
    myTeams { ${TEAM_FIELDS} }
  }
`;

const TEAM_LINK_USER = `
  mutation TeamLinkUser($teamId: ID!, $userId: String) {
    teamLinkUser(teamId: $teamId, userId: $userId) { ${TEAM_FIELDS} }
  }
`;

/** Equipos vinculados a la cuenta logueada (club o seleccionador). Requiere auth. */
export async function fetchMyTeams({ signal } = {}) {
  const data = await graphqlRequest(MY_TEAMS_QUERY, {}, { auth: true, signal });
  return data.myTeams;
}

/** Vincula un equipo a una cuenta (SUPER_ADMIN). `userId` null desvincula. */
export async function linkTeamUser(teamId, userId) {
  const data = await graphqlRequest(TEAM_LINK_USER, { teamId, userId: userId ?? null }, { auth: true });
  return data.teamLinkUser;
}

/* ─────────────── Equipos destacados ─────────────── */

const FEATURED_TEAMS_QUERY = `
  query FeaturedTeams($page: Int, $limit: Int) {
    featuredTeams(page: $page, limit: $limit) {
      items { ${FEATURED_TEAM_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const FEATURED_TEAM_QUERY = `
  query FeaturedTeam($id: ID!) {
    featuredTeam(id: $id) { ${FEATURED_TEAM_FIELDS} }
  }
`;

const FEATURED_TEAM_CREATE = `
  mutation FeaturedTeamCreate($input: CreateFeaturedTeamInput!) {
    featuredTeamCreate(input: $input) { ${FEATURED_TEAM_FIELDS} }
  }
`;

const FEATURED_TEAM_UPDATE = `
  mutation FeaturedTeamUpdate($input: UpdateFeaturedTeamInput!) {
    featuredTeamUpdate(input: $input) { ${FEATURED_TEAM_FIELDS} }
  }
`;

const FEATURED_TEAM_DELETE = `
  mutation FeaturedTeamDelete($id: ID!) {
    featuredTeamDelete(id: $id)
  }
`;

/** Lista paginada de equipos destacados. Devuelve { items, meta }. */
export async function fetchFeaturedTeams({ page = 1, limit = 20, signal } = {}) {
  const data = await graphqlRequest(FEATURED_TEAMS_QUERY, { page, limit }, { signal });
  return data.featuredTeams;
}

/** Un equipo destacado por id. */
export async function fetchFeaturedTeam(id, { signal } = {}) {
  const data = await graphqlRequest(FEATURED_TEAM_QUERY, { id }, { signal });
  return data.featuredTeam;
}

/**
 * Crea un equipo destacado.
 * @param {{teamId: string, confederationId: string, featuredReason?: string, startDate?: string, endDate?: string}} input
 * `teamId` y `confederationId` obligatorios; las fechas son ISO (String).
 */
export async function createFeaturedTeam(input) {
  const data = await graphqlRequest(FEATURED_TEAM_CREATE, { input }, { auth: true });
  return data.featuredTeamCreate;
}

/**
 * Actualiza un equipo destacado. UpdateFeaturedTeamInput solo admite
 * `featuredReason`, `endDate` e `isActive` (no se puede cambiar el equipo ni la
 * confederación). El id va dentro de input.
 * @param {{featuredReason?: string, endDate?: string, isActive?: boolean}} input
 */
export async function updateFeaturedTeam(id, input) {
  const data = await graphqlRequest(
    FEATURED_TEAM_UPDATE,
    { input: { id, ...input } },
    { auth: true },
  );
  return data.featuredTeamUpdate;
}

/** Elimina un equipo destacado. Devuelve Boolean. */
export async function deleteFeaturedTeam(id) {
  const data = await graphqlRequest(FEATURED_TEAM_DELETE, { id }, { auth: true });
  return data.featuredTeamDelete;
}

/* ─────────────── Plantilla de selección nacional ─────────────── */

const SQUAD_PLAYER_FIELDS = `playerId name shirtNumber position clubTeamId caps marketValue isCaptain`;

const NATIONAL_TEAM_SQUAD_QUERY = `
  query NationalTeamSquad($teamId: ID!) {
    nationalTeamSquad(teamId: $teamId) {
      teamId
      teamName
      fifaRanking
      coach { coachId name nationality assistantName }
      goalkeepers { ${SQUAD_PLAYER_FIELDS} }
      defenders { ${SQUAD_PLAYER_FIELDS} }
      midfielders { ${SQUAD_PLAYER_FIELDS} }
      forwards { ${SQUAD_PLAYER_FIELDS} }
      afconHistory { title year }
    }
  }
`;

/**
 * Plantilla de una selección nacional (read model del backend): jugadores por
 * línea con caps / valor de mercado / club, seleccionador, ranking FIFA e
 * historial en la AFCON. Solo lectura.
 */
export async function fetchNationalTeamSquad(teamId, { signal } = {}) {
  const data = await graphqlRequest(NATIONAL_TEAM_SQUAD_QUERY, { teamId }, { signal });
  return data.nationalTeamSquad;
}

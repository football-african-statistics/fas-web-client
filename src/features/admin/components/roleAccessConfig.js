/**
 * Qué datos necesita cada rol y si requiere vincular una ficha de la plataforma.
 *
 * `link` usa las mutaciones de Account Links, que son independientes del
 * scope editorial: teamLinkUser, playerLinkUser, coachLinkUser, refereeLinkUser.
 */
export const ROLE_ACCESS_CONFIG = {
  SUPER_ADMIN: { label: "Super admin", scope: null, link: null, profile: false },
  ADMIN: { label: "Administrator", scope: null, link: null, profile: true },
  OPERATOR: { label: "Operator", scope: null, link: null, profile: true },
  EDITOR_COUNTRY: {
    label: "Country editor",
    scope: "COUNTRY",
    link: null,
    profile: true,
  },
  EDITOR_LEAGUE: {
    label: "League editor",
    scope: "LEAGUE",
    link: null,
    profile: true,
  },
  CLUB_ADMIN: { label: "Club admin", scope: null, link: "team", profile: true },
  COACH: { label: "Coach", scope: null, link: "coach", profile: true },
  REFEREE: { label: "Referee", scope: null, link: "referee", profile: true },
  PREMIUM: { label: "Premium subscriber", scope: null, link: null, profile: true },
  PUBLIC: { label: "Public user", scope: null, link: null, profile: true },
};

export const roleAccessConfig = (roleCode) =>
  ROLE_ACCESS_CONFIG[String(roleCode ?? "").toUpperCase()] ?? {
    label: roleCode || "User",
    scope: null,
    link: null,
    profile: true,
  };

/** Convierte una ficha a nombre visible en los selectores. */
export const ENTITY_NAME = {
  team: (row) => row.name,
  player: (row) => `${row.firstName ?? ""} ${row.lastName ?? ""}`.trim(),
  coach: (row) => `${row.firstName ?? ""} ${row.lastName ?? ""}`.trim(),
  referee: (row) => `${row.firstName ?? ""} ${row.lastName ?? ""}`.trim(),
};

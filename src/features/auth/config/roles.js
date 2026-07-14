/**
 * Single source of truth for role-based access control (RBAC).
 *
 * Every profile on the platform maps to a ROLE. Each role is granted a set of
 * PERMISSIONS (resource:action). Route guards (`RequireRole`) and UI gates
 * (`Can`) read from this file only — never hard-code a role check elsewhere.
 *
 * The platform admin is special: it owns the wildcard "*" permission, so it
 * passes every `can()` check and reaches the hidden control panel.
 */

export const ROLES = {
  PLATFORM_ADMIN: "platform_admin",
  COACH: "coach",
  PLAYER: "player",
  REFEREE: "referee",
  CLUB: "club",
  ACADEMY: "academy",
  AGENT: "agent",
};

/** Wildcard granted only to the platform admin. */
export const ALL = "*";

/**
 * Tipos de usuario que se pueden auto-registrar desde la pantalla pública de
 * registro. Excluye al admin de plataforma (cuenta interna, no auto-registrable).
 * El backend espera el tipo en MAYÚSCULAS (COACH, PLAYER, …); usa `toBackendUserType`.
 */
export const REGISTRABLE_ROLES = Object.values(ROLES).filter(
  (r) => r !== ROLES.PLATFORM_ADMIN,
);

/** Convierte un rol de la app (coach) al tipo de usuario del backend (COACH). */
export const toBackendUserType = (role) => String(role).toUpperCase();

/** Permission catalogue — resource:action. */
export const PERMISSIONS = {
  // self-service (most roles)
  PROFILE_VIEW: "profile:view",
  PROFILE_EDIT: "profile:edit",
  MEDIA_MANAGE: "media:manage",
  DOCS_MANAGE: "documents:manage",
  BILLING_MANAGE: "billing:manage",

  // sporting data
  STATS_EDIT: "stats:edit",
  SQUAD_MANAGE: "squad:manage",
  ROSTER_MANAGE: "roster:manage",
  MATCHES_VIEW: "matches:view",
  AVAILABILITY_MANAGE: "availability:manage",

  // market
  TRANSFERS_MANAGE: "transfers:manage",
  CLIENTS_MANAGE: "clients:manage",
  OFFERS_MANAGE: "offers:manage",
  ANALYTICS_VIEW: "analytics:view",

  // platform admin only
  USERS_MANAGE: "users:manage",
  ROLES_ASSIGN: "roles:assign",
  CONTENT_MODERATE: "content:moderate",
  PLATFORM_CONFIGURE: "platform:configure",
  AUDIT_VIEW: "audit:view",
};

const P = PERMISSIONS;

/** Role → permission list. Order is irrelevant; lookups are set-based. */
export const ROLE_PERMISSIONS = {
  [ROLES.PLATFORM_ADMIN]: [ALL],

  [ROLES.COACH]: [
    P.PROFILE_VIEW, P.PROFILE_EDIT, P.MEDIA_MANAGE, P.DOCS_MANAGE, P.BILLING_MANAGE,
    P.SQUAD_MANAGE, P.MATCHES_VIEW, P.STATS_EDIT,
  ],

  [ROLES.PLAYER]: [
    P.PROFILE_VIEW, P.PROFILE_EDIT, P.MEDIA_MANAGE, P.DOCS_MANAGE, P.BILLING_MANAGE,
    P.STATS_EDIT, P.MATCHES_VIEW,
  ],

  [ROLES.REFEREE]: [
    P.PROFILE_VIEW, P.PROFILE_EDIT, P.DOCS_MANAGE, P.BILLING_MANAGE,
    P.AVAILABILITY_MANAGE, P.MATCHES_VIEW,
  ],

  [ROLES.CLUB]: [
    P.PROFILE_VIEW, P.PROFILE_EDIT, P.MEDIA_MANAGE, P.BILLING_MANAGE,
    P.SQUAD_MANAGE, P.ROSTER_MANAGE, P.MATCHES_VIEW, P.STATS_EDIT,
    P.TRANSFERS_MANAGE, P.ANALYTICS_VIEW,
  ],

  [ROLES.ACADEMY]: [
    P.PROFILE_VIEW, P.PROFILE_EDIT, P.MEDIA_MANAGE, P.BILLING_MANAGE,
    P.SQUAD_MANAGE, P.ROSTER_MANAGE, P.STATS_EDIT, P.ANALYTICS_VIEW,
  ],

  [ROLES.AGENT]: [
    P.PROFILE_VIEW, P.PROFILE_EDIT, P.MEDIA_MANAGE, P.BILLING_MANAGE,
    P.CLIENTS_MANAGE, P.OFFERS_MANAGE, P.TRANSFERS_MANAGE, P.ANALYTICS_VIEW,
  ],
};

/** Human-friendly metadata per role (labels, accent colour, icon, home path). */
export const ROLE_META = {
  [ROLES.PLATFORM_ADMIN]: { label: "Platform Admin", icon: "🛡", color: "var(--red)", home: "/internal/control" },
  [ROLES.COACH]: { label: "Coach", icon: "🧑‍💼", color: "var(--gold)", home: "/dashboard/coach" },
  [ROLES.PLAYER]: { label: "Player", icon: "⚽", color: "var(--green)", home: "/dashboard/player" },
  [ROLES.REFEREE]: { label: "Referee", icon: "🟨", color: "var(--gold)", home: "/dashboard/referee" },
  [ROLES.CLUB]: { label: "Club", icon: "🏟", color: "var(--blue)", home: "/dashboard/club" },
  [ROLES.ACADEMY]: { label: "Academy", icon: "🎓", color: "var(--blue)", home: "/dashboard/academy" },
  [ROLES.AGENT]: { label: "Agent", icon: "🤝", color: "var(--green)", home: "/dashboard/agent" },
};

/** True if `role` is granted `permission` (admin wildcard passes everything). */
export const roleHasPermission = (role, permission) => {
  const perms = ROLE_PERMISSIONS[role] || [];
  return perms.includes(ALL) || perms.includes(permission);
};

/** Landing path for a role after login. */
export const homeForRole = (role) => ROLE_META[role]?.home || "/dashboard";

export const isAdminRole = (role) => role === ROLES.PLATFORM_ADMIN;

/**
 * Roles emitidos por el backend en el claim `custom:role` del idToken de Cognito.
 * Son roles de administración de datos de plataforma; no existe un dashboard de
 * persona (coach/player/…) para ellos, así que todos se puentean al rol de la
 * app `platform_admin`, que aterriza en el panel de control interno.
 */
export const BACKEND_ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ADMIN: "ADMIN",
  EDITOR: "EDITOR",
  VIEWER: "VIEWER",
};

/**
 * Mapea un rol del backend (custom:role) al rol RBAC de la app. Hoy todos los
 * roles administrativos aterrizan en `platform_admin`; si en el futuro el
 * backend define roles con dashboard propio, añadir aquí el switch.
 */
export const mapBackendRole = () => ROLES.PLATFORM_ADMIN;

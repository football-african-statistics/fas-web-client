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
  /** Suscriptor (PREMIUM) o usuario público (PUBLIC) de la API: sin panel propio, aterriza en Mi cuenta. */
  MEMBER: "member",
};

/** Wildcard granted only to the platform admin. */
export const ALL = "*";

/**
 * Perfiles del registro público, los mismos que los planes de suscripción
 * (/membership): cada uno lleva su plan (`plan`, código de subscriptionPlans) y
 * el tipo de usuario que acepta la API (`userType`, enum UserType: SUPER_ADMIN,
 * CLUB_ADMIN, REFEREE, COACH, PREMIUM, PUBLIC). Antes el registro ofrecía tipos
 * que la API no acepta (PLAYER, CLUB, ACADEMY, AGENT) y no ofrecía Scout.
 * Los perfiles sin tipo propio en la API se registran como PUBLIC y pasan a
 * PREMIUM al pagar su plan. PENDIENTE de confirmar con backend (PENDIENTES §1c).
 */
export const REGISTRATION_PROFILES = [
  { key: "scout", plan: "SCOUTS", userType: "PUBLIC" },
  { key: "club", plan: "CLUBS", userType: "CLUB_ADMIN" },
  { key: "coach", plan: "COACHES", userType: "COACH" },
  { key: "referee", plan: "REFEREES", userType: "REFEREE" },
  { key: "agent", plan: "AGENTS", userType: "PUBLIC" },
  { key: "academy", plan: "ACADEMIES", userType: "PUBLIC" },
  { key: "player", plan: "PLAYER_PKG1", userType: "PUBLIC" },
  { key: "media", plan: "MEDIA", userType: "PUBLIC" },
  { key: "betting", plan: "BETTING", userType: "PUBLIC" },
  { key: "fan", plan: "FANS", userType: "PUBLIC" },
];

/** Perfil de registro por su clave o por el código de su plan (o null). */
export const registrationProfile = (keyOrPlan) =>
  REGISTRATION_PROFILES.find((p) => p.key === keyOrPlan || p.plan === keyOrPlan) ?? null;

/**
 * Rol RBAC que se pide al crear la cuenta (`SignUpInput.role`, obligatorio): siempre
 * el de menos permisos. El backend lo sube (p. ej. a PREMIUM) cuando se paga el plan.
 */
export const SIGN_UP_ROLE = "PUBLIC";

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

  [ROLES.MEMBER]: [P.PROFILE_VIEW, P.PROFILE_EDIT, P.BILLING_MANAGE],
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
  [ROLES.MEMBER]: { label: "Member", icon: "👤", color: "var(--green)", home: "/dashboard/account" },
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
 * Roles del backend (claim `custom:role` del idToken de Cognito y query `roles`,
 * comprobado el 03/12/2026): SUPER_ADMIN, CLUB_ADMIN, COACH, REFEREE, PREMIUM y
 * PUBLIC. ADMIN / EDITOR / VIEWER son los de versiones anteriores de la API.
 */
export const BACKEND_ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  CLUB_ADMIN: "CLUB_ADMIN",
  COACH: "COACH",
  REFEREE: "REFEREE",
  PREMIUM: "PREMIUM",
  PUBLIC: "PUBLIC",
  // anteriores
  ADMIN: "ADMIN",
  EDITOR: "EDITOR",
  VIEWER: "VIEWER",
};

const BACKEND_TO_APP = {
  SUPER_ADMIN: ROLES.PLATFORM_ADMIN,
  ADMIN: ROLES.PLATFORM_ADMIN,
  EDITOR: ROLES.PLATFORM_ADMIN,
  CLUB_ADMIN: ROLES.CLUB,
  COACH: ROLES.COACH,
  REFEREE: ROLES.REFEREE,
};

/**
 * Rol de la app para el rol del backend. Solo los administradores entran al panel
 * interno; club, entrenador y árbitro van a su panel; los suscriptores (PREMIUM),
 * los usuarios públicos y cualquier rol desconocido, a Mi cuenta. (Antes todo
 * usuario real, también un suscriptor recién registrado, recibía platform_admin.)
 */
export const mapBackendRole = (backendRole) => BACKEND_TO_APP[String(backendRole ?? "").toUpperCase()] ?? ROLES.MEMBER;

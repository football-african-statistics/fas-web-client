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
  /** Operación editorial global + lectura de auditoría (sin administración de usuarios). */
  OPERATOR: "operator",
  /** Edición limitada a los países asignados explícitamente. */
  EDITOR_COUNTRY: "editor_country",
  /** Edición limitada a las competiciones asignadas explícitamente. */
  EDITOR_LEAGUE: "editor_league",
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

  // editorial / auditoría (FP-69)
  EDITORIAL_ACCESS: "editorial:access",
  /** Operaciones editoriales globales: altas sin recurso previo y catálogos. */
  GLOBAL_EDITORIAL: "editorial:global",
  AUDIT_READ: "audit:read",
};

const P = PERMISSIONS;

/** Role → permission list. Order is irrelevant; lookups are set-based. */
export const ROLE_PERMISSIONS = {
  [ROLES.PLATFORM_ADMIN]: [ALL],

  /**
   * Operación editorial global: navega por el panel editorial y consulta la
   * auditoría, pero no administra usuarios/roles ni configura la plataforma.
   */
  [ROLES.OPERATOR]: [
    P.PROFILE_VIEW, P.PROFILE_EDIT,
    P.EDITORIAL_ACCESS, P.GLOBAL_EDITORIAL, P.CONTENT_MODERATE,
    P.AUDIT_READ, P.AUDIT_VIEW,
  ],

  /**
   * Editores con alcance explícito (país/competición). La autorización fina
   * la resuelve el backend por scope; en la UI comparten el panel editorial.
   * No acceden a usuarios, roles, facturación, configuración ni auditoría.
   */
  [ROLES.EDITOR_COUNTRY]: [
    P.PROFILE_VIEW, P.PROFILE_EDIT,
    P.EDITORIAL_ACCESS,
  ],

  [ROLES.EDITOR_LEAGUE]: [
    P.PROFILE_VIEW, P.PROFILE_EDIT,
    P.EDITORIAL_ACCESS,
  ],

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
  [ROLES.PLATFORM_ADMIN]: { label: "Platform Admin", icon: "shield", color: "var(--red)", home: "/internal/control" },
  [ROLES.OPERATOR]: { label: "Operator", icon: "wrench", color: "var(--blue)", home: "/internal/control" },
  [ROLES.EDITOR_COUNTRY]: { label: "Country Editor", icon: "globe", color: "var(--gold)", home: "/internal/control" },
  [ROLES.EDITOR_LEAGUE]: { label: "League Editor", icon: "trophy", color: "var(--gold)", home: "/internal/control" },
  [ROLES.COACH]: { label: "Coach", icon: "briefcase", color: "var(--gold)", home: "/dashboard/coach" },
  [ROLES.PLAYER]: { label: "Player", icon: "circle-dot", color: "var(--green)", home: "/dashboard/player" },
  [ROLES.REFEREE]: { label: "Referee", icon: "square", color: "var(--gold)", home: "/dashboard/referee" },
  [ROLES.CLUB]: { label: "Club", icon: "building-2", color: "var(--blue)", home: "/dashboard/club" },
  [ROLES.ACADEMY]: { label: "Academy", icon: "graduation-cap", color: "var(--blue)", home: "/dashboard/academy" },
  [ROLES.AGENT]: { label: "Agent", icon: "handshake", color: "var(--green)", home: "/dashboard/agent" },
  [ROLES.MEMBER]: { label: "Member", icon: "user", color: "var(--green)", home: "/dashboard/account" },
};

/** True if `role` is granted `permission` (admin wildcard passes everything). */
export const roleHasPermission = (role, permission) => {
  const perms = ROLE_PERMISSIONS[role] || [];
  return perms.includes(ALL) || perms.includes(permission);
};

/** Landing path for a role after login. */
export const homeForRole = (role) => ROLE_META[role]?.home || "/dashboard";

export const isAdminRole = (role) => role === ROLES.PLATFORM_ADMIN;

/** Roles que pueden entrar al panel interno (`/internal/control`). */
export const INTERNAL_ROLES = [
  ROLES.PLATFORM_ADMIN,
  ROLES.OPERATOR,
  ROLES.EDITOR_COUNTRY,
  ROLES.EDITOR_LEAGUE,
];

export const isInternalRole = (role) => INTERNAL_ROLES.includes(role);

/**
 * Roles del backend (claim `custom:role` del idToken de Cognito y query `roles`):
 * SUPER_ADMIN, ADMIN, OPERATOR, EDITOR_COUNTRY, EDITOR_LEAGUE, CLUB_ADMIN,
 * COACH, REFEREE, PREMIUM y PUBLIC. EDITOR / VIEWER son de versiones anteriores.
 */
export const BACKEND_ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ADMIN: "ADMIN",
  OPERATOR: "OPERATOR",
  EDITOR_COUNTRY: "EDITOR_COUNTRY",
  EDITOR_LEAGUE: "EDITOR_LEAGUE",
  CLUB_ADMIN: "CLUB_ADMIN",
  COACH: "COACH",
  REFEREE: "REFEREE",
  PREMIUM: "PREMIUM",
  PUBLIC: "PUBLIC",
  // anteriores
  EDITOR: "EDITOR",
  VIEWER: "VIEWER",
};

const BACKEND_TO_APP = {
  SUPER_ADMIN: ROLES.PLATFORM_ADMIN,
  ADMIN: ROLES.PLATFORM_ADMIN,
  OPERATOR: ROLES.OPERATOR,
  EDITOR_COUNTRY: ROLES.EDITOR_COUNTRY,
  EDITOR_LEAGUE: ROLES.EDITOR_LEAGUE,
  CLUB_ADMIN: ROLES.CLUB,
  COACH: ROLES.COACH,
  REFEREE: ROLES.REFEREE,
  // Rol legacy sin alcance: NO se eleva a administrador del panel interno.
  EDITOR: ROLES.MEMBER,
};

/**
 * Rol de la app para el rol del backend. Solo los administradores y los roles
 * editoriales entran al panel interno; club, entrenador y árbitro van a su
 * panel; los suscriptores (PREMIUM), los usuarios públicos y cualquier rol
 * desconocido, a Mi cuenta.
 */
export const mapBackendRole = (backendRole) => BACKEND_TO_APP[String(backendRole ?? "").toUpperCase()] ?? ROLES.MEMBER;

const BACKEND_ROLE_PRECEDENCE = [
  BACKEND_ROLES.SUPER_ADMIN,
  BACKEND_ROLES.ADMIN,
  BACKEND_ROLES.OPERATOR,
  BACKEND_ROLES.EDITOR_COUNTRY,
  BACKEND_ROLES.EDITOR_LEAGUE,
  BACKEND_ROLES.CLUB_ADMIN,
  BACKEND_ROLES.COACH,
  BACKEND_ROLES.REFEREE,
  BACKEND_ROLES.PREMIUM,
  BACKEND_ROLES.PUBLIC,
];

/**
 * Rol efectivo para una lista de roles del backend (un usuario puede tener
 * varios). Se usa para sincronizar la UI con `myEditorAccess`.
 */
export const resolveBackendRole = (backendRoles = []) => {
  const set = new Set((Array.isArray(backendRoles) ? backendRoles : [backendRoles]).map((r) => String(r).toUpperCase()));
  const primary = BACKEND_ROLE_PRECEDENCE.find((role) => set.has(role));
  return mapBackendRole(primary ?? "PUBLIC");
};

/** Verdadero si alguno de los roles del servidor puede entrar al panel interno. */
export const hasInternalBackendRole = (backendRoles = []) =>
  (Array.isArray(backendRoles) ? backendRoles : [backendRoles])
    .some((role) => INTERNAL_ROLES.includes(mapBackendRole(role)));

/**
 * Can this role administer scopes? Mirrors the backend hierarchy: SUPER_ADMIN
 * and ADMIN pass users:manage; an ADMIN is not allowed to edit privileged
 * accounts (server enforcement remains authoritative).
 */
export const canManageEditorAccess = (role) => roleHasPermission(role, PERMISSIONS.USERS_MANAGE);

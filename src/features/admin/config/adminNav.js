import { PERMISSIONS as P, roleHasPermission } from "../../auth/config/roles";

/**
 * Navegación del panel de administración, agrupada por dominio. Cada grupo es
 * un desplegable (acordeón) en el sidebar; cada `child` es una SECCIÓN con su
 * propia ruta independiente que renderiza un ÚNICO CRUD.
 *
 * Ruta de una sección: `${base}/${group.slug}/${child.slug}`
 * (base = /internal/control). El `child.component` es la clave en
 * ADMIN_SECTIONS (adminSections.js) que resuelve el componente a renderizar.
 *
 * `labelKey`/`fallback` son i18n con texto por defecto si falta la traducción.
 */
export const ADMIN_BASE = "/internal/control";

export const ADMIN_NAV = [
  {
    id: "geography",
    slug: "geography",
    icon: "🌍",
    labelKey: "sections.geography",
    fallback: "Geography",
    permission: P.EDITORIAL_ACCESS,
    children: [
      { slug: "continents", component: "continents", labelKey: "sections.continents", fallback: "Continents", permission: P.GLOBAL_EDITORIAL },
      { slug: "countries", component: "countries", labelKey: "sections.countries", fallback: "Countries" },
      { slug: "featured-countries", component: "featuredCountries", labelKey: "sections.featuredCountries", fallback: "Featured Countries" },
      { slug: "cities", component: "cities", labelKey: "sections.cities", fallback: "Cities" },
      { slug: "stadiums", component: "stadiums", labelKey: "sections.stadiums", fallback: "Stadiums" },
    ],
  },
  {
    id: "governance",
    slug: "governance",
    icon: "🏛",
    labelKey: "sections.governance",
    fallback: "Governance",
    permission: P.GLOBAL_EDITORIAL,
    children: [
      { slug: "confederations", component: "confederations", labelKey: "sections.confederations", fallback: "Confederations" },
      { slug: "associations", component: "associations", labelKey: "sections.associations", fallback: "Associations" },
      { slug: "federations", component: "federations", labelKey: "sections.federations", fallback: "Federations" },
    ],
  },
  {
    id: "competitions",
    slug: "competitions",
    icon: "🏆",
    labelKey: "sections.competitions",
    fallback: "Competitions",
    permission: P.EDITORIAL_ACCESS,
    children: [
      { slug: "seasons", component: "seasons", labelKey: "sections.seasons", fallback: "Seasons", permission: P.GLOBAL_EDITORIAL },
      { slug: "competitions", component: "competitions", labelKey: "sections.competitions", fallback: "Competitions" },
      { slug: "stages", component: "stages", labelKey: "sections.stages", fallback: "Stages" },
      { slug: "schedule-generator", component: "scheduleGenerator", labelKey: "sections.scheduleGenerator", fallback: "Schedule Generator" },
    ],
  },
  {
    id: "matches",
    slug: "matches",
    icon: "⚽",
    labelKey: "sections.matches",
    fallback: "Matches",
    permission: P.EDITORIAL_ACCESS,
    children: [
      { slug: "fixtures", component: "fixtures", labelKey: "sections.fixtures", fallback: "Fixtures" },
      { slug: "matches", component: "matches", labelKey: "sections.matches", fallback: "Matches" },
      { slug: "events", component: "matchEvents", labelKey: "sections.matchEvents", fallback: "Match Events" },
      { slug: "lineups", component: "matchLineups", labelKey: "sections.matchLineups", fallback: "Match Lineups" },
      { slug: "stats", component: "matchStats", labelKey: "sections.matchStats", fallback: "Match Stats" },
      { slug: "recalc", component: "recalc", labelKey: "sections.recalc", fallback: "Recalc Stats" },
    ],
  },
  {
    id: "football",
    slug: "football",
    icon: "🛡",
    labelKey: "sections.football",
    fallback: "Football entities",
    permission: P.EDITORIAL_ACCESS,
    children: [
      { slug: "teams", component: "teams", labelKey: "sections.teams", fallback: "Teams" },
      { slug: "featured-teams", component: "featuredTeams", labelKey: "sections.featuredTeams", fallback: "Featured Teams" },
      { slug: "players", component: "players", labelKey: "sections.players", fallback: "Players" },
      { slug: "coaches", component: "coaches", labelKey: "sections.coaches", fallback: "Coaches" },
      { slug: "tactical-attributes", component: "tacticalAttributes", labelKey: "sections.tacticalAttributes", fallback: "Tactical Attributes", permission: P.GLOBAL_EDITORIAL },
      { slug: "coach-history", component: "coachHistory", labelKey: "sections.coachHistory", fallback: "Coach History" },
      { slug: "coach-scores", component: "coachScores", labelKey: "sections.coachScores", fallback: "Coach Scores" },
      { slug: "referees", component: "referees", labelKey: "sections.referees", fallback: "Referees", permission: P.GLOBAL_EDITORIAL },
      { slug: "referee-crew", component: "refereeCrew", labelKey: "sections.refereeCrew", fallback: "Referee Crew", permission: P.GLOBAL_EDITORIAL },
      { slug: "referee-evaluations", component: "refereeEvaluations", labelKey: "sections.refereeEvaluations", fallback: "Referee Evaluations", permission: P.GLOBAL_EDITORIAL },
    ],
  },
  {
    id: "structure",
    slug: "structure",
    icon: "📋",
    labelKey: "sections.structure",
    fallback: "Leagues & Clubs",
    permission: P.PLATFORM_CONFIGURE,
    children: [
      { slug: "leagues", component: "leagues", labelKey: "sections.leagues", fallback: "Leagues" },
      { slug: "clubs", component: "clubs", labelKey: "sections.clubs", fallback: "Clubs" },
    ],
  },
  {
    id: "ingest",
    slug: "ingest",
    icon: "📥",
    labelKey: "sections.ingest",
    fallback: "Ingest",
    permission: P.CONTENT_MODERATE,
    // Sin children: el módulo OCR es una página completa propia (IngestPage).
    route: `${ADMIN_BASE}/ingest`,
  },
  {
    id: "media",
    slug: "media",
    icon: "🎬",
    labelKey: "sections.media",
    fallback: "Media",
    permission: P.CONTENT_MODERATE,
    children: [
      { slug: "assets", component: "media", labelKey: "sections.media", fallback: "Media" },
      { slug: "moderation", component: "moderation", labelKey: "sections.moderation", fallback: "Moderation" },
    ],
  },
  {
    id: "content",
    slug: "content",
    icon: "📰",
    labelKey: "sections.content",
    fallback: "Content",
    permission: P.EDITORIAL_ACCESS,
    children: [
      { slug: "agents", component: "agents", labelKey: "sections.agents", fallback: "Agents" },
      { slug: "news", component: "newsAdmin", labelKey: "sections.newsAdmin", fallback: "News", permission: P.CONTENT_MODERATE },
      { slug: "fascast", component: "fascastAdmin", labelKey: "sections.fascastAdmin", fallback: "FASCAST", permission: P.CONTENT_MODERATE },
      { slug: "call-ups", component: "callUps", labelKey: "sections.squads", fallback: "National Squads" },
    ],
  },
  {
    id: "billing",
    slug: "billing",
    icon: "💳",
    labelKey: "sections.billing",
    fallback: "Billing",
    permission: P.PLATFORM_CONFIGURE,
    children: [
      { slug: "plans", component: "plans", labelKey: "sections.plans", fallback: "Plans" },
      { slug: "subscriptions", component: "subscriptions", labelKey: "sections.subscriptions", fallback: "Subscriptions" },
    ],
  },
  {
    id: "users",
    slug: "users",
    icon: "👥",
    labelKey: "sections.userManagement",
    fallback: "User Management",
    permission: P.USERS_MANAGE,
    children: [
      { slug: "users", component: "users", labelKey: "sections.users", fallback: "Users", permission: P.USERS_MANAGE },
      { slug: "roles", component: "roles", labelKey: "sections.rolesAccess", fallback: "Roles & Access", permission: P.ROLES_ASSIGN },
      { slug: "editor-access", component: "editorAccess", labelKey: "sections.editorAccess", fallback: "Editor Access", permission: P.USERS_MANAGE },
      { slug: "account-links", component: "accountLinks", labelKey: "sections.accountLinks", fallback: "Account Links", permission: P.PLATFORM_CONFIGURE },
    ],
  },
  {
    id: "audit",
    slug: "audit",
    icon: "📜",
    labelKey: "sections.auditLogs",
    fallback: "Audit Log",
    permission: P.AUDIT_READ,
    children: [
      { slug: "logs", component: "auditLogs", labelKey: "sections.auditEvents", fallback: "Audit Events", permission: P.AUDIT_READ },
    ],
  },
];

/** Devuelve el objeto del grupo por su slug. */
export const groupBySlug = (slug) => ADMIN_NAV.find((g) => g.slug === slug);

/** Ruta absoluta de una sección hija. */
export const sectionPath = (groupSlug, childSlug) =>
  `${ADMIN_BASE}/${groupSlug}/${childSlug}`;

/** Ruta del primer hijo de un grupo (para el redirect del grupo). */
export const firstChildPath = (group) =>
  group.children?.length ? sectionPath(group.slug, group.children[0].slug) : group.route;

/**
 * Primer hijo accesible por el rol. Los redirects de grupo deben usar esto para
 * no enviar a un operador a /users/users (sin permiso) cuando su primera
 * sección visible es audit-logs.
 */
export const firstAllowedChildPath = (group, role) => {
  const child = (group.children ?? []).find((item) => {
    const permission = sectionPermission(group, item);
    return !permission || roleHasPermission(role, permission);
  });
  return child ? sectionPath(group.slug, child.slug) : null;
};

/** Permiso efectivo de una sección: el del hijo o, si no declara, el del grupo. */
export const sectionPermission = (group, child) => child?.permission ?? group?.permission ?? null;

/** True si el rol puede abrir al menos una sección del grupo. */
export const canAccessGroup = (role, group) => {
  if (!group.permission && !group.children?.length) return true;
  const groupAllowed = !group.permission || roleHasPermission(role, group.permission);
  if (groupAllowed) return true;
  return (group.children ?? []).some((child) => {
    const permission = sectionPermission(group, child);
    return !permission || roleHasPermission(role, permission);
  });
};

/**
 * Navegación visible para un rol (segunda barrera de UI con roleHasPermission):
 * oculta grupos sin ninguna sección permitida y filtra los hijos por permiso.
 * Un grupo puede tener permiso general (p. ej. users:manage) y aun así mostrar
 * una sección concreta a otro rol si el hijo declara su propio permiso
 * (audit-logs → audit:read para OPERATOR).
 */
export const navForRole = (role) =>
  ADMIN_NAV
    .filter((group) => canAccessGroup(role, group))
    .map((group) => ({
      ...group,
      children: (group.children ?? []).filter((child) => {
        const permission = sectionPermission(group, child);
        return !permission || roleHasPermission(role, permission);
      }),
    }))
    .filter((group) => Boolean(group.route) || (group.children?.length ?? 0) > 0);

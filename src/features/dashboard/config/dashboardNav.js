import { ROLES, PERMISSIONS as P } from "../../auth/config/roles";

/**
 * Sidebar sections per role. `labelKey` is an i18n key under `sections.*`; the
 * sidebar renders it with t() so navigation is translated. Each section may
 * declare a `permission`; the sidebar hides sections the current role can't
 * access (defence in depth on top of the route guards). `id` doubles as the
 * in-page anchor target on each role dashboard.
 */
export const DASHBOARD_NAV = {
  [ROLES.PLATFORM_ADMIN]: [
    { id: "overview", labelKey: "sections.control", icon: "🛡" },
    { id: "countries", labelKey: "sections.countries", icon: "🌍", permission: P.PLATFORM_CONFIGURE },
    { id: "leagues", labelKey: "sections.leagues", icon: "📋", permission: P.PLATFORM_CONFIGURE },
    { id: "clubs", labelKey: "sections.clubs", icon: "🏟", permission: P.PLATFORM_CONFIGURE },
    { id: "ingest", labelKey: "sections.ingest", icon: "📥", permission: P.PLATFORM_CONFIGURE },
    { id: "matchRecords", labelKey: "sections.matchRecords", icon: "⚽", permission: P.PLATFORM_CONFIGURE },
    { id: "recalc", labelKey: "sections.recalc", icon: "🧮", permission: P.PLATFORM_CONFIGURE },
    { id: "teams", labelKey: "sections.teams", icon: "🛡", permission: P.PLATFORM_CONFIGURE },
    { id: "players", labelKey: "sections.players", icon: "🏃", permission: P.PLATFORM_CONFIGURE },
    { id: "coaches", labelKey: "sections.coaches", icon: "🧑‍💼", permission: P.PLATFORM_CONFIGURE },
    { id: "tacticalAttributes", labelKey: "sections.tacticalAttributes", icon: "🎯", permission: P.PLATFORM_CONFIGURE },
    { id: "coachHistory", labelKey: "sections.coachHistory", icon: "📜", permission: P.PLATFORM_CONFIGURE },
    { id: "coachScores", labelKey: "sections.coachScores", icon: "📊", permission: P.PLATFORM_CONFIGURE },
    { id: "referees", labelKey: "sections.referees", icon: "🟨", permission: P.PLATFORM_CONFIGURE },
    { id: "featuredTeams", labelKey: "sections.featuredTeams", icon: "⭐", permission: P.PLATFORM_CONFIGURE },
    { id: "media", labelKey: "sections.media", icon: "🎬", permission: P.CONTENT_MODERATE },
    { id: "moderation", labelKey: "sections.moderation", icon: "🧹", permission: P.CONTENT_MODERATE },
    { id: "agents", labelKey: "sections.agents", icon: "🤝", permission: P.PLATFORM_CONFIGURE },
    { id: "squads", labelKey: "sections.squads", icon: "🏳️", permission: P.PLATFORM_CONFIGURE },
    { id: "newsAdmin", labelKey: "sections.newsAdmin", icon: "📰", permission: P.CONTENT_MODERATE },
    { id: "plans", labelKey: "sections.plans", icon: "🎟", permission: P.PLATFORM_CONFIGURE },
    { id: "users", labelKey: "sections.users", icon: "👥", permission: P.USERS_MANAGE },
    { id: "roles", labelKey: "sections.rolesAccess", icon: "🔑", permission: P.ROLES_ASSIGN },
    { id: "content", labelKey: "sections.content", icon: "🧹", permission: P.CONTENT_MODERATE },
    { id: "config", labelKey: "sections.config", icon: "⚙️", permission: P.PLATFORM_CONFIGURE },
    { id: "audit", labelKey: "sections.audit", icon: "📜", permission: P.AUDIT_VIEW },
  ],
  [ROLES.PLAYER]: [
    { id: "overview", labelKey: "sections.overview", icon: "📊" },
    { id: "profile", labelKey: "sections.profile", icon: "👤", permission: P.PROFILE_EDIT },
    { id: "career", labelKey: "sections.career", icon: "🏟" },
    { id: "stats", labelKey: "sections.statistics", icon: "📈", permission: P.STATS_EDIT },
    { id: "matches", labelKey: "sections.matchLog", icon: "📅", permission: P.MATCHES_VIEW },
    { id: "media", labelKey: "sections.media", icon: "🎬", permission: P.MEDIA_MANAGE },
    { id: "documents", labelKey: "sections.documents", icon: "📄", permission: P.DOCS_MANAGE },
    { id: "billing", labelKey: "sections.billing", icon: "💳", permission: P.BILLING_MANAGE },
  ],
  [ROLES.COACH]: [
    { id: "overview", labelKey: "sections.overview", icon: "📊" },
    { id: "profile", labelKey: "sections.profile", icon: "👤", permission: P.PROFILE_EDIT },
    { id: "squad", labelKey: "sections.squad", icon: "👥", permission: P.SQUAD_MANAGE },
    { id: "matches", labelKey: "sections.matchLog", icon: "📅", permission: P.MATCHES_VIEW },
    { id: "stats", labelKey: "sections.performance", icon: "📈", permission: P.STATS_EDIT },
    { id: "documents", labelKey: "sections.licences", icon: "🎖", permission: P.DOCS_MANAGE },
    { id: "billing", labelKey: "sections.billing", icon: "💳", permission: P.BILLING_MANAGE },
  ],
  [ROLES.REFEREE]: [
    { id: "overview", labelKey: "sections.overview", icon: "📊" },
    { id: "profile", labelKey: "sections.profile", icon: "👤", permission: P.PROFILE_EDIT },
    { id: "availability", labelKey: "sections.availability", icon: "🗓", permission: P.AVAILABILITY_MANAGE },
    { id: "matches", labelKey: "sections.appointments", icon: "📅", permission: P.MATCHES_VIEW },
    { id: "documents", labelKey: "sections.certifications", icon: "🎖", permission: P.DOCS_MANAGE },
    { id: "billing", labelKey: "sections.billing", icon: "💳", permission: P.BILLING_MANAGE },
  ],
  [ROLES.CLUB]: [
    { id: "overview", labelKey: "sections.overview", icon: "📊" },
    { id: "profile", labelKey: "sections.clubProfile", icon: "🏟", permission: P.PROFILE_EDIT },
    { id: "roster", labelKey: "sections.roster", icon: "👥", permission: P.ROSTER_MANAGE },
    { id: "transfers", labelKey: "sections.transfers", icon: "🔁", permission: P.TRANSFERS_MANAGE },
    { id: "analytics", labelKey: "sections.analytics", icon: "📈", permission: P.ANALYTICS_VIEW },
    { id: "billing", labelKey: "sections.billing", icon: "💳", permission: P.BILLING_MANAGE },
  ],
  [ROLES.ACADEMY]: [
    { id: "overview", labelKey: "sections.overview", icon: "📊" },
    { id: "profile", labelKey: "sections.academyProfile", icon: "🎓", permission: P.PROFILE_EDIT },
    { id: "roster", labelKey: "sections.prospects", icon: "👥", permission: P.ROSTER_MANAGE },
    { id: "squad", labelKey: "sections.ageGroups", icon: "🧒", permission: P.SQUAD_MANAGE },
    { id: "analytics", labelKey: "sections.development", icon: "📈", permission: P.ANALYTICS_VIEW },
    { id: "billing", labelKey: "sections.billing", icon: "💳", permission: P.BILLING_MANAGE },
  ],
  [ROLES.AGENT]: [
    { id: "overview", labelKey: "sections.overview", icon: "📊" },
    { id: "profile", labelKey: "sections.profile", icon: "👤", permission: P.PROFILE_EDIT },
    { id: "clients", labelKey: "sections.clients", icon: "🧳", permission: P.CLIENTS_MANAGE },
    { id: "offers", labelKey: "sections.offers", icon: "📨", permission: P.OFFERS_MANAGE },
    { id: "transfers", labelKey: "sections.deals", icon: "🔁", permission: P.TRANSFERS_MANAGE },
    { id: "analytics", labelKey: "sections.marketWatch", icon: "📈", permission: P.ANALYTICS_VIEW },
    { id: "billing", labelKey: "sections.billing", icon: "💳", permission: P.BILLING_MANAGE },
  ],
};

export const navForRole = (role) => DASHBOARD_NAV[role] || [];

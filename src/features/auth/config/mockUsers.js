import { ROLES } from "./roles";

/**
 * Mock directory for local development/demo only. Production builds must not
 * authenticate users from this list: access is backed by Cognito + the
 * authoritative myEditorAccess query (see InternalAccessGate).
 */
// Disabled by default. Enable explicitly with VITE_ENABLE_MOCK_AUTH=true for
// local demos/tests. Production must never authenticate from this list.
export const MOCK_AUTH_ENABLED = import.meta.env?.MODE === "test" || import.meta.env?.VITE_ENABLE_MOCK_AUTH === "true";

const DEMO_PASSWORD = "fas";

export const MOCK_USERS = [
  { id: "u-admin", name: "Platform Control", email: "admin@fas.africa", role: ROLES.PLATFORM_ADMIN, avatar: "🛡", org: "FAS HQ" },
  { id: "u-operator", name: "Editorial Ops", email: "operator@fas.africa", role: ROLES.OPERATOR, avatar: "🛠", org: "FAS Editorial" },
  { id: "u-editor-country", name: "Country Editor", email: "editor.country@fas.africa", role: ROLES.EDITOR_COUNTRY, avatar: "🌍", org: "FAS Editorial" },
  { id: "u-editor-league", name: "League Editor", email: "editor.league@fas.africa", role: ROLES.EDITOR_LEAGUE, avatar: "🏆", org: "FAS Editorial" },
  { id: "u-coach", name: "Aliou Cissé", email: "coach@fas.africa", role: ROLES.COACH, avatar: "🧑‍💼", org: "Senegal NT" },
  { id: "u-player", name: "Sadio Mané", email: "player@fas.africa", role: ROLES.PLAYER, avatar: "⚽", org: "Al Nassr" },
  { id: "u-ref", name: "Bakary Gassama", email: "referee@fas.africa", role: ROLES.REFEREE, avatar: "🟨", org: "CAF Elite" },
  { id: "u-club", name: "Al Ahly SC", email: "club@fas.africa", role: ROLES.CLUB, avatar: "🏟", org: "Egyptian PL" },
  { id: "u-academy", name: "Right to Dream", email: "academy@fas.africa", role: ROLES.ACADEMY, avatar: "🎓", org: "Ghana" },
  { id: "u-agent", name: "Mino Africa", email: "agent@fas.africa", role: ROLES.AGENT, avatar: "🤝", org: "FIFA Licensed" },
];

/**
 * Validate credentials against the mock directory.
 * @returns the public user object (no password) or null.
 */
export const authenticate = (email, password) => {
  if (!MOCK_AUTH_ENABLED || password !== DEMO_PASSWORD) return null;
  const user = MOCK_USERS.find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase());
  return user ? { ...user } : null;
};

export { DEMO_PASSWORD };

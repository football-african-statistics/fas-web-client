import { ROLES } from "./roles";

/**
 * Mock user directory used while there is no backend. The auth slice validates
 * credentials against this list and stores the matched user (minus password)
 * in Redux + localStorage. Swap `authenticate()` for a real API call later;
 * the rest of the app only depends on the returned user shape:
 *   { id, name, email, role, avatar, org }
 *
 * Default password for every demo account is "fas".
 */
const DEMO_PASSWORD = "fas";

export const MOCK_USERS = [
  { id: "u-admin", name: "Platform Control", email: "admin@fas.africa", role: ROLES.PLATFORM_ADMIN, avatar: "🛡", org: "FAS HQ" },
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
  if (password !== DEMO_PASSWORD) return null;
  const user = MOCK_USERS.find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase());
  return user ? { ...user } : null;
};

export { DEMO_PASSWORD };

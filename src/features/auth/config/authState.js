import { MOCK_USERS } from "./mockUsers";

/**
 * Build an `auth` slice state for tests and Storybook decorators.
 *   authState("player")            // signed in as the mock player
 *   authState({ id, name, role })  // signed in as a custom user
 *   authState(null)                // signed out
 */
export const authState = (roleOrUser = null) => {
  let user = null;
  if (typeof roleOrUser === "string") {
    user = MOCK_USERS.find((u) => u.role === roleOrUser) || null;
  } else if (roleOrUser && typeof roleOrUser === "object") {
    user = roleOrUser;
  }
  return { auth: { user, status: "idle", error: null } };
};

export default authState;

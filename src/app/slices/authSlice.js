import { createSlice } from "@reduxjs/toolkit";
import { authenticate } from "../../features/auth/config/mockUsers";

const STORAGE_KEY = "fas.auth.user";

/** Rehydrate the signed-in user from localStorage (survives refreshes). */
const loadUser = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const persist = (user) => {
  try {
    if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore quota / privacy-mode errors */
  }
};

const initialState = {
  user: loadUser(), // { id, name, email, role, avatar, org } | null
  status: "idle", // idle | loading | error
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    loginStart: (state) => {
      state.status = "loading";
      state.error = null;
    },
    /**
     * Mock login. Action payload: { email, password }.
     * Validates against the mock directory; sets user or error.
     */
    login: (state, action) => {
      const { email, password } = action.payload;
      const user = authenticate(email, password);
      if (!user) {
        state.status = "error";
        state.error = "Invalid email or password.";
        return;
      }
      state.user = user;
      state.status = "idle";
      state.error = null;
      persist(user);
    },
    logout: (state) => {
      state.user = null;
      state.status = "idle";
      state.error = null;
      persist(null);
    },
    clearAuthError: (state) => {
      state.error = null;
      if (state.status === "error") state.status = "idle";
    },
  },
});

export const { loginStart, login, logout, clearAuthError } = authSlice.actions;

// Selectors
export const selectUser = (s) => s.auth.user;
export const selectRole = (s) => s.auth.user?.role ?? null;
export const selectIsAuthenticated = (s) => Boolean(s.auth.user);
export const selectAuthStatus = (s) => s.auth.status;
export const selectAuthError = (s) => s.auth.error;

export default authSlice.reducer;

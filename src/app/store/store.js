import { makeStore } from "./makeStore";
import { STORAGE_KEY } from "../slices/dataSlice";

/** App-wide singleton store. Reducers live in makeStore so tests/stories can
 *  build isolated stores with the same shape. */
export const store = makeStore();

/**
 * Persist the shared platform data to localStorage on every change, so
 * countries/leagues/clubs/players created across roles survive reloads. Only
 * the app store does this — makeStore() used by tests/stories stays pure.
 */
store.subscribe(() => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store.getState().data));
  } catch {
    /* ignore quota / privacy-mode errors */
  }
});

import { configureStore } from "@reduxjs/toolkit";
import countryReducer from "../slices/countrySlice";
import uiReducer from "../slices/uiSlice";
import authReducer from "../slices/authSlice";
import dataReducer from "../slices/dataSlice";

/**
 * Single store factory shared by the app (store.js), the test harness
 * (test-utils) and Storybook decorators. Accepts `preloadedState` so tests and
 * stories can render role-specific UI without mutating the global store.
 */
export const makeStore = (preloadedState) =>
  configureStore({
    reducer: {
      country: countryReducer,
      ui: uiReducer,
      auth: authReducer,
      data: dataReducer,
    },
    preloadedState,
  });

export default makeStore;

// src/app/slices/uiSlice.js
import { createSlice } from "@reduxjs/toolkit";
import { THEMES, getInitialTheme } from "../../lib/theme";

const initialState = {
  isSidebarOpen: true,
  activeTab: "home",
  theme: getInitialTheme(),
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.isSidebarOpen = !state.isSidebarOpen;
    },
    setActiveTab: (state, action) => {
      state.activeTab = action.payload;
    },
    setTheme: (state, action) => {
      state.theme = action.payload === THEMES.LIGHT ? THEMES.LIGHT : THEMES.DARK;
    },
    toggleTheme: (state) => {
      state.theme = state.theme === THEMES.DARK ? THEMES.LIGHT : THEMES.DARK;
    },
  },
});

export const { toggleSidebar, setActiveTab, setTheme, toggleTheme } = uiSlice.actions;

export const selectTheme = (state) => state.ui.theme;

export default uiSlice.reducer;

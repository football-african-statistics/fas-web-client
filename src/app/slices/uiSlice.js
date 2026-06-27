// src/app/slices/uiSlice.js
import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  isSidebarOpen: true,
  activeTab: "home",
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
  },
});

export const { toggleSidebar, setActiveTab } = uiSlice.actions;
export default uiSlice.reducer;

import { describe, it, expect } from "vitest";
import uiReducer, { toggleSidebar, setActiveTab, setTheme, toggleTheme, selectTheme } from "./uiSlice";

const initialState = {
  isSidebarOpen: true,
  activeTab: "home",
  theme: "dark",
};

describe("uiSlice", () => {
  it("returns the initial state for an unknown action", () => {
    expect(uiReducer(undefined, { type: "@@INIT" })).toEqual(initialState);
  });

  it("toggles the sidebar off then on", () => {
    const closed = uiReducer(initialState, toggleSidebar());
    expect(closed.isSidebarOpen).toBe(false);

    const reopened = uiReducer(closed, toggleSidebar());
    expect(reopened.isSidebarOpen).toBe(true);
  });

  it("sets the active tab", () => {
    const next = uiReducer(initialState, setActiveTab("support"));
    expect(next.activeTab).toBe("support");
  });

  it("sets the theme explicitly, ignoring invalid values", () => {
    expect(uiReducer(initialState, setTheme("light")).theme).toBe("light");
    expect(uiReducer(initialState, setTheme("not-a-theme")).theme).toBe("dark");
  });

  it("toggles the theme between dark and light", () => {
    const light = uiReducer(initialState, toggleTheme());
    expect(light.theme).toBe("light");

    const dark = uiReducer(light, toggleTheme());
    expect(dark.theme).toBe("dark");
  });

  it("selectTheme reads state.ui.theme", () => {
    expect(selectTheme({ ui: initialState })).toBe("dark");
  });
});

import { describe, it, expect } from "vitest";
import uiReducer, { toggleSidebar, setActiveTab } from "./uiSlice";

const initialState = {
  isSidebarOpen: true,
  activeTab: "home",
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
});

import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import AdminDashboard from "./AdminDashboard";
import { authState } from "../../auth/config/authState";

describe("AdminDashboard", () => {
  it("renders the control center and user table", () => {
    render(<AdminDashboard />, { preloadedState: authState("platform_admin") });
    expect(screen.getByRole("heading", { name: /Platform Control/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /User Management/ })).toBeInTheDocument();
    expect(screen.getByText("admin@fas.africa")).toBeInTheDocument();
  });

  it("exposes admin-only actions", () => {
    render(<AdminDashboard />, { preloadedState: authState("platform_admin") });
    expect(screen.getByRole("button", { name: "+ Create user" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Suspend" }).length).toBeGreaterThan(0);
  });
});

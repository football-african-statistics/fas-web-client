import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import AcademyDashboard from "./AcademyDashboard";
import { authState } from "../../auth/config/authState";

describe("AcademyDashboard", () => {
  it("renders the academy header and prospects section", () => {
    render(<AcademyDashboard />, { preloadedState: authState("academy") });
    expect(screen.getByRole("heading", { name: "Academy Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Prospects/ })).toBeInTheDocument();
  });

  it("exposes prospect management for the academy", () => {
    render(<AcademyDashboard />, { preloadedState: authState("academy") });
    expect(screen.getByRole("button", { name: "Add prospect" })).toBeInTheDocument();
  });
});

import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import RefereeDashboard from "./RefereeDashboard";
import { authState } from "../../auth/config/authState";

describe("RefereeDashboard", () => {
  it("renders the referee header and availability section", () => {
    render(<RefereeDashboard />, { preloadedState: authState("referee") });
    expect(screen.getByRole("heading", { name: "Referee Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Availability/ })).toBeInTheDocument();
  });

  it("exposes availability management for the referee", () => {
    render(<RefereeDashboard />, { preloadedState: authState("referee") });
    expect(screen.getByRole("button", { name: "Set availability" })).toBeInTheDocument();
  });
});

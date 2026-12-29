import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import AgentDashboard from "./AgentDashboard";
import { authState } from "../../auth/config/authState";

describe("AgentDashboard", () => {
  it("renders the agent header and clients section", () => {
    render(<AgentDashboard />, { preloadedState: authState("agent") });
    expect(screen.getByRole("heading", { name: "Agent Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Clients/ })).toBeInTheDocument();
  });

  it("shows an empty state instead of demo clients/offers", () => {
    render(<AgentDashboard />, { preloadedState: authState("agent") });
    expect(screen.getByText(/not available in the backend yet/i)).toBeInTheDocument();
    expect(screen.queryByText("Sadio Mané")).not.toBeInTheDocument();
  });
});

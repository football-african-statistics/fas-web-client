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

  it("exposes client and offer management for the agent", () => {
    render(<AgentDashboard />, { preloadedState: authState("agent") });
    expect(screen.getByRole("button", { name: "Represent player" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New offer" })).toBeInTheDocument();
  });

  it("lists the agent's existing clients", () => {
    render(<AgentDashboard />, { preloadedState: authState("agent") });
    // seed links agent@fas.africa → Sadio Mané
    expect(screen.getByText("Sadio Mané")).toBeInTheDocument();
  });
});

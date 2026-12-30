import { describe, it, expect } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen } from "../../../test/test-utils";
import AgentPage from "./AgentPage";
import AgentsDirectoryPage from "./AgentsDirectoryPage";

const renderAt = (route) => render(
  <Routes>
    <Route path="/agents" element={<AgentsDirectoryPage />} />
    <Route path="/agents/:iso/:id" element={<AgentPage />} />
  </Routes>,
  { route },
);

describe("Agents (backend source only)", () => {
  it("shows an empty directory when the backend has no agents", () => {
    renderAt("/agents");
    expect(screen.getByText(/No agents registered yet/i)).toBeInTheDocument();
  });

  it("shows not found for an agent that is not in the backend", () => {
    renderAt("/agents/EG/unknown");
    expect(screen.getByText(/Agent not found/i)).toBeInTheDocument();
  });
});

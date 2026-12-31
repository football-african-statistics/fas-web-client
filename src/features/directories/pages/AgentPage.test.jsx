import { describe, it, expect, vi, beforeEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, userEvent, within } from "../../../test/test-utils";

vi.mock("../hooks/useAgents", () => ({
  useAgents: vi.fn(),
  useAgent: vi.fn(),
  useAgentContacts: vi.fn(),
  useContactAccess: vi.fn(),
}));

import { useAgents, useAgent, useAgentContacts, useContactAccess } from "../hooks/useAgents";
import AgentPage from "./AgentPage";
import AgentsDirectoryPage from "./AgentsDirectoryPage";

const AGENT = {
  id: "0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e",
  name: "Hassan Ali",
  licenseNumber: "FIFA-2025-EG-1234",
  licenseStatus: "LICENSED",
  company: "Ali Sports",
  nationality: "EG",
  countryCode: "EG",
};

const AGENTS_PAGE = {
  items: [AGENT],
  meta: { total: 1, page: 1, limit: 200, totalPages: 1, hasNextPage: false, hasPreviousPage: false },
};

const renderAt = (route) => render(
  <Routes>
    <Route path="/agents" element={<AgentsDirectoryPage />} />
    <Route path="/agents/:iso/:id" element={<AgentPage />} />
  </Routes>,
  { route },
);

describe("FP-79 agents directory", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAgents.mockReturnValue({ data: AGENTS_PAGE, isLoading: false, isError: false });
    useAgent.mockReturnValue({ data: AGENT, isLoading: false });
    useAgentContacts.mockReturnValue({
      data: [{ agentId: AGENT.id, email: "agent@example.com", phone: "+201234" }],
      isLoading: false,
    });
    useContactAccess.mockReturnValue({ hasContactAccess: false, live: false, isLoading: false });
  });

  it("renders the public table with name, licence, number, company and nationality", () => {
    renderAt("/agents");
    const table = screen.getByRole("table");
    expect(within(table).getByText("Hassan Ali").closest("a")).toHaveAttribute("href", `/agents/eg/${AGENT.id}`);
    expect(within(table).getByText("Licensed")).toBeInTheDocument();
    expect(within(table).getByText("FIFA-2025-EG-1234")).toBeInTheDocument();
    expect(within(table).getByText("Ali Sports")).toBeInTheDocument();
    expect(within(table).getByText(/Egypt/)).toBeInTheDocument();
    // Sin plan con contacto: el email no se pide ni se muestra.
    expect(screen.queryByText("agent@example.com")).not.toBeInTheDocument();
    expect(useAgentContacts).toHaveBeenCalledWith([AGENT.id], { enabled: false });
    expect(screen.getByText(/Contact details are available on plans/)).toBeInTheDocument();
  });

  it("filters by country from the URL and by licence status", async () => {
    const user = userEvent.setup();
    renderAt("/agents?country=EG");
    expect(useAgents).toHaveBeenLastCalledWith(expect.objectContaining({ countryCode: "EG", licenseStatus: undefined }));
    await user.selectOptions(screen.getByLabelText("Licence status"), "SUSPENDED");
    expect(useAgents).toHaveBeenLastCalledWith(expect.objectContaining({ countryCode: "EG", licenseStatus: "SUSPENDED" }));
  });

  it("shows contact details when the plan grants contact access", () => {
    useContactAccess.mockReturnValue({ hasContactAccess: true, live: true, isLoading: false });
    renderAt("/agents");
    expect(useAgentContacts).toHaveBeenCalledWith([AGENT.id], { enabled: true });
    expect(screen.getByText("agent@example.com").closest("a")).toHaveAttribute("href", "mailto:agent@example.com");
    expect(screen.getByText("+201234")).toBeInTheDocument();
  });

  it("shows the empty state when there are no agents", () => {
    useAgents.mockReturnValue({ data: { items: [], meta: { total: 0 } }, isLoading: false, isError: false });
    renderAt("/agents?country=EG");
    expect(screen.getByText(/No agents registered yet/i)).toBeInTheDocument();
  });

  it("shows the agent profile and gates its contact card", () => {
    renderAt(`/agents/EG/${AGENT.id}`);
    expect(screen.getByText("Hassan Ali")).toBeInTheDocument();
    expect(screen.getByText("FIFA-2025-EG-1234")).toBeInTheDocument();
    expect(screen.getByText("Ali Sports")).toBeInTheDocument();
    expect(screen.queryByText("agent@example.com")).not.toBeInTheDocument();

    useContactAccess.mockReturnValue({ hasContactAccess: true, live: true, isLoading: false });
    renderAt(`/agents/EG/${AGENT.id}`);
    expect(screen.getAllByText("agent@example.com").length).toBeGreaterThan(0);
  });

  it("shows not found for an unknown agent", () => {
    useAgent.mockReturnValue({ data: null, isLoading: false });
    renderAt("/agents/EG/unknown");
    expect(screen.getByText(/Agent not found/i)).toBeInTheDocument();
  });
});

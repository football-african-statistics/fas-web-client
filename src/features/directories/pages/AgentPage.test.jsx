import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, waitFor } from "../../../test/test-utils";
import AgentPage from "./AgentPage";
import AgentsDirectoryPage from "./AgentsDirectoryPage";
import FIFA from "../data/fifaReferees.json";
import { agentsOf, agentPath, assignClients, agentCounts } from "../data/mockAgents";
import { displayName } from "../data/refereeProfile";
import { AFRICA_COUNTRY_LIST } from "../../map/data/africaCountries";

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const renderAt = (route) => render(
  <Routes>
    <Route path="/agents" element={<AgentsDirectoryPage />} />
    <Route path="/agents/:iso/:id" element={<AgentPage />} />
  </Routes>,
  { route },
);

describe("generated agents", () => {
  it("exist in every country, with unique names and licences that are not real people", () => {
    const all = AFRICA_COUNTRY_LIST.flatMap((c) => agentsOf(c.iso));
    expect(AFRICA_COUNTRY_LIST.every((c) => agentCounts[c.iso] >= 3)).toBe(true);
    expect(new Set(all.map((a) => a.licence)).size).toBe(all.length);
    expect(new Set(all.map((a) => `${a.iso}|${a.name}`)).size).toBe(all.length);
    const real = new Set(Object.values(FIFA).flatMap((v) => v.officials.map(([n]) => displayName(n))));
    all.forEach((a) => expect(real.has(a.name), a.name).toBe(false));
    expect(agentsOf("NG")).toEqual(agentsOf("NG"));
  });

  it("never share a client", () => {
    const players = Array.from({ length: 60 }, (_, i) => ({ name: `P${i}`, club: "X" }));
    const byAgent = Object.values(assignClients("NG", players)).flat();
    expect(new Set(byAgent.map((p) => p.name)).size).toBe(byAgent.length);
  });
});

describe("AgentPage", () => {
  it("lists the country's agents and opens an agent's page with clients and operations", async () => {
    const a = agentsOf("EG")[0];
    renderAt("/agents?country=EG");
    expect(screen.getByText(a.name).closest("a")).toHaveAttribute("href", agentPath("EG", a.id));
    let view = renderAt(agentPath("EG", a.id));
    expect(screen.getAllByText(a.agency).length).toBeGreaterThan(0);
    expect(await screen.findByText(/Agent profile/)).toBeInTheDocument();
    view.unmount();
    view = renderAt(`${agentPath("EG", a.id)}?tab=clients`);
    const clients = (await screen.findByText("Players represented", { selector: ".card-title" })).closest(".card");
    await waitFor(() => expect(clients.querySelectorAll(".player-tile")).toHaveLength(a.clients));
    view.unmount();
    renderAt(`${agentPath("EG", a.id)}?tab=deals`);
    const deals = (await screen.findByText("Recent operations", { selector: ".card-title" })).closest(".card");
    await waitFor(() => expect(deals).not.toHaveTextContent("No recent operations."));
  });
});

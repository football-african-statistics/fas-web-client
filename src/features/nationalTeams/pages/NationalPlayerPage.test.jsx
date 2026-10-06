import { describe, it, expect } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen } from "../../../test/test-utils";
import NationalPlayerPage from "./NationalPlayerPage";
import squads from "../data/nationalSquads.json";

const renderAt = (route) => render(<Routes><Route path="/national-teams/:iso/player/:slug" element={<NationalPlayerPage />} /></Routes>, { route });

describe("NationalPlayerPage", () => {
  it("shows the real call-up data of an international playing abroad", async () => {
    const p = squads.MA.men.players.find((x) => x.name === "Achraf Hakimi");
    renderAt("/national-teams/MA/player/achraf-hakimi");
    expect(await screen.findByText("Achraf Hakimi", { selector: ".ch-name" }, { timeout: 15000 })).toBeInTheDocument();
    expect(screen.getByText(String(p.caps), { selector: ".ch-big" })).toBeInTheDocument();
    expect(screen.getAllByText(p.club).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: /Morocco/ })[0]).toHaveAttribute("href", "/national-teams/MA");
  }, 20000);

  it("lists the national teammates linked to their own pages", async () => {
    renderAt("/national-teams/MA/player/achraf-hakimi?tab=squad");
    await screen.findByText("Achraf Hakimi", { selector: ".ch-name" }, { timeout: 15000 });
    const tiles = document.querySelectorAll(".player-tile");
    expect(tiles.length).toBe(squads.MA.men.players.length - 1);
    expect(tiles[0].getAttribute("href")).toMatch(/^\/national-teams\/MA\/player\//);
  }, 20000);

  it("handles unknown players", async () => {
    renderAt("/national-teams/MA/player/nobody-here");
    expect(await screen.findByText("Player not found in the current call-ups.", {}, { timeout: 15000 })).toBeInTheDocument();
  }, 20000);
});

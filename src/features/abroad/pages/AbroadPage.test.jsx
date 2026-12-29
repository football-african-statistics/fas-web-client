import { describe, it, expect } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, within, waitFor } from "../../../test/test-utils";
import AbroadPage from "./AbroadPage";
import { loadNationalPlayers, nationalPlayerPath } from "../data/abroad";
import { hostOf } from "../data/hosts";

const renderAt = (route) => render(<Routes><Route path="/abroad" element={<AbroadPage />} /><Route path="/abroad/:region" element={<AbroadPage />} /></Routes>, { route });

describe("abroad data", () => {
  it("classifies the real call-ups by the country of their club", async () => {
    expect(hostOf("FRA")).toEqual({ iso: "FR", region: "europe" });
    expect(hostOf("KSA").region).toBe("asia");
    expect(hostOf("EGY")).toBeNull(); // África no cuenta como extranjero
    const all = await loadNationalPlayers();
    const abroad = all.filter((p) => p.host && p.gender === "men");
    expect(abroad.length).toBeGreaterThan(700);
    expect(all.every((p) => p.value > 0)).toBe(true);
    expect(nationalPlayerPath("MA", "Achraf Hakimi")).toBe("/national-teams/MA/player/achraf-hakimi");
  }, 60000);
});

describe("AbroadPage", () => {
  it("shows the header figures and the destinations as flag tiles", async () => {
    renderAt("/abroad");
    expect(await screen.findByText("Main destination", {}, { timeout: 15000 })).toBeInTheDocument();
    expect(screen.getByText("Africans abroad", { selector: ".ch-name" })).toBeInTheDocument();
    const destinations = screen.getByText(/Destinations/).closest(".card");
    expect(within(destinations).getByText("France", { selector: ".ct-name" }).closest("a")).toHaveAttribute("href", expect.stringContaining("country=FR"));
  }, 20000);

  it("filters a region and lists its players linked to their pages", async () => {
    renderAt("/abroad/asia?tab=players&country=SA");
    expect(await screen.findByText("Africans in Asia", { selector: ".ch-name" })).toBeInTheDocument();
    await waitFor(() => expect(document.querySelectorAll(".player-tile").length).toBeGreaterThan(5), { timeout: 15000 });
    const tiles = document.querySelectorAll(".player-tile");
    for (const a of tiles) expect(a.getAttribute("href")).toMatch(/^\/national-teams\/[A-Z]{2}\/player\//);
  }, 20000);

  it("switches to the women's call-ups", async () => {
    renderAt("/abroad?gender=women&tab=players");
    await screen.findByText("Main destination", {}, { timeout: 15000 });
    expect(document.querySelector(".player-tile").getAttribute("href")).toMatch(/\?gender=women$/);
  }, 20000);

  it("keeps the Antarctica easter egg", () => {
    renderAt("/abroad/antarctica");
    expect(document.querySelector(".wrap svg")).toBeInTheDocument();
  }, 20000);
});

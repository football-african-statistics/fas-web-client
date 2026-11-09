import { describe, it, expect } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, within } from "../../../test/test-utils";
import FifaRefereePage from "../pages/FifaRefereePage";
import RefereesDirectoryPage from "../pages/RefereesDirectoryPage";
import { refereeBodies, cafMatchesOf, cafCompetitionsOf, cafCountByCountry } from "./refereeBodies";

describe("referee bodies (FIFA / CAF)", () => {
  it("marks FIFA-listed officials with real CAF appointments", () => {
    expect(refereeBodies("ZA", "TOM Abongile")).toEqual(["FIFA", "CAF"]);
    expect(refereeBodies("ZA", "BAMBISO Masixole")).toEqual(["FIFA"]);
    const matches = cafMatchesOf("CD", "NDALA Jean Jacques");
    expect(matches.length).toBeGreaterThan(5);
    expect(matches.every(({ match }) => match.referee.name === "NDALA Jean Jacques")).toBe(true);
    // El árbitro de la final de la AFCON 2025 (ESPN)
    expect(matches.some(({ match }) => match.id === "732184")).toBe(true);
    expect(cafCompetitionsOf("CD", "NDALA Jean Jacques").map((c) => c.comp.code)).toContain("afcon");
    expect(Object.values(cafCountByCountry).reduce((a, b) => a + b, 0)).toBeGreaterThan(60);
  });

  it("shows FIFA and CAF on the referee page with the real CAF matches", () => {
    render(<Routes><Route path="/referees/fifa/:iso/:slug" element={<FifaRefereePage />} /></Routes>, { route: "/referees/fifa/cd/ndala-jean-jacques?tab=matches" });
    expect(screen.getByText("FIFA · CAF", { selector: ".ch-formation" })).toBeInTheDocument();
    const card = screen.getByText(/International appointments/).closest(".card");
    expect(within(card).getAllByRole("link", { name: /AFCON 2025/ }).length).toBeGreaterThan(0);
  });

  it("shows only FIFA for officials without CAF appointments", () => {
    render(<Routes><Route path="/referees/fifa/:iso/:slug" element={<FifaRefereePage />} /></Routes>, { route: "/referees/fifa/za/bambiso-masixole" });
    expect(screen.getByText("FIFA", { selector: ".ch-formation" })).toBeInTheDocument();
  });

  it("adds the FIFA / CAF column and filter to the country list", async () => {
    render(<RefereesDirectoryPage />, { route: "/referees?country=ZA" });
    const row = (await screen.findByRole("link", { name: "TOM Abongile" })).closest("tr");
    expect(within(row).getByText("CAF")).toBeInTheDocument();
    expect(within(row).getByText("FIFA")).toBeInTheDocument();
  });
});
